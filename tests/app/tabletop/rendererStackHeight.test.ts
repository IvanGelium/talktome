import type { PlacedStack } from '@/features/tabletop/types/session'
import { describe, expect, it, vi } from 'vitest'
import { GraphicsContext } from '@/features/tabletop/engine/renderer'
import { getStackHeight } from '@/features/tabletop/model/lighting'
import { makeStack } from './fixtures'

vi.mock('@/services/db/mediaDb', () => ({ mediaDbService: {} }))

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
