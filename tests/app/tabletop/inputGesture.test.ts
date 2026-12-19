import { describe, expect, it } from 'vitest'
import { computeLineLayout, resolveStackHoldDirection, stackHoldCount } from '@/features/tabletop/engine/gestureMath'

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
  it('accelerates a stack hold and clamps to the stack size', () => {
    expect(stackHoldCount(0, 20)).toBe(1)
    expect(stackHoldCount(250, 20)).toBe(1)
    const early = stackHoldCount(700, 20)
    const later = stackHoldCount(1400, 20)
    expect(later - early).toBeGreaterThan(early - 1)
    expect(stackHoldCount(10_000, 20)).toBe(20)
    expect(stackHoldCount(10_000, 1)).toBe(1)
  })

  it('maps pointer direction to stack hold modes', () => {
    expect(resolveStackHoldDirection({ x: 0, y: 0 }, { x: 5, y: 5 })).toBe('top')
    expect(resolveStackHoldDirection({ x: 0, y: 0 }, { x: -40, y: -40 })).toBe('bottom')
    expect(resolveStackHoldDirection({ x: 0, y: 0 }, { x: 40, y: -40 })).toBe('random')
    expect(resolveStackHoldDirection({ x: 0, y: 0 }, { x: 0, y: 40 })).toBe('cancel')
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
