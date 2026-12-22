<script setup vapor lang="ts">
import { computed } from 'vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiToggle from '@/components/ui/UiToggle.vue'
import { TtApp } from '@/features/tabletop/engine/app'
import { canInteractWithChip } from '@/features/tabletop/engine/sessionActions'
import { heroChipDefaultPatch } from '@/features/tabletop/model/heroChips'
import { getPlayerSlot, getPlayerSlotById } from '@/features/tabletop/model/playerSlots'
import { getRulerLineTotals } from '@/features/tabletop/model/ruler'
import { t } from '@/i18n'

const menu = computed(() => TtApp.state.contextMenu)
const ghost = computed(() => TtApp.state.ghostMove)
const ruler = computed(() => TtApp.state.ruler)
const menusVisible = computed(() => TtApp.state.activeTool !== 'paint')
const stackPopup = computed(() => TtApp.state.stackPopup)
const inspectedChip = computed(() => {
  const target = menu.value.inspectedTarget
  return target?.kind === 'chip'
    ? target.item
    : null
})
const isHostMenu = computed(() => {
  const session = TtApp.state.session
  return Boolean(session && session.hostPeerId === TtApp.state.localPeerId)
})
const canControlInspectedChip = computed(() => {
  const target = menu.value.inspectedTarget
  const session = TtApp.state.session
  return Boolean(target?.kind === 'chip' && session
    && canInteractWithChip(session, TtApp.state.localPeerId, target.item))
})
const localSlotId = computed(() => {
  const session = TtApp.state.session
  return session
    ? getPlayerSlot(session, TtApp.state.localPeerId)?.slotId ?? null
    : null
})
const inspectedHeroPlayerName = computed(() => {
  const chip = inspectedChip.value
  const session = TtApp.state.session
  const slotId = chip?.heroPlayerSlotId
  if (!session || !slotId)
    return ''
  return getPlayerSlotById(session, slotId)?.nickname ?? ''
})
const stackHoldTitle = computed(() => {
  const direction = stackPopup.value.direction
  if (direction === 'cancel')
    return t('common.cancel')
  if (stackPopup.value.mode === 'draw') {
    if (direction === 'bottom')
      return t('tabletop.stack_take_bottom')
    if (direction === 'random')
      return t('tabletop.stack_take_random')
    return t('tabletop.stack_take_top')
  }
  if (direction === 'bottom')
    return t('tabletop.stack_merge_bottom')
  if (direction === 'random')
    return t('tabletop.stack_merge_random')
  return t('tabletop.stack_merge_top')
})

const stackHoldSectors = computed(() => {
  const polar = (deg: number, radius: number) => {
    const rad = deg * Math.PI / 180
    return { x: 100 + Math.cos(rad) * radius, y: 100 + Math.sin(rad) * radius }
  }
  const path = (startDeg: number, endDeg: number) => {
    const start = polar(startDeg, 96)
    const end = polar(endDeg, 96)
    const largeArc = endDeg - startDeg > 180
      ? 1
      : 0
    return `M 100 100 L ${start.x} ${start.y} A 96 96 0 ${largeArc} 1 ${end.x} ${end.y} Z`
  }
  const labels = [
    {
      direction: 'bottom' as const,
      start: -180,
      end: -120,
      label: t('tabletop.from_below'),
      labelDeg: -150,
    },
    {
      direction: 'top' as const,
      start: -120,
      end: -60,
      label: t('tabletop.above'),
      labelDeg: -90,
    },
    {
      direction: 'random' as const,
      start: -60,
      end: 0,
      label: t('tabletop.random'),
      labelDeg: -30,
    },
    {
      direction: 'cancel' as const,
      start: 0,
      end: 180,
      label: t('common.cancel'),
      labelDeg: 90,
    },
  ]
  return labels.map(({ direction, start, end, label, labelDeg }) => {
    const labelPoint = polar(labelDeg, 69)
    return {
      direction,
      path: path(start, end),
      label,
      labelX: labelPoint.x,
      labelY: labelPoint.y,
    }
  })
})

// Единый бейдж дистанции для призрачного перемещения и линейки
const activeDistanceBadge = computed(() => {
  if (ghost.value.active && ghost.value.path && !TtApp.state.isHoveringHandZone) {
    return {
      screenX: ghost.value.screenX,
      screenY: ghost.value.screenY,
      path: ghost.value.path,
      lineTotals: null,
    }
  }
  if (ruler.value.active && ruler.value.path) {
    return {
      screenX: ruler.value.screenX,
      screenY: ruler.value.screenY,
      path: ruler.value.path,
      lineTotals: ruler.value.shape === 'line'
        ? getRulerLineTotals(ruler.value)
        : null,
    }
  }
  return null
})

