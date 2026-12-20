import type { ChipStackItem } from '@/features/tabletop/types/session'
import { describe, expect, it } from 'vitest'
import { applyCommandToSession } from '@/features/tabletop/engine/commands'
import {
  createDrawnChips,
  planDrawFromStack,
  planGroupSelectedIntoStack,
  planGroupSelectedIntoStacks,
  planMergeSelectedIntoStack,
  planMergeSelectedWithChip,
  planSplitStack,
} from '@/features/tabletop/model/stackActions'
import { makeChip, makeSession, makeStack } from './fixtures'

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

describe('stack action planners', () => {
  it('plans grouping selected chips into a stack at their average position', () => {
    const session = makeSession()
    session.chips.push(
      makeChip('a', {
        kind: 'coin',
        worldPos: { x: 0, y: 0 },
      }),
      makeChip('b', {
        kind: 'coin',
        worldPos: { x: 2, y: 4 },
      }),
    )

    const command = planGroupSelectedIntoStack(session, ['a', 'b'])

    if (!command || command.type !== 'group_into_stack')
      throw new Error('Expected a group command')
    expect(command.removedChipIds).toEqual(['a', 'b'])
    expect(command.stack.worldPos).toEqual({ x: 1, y: 2 })
    expect(command.stack.kind).toBe('coin')
    expect(command.stack.items).toHaveLength(2)
  })

  it('groups every kind it can: merges chip+stack of same kind and lays results by width', () => {
    const session = makeSession()
    session.chips.push(
      makeChip('coin-a', {
        kind: 'coin',
        worldPos: { x: 0, y: 1 },
        config: { aspectW: 1, aspectH: 1, scale: 1 } as never,
      }),
      makeChip('coin-b', {
        kind: 'coin',
        worldPos: { x: 2, y: 1 },
        config: { aspectW: 1, aspectH: 1, scale: 1 } as never,
      }),
      makeChip('token-a', {
        kind: 'token',
        worldPos: { x: 4, y: 1 },
        config: { aspectW: 2, aspectH: 1, scale: 1 } as never,
      }),
      makeChip('token-b', {
        kind: 'token',
        worldPos: { x: 6, y: 1 },
        config: { aspectW: 2, aspectH: 1, scale: 1 } as never,
      }),
      makeChip('lone', {
        kind: 'rune',
        worldPos: { x: 20, y: 20 },
      }),
    )
    session.stacks.push(makeStack('deck', {
      kind: 'coin',
      worldPos: { x: 1, y: 1 },
      items: [
        {
          name: 'deck-card',
          entityType: 'card',
          config: { aspectW: 1, aspectH: 1, scale: 1 } as ChipStackItem['config'],
          flippable: true,
          canTakeToHand: true,
          gmOnly: false,
          teamId: null,
        },
      ],
    }))

    const commands = planGroupSelectedIntoStacks(session, [
      'coin-a',
      'token-a',
      'coin-b',
      'lone',
      'deck',
      'token-b',
    ])

    expect(commands).toHaveLength(2)
    expect(commands.map(command => command.type === 'group_into_stack'
      ? command.stack.kind
      : null)).toEqual(['coin', 'token'])
    const coin = commands[0]!
    const token = commands[1]!
    if (coin.type !== 'group_into_stack' || token.type !== 'group_into_stack')
      throw new Error('Expected group commands')
    expect(coin.removedChipIds).toEqual(['coin-a', 'coin-b'])
    expect(coin.removedStackIds).toEqual(['deck'])
    expect(coin.stack.items.map(item => item.name)).toEqual(['coin-a', 'coin-b', 'deck-card'])
    expect(token.removedChipIds).toEqual(['token-a', 'token-b'])
    expect(coin.stack.items.some(item => item.name === 'lone')).toBe(false)

    const coinWidth = coin.stack.aspectW * coin.stack.scale
    const tokenWidth = token.stack.aspectW * token.stack.scale
    expect(coin.stack.worldPos.y).toBe(1)
    expect(token.stack.worldPos.y).toBe(1)
    expect(token.stack.worldPos.x - coin.stack.worldPos.x).toBeCloseTo((coinWidth + tokenWidth) / 2)
  })

  it('keeps pack provenance when a stack is drawn out and regrouped, so pack removal cleans it', () => {
    const session = makeSession()
    session.stacks.push(makeStack('deck', {
      packInstanceId: 'pack-a',
      kind: 'card',
      items: [
        makeItem('a'),
        makeItem('b'),
      ],
    }))
    const draw = planDrawFromStack(session, 'deck', 2, 'top')
    if (!draw || draw.command.type !== 'ungroup_stack')
      throw new Error('Expected an ungroup_stack command')
    applyCommandToSession(session, draw.command)
    expect(session.stacks).toHaveLength(0)
    expect(session.chips).toHaveLength(2)
    expect(session.chips.every(chip => chip.packInstanceId === 'pack-a')).toBe(true)

    const commands = planGroupSelectedIntoStacks(session, session.chips.map(chip => chip.instanceId))
    expect(commands).toHaveLength(1)
    const group = commands[0]!
    if (group.type !== 'group_into_stack')
      throw new Error('Expected a group_into_stack command')
    expect(group.stack.packInstanceId).toBe('pack-a')
    expect(group.stack.items.map(item => item.packInstanceId)).toEqual(['pack-a', 'pack-a'])
    applyCommandToSession(session, group)

    applyCommandToSession(session, { type: 'remove_pack_instance', packInstanceId: 'pack-a' })
    expect(session.stacks).toHaveLength(0)
    expect(session.chips).toHaveLength(0)
  })

  it('removes only the matching pack items from a mixed stack and updates its pack id', () => {
    const session = makeSession()
    session.stacks.push(makeStack('mixed', {
      packInstanceId: 'pack-a',
      kind: 'card',
      items: [
        {
          ...makeItem('from-a'),
          packInstanceId: 'pack-a',
        },
        {
          ...makeItem('from-b'),
          packInstanceId: 'pack-b',
        },
        {
          ...makeItem('plain'),
          packInstanceId: '',
        },
      ],
    }))

    applyCommandToSession(session, { type: 'remove_pack_instance', packInstanceId: 'pack-a' })
    expect(session.stacks).toHaveLength(1)
    expect(session.stacks[0]!.items.map(item => item.name)).toEqual(['from-b', 'plain'])
    expect(session.stacks[0]!.packInstanceId).toBe('')
  })

  it('plans drawing the top item and keeps the stack when more than one remains', () => {
    const session = makeSession()
    session.stacks.push(makeStack('deck', {
      items: [
        makeItem('a'),
        makeItem('b'),
        makeItem('c'),
      ],
    }))

    const plan = planDrawFromStack(session, 'deck', 1, 'top')

    if (!plan || plan.command.type !== 'update_stack_items')
      throw new Error('Expected an update_stack_items command')
    expect(plan.drawnItems.map(item => item.name)).toEqual(['c'])
    expect(plan.command.items.map(item => item.name)).toEqual(['a', 'b'])

    const chips = createDrawnChips(plan.stack, plan.drawnItems, 4)
    expect(chips).toHaveLength(1)
    expect(chips[0]?.zIndex).toBe(5)
  })

  it('plans ungrouping the last remaining item when drawing from a two-item stack', () => {
    const session = makeSession()
    session.stacks.push(makeStack('deck', {
      items: [
        makeItem('a'),
        makeItem('b'),
      ],
    }))

    const plan = planDrawFromStack(session, 'deck', 1, 'top')

    if (!plan || plan.command.type !== 'ungroup_stack')
      throw new Error('Expected an ungroup_stack command')
    expect(plan.drawnItems.map(item => item.name)).toEqual(['b'])
    expect(plan.command.chips.map(chip => chip.name)).toEqual(['a'])
  })

  it('plans merging selected cards on top of a target stack', () => {
    const session = makeSession()
    session.chips.push(makeChip('selected', { kind: 'card' }))
    session.stacks.push(makeStack('target', {
      kind: 'card',
      items: [
        makeItem('existing'),
      ],
    }))

    const command = planMergeSelectedIntoStack(session, ['selected'], 'target', 'top')

    if (!command || command.type !== 'merge_into_stack')
      throw new Error('Expected a merge_into_stack command')
    expect(command.removedChipIds).toEqual(['selected'])
    expect(command.newItems.map(item => item.name)).toEqual(['existing', 'selected'])
  })

  it('plans splitting a stack into the same bottom half and a displaced new stack', () => {
    const session = makeSession()
    session.stacks.push(makeStack('deck', {
      items: [
        makeItem('a'),
        makeItem('b'),
        makeItem('c'),
        makeItem('d'),
      ],
      aspectW: 2,
      scale: 1,
      worldPos: { x: 5, y: 6 },
    }))

    const plan = planSplitStack(session, 'deck')

    if (!plan || plan.command.type !== 'update_stack_items')
      throw new Error('Expected an update_stack_items command')
    expect(plan.command.items.map(item => item.name)).toEqual(['a', 'b'])
    expect(plan.newStack.items.map(item => item.name)).toEqual(['c', 'd'])
    expect(plan.newStack.worldPos).toEqual({ x: 7.5, y: 6 })
  })

  it('plans merging a chip with a selected chip and removes absorbed stacks', () => {
    const session = makeSession()
    const target = makeChip('target', { kind: 'coin' })
    session.chips.push(target, makeChip('selected', { kind: 'coin' }))
    session.stacks.push(makeStack('absorbed', {
      kind: 'coin',
      items: [
        makeItem('from-stack'),
      ],
    }))

    const plan = planMergeSelectedWithChip(session, ['selected', 'absorbed'], target)

    if (!plan || plan.command.type !== 'group_into_stack')
      throw new Error('Expected a group_into_stack command')
    expect(plan.removedStackIds).toEqual(['absorbed'])
    expect(plan.command.stack.items.map(item => item.name)).toEqual([
      'target',
      'selected',
      'from-stack',
    ])
  })
})
