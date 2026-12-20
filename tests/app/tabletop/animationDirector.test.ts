import { describe, expect, it, vi } from 'vitest'
import { playTabletopEntityLandingSound, playTabletopFrameFlipSound, playTabletopTakeToHandSound } from '@/features/tabletop/audio/tabletopSounds'
import { TabletopAnimationDirector } from '@/features/tabletop/engine/animationDirector'
import { makeChip, makeSession, makeStack } from './fixtures'

vi.mock('@/features/tabletop/audio/tabletopSounds', () => ({
  playTabletopEntityLandingSound: vi.fn(),
  playTabletopFrameFlipSound: vi.fn(),
  playTabletopTakeToHandSound: vi.fn(),
}))

function addFrame(session: ReturnType<typeof makeSession>, id: string, size: { x: number, y: number }) {
  session.frames.push({
    instanceId: id,
    entityType: 'frame',
    name: 'Frame',
    worldPos: { x: 4, y: 5 },
    size,
    rotation: 0,
    zIndex: 0,
    color: '#f2ead8',
    front: {
      contentType: 'text',
      text: '',
      textStyle: {
        fontFamily: 'system-ui',
        fontSize: 20,
        color: '#111111',
        align: 'left',
      },
    },
    back: {
      contentType: 'empty',
      text: '',
      textStyle: {
        fontFamily: 'system-ui',
        fontSize: 20,
        color: '#111111',
        align: 'left',
      },
    },
    isFlipped: false,
    playersCanControl: false,
    playersCanEdit: false,
  })
}