// Защита от подглядывания названия перевернутой карты
const inspectedTitle = computed(() => {
  const target = menu.value.inspectedTarget
  if (!target)
    return ''
  if (target.kind === 'chip' && target.item.isFlipped) {
    return target.item.kind
      ? t('tabletop.card_kind', { kind: (target.item.kind) })
      : t('tabletop.face_down_card')
  }
  if (target.kind === 'stack' && target.item.isFlipped) {
    return target.item.kind
      ? t('tabletop.stack_kind', { kind: (target.item.kind) })
      : t('tabletop.face_down_stack')
  }
  return target.item.name
})

const teamOptions = computed(() => {
  const teams = TtApp.state.session?.teams ?? []
  return [
    {
      label: t('tabletop.general_all_players'),
      value: '',
    },
    ...teams.map(t => ({ label: t.name, value: t.id })),
  ]
})

function updateInspectedChipTeam(teamId: string) {
  const target = menu.value.inspectedTarget
  if (target?.kind !== 'chip')
    return
  TtApp.dispatch({
    type: 'update_chip',
    id: target.id,
    patch: { teamId: teamId || null },
  })
}

function toggleInspectedChipHero(value: boolean) {
  const target = menu.value.inspectedTarget
  if (target?.kind !== 'chip')
    return
  TtApp.dispatch({
    type: 'update_hero_chip',
    id: target.id,
    patch: value
      ? heroChipDefaultPatch(target.item)
      : { isHeroChip: false },
  })
}

function openHeroChipSettings(id: string) {
  TtApp.state.editingHeroChipId = id
  menu.value.visible = false
}

function toggleGmVisionFromChip(id: string) {
  TtApp.state.gmVisionChipId = TtApp.state.gmVisionChipId === id
    ? null
    : id
  menu.value.visible = false
}

function claimInspectedHero() {
  const target = menu.value.inspectedTarget
  if (target?.kind !== 'chip' || !localSlotId.value)
    return
  TtApp.dispatch({
    type: 'set_hero_chip_player',
    id: target.id,
    slotId: localSlotId.value,
  })
}

function releaseInspectedHero() {
  const target = menu.value.inspectedTarget
  if (target?.kind !== 'chip')
    return
  TtApp.dispatch({
    type: 'set_hero_chip_player',
    id: target.id,
    slotId: null,
  })
}

function toggleInspectedChipGmOnly(val: boolean) {
  const target = menu.value.inspectedTarget
  if (target?.kind !== 'chip')
    return
  TtApp.dispatch({
    type: 'update_chip',
    id: target.id,
    patch: { gmOnly: val },
  })
}

function toggleInspectedFieldLock(val: boolean) {
  const target = menu.value.inspectedTarget
  if (target?.kind !== 'field')
    return
  TtApp.dispatch({
    type: 'update_field',
    id: target.id,
    patch: { locked: val },
  })
}

function deleteInspectedTarget() {
  const target = menu.value.inspectedTarget
  if (!target)
    return
  menu.value.visible = false
  TtApp.deleteEntities([target.id])
}

function deleteSelectedTargets() {
  const ids = [...TtApp.state.selectedIds]
  if (ids.length === 0)
    return
  menu.value.visible = false
  TtApp.deleteEntities(ids)
}
</script>

