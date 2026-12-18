import type { ChipStackItem } from '@/types/apps/tabletop/session'
import { describe, expect, it } from 'vitest'
import {
  createDrawnChips,
  planDrawFromStack,
  planGroupSelectedIntoStack,
  planMergeSelectedIntoStack,
  planMergeSelectedWithChip,
  planSplitStack,
} from '@/services/apps/tabletop/model/stackActions'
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
