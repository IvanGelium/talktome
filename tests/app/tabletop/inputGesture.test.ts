import type { ChipStackItem } from '@/features/tabletop/types/session'
import { describe, expect, it } from 'vitest'
import { computeLineLayout, getStackSpreadLayoutItems, resolveStackHoldDirection, stackHoldCountByDistance } from '@/features/tabletop/engine/gestureMath'
import { makeStack } from './fixtures'

const items = [
  {
    id: 'a',
    width: 2,
    height: 3,
    zIndex: 0,
  },
  {
    id: 'b',
    width: 2,
    height: 3,
    zIndex: 1,
  },
  {
    id: 'c',
    width: 2,
    height: 3,
    zIndex: 2,
  },
]

describe('gesture math', () => {
  it('uses recommendedHandSize at 40% and full stack at 90% of half the screen height', () => {
    const at = (distance: number) => stackHoldCountByDistance({
      distance,
      height: 400,
      maxCount: 52,
      recommendedHandSize: 6,
    })
    expect(at(20)).toBe(1)
    expect(at(40)).toBe(2)
    expect(at(50)).toBe(3)
    expect(at(60)).toBe(4)
    expect(at(70)).toBe(5)
    expect(at(75)).toBe(6)
    expect(at(80)).toBe(6)
    expect(at(90)).toBe(10)
    expect(at(180)).toBe(52)
    expect(at(250)).toBe(52)
  })

  it('maps pointer direction to four radial hold-window sectors', () => {
    expect(resolveStackHoldDirection({ x: 0, y: 0 }, { x: 5, y: 5 })).toBe('top')
    expect(resolveStackHoldDirection({ x: 0, y: 0 }, { x: 0, y: -40 })).toBe('top')
    expect(resolveStackHoldDirection({ x: 0, y: 0 }, { x: -40, y: -40 })).toBe('bottom')
    expect(resolveStackHoldDirection({ x: 0, y: 0 }, { x: 40, y: -40 })).toBe('random')
    expect(resolveStackHoldDirection({ x: 0, y: 0 }, { x: 0, y: 40 })).toBe('cancel')
    expect(resolveStackHoldDirection({ x: 0, y: 0 }, { x: -40, y: 40 })).toBe('cancel')
    expect(resolveStackHoldDirection({ x: 0, y: 0 }, { x: 40, y: 40 })).toBe('cancel')
  })

  it('lays cards along the line with snapped angle and cap of shortSide + gap', () => {
    const layout = computeLineLayout({
      origin: { x: 0.04, y: 0.04 },
      pointer: { x: 40, y: 0 },
      items,
    })!
    expect(layout.angleDeg).toBe(0)
    expect(layout.step).toBe(2.1)
    expect(layout.placements.map(p => p.x)).toEqual([0, 2.1, 4.2])
    expect(layout.placements.every(p => p.rotation === 0)).toBe(true)
    expect(layout.placements.every(p => p.y === 0)).toBe(true)
  })

  it('short drag gives overlap and 15-degree angle snapping', () => {
    const layout = computeLineLayout({
      origin: { x: 0, y: 0 },
      pointer: { x: 0.8, y: 0.2 },
      items,
    })!
    expect(layout.angleDeg).toBe(15)
    expect(layout.step).toBe(0.4)
    const overlap = computeLineLayout({
      origin: { x: 0, y: 0 },
      pointer: { x: 1, y: 0 },
      items,
    })!
    expect(overlap.step).toBe(0.5)
    expect(overlap.step).toBeLessThan(2)
  })

  it('turns landscape cards so their long sides meet the line', () => {
    const landscape = items.map(item => ({ ...item, width: 3, height: 2 }))
    const layout = computeLineLayout({
      origin: { x: 0, y: 0 },
      pointer: { x: 20, y: 0 },
      items: landscape,
    })!
    expect(layout.step).toBe(2.1)
    expect(layout.placements.every(p => p.rotation === 270)).toBe(true)
  })
})

describe('stack spread layout items', () => {
  it('turns stack items into distinct line items using their own sizes', () => {
    const items: ChipStackItem[] = [
      {
        name: 'a',
        entityType: 'card',
        config: { aspectW: 2, aspectH: 1, scale: 2 } as ChipStackItem['config'],
        flippable: true,
        canTakeToHand: true,
        gmOnly: false,
        teamId: null,
      },
      {
        name: 'b',
        entityType: 'card',
        config: { aspectW: 2, aspectH: 1, scale: 2 } as ChipStackItem['config'],
        flippable: true,
        canTakeToHand: true,
        gmOnly: false,
        teamId: null,
      },
    ]
    const stack = makeStack('deck', { items })
    expect(getStackSpreadLayoutItems(stack)).toEqual([
      {
        id: 'deck:0',
        width: 4,
        height: 2,
        zIndex: 0,
      },
      {
        id: 'deck:1',
        width: 4,
        height: 2,
        zIndex: 1,
      },
    ])
    expect(getStackSpreadLayoutItems(makeStack('one', {
      items: items.slice(0, 1),
    }))).toEqual([])
  })
})