<template>
  <!-- Плавающий бейдж дистанции для призрачного перемещения И линейки -->
  <div
    v-if="activeDistanceBadge"
    class="ghost-badge"
    :style="{ left: `${activeDistanceBadge.screenX + 16}px`, top: `${activeDistanceBadge.screenY + 16}px` }"
  >
    <span>
      {{ t('tabletop.straight') }} <b>{{ activeDistanceBadge.path.directCells }}</b> {{ t('tabletop.distance_cells') }}<template v-if="activeDistanceBadge.lineTotals"> (<b>{{ activeDistanceBadge.lineTotals.directCells }}</b>)</template>
    </span>
    <span>
      {{ t('tabletop.by_grid') }} <b>{{ activeDistanceBadge.path.stepCells }}</b> {{ t('tabletop.distance_cells') }}<template v-if="activeDistanceBadge.lineTotals"> (<b>{{ activeDistanceBadge.lineTotals.stepCells }}</b>)</template>
    </span>
  </div>

  <template v-if="menusVisible">
    <!-- Радиальное колесо выбора режима удержания стопки -->
    <div
      v-if="stackPopup.visible"
      class="stack-hold-wheel"
      :style="{ left: `${stackPopup.screenX}px`, top: `${stackPopup.screenY}px` }"
    >
      <div
        class="stack-hold-zone stack-hold-zone--recommended"
        :style="{
          width: `${stackPopup.recommendedRadius * 2}px`,
          height: `${stackPopup.recommendedRadius * 2}px`,
        }"
      >
        <span class="stack-hold-zone__label">{{ stackPopup.recommendedHandSize }}</span>
      </div>
      <div
        class="stack-hold-zone stack-hold-zone--full"
        :style="{
          width: `${stackPopup.fullRadius * 2}px`,
          height: `${stackPopup.fullRadius * 2}px`,
        }"
      >
        <span class="stack-hold-zone__label">{{ stackPopup.maxCount }}</span>
      </div>
      <svg class="stack-hold-wheel__svg" viewBox="0 0 200 200" aria-hidden="true">
        <path
          v-for="sector in stackHoldSectors"
          :key="sector.direction"
          :d="sector.path"
          class="stack-hold-wheel__sector"
          :class="{ 'is-active': stackPopup.direction === sector.direction }"
        />
        <circle class="stack-hold-wheel__center" cx="100" cy="100" r="31" />
        <text
          v-for="sector in stackHoldSectors"
          :key="`label-${sector.direction}`"
          :x="sector.labelX"
          :y="sector.labelY"
          class="stack-hold-wheel__label"
          :class="{ 'is-active': stackPopup.direction === sector.direction }"
          text-anchor="middle"
          dominant-baseline="middle"
        >
          {{ sector.label }}
        </text>
        <template v-if="stackPopup.mode === 'draw'">
          <text x="100" y="101" class="stack-hold-wheel__count" text-anchor="middle" dominant-baseline="middle">
            {{ stackPopup.count }}
          </text>
          <text x="100" y="118" class="stack-hold-wheel__max" text-anchor="middle" dominant-baseline="middle">
            / {{ stackPopup.maxCount }}
          </text>
        </template>
      </svg>
      <div class="stack-hold-wheel__caption">
        {{ stackHoldTitle }}
      </div>
    </div>

    <!-- Контекстное меню по ПКМ -->
    <div
      v-if="menu.visible"
      class="context-menu"
      :style="{ left: `${menu.screenX}px`, top: `${menu.screenY}px` }"
      @pointerdown.stop
    >
      <!-- Режим 1: Групповое выделение -->
      <template v-if="menu.mode === 'selection'">
        <div class="menu-header">
          {{ t('tabletop.selected') }} {{ TtApp.state.selectedIds.length }}
        </div>
        <UiButton theme="tabletop" class="menu-btn" @click="TtApp.startGhostMove()">
          {{ t('tabletop.move_m') }}
        </UiButton>
        <UiButton theme="tabletop" class="menu-btn" @click="TtApp.flipSelected()">
          {{ t('tabletop.flip_f') }}
        </UiButton>
        <UiButton theme="tabletop" class="menu-btn" @click="TtApp.rotateSelected(45)">
          {{ t('tabletop.rotate_45_e') }}
        </UiButton>
        <UiButton theme="tabletop" class="menu-btn" @click="TtApp.rotateSelected(-45)">
          {{ t('tabletop.rotate_45_q') }}
        </UiButton>
        <UiButton v-if="TtApp.canGroupSelectedIntoStack()" theme="tabletop" class="menu-btn" @click="TtApp.groupSelectedIntoStack()">
          {{ t('tabletop.stack_g') }}
        </UiButton>
        <template v-if="isHostMenu">
          <div class="menu-divider" />
          <UiButton theme="tabletop" class="menu-btn menu-btn--danger" @click="deleteSelectedTargets">
            {{ t('tabletop.delete') }}
          </UiButton>
        </template>
      </template>

      <!-- Режим 2: Одиночная цель -->
      <template v-else-if="menu.mode === 'inspect' && menu.inspectedTarget">
        <div class="menu-header">
          {{ inspectedTitle }}
        </div>

        <template v-if="menu.inspectedTarget.kind === 'chip'">
          <template v-if="isHostMenu">
            <div class="menu-row">
              <span>{{ t('tabletop.gm_only') }}</span>
              <UiToggle
                theme="tabletop"
                :model-value="menu.inspectedTarget.item.gmOnly"
                @update:model-value="toggleInspectedChipGmOnly"
              />
            </div>
            <div class="menu-col">
              <span>{{ t('tabletop.team') }}</span>
              <UiSelect
                theme="tabletop"
                :model-value="menu.inspectedTarget.item.teamId ?? ''"
                :options="teamOptions"
                @update:model-value="updateInspectedChipTeam"
              />
            </div>
            <div class="menu-row">
              <span>{{ t('tabletop.hero_chip') }}</span>
              <UiToggle
                theme="tabletop"
                :model-value="menu.inspectedTarget.item.isHeroChip === true"
                @update:model-value="toggleInspectedChipHero"
              />
            </div>
          </template>

          <UiButton
            v-if="menu.inspectedTarget.item.isHeroChip === true && canControlInspectedChip"
            theme="tabletop"
            class="menu-btn"
            @click="openHeroChipSettings(menu.inspectedTarget.id)"
          >
            {{ t('tabletop.hero_chip_settings') }}
          </UiButton>
          <UiButton
            v-if="isHostMenu && menu.inspectedTarget.item.isHeroChip === true"
            theme="tabletop"
            class="menu-btn"
            :class="{ active: TtApp.state.gmVisionChipId === menu.inspectedTarget.id }"
            @click="toggleGmVisionFromChip(menu.inspectedTarget.id)"
          >
            {{ t('tabletop.dungeon_view_from_chip') }}
          </UiButton>
          <UiButton
            v-else-if="menu.inspectedTarget.item.masterId && canControlInspectedChip"
            theme="tabletop"
            class="menu-btn"
            @click="openHeroChipSettings(menu.inspectedTarget.id)"
          >
            {{ t('tabletop.hero_familiar_settings') }}
          </UiButton>

          <template v-if="menu.inspectedTarget.item.isHeroChip === true">
            <div class="menu-col">
              <span>{{ t('tabletop.hero_player') }}</span>
              <span class="hero-owner">{{ inspectedHeroPlayerName || t('tabletop.hero_no_player') }}</span>
            </div>
            <UiButton
              v-if="localSlotId && !menu.inspectedTarget.item.heroPlayerSlotId"
              theme="tabletop"
              class="menu-btn"
              @click="claimInspectedHero"
            >
              {{ t('tabletop.hero_claim') }}
            </UiButton>
            <UiButton
              v-if="localSlotId && menu.inspectedTarget.item.heroPlayerSlotId === localSlotId"
              theme="tabletop"
              class="menu-btn"
              @click="releaseInspectedHero"
            >
              {{ t('tabletop.hero_release') }}
            </UiButton>
          </template>

          <UiButton
            v-if="!menu.inspectedTarget.item.isFlipped && canControlInspectedChip"
            theme="tabletop"
            class="menu-btn"
            @click="TtApp.state.editingChipId = menu.inspectedTarget.id; menu.visible = false"
          >
            {{ t('tabletop.edit_stats_view') }}
          </UiButton>
        </template>

        <template v-else-if="menu.inspectedTarget.kind === 'field'">
          <div class="menu-row">
            <span>{{ t('tabletop.lock') }}</span>
            <UiToggle
              theme="tabletop"
              :model-value="menu.inspectedTarget.item.locked"
              @update:model-value="toggleInspectedFieldLock"
            />
          </div>
        </template>

        <template v-else-if="menu.inspectedTarget.kind === 'frame'">
          <UiButton
            v-if="TtApp.canEditFrame(menu.inspectedTarget.item)"
            theme="tabletop"
            class="menu-btn"
            @click="TtApp.state.editingFrameId = menu.inspectedTarget.id; menu.visible = false"
          >
            {{ t('tabletop.edit_frame') }}
          </UiButton>
          <UiButton
            v-if="TtApp.canControlFrame(menu.inspectedTarget.item)"
            theme="tabletop"
            class="menu-btn"
            @click="TtApp.flipSelected()"
          >
            {{ t('tabletop.flip_frame') }}
          </UiButton>
        </template>

        <template v-else-if="menu.inspectedTarget.kind === 'stack'">
          <div class="menu-row">
            <span>{{ t('tabletop.cards_in_a_stack') }}</span>
            <b>{{ menu.inspectedTarget.item.items.length }}</b>
          </div>
          <div class="menu-divider" />
          <UiButton theme="tabletop" class="menu-btn" @click="TtApp.startGhostMove()">
            {{ t('tabletop.move_entire_stack_m') }}
          </UiButton>
          <UiButton theme="tabletop" class="menu-btn" @click="TtApp.shuffleStackById(menu.inspectedTarget.id)">
            {{ t('tabletop.shuffle') }}
          </UiButton>
          <UiButton theme="tabletop" class="menu-btn" @click="TtApp.flipStackById(menu.inspectedTarget.id)">
            {{ t('tabletop.turn_the_deck_over') }}
          </UiButton>
          <UiButton theme="tabletop" class="menu-btn" @click="TtApp.splitStackInHalf(menu.inspectedTarget.id)">
            {{ t('tabletop.divide_in_half') }}
          </UiButton>
        </template>

        <template v-if="(menu.inspectedTarget.kind === 'chip' ? canControlInspectedChip : menu.inspectedTarget.kind !== 'stack' && (menu.inspectedTarget.kind !== 'frame' || TtApp.canControlFrame(menu.inspectedTarget.item)))">
          <div class="menu-divider" />
          <UiButton theme="tabletop" class="menu-btn" @click="TtApp.startGhostMove()">
            {{ t('tabletop.move_m') }}
          </UiButton>
          <UiButton
            v-if="menu.inspectedTarget.kind === 'chip' && menu.inspectedTarget.item.flippable"
            theme="tabletop"
            class="menu-btn"
            @click="TtApp.flipSelected()"
          >
            {{ t('tabletop.flip_f') }}
          </UiButton>
          <UiButton theme="tabletop" class="menu-btn" @click="TtApp.rotateSelected(45)">
            {{ t('tabletop.rotate_45_e') }}
          </UiButton>
          <UiButton theme="tabletop" class="menu-btn" @click="TtApp.rotateSelected(-45)">
            {{ t('tabletop.rotate_45_q') }}
          </UiButton>
        </template>
        <template v-if="isHostMenu">
          <div class="menu-divider" />
          <UiButton theme="tabletop" class="menu-btn menu-btn--danger" @click="deleteInspectedTarget">
            {{ t('tabletop.delete') }}
          </UiButton>
        </template>
      </template>

      <!-- Режим 3: Выбор и настройка инструмента -->
      <template v-else>
        <div class="menu-header">
          {{ t('tabletop.table_mode') }}
        </div>
        <UiButton
          theme="tabletop"
          class="menu-btn"
          :class="{ active: TtApp.state.activeTool !== 'paint' && TtApp.state.tabletopMode === 'party' }"
          @click="TtApp.setTabletopMode('party')"
        >
          {{ t('tabletop.mode_party') }}
        </UiButton>
        <UiButton
          theme="tabletop"
          class="menu-btn"
          :class="{ active: TtApp.state.activeTool === 'paint' }"
          @click="TtApp.setActiveTool('paint')"
        >
          {{ t('tabletop.brush_drawing_2') }}
        </UiButton>
        <UiButton
          theme="tabletop"
          class="menu-btn"
          :class="{ active: TtApp.state.activeTool !== 'paint' && TtApp.state.tabletopMode === 'rpg' }"
          @click="TtApp.setTabletopMode('rpg')"
        >
          {{ t('tabletop.mode_rpg') }}
        </UiButton>

        <template v-if="TtApp.state.activeTool === 'paint'">
          <div class="menu-divider" />
          <div class="menu-header">
            {{ t('tabletop.brush') }}
          </div>
          <UiButton
            theme="tabletop"
            class="menu-btn"
            :class="{ active: TtApp.state.drawingTool === 'pencil' }"
            @click="TtApp.setDrawingTool('pencil'); menu.visible = false"
          >
            {{ t('tabletop.pencil') }}
          </UiButton>
          <UiButton
            theme="tabletop"
            class="menu-btn"
            :class="{ active: TtApp.state.drawingTool === 'eraser' }"
            @click="TtApp.setDrawingTool('eraser'); menu.visible = false"
          >
            {{ t('tabletop.eraser') }}
          </UiButton>
          <UiButton
            theme="tabletop"
            class="menu-btn"
            :class="{ active: TtApp.state.drawingTool === 'lasso' }"
            @click="TtApp.setDrawingTool('lasso'); menu.visible = false"
          >
            {{ t('tabletop.lasso') }}
          </UiButton>
        </template>
      </template>
    </div>
  </template>
