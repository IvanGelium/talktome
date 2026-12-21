import { describe, expect, it } from 'vitest'
import { validateTabletopCommand } from '@/features/tabletop/engine/authority'
import { applyCommandToSession } from '@/features/tabletop/engine/commands'
import { advanceBattleTurn, createBattle, getBattleAddableChipIds, getBattleTurnNumber, setBattleCombatants } from '@/features/tabletop/model/battle'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'
import { makeChip } from './fixtures'

function addGuest(session: ReturnType<typeof createDefaultSession>) {
  const slot = session.playerSlots.find(item => item.peerId === null)
  if (!slot)
    throw new Error('No free guest slot')
  slot.peerId = 'guest'
  return slot
}

describe('battle tracker', () => {
  it('starts with all hero chips sorted by z and advances rounds with in-game time', () => {
    const session = createDefaultSession('host')
    session.chips.push(
      makeChip('hero-a', { isHeroChip: true, zIndex: 2 }),
      makeChip('hero-b', { isHeroChip: true, zIndex: 1 }),
      makeChip('enemy', { zIndex: 0 }),
    )
    applyCommandToSession(session, { type: 'battle_start' })
    expect(session.battle?.combatantChipIds).toEqual(['hero-b', 'hero-a'])
    expect(session.battle?.currentIndex).toBe(0)
    expect(session.battle?.roundSeconds).toBe(6)
    expect(getBattleTurnNumber(session.battle!)).toBe(1)

    applyCommandToSession(session, { type: 'battle_next_turn' })
    expect(session.battle?.currentIndex).toBe(1)
    expect(session.battle?.elapsedSeconds).toBe(0)
    expect(getBattleTurnNumber(session.battle!)).toBe(2)

    applyCommandToSession(session, { type: 'battle_next_turn' })
    expect(session.battle?.currentIndex).toBe(0)
    expect(session.battle?.completedRounds).toBe(1)
    expect(session.battle?.elapsedSeconds).toBe(6)
    expect(getBattleTurnNumber(session.battle!)).toBe(3)

    applyCommandToSession(session, { type: 'battle_set_round_seconds', roundSeconds: 10 })
    applyCommandToSession(session, { type: 'battle_next_turn' })
    applyCommandToSession(session, { type: 'battle_next_turn' })
    expect(session.battle?.completedRounds).toBe(2)
    expect(session.battle?.elapsedSeconds).toBe(16)
  })

  it('lets the current hero owner or the master advance the turn', () => {
    const session = createDefaultSession('host')
    const guestSlot = addGuest(session)
    session.chips.push(
      makeChip('hero', { isHeroChip: true, heroPlayerSlotId: guestSlot.slotId }),
      makeChip('enemy'),
    )
    applyCommandToSession(session, { type: 'battle_start' })
    expect(validateTabletopCommand(session, 'guest', { type: 'battle_next_turn' })).toBeNull()
    expect(validateTabletopCommand(session, 'host', { type: 'battle_next_turn' })).toBeNull()

    applyCommandToSession(session, {
      type: 'battle_set_combatants',
      chipIds: ['enemy'],
    })
    expect(validateTabletopCommand(session, 'guest', { type: 'battle_next_turn' })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', { type: 'battle_next_turn' })).toBeNull()
  })

  it('validates master-only battle commands and reorders while preserving the current turn', () => {
    const session = createDefaultSession('host')
    addGuest(session)
    session.chips.push(
      makeChip('a', { isHeroChip: true }),
      makeChip('b', { isHeroChip: true }),
      makeChip('enemy'),
    )
    expect(validateTabletopCommand(session, 'guest', { type: 'battle_start' })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', { type: 'battle_start', roundSeconds: 0 })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', { type: 'battle_start' })).toBeNull()
    applyCommandToSession(session, { type: 'battle_start' })
    expect(validateTabletopCommand(session, 'host', { type: 'battle_start' })).toBeTruthy()

    expect(validateTabletopCommand(session, 'guest', {
      type: 'battle_set_combatants',
      chipIds: ['a'],
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', {
      type: 'battle_set_combatants',
      chipIds: ['a', 'missing'],
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', {
      type: 'battle_set_combatants',
      chipIds: ['a', 'a'],
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', {
      type: 'battle_set_combatants',
      chipIds: ['enemy', 'a', 'b'],
    })).toBeNull()
    applyCommandToSession(session, {
      type: 'battle_set_combatants',
      chipIds: ['enemy', 'a', 'b'],
    })
    expect(session.battle?.currentIndex).toBe(1)

    expect(validateTabletopCommand(session, 'guest', {
      type: 'battle_set_round_seconds',
      roundSeconds: 10,
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', {
      type: 'battle_set_round_seconds',
      roundSeconds: 0,
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', {
      type: 'battle_set_round_seconds',
      roundSeconds: 10,
    })).toBeNull()
    expect(validateTabletopCommand(session, 'guest', { type: 'battle_end' })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', { type: 'battle_end' })).toBeNull()
    applyCommandToSession(session, { type: 'battle_end' })
    expect(session.battle).toBeNull()
    expect(validateTabletopCommand(session, 'host', { type: 'battle_end' })).toBeTruthy()
  })

  it('offers only selected chips that are not already in the battle for adding', () => {
    const session = createDefaultSession('host')
    session.chips.push(makeChip('hero'), makeChip('enemy'), makeChip('unselected'))
    const battle = createBattle(['hero'])
    expect(getBattleAddableChipIds(session, battle, ['hero', 'enemy'])).toEqual(['enemy'])
    expect(getBattleAddableChipIds(session, battle, ['hero'])).toEqual([])
    expect(getBattleAddableChipIds(session, battle, [])).toEqual([])
  })

  it('advances and reorders pure battle state deterministically', () => {
    const battle = createBattle(['a', 'b'], 8)
    expect(advanceBattleTurn(battle)).toMatchObject({ currentIndex: 1, elapsedSeconds: 0 })
    const afterRound = advanceBattleTurn(advanceBattleTurn(battle))
    expect(afterRound).toMatchObject({ currentIndex: 0, completedRounds: 1, elapsedSeconds: 8 })
    expect(getBattleTurnNumber(afterRound)).toBe(3)
    expect(setBattleCombatants({ ...afterRound, currentIndex: 1 }, ['b', 'a']).currentIndex).toBe(0)
  })
})
