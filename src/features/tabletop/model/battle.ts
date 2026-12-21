import type { PlacedChip, TabletopBattle, TabletopSession } from '@/features/tabletop/types/session'
import { getPlayerSlot } from '@/features/tabletop/model/playerSlots'

export const BATTLE_DEFAULT_ROUND_SECONDS = 6
export const BATTLE_MIN_ROUND_SECONDS = 1
export const BATTLE_MAX_ROUND_SECONDS = 3600
export const BATTLE_MAX_COMBATANTS = 64

export function createBattle(combatantChipIds: string[], roundSeconds = BATTLE_DEFAULT_ROUND_SECONDS): TabletopBattle {
  return {
    combatantChipIds: [
      ...new Set(combatantChipIds),
    ],
    currentIndex: 0,
    roundSeconds,
    completedRounds: 0,
    elapsedSeconds: 0,
  }
}

export function getBattleCurrentChip(session: TabletopSession, battle: TabletopBattle): PlacedChip | null {
  const id = battle.combatantChipIds[battle.currentIndex]
  return id
    ? session.chips.find(chip => chip.instanceId === id) ?? null
    : null
}

export function getBattleTurnNumber(battle: TabletopBattle): number {
  if (battle.combatantChipIds.length === 0)
    return 0
  return battle.completedRounds * battle.combatantChipIds.length + battle.currentIndex + 1
}

export function advanceBattleTurn(battle: TabletopBattle): TabletopBattle {
  if (battle.combatantChipIds.length === 0)
    return battle
  if (battle.currentIndex + 1 < battle.combatantChipIds.length)
    return { ...battle, currentIndex: battle.currentIndex + 1 }
  return {
    ...battle,
    currentIndex: 0,
    completedRounds: battle.completedRounds + 1,
    elapsedSeconds: battle.elapsedSeconds + battle.roundSeconds,
  }
}

export function canAdvanceBattleTurn(session: TabletopSession, peerId: string, battle: TabletopBattle): boolean {
  if (session.hostPeerId === peerId)
    return true
  const current = getBattleCurrentChip(session, battle)
  if (!current?.isHeroChip)
    return false
  const slot = getPlayerSlot(session, peerId)
  return Boolean(slot && current.heroPlayerSlotId === slot.slotId)
}

export function setBattleCombatants(battle: TabletopBattle, chipIds: string[]): TabletopBattle {
  const currentId = battle.combatantChipIds[battle.currentIndex]
  const combatantChipIds = [
    ...new Set(chipIds),
  ]
  const nextIndex = currentId
    ? combatantChipIds.indexOf(currentId)
    : -1
  return {
    ...battle,
    combatantChipIds,
    currentIndex: nextIndex >= 0
      ? nextIndex
      : 0,
  }
}

export function formatBattleTime(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  if (hours > 0)
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

export function getBattleAddableChipIds(
  session: TabletopSession,
  battle: TabletopBattle,
  selectedIds: string[],
): string[] {
  const selected = new Set(selectedIds)
  const combatants = new Set(battle.combatantChipIds)
  return session.chips
    .filter(chip => selected.has(chip.instanceId) && !combatants.has(chip.instanceId))
    .map(chip => chip.instanceId)
}
