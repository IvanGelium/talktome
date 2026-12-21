<script setup vapor lang="ts">
import { computed, ref } from 'vue'
import { TtApp } from '@/features/tabletop/engine/app'
import { BATTLE_MAX_ROUND_SECONDS, BATTLE_MIN_ROUND_SECONDS, getBattleAddableChipIds } from '@/features/tabletop/model/battle'
import { getHeroDisplayName } from '@/features/tabletop/model/heroChips'
import { t } from '@/i18n'
import TabletopChipPortrait from './TabletopChipPortrait.vue'

const dragIndex = ref<number | null>(null)
const dropIndex = ref<number | null>(null)

const session = computed(() => TtApp.state.session)
const battle = computed(() => session.value?.battle ?? null)
const isHost = computed(() => Boolean(session.value && session.value.hostPeerId === TtApp.state.localPeerId))
const isOpen = computed(() => Boolean(battle.value && isHost.value && TtApp.state.battleDrawerOpen))

const combatants = computed(() => {
  const currentSession = session.value
  const currentBattle = battle.value
  if (!currentSession || !currentBattle)
    return []
  return currentBattle.combatantChipIds.map(id => ({
    id,
    chip: currentSession.chips.find(chip => chip.instanceId === id) ?? null,
  }))
})

const availableChips = computed(() => {
  const currentSession = session.value
  const currentBattle = battle.value
  if (!currentSession || !currentBattle)
    return []
  const ids = new Set(getBattleAddableChipIds(currentSession, currentBattle, TtApp.state.selectedIds))
  return currentSession.chips.filter(chip => ids.has(chip.instanceId))
})

async function setCombatantIds(chipIds: string[]) {
  await TtApp.dispatch({ type: 'battle_set_combatants', chipIds })
}

async function skipTurn() {
  if ((battle.value?.combatantChipIds.length ?? 0) > 0)
    await TtApp.dispatch({ type: 'battle_next_turn' })
}

async function addChip(chipId: string) {
  const ids = battle.value?.combatantChipIds ?? []
  if (ids.includes(chipId))
    return
  await setCombatantIds([...ids, chipId])
}

async function removeChip(chipId: string) {
  const ids = battle.value?.combatantChipIds ?? []
  if (TtApp.state.battleHoveredChipId === chipId)
    TtApp.state.battleHoveredChipId = null
  await setCombatantIds(ids.filter(id => id !== chipId))
}

function onDragStart(event: DragEvent, index: number) {
  dragIndex.value = index
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(index))
  }
}

function onDragOver(event: DragEvent, index: number) {
  if (dragIndex.value === null)
    return
  event.preventDefault()
  if (event.dataTransfer)
    event.dataTransfer.dropEffect = 'move'
  dropIndex.value = index
}

async function onDrop(event: DragEvent, index: number) {
  event.preventDefault()
  const from = dragIndex.value
  dropIndex.value = null
  dragIndex.value = null
  if (from === null || from === index)
    return
  const ids = [
    ...(battle.value?.combatantChipIds ?? []),
  ]
  const [moved] = ids.splice(from, 1)
  if (!moved)
    return
  ids.splice(index, 0, moved)
  await setCombatantIds(ids)
}

function onDragEnd() {
  dragIndex.value = null
  dropIndex.value = null
}

async function updateRoundSeconds(event: Event) {
  const input = event.target as HTMLInputElement
  const parsed = Math.round(Number(input.value))
  if (!Number.isFinite(parsed))
    return
  const value = Math.min(BATTLE_MAX_ROUND_SECONDS, Math.max(BATTLE_MIN_ROUND_SECONDS, parsed))
  input.value = String(value)
  if (battle.value?.roundSeconds === value)
    return
  await TtApp.dispatch({ type: 'battle_set_round_seconds', roundSeconds: value })
}

function closeDrawer() {
  TtApp.state.battleDrawerOpen = false
}
</script>