</template>

<style scoped>
.hero-owner {
  color: var(--tt-text);
  font-weight: 600;
}

.ghost-badge {
  position: absolute;
  z-index: 30;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-xs) var(--space-sm);
  background-color: var(--tt-surface);
  color: var(--tt-text);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  box-shadow: var(--tt-shadow-md);
  font-size: var(--text-xs);
  font-family: var(--font-mono);
}

.stack-hold-zone {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  pointer-events: none;
  z-index: 0;
}

.stack-hold-zone--recommended {
  border: 1px dashed color-mix(in srgb, var(--tt-accent) 80%, transparent);
  background-color: color-mix(in srgb, var(--tt-accent) 6%, transparent);
}

.stack-hold-zone--full {
  border: 1px dashed var(--tt-border);
}

.stack-hold-zone__label {
  position: absolute;
  top: -7px;
  left: 50%;
  transform: translate(-50%, -50%);
  padding: 1px 5px;
  border-radius: var(--tt-radius-sm);
  background-color: var(--tt-surface);
  border: 1px solid var(--tt-border);
  color: var(--tt-text-secondary);
  font-family: var(--font-mono);
  font-size: 10px;
  line-height: 1.2;
}

.stack-hold-zone--recommended .stack-hold-zone__label {
  border-color: var(--tt-accent);
  color: var(--tt-accent);
}

