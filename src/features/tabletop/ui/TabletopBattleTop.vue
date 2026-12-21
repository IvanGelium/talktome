<script setup vapor lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { TtApp } from '@/features/tabletop/engine/app'
import { getHeroDisplayName } from '@/features/tabletop/model/heroChips'
import { t } from '@/i18n'
import TabletopChipPortrait from './TabletopChipPortrait.vue'

const WINDOW_SIZE = 9
const HALF_WINDOW = Math.floor(WINDOW_SIZE / 2)
const viewCenter = ref(0)

const session = computed(() => TtApp.state.session)
const battle = computed(() => session.value?.battle ?? null)
const isHost = computed(() => Boolean(session.value && session.value.hostPeerId === TtApp.state.localPeerId))
const hasWindowNav = computed(() => (battle.value?.combatantChipIds.length ?? 0) > WINDOW_SIZE)
const canShiftLeft = computed(() => hasWindowNav.value && viewCenter.value > 0)
const canShiftRight = computed(() => hasWindowNav.value
  && viewCenter.value < (battle.value?.combatantChipIds.length ?? 0) - 1)

const slots = computed(() => {
  const current = battle.value
  const currentSession = session.value
  if (!current || !currentSession)
    return []
  const count = current.combatantChipIds.length
  const currentId = current.combatantChipIds[current.currentIndex]
  return Array.from({ length: WINDOW_SIZE }, (_, slot) => {
    const rawIndex = viewCenter.value - HALF_WINDOW + slot
    const index = count >= WINDOW_SIZE
      ? ((rawIndex % count) + count) % count
      : rawIndex
    const chipId = current.combatantChipIds[index]
    return {
      index,
      chip: chipId
        ? currentSession.chips.find(chip => chip.instanceId === chipId) ?? null
        : null,
      isCurrent: Boolean(chipId) && chipId === currentId,
    }
  })
})

watch(
  () => [
    battle.value?.currentIndex,
    battle.value?.combatantChipIds.join('\u0000'),
  ] as const,
  () => {
    viewCenter.value = battle.value?.currentIndex ?? 0
  },
  { immediate: true },
)

watch(
  () => battle.value?.combatantChipIds.join('\u0000') ?? '',
  () => {
    const id = TtApp.state.battleHoveredChipId
    if (id && !battle.value?.combatantChipIds.includes(id))
      TtApp.state.battleHoveredChipId = null
    const stageId = TtApp.state.battleHoveredStageChipId
    if (stageId && !battle.value?.combatantChipIds.includes(stageId))
      TtApp.state.battleHoveredStageChipId = null
  },
  { immediate: true },
)

function shiftWindow(direction: -1 | 1) {
  const count = battle.value?.combatantChipIds.length ?? 0
  viewCenter.value = Math.min(count - 1, Math.max(0, viewCenter.value + direction))
}

function hoverPortrait(chipId: string) {
  TtApp.state.battleHoveredChipId = chipId
}

function leavePortrait(chipId: string) {
  if (TtApp.state.battleHoveredChipId === chipId)
    TtApp.state.battleHoveredChipId = null
}

async function startBattle() {
  const applied = await TtApp.dispatch({ type: 'battle_start' })
  if (applied)
    TtApp.state.battleDrawerOpen = true
}

onUnmounted(() => {
  TtApp.state.battleHoveredChipId = null
  TtApp.state.battleHoveredStageChipId = null
})
</script>

<template>
  <div class="battle-top" :class="{ 'battle-top--carousel': Boolean(battle) }">
    <button
      v-if="session && !battle && isHost"
      type="button"
      class="battle-start-button"
      @click="startBattle"
    >
      {{ t('tabletop.battle_start') }}
    </button>

    <div v-else-if="battle" class="battle-carousel">
      <button
        v-if="hasWindowNav"
        type="button"
        class="battle-window-nav"
        :disabled="!canShiftLeft"
        :aria-label="t('tabletop.battle_prev_window')"
        @click="shiftWindow(-1)"
      >
        ‹
      </button>

      <div class="battle-portraits" role="list" :aria-label="t('tabletop.battle_turn_order')">
        <div
          v-for="slot in slots"
          :key="slot.chip ? slot.chip.instanceId : `empty-${slot.index}`"
          class="battle-portrait-slot"
          :class="{ 'is-empty': !slot.chip }"
        >
          <div
            v-if="slot.chip"
            class="battle-portrait"
            :class="{
              'is-current': slot.isCurrent,
              'is-hovered': TtApp.state.battleHoveredStageChipId === slot.chip.instanceId,
            }"
            role="listitem"
            :aria-current="slot.isCurrent ? 'true' : undefined"
            :title="getHeroDisplayName(slot.chip)"
            @mouseenter="hoverPortrait(slot.chip.instanceId)"
            @mouseleave="leavePortrait(slot.chip.instanceId)"
          >
            <TabletopChipPortrait :chip="slot.chip" :size="30" />
          </div>
        </div>
      </div>

      <button
        v-if="hasWindowNav"
        type="button"
        class="battle-window-nav"
        :disabled="!canShiftRight"
        :aria-label="t('tabletop.battle_next_window')"
        @click="shiftWindow(1)"
      >
        ›
      </button>
    </div>
  </div>
</template>

<style scoped>
.battle-top {
  position: absolute;
  top: 12px;
  left: 50%;
  z-index: 34;
  display: flex;
  justify-content: center;
  max-width: calc(100% - 24px);
  pointer-events: none;
  transform: translateX(-50%);
}

.battle-top--carousel {
  top: 54px;
}

.battle-start-button {
  pointer-events: auto;
  padding: 5px 12px;
  color: var(--tt-text);
  font: inherit;
  font-size: var(--text-xs);
  font-weight: 600;
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-sm);
  cursor: pointer;
  opacity: 0.82;
  transition:
    opacity 150ms ease,
    border-color 150ms ease;
}

.battle-start-button:hover {
  border-color: var(--tt-accent);
  opacity: 1;
}

.battle-carousel {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  pointer-events: auto;
  background-color: color-mix(in srgb, var(--tt-bg) 84%, transparent);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-sm);
  backdrop-filter: blur(6px);
}

.battle-portraits {
  display: flex;
  align-items: center;
  gap: 3px;
}

.battle-portrait-slot {
  width: 32px;
  height: 32px;
  flex: none;
}

.battle-portrait-slot.is-empty {
  visibility: hidden;
}

.battle-portrait {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  overflow: hidden;
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: 5px;
  opacity: 0.84;
  transition:
    border-color 120ms ease,
    opacity 120ms ease,
    box-shadow 120ms ease;
}

.battle-portrait.is-current {
  border-color: var(--tt-accent);
  box-shadow: 0 0 0 1px var(--tt-accent);
  opacity: 1;
}

.battle-portrait.is-hovered {
  border-color: var(--tt-accent);
  box-shadow: 0 0 0 1px var(--tt-accent);
  opacity: 1;
}

.battle-window-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 32px;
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

.battle-window-nav:hover:not(:disabled) {
  border-color: var(--tt-accent);
  background-color: var(--tt-surface-hover);
}

.battle-window-nav:disabled {
  opacity: 0.3;
  cursor: default;
}
</style>