<template>
  <aside
    v-if="isOpen"
    class="battle-drawer"
    :aria-label="t('tabletop.battle_setup_title')"
    @pointerdown.stop
  >
    <header class="battle-drawer__header">
      <div>
        <strong>{{ t('tabletop.battle_setup_title') }}</strong>
        <span class="battle-drawer__subtitle">{{ t('tabletop.battle_drawer_hint') }}</span>
      </div>
      <button
        type="button"
        class="battle-drawer__close"
        :aria-label="t('tabletop.battle_close')"
        :title="t('tabletop.battle_close')"
        @click="closeDrawer"
      >
        ×
      </button>
    </header>

    <div class="battle-drawer__content">
      <label class="battle-drawer__setting">
        <span>{{ t('tabletop.battle_round_seconds') }}</span>
        <span class="battle-drawer__seconds">
          <input
            class="battle-drawer__number"
            type="number"
            :min="BATTLE_MIN_ROUND_SECONDS"
            :max="BATTLE_MAX_ROUND_SECONDS"
            step="1"
            :value="battle?.roundSeconds ?? 6"
            @change="updateRoundSeconds"
          >
          <span>{{ t('tabletop.battle_seconds_short') }}</span>
        </span>
      </label>
      <p class="battle-drawer__caption">
        {{ t('tabletop.battle_round_hint') }}
      </p>
      <div class="battle-drawer__skip-row">
        <button
          type="button"
          class="battle-drawer__skip"
          :disabled="combatants.length === 0"
          @click="skipTurn"
        >
          {{ t('tabletop.battle_skip_turn') }}
        </button>
        <span class="battle-drawer__caption">{{ t('tabletop.battle_skip_turn_hint') }}</span>
      </div>

      <section class="battle-drawer__section">
        <div class="battle-drawer__section-title">
          <span>{{ t('tabletop.battle_combatants') }}</span>
          <span>{{ combatants.length }}</span>
        </div>
        <p class="battle-drawer__caption">
          {{ t('tabletop.battle_reorder_hint') }}
        </p>

        <div v-if="combatants.length === 0" class="battle-drawer__empty">
          {{ t('tabletop.battle_no_combatants') }}
        </div>
        <div v-else class="battle-order">
          <div
            v-for="(item, index) in combatants"
            :key="item.id"
            class="battle-order-item"
            :class="{
              'is-dragging': dragIndex === index,
              'is-drop-target': dropIndex === index && dragIndex !== index,
            }"
            draggable="true"
            @dragstart="onDragStart($event, index)"
            @dragover="onDragOver($event, index)"
            @drop="onDrop($event, index)"
            @dragend="onDragEnd"
          >
            <span class="battle-order-item__handle" aria-hidden="true">⋮⋮</span>
            <span class="battle-order-item__number">{{ index + 1 }}</span>
            <TabletopChipPortrait v-if="item.chip" :chip="item.chip" :size="38" />
            <span class="battle-order-item__name">
              {{ item.chip ? getHeroDisplayName(item.chip) : t('tabletop.battle_missing_chip') }}
            </span>
            <button
              type="button"
              class="battle-order-item__remove"
              :aria-label="t('tabletop.battle_remove_combatant')"
              :title="t('tabletop.battle_remove_combatant')"
              @click="removeChip(item.id)"
            >
              ×
            </button>
          </div>
        </div>
      </section>

      <section class="battle-drawer__section">
        <div class="battle-drawer__section-title">
          <span>{{ t('tabletop.battle_add_selected_chips') }}</span>
          <span>{{ availableChips.length }}</span>
        </div>
        <div v-if="availableChips.length === 0" class="battle-drawer__empty">
          {{ t('tabletop.battle_select_chips_to_add') }}
        </div>
        <div v-else class="battle-picker">
          <button
            v-for="chip in availableChips"
            :key="chip.instanceId"
            type="button"
            class="battle-picker-item"
            :title="getHeroDisplayName(chip)"
            @click="addChip(chip.instanceId)"
          >
            <TabletopChipPortrait :chip="chip" :size="28" />
            <span class="battle-picker-item__name">{{ getHeroDisplayName(chip) }}</span>
            <span class="battle-picker-item__plus">+</span>
          </button>
        </div>
      </section>
    </div>
  </aside>
