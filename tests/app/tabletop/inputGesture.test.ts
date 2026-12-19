import { describe, expect, it } from 'vitest'
import { computeLineLayout, resolveStackHoldDirection, updateStackHoldCount } from '@/features/tabletop/engine/gestureMath'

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
  it('maps hold distance and speed to card count, resetting at center', () => {
    const slow = updateStackHoldCount({
      distance: 20,
      speed: 0.1,
      maxCount: 52,
      charge: 0,
    })
    expect(slow.count).toBeGreaterThanOrEqual(1)
    expect(slow.count).toBeLessThanOrEqual(3)
    const medium = updateStackHoldCount({
      distance: 60,
      speed: 0.25,
      maxCount: 52,
      charge: 0,
    })
    expect(medium.count).toBeGreaterThanOrEqual(6)
    expect(medium.count).toBeLessThanOrEqual(10)
    expect(updateStackHoldCount({
      distance: 60,
      speed: 0.8,
      maxCount: 52,
      charge: 0,
    }).count).toBe(52)
    expect(updateStackHoldCount({
      distance: 5,
      speed: 0.1,
      maxCount: 52,
      charge: 999,
    })).toEqual({ charge: 0, count: 1 })
    const stopped = updateStackHoldCount({
      distance: 60,
      speed: 0,
      maxCount: 52,
      charge: medium.charge,
    })
    expect(stopped.count).toBe(medium.count)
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
