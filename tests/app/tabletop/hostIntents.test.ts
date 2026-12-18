import type { ChipStackItem } from '@/features/tabletop/types/session'
import { describe, expect, it } from 'vitest'
import { isHostRandomRequest, resolveHostRandomRequest } from '@/features/tabletop/engine/hostIntents'
import { makeSession, makeStack } from './fixtures'

function makeItem(name: string): ChipStackItem {
  return {
    name,
    entityType: 'card',
    config: { aspectW: 1, aspectH: 1, scale: 1 } as ChipStackItem['config'],
    flippable: true,
    canTakeToHand: true,
    gmOnly: false,
    teamId: null,
  }
}

describe('host random intents', () => {
  it('resolves dice rolls on the host from groups, not a prepared record', () => {
    const session = makeSession()
    const command = resolveHostRandomRequest(session, 'host', {
      type: 'request_dice_roll',
      groups: [
        { count: 5, die: 6 },
      ],
      modifier: 2,
    })

    expect(isHostRandomRequest({
      type: 'request_dice_roll',
      groups: [
        { count: 5, die: 6 },
      ],
      modifier: 2,
    })).toBe(true)
    if (typeof command === 'string' || command.type !== 'dice_roll')
      throw new Error('Expected a resolved dice_roll command')
    expect(command.record.rolls).toHaveLength(5)
    expect(command.record.modifier).toBe(2)
  })

  it('rejects invalid dice groups before generating randomness', () => {
    const session = makeSession()
    const result = resolveHostRandomRequest(session, 'host', {
      type: 'request_dice_roll',
      groups: [
        { count: 0, die: 6 },
      ],
      modifier: 0,
    })
    expect(typeof result).toBe('string')
  })

  it('resolves shuffle and random draw requests into concrete stack commands', () => {
    const session = makeSession()
    session.stacks.push(makeStack('deck', {
      items: [
        makeItem('a'),
        makeItem('b'),
        makeItem('c'),
      ],
    }))

    const shuffle = resolveHostRandomRequest(session, 'host', {
      type: 'request_shuffle_stack',
      stackId: 'deck',
    })
    expect(typeof shuffle === 'string'
      ? ''
      : shuffle.type).toBe('update_stack_items')

    const draw = resolveHostRandomRequest(session, 'host', {
      type: 'request_draw_from_stack',
      stackId: 'deck',
      count: 1,
      from: 'random',
    })
    if (typeof draw === 'string')
      throw new TypeError('Expected a resolved draw command')
    expect(draw.type).toBe('update_stack_items')
  })
})
