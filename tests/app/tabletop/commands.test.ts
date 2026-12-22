import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type { ChipStackItem, HandItem } from '@/features/tabletop/types/session'
import { describe, expect, it } from 'vitest'
import { applyCommandToSession, buildInverseCommand } from '@/features/tabletop/engine/commands'
import { planDrawFromStack, planDrawTopToHand, planMergeSelectedWithChip, planSplitStack } from '@/features/tabletop/model/stackActions'
import { makeChip, makeSession, makeStack } from './fixtures'

describe('tabletop commands', () => {
  it('builds the inverse of a move before applying it', () => {
    const session = makeSession()
    session.chips.push(makeChip('chip-1', {
      worldPos: { x: 2, y: 3 },
      zIndex: 4,
    }))
    const command: TabletopCommand = {
      type: 'move_entities',
      updates: [
        {
          id: 'chip-1',
          kind: 'chip',
          x: 8,
          y: 9,
          zIndex: 7,
        },
      ],
    }

    const inverse = buildInverseCommand(session, command)

    expect(inverse).toEqual({
      type: 'move_entities',
      updates: [
        {
          id: 'chip-1',
          kind: 'chip',
          x: 2,
          y: 3,
          zIndex: 4,
        },
      ],
    })

    applyCommandToSession(session, command)
    expect(session.chips[0]?.worldPos).toEqual({ x: 8, y: 9 })
    expect(session.chips[0]?.zIndex).toBe(7)

    applyCommandToSession(session, inverse!)
    expect(session.chips[0]?.worldPos).toEqual({ x: 2, y: 3 })
    expect(session.chips[0]?.zIndex).toBe(4)
  })

  it('snaps rotations applied through commands to 15-degree steps', () => {
    const session = makeSession()
    session.chips.push(makeChip('chip-1', { rotation: 0 }))
    applyCommandToSession(session, {
      type: 'rotate_entities',
      updates: [
        { id: 'chip-1', kind: 'chip', rotation: 52 },
      ],
    })
    expect(session.chips[0]?.rotation).toBe(45)
    applyCommandToSession(session, {
      type: 'move_entities',
      updates: [
        {
          id: 'chip-1',
          kind: 'chip',
          x: 0,
          y: 0,
          rotation: 38,
        },
      ],
    })
    expect(session.chips[0]?.rotation).toBe(45)
  })

  it('appends a drawing stroke to the session document', () => {
    const session = makeSession()
    const stroke = {
      id: 'stroke-1',
      kind: 'stroke' as const,
      tool: 'eraser' as const,
      seed: 42,
      points: [
        { x: 0.1, y: 0.2, p: 0.5, dt: 0 },
        { x: 0.2, y: 0.3, p: 0.7, dt: 0.016 },
      ],
    }
    applyCommandToSession(session, { type: 'draw_stroke', stroke })
    expect(session.drawing.operations).toEqual([stroke])
    expect(buildInverseCommand(session, { type: 'draw_stroke', stroke })).toBeNull()
  })

  it('does not invent an inverse for unknown entities', () => {
    const session = makeSession()
    const command: TabletopCommand = {
      type: 'move_entities',
      updates: [
        {
          id: 'missing',
          kind: 'chip',
          x: 1,
          y: 2,
        },
      ],
    }

    expect(buildInverseCommand(session, command)).toBeNull()
  })

  it('removes chips taken by another player without exposing their hand to the client', () => {
    const session = makeSession()
    session.chips.push(makeChip('chip-1'), makeChip('chip-2'))

    applyCommandToSession(session, {
      type: 'take_to_hand',
      slotId: 'slot-1',
      chipIds: ['chip-1'],
    }, {
      omitOtherHands: true,
      localSlotId: 'slot-0',
    })

    expect(session.chips.map(chip => chip.instanceId)).toEqual(['chip-2'])
    expect(session.hands['slot-1']).toBeUndefined()
  })

  it('restores a played chip for another player without needing their hand locally', () => {
    const session = makeSession()
    const chip = makeChip('played-chip')

    applyCommandToSession(session, {
      type: 'play_from_hand',
      slotId: 'slot-1',
      itemIndex: 0,
      chip,
    }, {
      omitOtherHands: true,
      localSlotId: 'slot-0',
    })

    expect(session.chips).toEqual([chip])
  })

  it('undoes drawing from a stack without duplicating collected cards', () => {
    const session = makeSession()
    const items: ChipStackItem[] = ['a', 'b', 'c', 'd'].map(name => ({
      name,
      entityType: 'card',
      config: { aspectW: 1, aspectH: 1, scale: 1 } as ChipStackItem['config'],
      flippable: true,
      canTakeToHand: true,
      gmOnly: false,
      teamId: null,
    }))
    session.stacks.push(makeStack('deck', { items }))
    const plan = planDrawFromStack(session, 'deck', 2, 'top')!
    const inverse = buildInverseCommand(session, plan.command)!

    applyCommandToSession(session, plan.command)
    expect(session.stacks[0]?.items).toHaveLength(2)
    expect(session.chips).toHaveLength(2)

    applyCommandToSession(session, inverse)
    expect(session.stacks).toHaveLength(1)
    expect(session.stacks[0]?.items).toHaveLength(4)
    expect(session.chips).toHaveLength(0)

    applyCommandToSession(session, plan.command)
    expect(session.stacks[0]?.items).toHaveLength(2)
    expect(session.chips).toHaveLength(2)
  })

  it('undoes taking the last card from a two-card stack by reassembling both chips', () => {
    const session = makeSession()
    const items: ChipStackItem[] = ['a', 'b'].map(name => ({
      name,
      entityType: 'card',
      config: { aspectW: 1, aspectH: 1, scale: 1 } as ChipStackItem['config'],
      flippable: true,
      canTakeToHand: true,
      gmOnly: false,
      teamId: null,
    }))
    session.stacks.push(makeStack('deck', { items }))
    const plan = planDrawFromStack(session, 'deck', 1, 'top')!
    expect(plan.command.type).toBe('ungroup_stack')
    const inverse = buildInverseCommand(session, plan.command)!

    applyCommandToSession(session, plan.command)
    expect(session.stacks).toHaveLength(0)
    expect(session.chips).toHaveLength(2)

    applyCommandToSession(session, inverse)
    expect(session.stacks).toHaveLength(1)
    expect(session.stacks[0]?.items).toHaveLength(2)
    expect(session.chips).toHaveLength(0)
  })

  it('undoes a stack split and restores its removed source stacks after grouping', () => {
    const session = makeSession()
    const items: ChipStackItem[] = ['a', 'b', 'c', 'd'].map(name => ({
      name,
      entityType: 'card',
      config: { aspectW: 1, aspectH: 1, scale: 1 } as ChipStackItem['config'],
      flippable: true,
      canTakeToHand: true,
      gmOnly: false,
      teamId: null,
    }))
    const source = makeStack('deck', { items })
    session.stacks.push(source)
    const split = planSplitStack(session, 'deck')!
    const splitInverse = buildInverseCommand(session, split.command)!
    applyCommandToSession(session, split.command)
    expect(session.stacks).toHaveLength(2)
    applyCommandToSession(session, splitInverse)
    expect(session.stacks).toHaveLength(1)
    expect(session.stacks[0]?.items).toHaveLength(4)

    const target = makeChip('target', { kind: 'card' })
    session.chips.push(target)
    const merged = planMergeSelectedWithChip(session, ['deck'], target)!
    expect(merged.removedStackIds).toEqual(['deck'])
    const mergedInverse = buildInverseCommand(session, merged.command)!
    applyCommandToSession(session, merged.command)
    expect(session.stacks).toHaveLength(1)
    expect(session.stacks[0]?.instanceId).not.toBe('deck')
    applyCommandToSession(session, mergedInverse)
    expect(session.stacks).toHaveLength(1)
    expect(session.stacks[0]?.instanceId).toBe('deck')
    expect(session.chips).toHaveLength(1)
    expect(session.chips[0]?.instanceId).toBe('target')
    expect(session.stacks[0]?.items).toHaveLength(4)
  })

  it('takes cards into hand face up or face down according to the command flag', () => {
    const session = makeSession()
    session.chips.push(makeChip('chip-1', { flippable: true }), makeChip('chip-2', { flippable: true }))
    const takeFirst: TabletopCommand = {
      type: 'take_to_hand',
      slotId: 'host',
      chipIds: ['chip-1'],
      handItemIds: ['hand-1'],
      isFlipped: true,
    }
    const firstInverse = buildInverseCommand(session, takeFirst)!
    applyCommandToSession(session, takeFirst)
    expect(session.hands.host?.[0]?.id).toBe('hand-1')
    expect(session.hands.host?.[0]?.isFlipped).toBe(true)
    applyCommandToSession(session, firstInverse)
    expect(session.hands.host).toHaveLength(0)
    expect(session.chips.some(chip => chip.instanceId === 'chip-1')).toBe(true)

    applyCommandToSession(session, {
      type: 'take_to_hand',
      slotId: 'host',
      chipIds: ['chip-1'],
      handItemIds: ['hand-1'],
      isFlipped: true,
    })
    applyCommandToSession(session, {
      type: 'take_to_hand',
      slotId: 'host',
      chipIds: ['chip-2'],
      handItemIds: ['hand-2'],
      isFlipped: false,
    })
    expect(session.hands.host?.[1]?.isFlipped).toBe(false)
  })

  it('flips a hovered hand item with F and can undo the flip', () => {
    const session = makeSession()
    const item: HandItem = {
      id: 'hand-item',
      name: 'Ace',
      entityType: 'card',
      config: { aspectW: 1, aspectH: 1, scale: 1 } as HandItem['config'],
      flippable: true,
      canTakeToHand: true,
      gmOnly: false,
      teamId: null,
    }
    session.hands.host = [item]
    const command: TabletopCommand = { type: 'flip_hand_item', slotId: 'host', itemId: 'hand-item' }
    expect(buildInverseCommand(session, command)).toEqual(command)
    applyCommandToSession(session, command)
    expect(session.hands.host?.[0]?.isFlipped).toBe(true)
    applyCommandToSession(session, buildInverseCommand(session, command)!)
    expect(session.hands.host?.[0]?.isFlipped).toBe(false)
  })

  it('steals a hand card on the host and only materializes it for the thief client', () => {
    const item: HandItem = {
      id: 'stolen',
      name: 'Ace',
      entityType: 'card',
      config: { aspectW: 1, aspectH: 1, scale: 1 } as HandItem['config'],
      flippable: true,
      isFlipped: true,
      canTakeToHand: true,
      gmOnly: false,
      teamId: null,
    }
    const command: TabletopCommand = {
      type: 'steal_from_hand',
      fromSlotId: 'target',
      toSlotId: 'thief',
      item,
    }

    const hostSession = makeSession()
    hostSession.hands.target = [
      JSON.parse(JSON.stringify(item)) as HandItem,
    ]
    applyCommandToSession(hostSession, command)
    expect(hostSession.hands.target).toHaveLength(0)
    expect(hostSession.hands.thief).toHaveLength(1)
    expect(hostSession.hands.thief?.[0]?.isFlipped).toBe(true)

    const thiefSession = makeSession()
    applyCommandToSession(thiefSession, command, { omitOtherHands: true, localSlotId: 'thief' })
    expect(thiefSession.hands.thief).toHaveLength(1)
    expect(thiefSession.hands.thief?.[0]?.id).toBe('stolen')
    expect(thiefSession.hands.target).toBeUndefined()

    const targetSession = makeSession()
    targetSession.hands.target = [
      JSON.parse(JSON.stringify(item)) as HandItem,
    ]
    applyCommandToSession(targetSession, command, { omitOtherHands: true, localSlotId: 'target' })
    expect(targetSession.hands.target).toHaveLength(0)
    expect(targetSession.hands.thief).toBeUndefined()
  })

  it('removes mixed entities and restores them with undo, including battle state', () => {
    const session = makeSession()
    session.chips.push(makeChip('chip-1'), makeChip('chip-2'))
    session.stacks.push(makeStack('stack-1'))
    session.fields.push({
      packInstanceId: 'pack',
      instanceId: 'field-1',
      name: 'field',
      fieldAssetKey: 'field-asset',
      patternType: 'cover',
      worldPos: { x: 1, y: 1 },
      size: { x: 4, y: 4 },
      rotation: 0,
      zIndex: 0,
      locked: false,
    })
    session.frames.push({
      instanceId: 'frame-1',
      entityType: 'frame',
      name: 'frame',
      worldPos: { x: 2, y: 2 },
      size: { x: 3, y: 3 },
      rotation: 0,
      zIndex: 0,
      color: '#f2ead8',
      front: {
        contentType: 'empty',
        text: '',
        textStyle: {
          fontFamily: 'sans',
          fontSize: 20,
          color: '#000000',
          align: 'left',
        },
      },
      back: {
        contentType: 'empty',
        text: '',
        textStyle: {
          fontFamily: 'sans',
          fontSize: 20,
          color: '#000000',
          align: 'left',
        },
      },
      isFlipped: false,
      playersCanControl: false,
      playersCanEdit: false,
    })
    session.battle = {
      combatantChipIds: ['chip-1', 'chip-2'],
      currentIndex: 1,
      roundSeconds: 6,
      completedRounds: 2,
      elapsedSeconds: 12,
    }
    const command: TabletopCommand = {
      type: 'remove_entities',
      ids: [
        'chip-1',
        'stack-1',
        'field-1',
        'frame-1',
      ],
    }
    const inverse = buildInverseCommand(session, command)!

    applyCommandToSession(session, command)
    expect(session.chips.map(item => item.instanceId)).toEqual(['chip-2'])
    expect(session.stacks).toHaveLength(0)
    expect(session.fields).toHaveLength(0)
    expect(session.frames).toHaveLength(0)
    expect(session.battle?.combatantChipIds).toEqual(['chip-2'])

    applyCommandToSession(session, inverse)
    expect(session.chips.map(item => item.instanceId).sort()).toEqual(['chip-1', 'chip-2'])
    expect(session.stacks.map(item => item.instanceId)).toEqual(['stack-1'])
    expect(session.fields.map(item => item.instanceId)).toEqual(['field-1'])
    expect(session.frames.map(item => item.instanceId)).toEqual(['frame-1'])
    expect(session.battle).toEqual({
      combatantChipIds: ['chip-1', 'chip-2'],
      currentIndex: 1,
      roundSeconds: 6,
      completedRounds: 2,
      elapsedSeconds: 12,
    })
  })

  it('draws one top card straight into hand and undoes both the hand item and stack change', () => {
    const session = makeSession()
    const items: ChipStackItem[] = ['a', 'b', 'c'].map(name => ({
      name,
      entityType: 'card',
      config: { aspectW: 1, aspectH: 1, scale: 1 } as ChipStackItem['config'],
      flippable: true,
      canTakeToHand: true,
      gmOnly: false,
      teamId: null,
    }))
    session.stacks.push(makeStack('deck', { items }))
    const command = planDrawTopToHand(session, 'deck', 'host')!
    const inverse = buildInverseCommand(session, command)!
    applyCommandToSession(session, command)
    expect(session.stacks[0]?.items.map(item => item.name)).toEqual(['a', 'b'])
    expect(session.hands.host).toHaveLength(1)
    expect(session.hands.host?.[0]?.name).toBe('c')

    applyCommandToSession(session, inverse)
    expect(session.stacks[0]?.items.map(item => item.name)).toEqual(['a', 'b', 'c'])
    expect(session.hands.host).toHaveLength(0)

    applyCommandToSession(session, command)
    expect(session.stacks[0]?.items).toHaveLength(2)
    expect(session.hands.host).toHaveLength(1)
  })
})