</template>

<style scoped>
.battle-drawer {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 45;
  display: flex;
  flex-direction: column;
  width: min(390px, 94vw);
  color: var(--tt-text);
  background-color: var(--tt-bg);
  border-left: 1px solid var(--tt-border);
  box-shadow: var(--tt-shadow-md);
}

.battle-drawer__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 14px 10px;
  border-bottom: 1px solid var(--tt-border);
}

.battle-drawer__header > div {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.battle-drawer__header strong {
  font-size: var(--text-md);
}

.battle-drawer__subtitle,
.battle-drawer__caption {
  margin: 0;
  color: var(--tt-text-secondary);
  font-size: 11px;
  line-height: 1.35;
}

.battle-drawer__close {
  width: 26px;
  height: 26px;
  flex: none;
  padding: 0;
  color: var(--tt-text);
  font: inherit;
  font-size: 20px;
  line-height: 1;
  background: transparent;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.battle-drawer__close:hover {
  border-color: var(--tt-accent);
  background-color: var(--tt-surface-hover);
}

.battle-drawer__content {
  display: flex;
  flex-direction: column;
  gap: 9px;
  flex: 1;
  min-height: 0;
  padding: 12px 14px 20px;
  overflow-y: auto;
}

.battle-drawer__setting {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: var(--text-xs);
  font-weight: 600;
}

.battle-drawer__seconds {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--tt-text-secondary);
  font-weight: 400;
}

.battle-drawer__number {
  width: 72px;
  padding: 4px 6px;
  color: var(--tt-text);
  font: inherit;
  text-align: right;
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.battle-drawer__skip-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.battle-drawer__skip {
  flex: none;
  padding: 4px 9px;
  color: var(--tt-text);
  font: inherit;
  font-size: var(--text-xs);
  font-weight: 600;
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
  transition:
    border-color 150ms ease,
    background-color 150ms ease;
}

.battle-drawer__skip:hover:not(:disabled) {
  border-color: var(--tt-accent);
  background-color: var(--tt-surface-hover);
}

.battle-drawer__skip:disabled {
  opacity: 0.4;
  cursor: default;
}

.battle-drawer__section {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 8px;
}

.battle-drawer__section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--tt-text);
  font-size: var(--text-xs);
  font-weight: 700;
}

.battle-drawer__section-title > span:last-child {
  color: var(--tt-text-secondary);
  font-weight: 500;
}

.battle-drawer__empty {
  padding: 12px 8px;
  color: var(--tt-text-secondary);
  font-size: var(--text-xs);
  text-align: center;
  border: 1px dashed var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.battle-order {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.battle-order-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 5px;
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: grab;
  transition:
    border-color 120ms ease,
    background-color 120ms ease,
    opacity 120ms ease;
}

.battle-order-item:active {
  cursor: grabbing;
}

.battle-order-item.is-dragging {
  opacity: 0.45;
}

.battle-order-item.is-drop-target {
  border-color: var(--tt-accent);
  background-color: var(--tt-accent-soft);
}

.battle-order-item__handle {
  color: var(--tt-text-secondary);
  font-size: 12px;
  letter-spacing: -2px;
}

.battle-order-item__number {
  width: 18px;
  flex: none;
  color: var(--tt-text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  text-align: right;
}

.battle-order-item__name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 12px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.battle-order-item__remove,
.battle-picker-item__plus {
  width: 22px;
  height: 22px;
  flex: none;
  padding: 0;
  color: var(--tt-text-secondary);
  font: inherit;
  font-size: 16px;
  line-height: 1;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.battle-order-item__remove:hover,
.battle-picker-item:hover .battle-picker-item__plus {
  color: var(--tt-text);
  border-color: var(--tt-border);
  background-color: var(--tt-surface-hover);
}

.battle-picker {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.battle-picker-item {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  padding: 3px 4px;
  color: var(--tt-text);
  font: inherit;
  text-align: left;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.battle-picker-item:hover {
  border-color: var(--tt-border);
  background-color: var(--tt-surface-hover);
}

.battle-picker-item__name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
