import { describe, expect, it } from 'vitest'
import { clipperBoolean, clipperInflate, clipperSimplify } from '@/features/tabletop/geometry/clipper'
import { cleanDungeonWalls } from '@/features/tabletop/model/dungeon'

function rect(x: number, y: number, w: number, h: number) {
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ]
}

describe('clipper2 wasm geometry', () => {
  it('cuts a hole out of a square (difference + PolyTree64)', async () => {
    const result = await clipperBoolean('difference', [
      rect(0, 0, 10, 10),
    ], [
      rect(4, 4, 2, 2),
    ])
    expect(result).toHaveLength(1)
    expect(result[0]!.outer).toHaveLength(4)
    expect(result[0]!.holes).toHaveLength(1)
    expect(result[0]!.holes[0]).toHaveLength(4)
  })

  it('unions overlapping rectangles into one polygon', async () => {
    const result = await clipperBoolean('union', [
      rect(0, 0, 5, 5),
    ], [
      rect(3, 0, 5, 5),
    ])
    expect(result).toHaveLength(1)
    expect(result[0]!.outer.length).toBeGreaterThanOrEqual(4)
  })

  it('intersects two polygons', async () => {
    const result = await clipperBoolean('intersection', [
      rect(0, 0, 5, 5),
    ], [
      rect(3, 0, 5, 5),
    ])
    expect(result).toHaveLength(1)
    const xs = result[0]!.outer.map(p => p.x)
    const ys = result[0]!.outer.map(p => p.y)
    expect(Math.min(...xs)).toBe(3)
    expect(Math.max(...xs)).toBe(5)
    expect(Math.max(...ys)).toBe(5)
  })

  it('inflates and simplifies paths', async () => {
    const grown = await clipperInflate([
      rect(0, 0, 10, 10),
    ], 2, 'round')
    expect(grown).toHaveLength(1)
    const xs = grown[0]!.outer.map(p => p.x)
    expect(Math.min(...xs)).toBeLessThan(0)
    expect(Math.max(...xs)).toBeGreaterThanOrEqual(12)
    const shrunk = await clipperInflate(grown, -2, 'round')
    const simplified = await clipperSimplify(shrunk, 0.01)
    expect(simplified).toHaveLength(1)
    expect(simplified[0]!.outer.length).toBeLessThan(40)
  })

  it('morphological opening removes tiny wall islands', async () => {
    const walls = await clipperBoolean('union', [
      rect(0, 0, 20, 20),
      rect(30, 5, 1.5, 1.5),
    ])
    expect(walls).toHaveLength(2)
    const cleaned = await cleanDungeonWalls(walls, 1)
    expect(cleaned).toHaveLength(1)
  })
})