describe('stack movement animation', () => {
  it('keeps delayed multi-chip moves at their start position until their animation begins', () => {
    const director = new TabletopAnimationDirector()
    const session = makeSession()
    session.chips.push(
      makeChip('a', {
        worldPos: { x: 0, y: 0 },
      }),
      makeChip('b', {
        worldPos: { x: 0, y: 0 },
      }),
    )
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
    expect(director.enqueueCommand({
      type: 'move_entities',
      updates: [
        { id: 'a', kind: 'chip', x: 10, y: 0 },
        { id: 'b', kind: 'chip', x: 10, y: 0 },
      ],
    }, session)).toBe(true)

    // Обе фишки имеют задержку старта (62–63 мс), но не должны мигнуть в (10, 0).
    const frame = director.getFrame(1000)
    expect(frame.transforms.get('a')).toMatchObject({ x: 0, y: 0 })
    expect(frame.transforms.get('b')).toMatchObject({ x: 0, y: 0 })
    now.mockRestore()
  })

  it('flies a locally taken chip into the local avatar', () => {
    const director = new TabletopAnimationDirector()
    const session = makeSession()
    session.chips.push(makeChip('chip-1', {
      worldPos: { x: 2, y: 3 },
    }))
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
    expect(director.enqueueCommand({
      type: 'take_to_hand',
      slotId: 'slot-0',
      chipIds: ['chip-1'],
    }, session, {
      localSlotId: 'slot-0',
      playerTarget: () => ({ x: 25, y: 38 }),
    })).toBe(true)
    expect(director.getFrame(1110).ghosts[0]?.transform).toMatchObject({ x: 7.75, y: 11.75 })
    expect(director.getFrame(1221).ghosts).toHaveLength(0)
    now.mockRestore()
  })

  it('flies a played hand card from the player avatar to the table', () => {
    const director = new TabletopAnimationDirector()
    const session = makeSession()
    const played = makeChip('played-card', {
      worldPos: { x: 10, y: 4 },
    })
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
    expect(director.enqueueCommand({
      type: 'play_from_hand',
      slotId: 'slot-0',
      itemIndex: 0,
      chip: played,
    }, session, {
      playerTarget: () => ({ x: 0, y: 0 }),
    })).toBe(true)
    expect(director.getFrame(1110).transforms.get('played-card')).toMatchObject({ x: 2.5, y: 1 })
    expect(director.getFrame(1221).transforms.has('played-card')).toBe(false)
    now.mockRestore()
  })

  it('starts a move animation from the provided hand origin instead of the chip position', () => {
    const director = new TabletopAnimationDirector()
    const session = makeSession()
    session.chips.push(makeChip('played-card', {
      worldPos: { x: 50, y: 50 },
    }))
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
    expect(director.enqueueCommand({
      type: 'move_entities',
      updates: [
        {
          id: 'played-card',
          kind: 'chip',
          x: 80,
          y: 60,
        },
      ],
      animationOriginWorld: { x: 5, y: 6 },
    }, session)).toBe(true)
    expect(director.getFrame(1000).transforms.get('played-card')).toMatchObject({ x: 5, y: 6 })
    now.mockRestore()
  })

  it('flies a card drawn from a stack to the player avatar', () => {
    const director = new TabletopAnimationDirector()
    const session = makeSession()
    const item = {
      name: 'Ace',
      entityType: 'card' as const,
      config: { aspectW: 2, aspectH: 3, scale: 1 } as never,
      flippable: true,
      canTakeToHand: true,
      gmOnly: false,
      teamId: null,
    }
    session.stacks.push(makeStack('deck', {
      worldPos: { x: 2, y: 3 },
      items: [item],
    }))
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
    expect(director.enqueueCommand({
      type: 'update_stack_items',
      stackId: 'deck',
      items: [],
      spawnedHandItems: [
        {
          slotId: 'slot-0',
          item: {
            id: 'hand-card',
            name: 'Ace',
            entityType: 'card',
            config: { aspectW: 2, aspectH: 3, scale: 1 } as never,
            flippable: true,
            canTakeToHand: true,
            gmOnly: false,
            teamId: null,
          },
        },
      ],
    }, session, {
      playerTarget: () => ({ x: 22, y: 33 }),
    })).toBe(true)
    expect(director.getFrame(1110).ghosts[0]?.transform).toMatchObject({ x: 7, y: 10.5 })
    now.mockRestore()
  })

  it('moves a card stack with chip easing, duration and landing sound', () => {
    const director = new TabletopAnimationDirector()
    const session = makeSession()
    session.stacks.push(makeStack('deck', {
      entityType: 'card',
      worldPos: { x: 3, y: 4 },
    }))
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000)

    const applied = director.enqueueCommand({
      type: 'move_entities',
      updates: [
        {
          id: 'deck',
          kind: 'stack',
          x: 8,
          y: 4,
        },
      ],
    }, session)
    expect(applied).toBe(true)

    // Половина chip-анимации (160 мс): ease-in-out даёт ровно половину пути.
    expect(director.getFrame(1080).transforms.get('deck')).toMatchObject({ x: 5.5 })
    expect(playTabletopEntityLandingSound).toHaveBeenCalledWith('chip', expect.any(Number))

    // Через 160 мс chip-анимация уже закончилась (у card-броска было бы 190 мс).
    expect(director.getFrame(1165).transforms.has('deck')).toBe(false)
    now.mockRestore()
  })

  it('flies a stolen hand item from the victim avatar to the thief avatar', () => {
    const director = new TabletopAnimationDirector()
    const session = makeSession()
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
    const item = {
      id: 'stolen-card',
      name: 'Ace',
      entityType: 'card' as const,
      config: { aspectW: 2, aspectH: 3, scale: 1 } as never,
      flippable: true,
      canTakeToHand: true,
      gmOnly: false,
      teamId: null,
    }
    const applied = director.enqueueCommand({
      type: 'steal_from_hand',
      fromSlotId: 'victim',
      toSlotId: 'thief',
      item,
    }, session, {
      playerTarget: slotId => slotId === 'victim'
        ? { x: 0, y: 0 }
        : { x: 10, y: 4 },
    })
    expect(applied).toBe(true)
    expect(director.getFrame(1110).ghosts[0]?.transform).toMatchObject({ x: 2.5, y: 1 })
    expect(playTabletopTakeToHandSound).toHaveBeenCalled()
    expect(director.getFrame(1221).ghosts).toHaveLength(0)
    now.mockRestore()
  })

  it('flips a frame around its long axis with a paper rustle', () => {
    const director = new TabletopAnimationDirector()
    const session = makeSession()
    addFrame(session, 'portrait-frame', { x: 8, y: 11 })
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000)

    expect(director.enqueueCommand({
      type: 'update_frame',
      id: 'portrait-frame',
      patch: { isFlipped: true },
    }, session)).toBe(true)
    const portrait = director.getFrame(1080).transforms.get('portrait-frame')
    expect(portrait?.scaleX).toBeLessThan(1)
    expect(portrait?.scaleY).toBeUndefined()
    expect(playTabletopFrameFlipSound).toHaveBeenCalledWith(expect.any(Number))

    addFrame(session, 'landscape-frame', { x: 11, y: 8 })
    expect(director.enqueueCommand({
      type: 'update_frame',
      id: 'landscape-frame',
      patch: { isFlipped: true },
    }, session)).toBe(true)
    const landscape = director.getFrame(1080).transforms.get('landscape-frame')
    expect(landscape?.scaleY).toBeLessThan(1)
    expect(landscape?.scaleX).toBeUndefined()
    now.mockRestore()
  })

  it('does not play shuffle animation for a draw-to-hand stack update', () => {
    const director = new TabletopAnimationDirector()
    const session = makeSession()
    session.stacks.push(makeStack('deck', { entityType: 'card' }))
    const applied = director.enqueueCommand({
      type: 'update_stack_items',
      stackId: 'deck',
      items: [
        {
          name: 'a',
          entityType: 'card',
          config: { aspectW: 1, aspectH: 1, scale: 1 } as never,
          flippable: true,
          canTakeToHand: true,
          gmOnly: false,
          teamId: null,
        },
        {
          name: 'b',
          entityType: 'card',
          config: { aspectW: 1, aspectH: 1, scale: 1 } as never,
          flippable: true,
          canTakeToHand: true,
          gmOnly: false,
          teamId: null,
        },
      ],
      spawnedHandItems: [
        {
          slotId: 'host',
          item: {
            id: 'hand-item',
            name: 'c',
            entityType: 'card',
            config: { aspectW: 1, aspectH: 1, scale: 1 } as never,
            flippable: true,
            canTakeToHand: true,
            gmOnly: false,
            teamId: null,
          },
        },
      ],
    }, session)
    expect(applied).toBe(false)
    expect(director.hasActive()).toBe(false)
  })
})
