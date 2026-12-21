import type { PlacedStack } from '@/features/tabletop/types/session'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GraphicsContext } from '@/features/tabletop/engine/renderer'
import { getStackHeight } from '@/features/tabletop/model/lighting'
import { makeChip, makeSession, makeStack } from './fixtures'

vi.mock('@/services/db/mediaDb', () => ({ mediaDbService: {} }))

afterEach(() => {
  vi.unstubAllGlobals()
})

function makeHarness() {
  const raw = Object.create(GraphicsContext.prototype) as unknown as {
    stackHeightCache: WeakMap<object, { length: number, height: number }>
    getStackHeightCached: (stack: PlacedStack) => number
  }
  raw.stackHeightCache = new WeakMap()
  return raw
}

describe('stack height cache', () => {
  it('reuses height by items-array identity and recomputes for a new array', () => {
    const raw = makeHarness()
    const items = [
      {
        name: 'a',
        entityType: 'card' as const,
        config: { aspectW: 1, aspectH: 1, scale: 1 } as never,
        flippable: true,
        canTakeToHand: true,
        gmOnly: false,
        teamId: null,
      },
      {
        name: 'b',
        entityType: 'card' as const,
        config: { aspectW: 1, aspectH: 1, scale: 1 } as never,
        flippable: true,
        canTakeToHand: true,
        gmOnly: false,
        teamId: null,
      },
    ]
    const stack = makeStack('deck', { items })
    const expected = getStackHeight(items)

    expect(raw.getStackHeightCached(stack)).toBe(expected)
    raw.stackHeightCache.set(items, { length: items.length, height: 999 })
    expect(raw.getStackHeightCached(stack)).toBe(999)

    stack.items = [...items]
    expect(raw.getStackHeightCached(stack)).toBe(expected)
  })

  it('recomputes when the same array changes length', () => {
    const raw = makeHarness()
    const items = [
      {
        name: 'a',
        entityType: 'card' as const,
        config: { aspectW: 1, aspectH: 1, scale: 1 } as never,
        flippable: true,
        canTakeToHand: true,
        gmOnly: false,
        teamId: null,
      },
    ]
    const stack = makeStack('deck', { items })
    raw.getStackHeightCached(stack)
    items.push({ ...items[0]!, name: 'b' })
    expect(raw.getStackHeightCached(stack)).toBe(getStackHeight(items))
  })
})

describe('sorted scene cache', () => {
  it('reuses sorted lists until revision or source arrays change', () => {
    const session = makeSession()
    session.chips.push(makeChip('b', { zIndex: 2 }), makeChip('a', { zIndex: 1 }))
    const raw = Object.create(GraphicsContext.prototype) as unknown as {
      sortedSceneCache: unknown
      getSortedSceneEntities: (value: typeof session) => { chips: typeof session.chips }
    }
    raw.sortedSceneCache = null

    const first = raw.getSortedSceneEntities(session)
    expect(first.chips.map(chip => chip.instanceId)).toEqual(['a', 'b'])
    expect(raw.getSortedSceneEntities(session)).toBe(first)

    session.revision += 1
    session.chips.push(makeChip('c', { zIndex: 0 }))
    const second = raw.getSortedSceneEntities(session)
    expect(second).not.toBe(first)
    expect(second.chips.map(chip => chip.instanceId)).toEqual(['c', 'a', 'b'])

    session.chips = [...session.chips].reverse()
    const third = raw.getSortedSceneEntities(session)
    expect(third).not.toBe(second)
    expect(third.chips.map(chip => chip.instanceId)).toEqual(['c', 'a', 'b'])
  })
})

describe('chip bake queue', () => {
  it('runs at most four chip bakes at once and pumps the rest later', async () => {
    const frames: Array<() => void> = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(() => callback(0))
      return frames.length
    })
    const raw = Object.create(GraphicsContext.prototype) as unknown as {
      disposed: boolean
      failedBakeKeys: Set<string>
      bakedChips: Map<string, unknown>
      bakingKeys: Set<string>
      chipBakeQueue: unknown[]
      activeChipBakes: number
      chipBakePumpScheduled: boolean
      getOrBakeChipTexture: (key: string, svg: string, mask?: string | null) => unknown
      bakeChipTexture: (task: unknown) => Promise<void>
    }
    Object.assign(raw, {
      disposed: false,
      failedBakeKeys: new Set(),
      bakedChips: new Map(),
      bakingKeys: new Set(),
      chipBakeQueue: [],
      activeChipBakes: 0,
      chipBakePumpScheduled: false,
    })
    const resolvers: Array<() => void> = []
    raw.bakeChipTexture = vi.fn(() => new Promise<void>(resolve => resolvers.push(resolve)))

    for (let i = 0; i < 6; i++)
      raw.getOrBakeChipTexture(`key-${i}`, 'svg')
    expect(frames).toHaveLength(1)
    expect(raw.bakeChipTexture).not.toHaveBeenCalled()

    frames.shift()!()
    expect(raw.bakeChipTexture).toHaveBeenCalledTimes(4)
    expect(raw.activeChipBakes).toBe(4)
    expect(raw.chipBakeQueue).toHaveLength(2)
    expect(frames).toHaveLength(1)

    resolvers.shift()!()
    await Promise.resolve()
    await Promise.resolve()
    expect(raw.activeChipBakes).toBe(3)
    frames.shift()!()
    expect(raw.bakeChipTexture).toHaveBeenCalledTimes(5)
    expect(raw.chipBakeQueue).toHaveLength(1)
  })
})