.stack-hold-wheel {
  position: absolute;
  z-index: 45;
  width: 184px;
  height: 184px;
  transform: translate(-50%, -50%);
  pointer-events: none;
  filter: drop-shadow(0 6px 16px rgba(0, 0, 0, 0.35));
}

.stack-hold-wheel__svg {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.stack-hold-wheel__sector {
  fill: rgba(15, 20, 25, 0.78);
  stroke: var(--tt-border);
  stroke-width: 1.5;
  transition:
    fill 90ms ease,
    stroke 90ms ease;
}

.stack-hold-wheel__sector.is-active {
  fill: color-mix(in srgb, var(--tt-accent) 55%, transparent);
  stroke: var(--tt-accent);
  stroke-width: 2.5;
}

.stack-hold-wheel__center {
  fill: var(--tt-surface);
  stroke: var(--tt-border);
  stroke-width: 1.5;
}

.stack-hold-wheel__label {
  fill: var(--tt-text-secondary);
  font-family: var(--font-sans);
  font-size: 11px;
  pointer-events: none;
}

.stack-hold-wheel__label.is-active {
  fill: var(--tt-text);
  font-weight: 700;
}

.stack-hold-wheel__count {
  fill: var(--tt-accent);
  font-family: var(--font-mono);
  font-size: 23px;
  font-weight: 700;
}

.stack-hold-wheel__max {
  fill: var(--tt-text-secondary);
  font-family: var(--font-mono);
  font-size: 9px;
}

.stack-hold-wheel__caption {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 2px);
  text-align: center;
  color: var(--tt-text);
  font-size: var(--text-xs);
  font-weight: 700;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8);
  white-space: nowrap;
}

.context-menu {
  position: absolute;
  z-index: 40;
  min-width: 190px;
  padding: var(--space-xs);
  background-color: var(--tt-surface);
  color: var(--tt-text);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-md);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.menu-header {
  padding: var(--space-xs) var(--space-sm);
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--tt-text-secondary);
  border-bottom: 1px solid var(--tt-border);
  margin-bottom: 2px;
}

.menu-btn {
  text-align: left;
  padding: var(--space-xs) var(--space-sm);
  font-size: var(--text-xs);
  color: var(--tt-text);
  background: transparent;
  border: none;
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.menu-btn:hover {
  background-color: var(--tt-surface-hover);
}

.menu-btn.active {
  background-color: var(--tt-accent-soft);
  color: var(--tt-accent);
  font-weight: 600;
}

.menu-btn--danger {
  color: var(--tt-danger);
}

.menu-btn--danger:hover {
  background-color: color-mix(in srgb, var(--tt-danger) 14%, transparent);
}

.menu-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-xs) var(--space-sm);
  font-size: var(--text-xs);
}

.menu-col {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-sm);
  font-size: var(--text-xs);
}

.menu-divider {
  height: 1px;
  background-color: var(--tt-border);
  margin: 2px 0;
}
</style>
