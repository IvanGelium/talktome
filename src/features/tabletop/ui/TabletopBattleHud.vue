<script setup vapor lang="ts">
import { computed } from 'vue'
import { TtApp } from '@/features/tabletop/engine/app'
import { formatBattleTime, getBattleCurrentChip, getBattleTurnNumber } from '@/features/tabletop/model/battle'
import { getHeroDisplayName } from '@/features/tabletop/model/heroChips'
import { getPlayerSlot } from '@/features/tabletop/model/playerSlots'
import { t } from '@/i18n'

const session = computed(() => TtApp.state.session)
const battle = computed(() => session.value?.battle ?? null)
const currentChip = computed(() => {
  const currentBattle = battle.value
  return currentBattle && session.value
    ? getBattleCurrentChip(session.value, currentBattle)
    : null
})
const isHost = computed(() => Boolean(session.value && session.value.hostPeerId === TtApp.state.localPeerId))
const localSlotId = computed(() => {
  const currentSession = session.value
  return currentSession
    ? getPlayerSlot(currentSession, TtApp.state.localPeerId)?.slotId ?? null
    : null
})
const isOwnHeroTurn = computed(() => Boolean(
  currentChip.value?.isHeroChip
  && localSlotId.value
  && currentChip.value.heroPlayerSlotId === localSlotId.value,
))
const showMasterNext = computed(() => isHost.value
  && !isOwnHeroTurn.value
  && !(currentChip.value?.isHeroChip && currentChip.value.heroPlayerSlotId))

const turnNumber = computed(() => battle.value
  ? getBattleTurnNumber(battle.value)
  : 0)
const battleTime = computed(() => battle.value
  ? formatBattleTime(battle.value.elapsedSeconds)
  : '0:00')
const roundNumber = computed(() => (battle.value?.completedRounds ?? 0) + 1)

async function nextTurn() {
  await TtApp.dispatch({ type: 'battle_next_turn' })
}

async function endBattle() {
  const applied = await TtApp.dispatch({ type: 'battle_end' })
  if (applied)
    TtApp.state.battleDrawerOpen = false
}

function openBattleSetup() {
  TtApp.state.battleDrawerOpen = true
}
</script>

<template>
  <div v-if="session && battle" class="battle-hud" @pointerdown.stop>
    <div class="battle-hud__heading">
      <span class="battle-hud__eyebrow">{{ t('tabletop.battle_title') }}</span>
      <strong v-if="currentChip" class="battle-hud__current">{{ getHeroDisplayName(currentChip) }}</strong>
      <span v-else class="battle-hud__current">{{ t('tabletop.battle_no_combatants') }}</span>
    </div>

    <div class="battle-hud__stats">
      <span>{{ t('tabletop.battle_turn', { number: turnNumber }) }}</span>
      <span>{{ t('tabletop.battle_round', { number: roundNumber }) }}</span>
      <span class="battle-hud__time">{{ t('tabletop.battle_time', { time: battleTime }) }}</span>
    </div>

    <div class="battle-hud__actions">
      <button
        v-if="isOwnHeroTurn"
        type="button"
        class="battle-hud__button battle-hud__button--primary"
        @click="nextTurn"
      >
        {{ t('tabletop.battle_end_turn') }}
      </button>
      <button
        v-else-if="showMasterNext"
        type="button"
        class="battle-hud__button battle-hud__button--primary"
        @click="nextTurn"
      >
        {{ t('tabletop.battle_next_turn') }}
      </button>

      <template v-if="isHost">
        <button type="button" class="battle-hud__button" @click="openBattleSetup">
          {{ t('tabletop.battle_setup') }}
        </button>
        <button type="button" class="battle-hud__button" @click="endBattle">
          {{ t('tabletop.battle_finish') }}
        </button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.battle-hud {
  position: absolute;
  right: 12px;
  bottom: 12px;
  z-index: 37;
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: max-content;
  max-width: min(320px, calc(100vw - 24px));
  padding: 8px 10px;
  color: var(--tt-text);
  background-color: color-mix(in srgb, var(--tt-bg) 92%, transparent);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-md);
  backdrop-filter: blur(8px);
}

.battle-hud__heading {
  display: flex;
  align-items: baseline;
  gap: 7px;
  min-width: 0;
}

.battle-hud__eyebrow {
  flex: none;
  color: var(--tt-text-secondary);
  font-size: var(--text-xs);
  font-weight: 600;
}

.battle-hud__current {
  overflow: hidden;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.battle-hud__stats {
  display: flex;
  flex-wrap: wrap;
  gap: 3px 9px;
  color: var(--tt-text-secondary);
  font-size: var(--text-xs);
}

.battle-hud__time {
  color: var(--tt-text);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.battle-hud__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.battle-hud__button {
  padding: 3px 8px;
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

.battle-hud__button:hover {
  border-color: var(--tt-accent);
  background-color: var(--tt-surface-hover);
}

.battle-hud__button--primary {
  color: var(--tt-on-accent);
  background-color: var(--tt-accent);
  border-color: var(--tt-accent);
}
</style>
