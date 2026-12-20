import { describe, expect, it } from 'vitest'
import {
  createPlacedChipFromHand,
  getCarriedChipIds,
  getHandItem,
} from '@/features/tabletop/model/handActions'
import { makeChip, makeSession } from './fixtures'

describe('hand actions', () => {
  it('selects only takeable chips from the current selection', () => {
    const session = makeSession()
    session.chips.push(
      makeChip('fixed', { canTakeToHand: false }),
      makeChip('movable', { canTakeToHand: true }),
    )

    expect(getCarriedChipIds(session, ['fixed', 'movable'])).toEqual(['movable'])
    expect(getCarriedChipIds(session, ['fixed'])).toEqual([])
  })

  it('creates a placed chip from a hand item above the current top z-index', () => {
    const session = makeSession()
    session.chips.push(makeChip('existing', { zIndex: 5 }))
    session.hands.host = [
      {
        id: 'hand-item',
        name: 'Ace',
        entityType: 'card',
        kind: 'card',
        config: { aspectW: 2, aspectH: 3, scale: 1 } as never,
        flippable: true,
        isFlipped: true,
        canTakeToHand: true,
        gmOnly: false,
        teamId: null,
      },
    ]

    const item = getHandItem(session, 'host', 0)
    if (!item)
      throw new Error('Expected a hand item')

    const chip = createPlacedChipFromHand(session, item, { x: 10, y: 20 })

    expect(chip.name).toBe('Ace')
    expect(chip.worldPos).toEqual({ x: 10, y: 20 })
    expect(chip.zIndex).toBe(6)
    expect(chip.isFlipped).toBe(true)
    expect(getHandItem(session, 'host', 2)).toBeNull()
  })

  it('can force a card face down when playing it from hand', () => {
    const session = makeSession()
    const item = {
      id: 'hand-card',
      name: 'Ace',
      entityType: 'card' as const,
      kind: 'card',
      config: { aspectW: 2, aspectH: 3, scale: 1 } as never,
      flippable: true,
      isFlipped: false,
      canTakeToHand: true,
      gmOnly: false,
      teamId: null,
    }
    expect(createPlacedChipFromHand(session, item, { x: 1, y: 2 }, true).isFlipped).toBe(true)
    expect(createPlacedChipFromHand(session, item, { x: 1, y: 2 }, false).isFlipped).toBe(false)
    expect(createPlacedChipFromHand(session, { ...item, flippable: false }, { x: 1, y: 2 }, true).isFlipped).toBe(false)
  })
})
