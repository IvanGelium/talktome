<script setup vapor lang="ts">
import type { RulerShape } from '@/features/tabletop/model/ruler'
import { computed } from 'vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiToggle from '@/components/ui/UiToggle.vue'
import { TtApp } from '@/features/tabletop/engine/app'
import { t } from '@/i18n'

const menu = computed(() => TtApp.state.contextMenu)
const ghost = computed(() => TtApp.state.ghostMove)
const ruler = computed(() => TtApp.state.ruler)
const menusVisible = computed(() => TtApp.state.activeTool !== 'paint')
const stackPopup = computed(() => TtApp.state.stackPopup)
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

// Единый бейдж дистанции для призрачного перемещения и линейки
const activeDistanceBadge = computed(() => {
  if (ghost.value.active && ghost.value.path && !TtApp.state.isHoveringHandZone) {
    return {
      screenX: ghost.value.screenX,
      screenY: ghost.value.screenY,
      path: ghost.value.path,
    }
  }
  if (ruler.value.active && ruler.value.path) {
    return {
      screenX: ruler.value.screenX,
      screenY: ruler.value.screenY,
      path: ruler.value.path,
    }
  }
  return null
})

const rulerShapeOptions = computed<Array<{ label: string, value: RulerShape }>>(() => [
  {
    label: t('tabletop.line_beam'),
    value: 'line',
  },
  {
    label: t('tabletop.circle_radius'),
    value: 'circle',
  },
  {
    label: t('tabletop.cone_60'),
    value: 'cone',
  },
  {
    label: t('tabletop.die_square'),
    value: 'cube',
  },
])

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

function selectRulerShape(shape: RulerShape) {
  TtApp.state.ruler.shape = shape
  menu.value.visible = false
}
</script>

<template>
  <!-- Плавающий бейдж дистанции для призрачного перемещения И линейки -->
  <div
    v-if="activeDistanceBadge"
    class="ghost-badge"
    :style="{ left: `${activeDistanceBadge.screenX + 16}px`, top: `${activeDistanceBadge.screenY + 16}px` }"
  >
    <span>{{ t('tabletop.straight') }} <b>{{ activeDistanceBadge.path.directCells }}</b> {{ t('tabletop.distance_cells') }}</span>
    <span>{{ t('tabletop.by_grid') }} <b>{{ activeDistanceBadge.path.stepCells }}</b> {{ t('tabletop.distance_cells') }}</span>
  </div>

  <template v-if="menusVisible">
    <!-- Пассивный HUD удержания стопки: направление меняется движением мыши, кликать не нужно -->
    <div
      v-if="stackPopup.visible"
      class="stack-hold-hud"
      :class="{
        'stack-hold-hud--bottom': stackPopup.direction === 'bottom',
        'stack-hold-hud--random': stackPopup.direction === 'random',
        'stack-hold-hud--cancel': stackPopup.direction === 'cancel',
      }"
      :style="{ left: `${stackPopup.screenX}px`, top: `${stackPopup.screenY}px` }"
    >
      <div class="stack-hold-hud__title">
        {{ stackHoldTitle }}
      </div>
      <div v-if="stackPopup.mode === 'draw'" class="stack-hold-hud__count">
        {{ stackPopup.count }} / {{ stackPopup.maxCount }}
      </div>
      <div class="stack-hold-hud__hints">
        <span :class="{ 'is-active': stackPopup.direction === 'bottom' }">← {{ t('tabletop.from_below') }}</span>
        <span :class="{ 'is-active': stackPopup.direction === 'random' }">{{ t('tabletop.random') }} →</span>
        <span :class="{ 'is-active': stackPopup.direction === 'cancel' }">↓ {{ t('common.cancel') }}</span>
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
      </template>

      <!-- Режим 2: Одиночная цель -->
      <template v-else-if="menu.mode === 'inspect' && menu.inspectedTarget">
        <div class="menu-header">
          {{ inspectedTitle }}
        </div>

        <template v-if="menu.inspectedTarget.kind === 'chip'">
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
          <UiButton
            v-if="!menu.inspectedTarget.item.isFlipped"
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

        <template v-if="menu.inspectedTarget.kind !== 'stack'">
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
      </template>

      <!-- Режим 3: Выбор и настройка инструмента -->
      <template v-else>
        <div class="menu-header">
          {{ t('tabletop.tool') }}
        </div>
        <UiButton
          theme="tabletop"
          class="menu-btn"
          :class="{ active: TtApp.state.activeTool === 'hand' }"
          @click="TtApp.setActiveTool('hand')"
        >
          {{ t('tabletop.hand_game_1') }}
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
          :class="{ active: TtApp.state.activeTool === 'ruler' }"
          @click="TtApp.setActiveTool('ruler')"
        >
          {{ t('tabletop.ruler_radii_3') }}
        </UiButton>

        <!-- Подменю выбора формы шаблона, когда выбрана линейка -->
        <template v-if="TtApp.state.activeTool === 'ruler'">
          <div class="menu-divider" />
          <div class="menu-header">
            {{ t('tabletop.template_shape') }}
          </div>
          <UiButton
            v-for="opt in rulerShapeOptions"
            :key="opt.value"
            theme="tabletop"
            class="menu-btn"
            :class="{ active: TtApp.state.ruler.shape === opt.value }"
            @click="selectRulerShape(opt.value)"
          >
            {{ opt.label }}
          </UiButton>
        </template>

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

.stack-hold-hud {
  position: absolute;
  z-index: 45;
  transform: translate(-50%, calc(-100% - 14px));
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: var(--space-xs) var(--space-sm);
  background-color: color-mix(in srgb, var(--tt-surface) 82%, transparent);
  color: var(--tt-text);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-md);
  font-size: var(--text-xs);
  white-space: nowrap;
}

.stack-hold-hud--cancel {
  opacity: 0.65;
  border-color: var(--status-danger);
}

.stack-hold-hud__title {
  font-weight: 700;
}

.stack-hold-hud__count {
  color: var(--tt-accent);
  font-family: var(--font-mono);
}

.stack-hold-hud__hints {
  display: flex;
  gap: var(--space-sm);
  color: var(--tt-text-secondary);
  font-size: 10px;
  opacity: 0.7;
}

.stack-hold-hud__hints .is-active {
  color: var(--tt-accent);
  font-weight: 700;
  opacity: 1;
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
