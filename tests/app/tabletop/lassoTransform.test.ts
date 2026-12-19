import type { Vec2 } from '@/types/basic'
import { describe, expect, it } from 'vitest'
import { DRAWING_SURFACE_HEIGHT, DRAWING_SURFACE_WIDTH } from '@/features/drawing/model/drawing'
import {
  getLassoCenter,
  getLassoFramePoints,
  inverseTransformLassoPoint,
  transformLassoPoint,
} from '@/features/drawing/model/lasso'
import { renderLassoTransform } from '@/features/drawing/model/lassoRaster'

const W = DRAWING_SURFACE_WIDTH
const H = DRAWING_SURFACE_HEIGHT

function squarePolygon(): Vec2[] {
  return [
    { x: 100 / W, y: 100 / H },
    { x: 130 / W, y: 100 / H },
    { x: 130 / W, y: 130 / H },
    { x: 100 / W, y: 130 / H },
  ]
}

function baseWithBlock(): Uint8Array {
  const base = new Uint8Array(W * H * 4)
  for (let y = 100; y < 130; y++) {
    for (let x = 100; x < 130; x++) {
      const i = (y * W + x) * 4
      base[i] = 255
      base[i + 1] = 20
      base[i + 2] = 30
      base[i + 3] = 255
    }
  }
  return base
}

describe('lasso transform geometry and rasterization', () => {
  it('round-trips points through rotation, scale, and translation', () => {
    const points = squarePolygon()
    const center = getLassoCenter(points)
    const transform = {
      dx: 0.1,
      dy: -0.05,
      rotation: Math.PI / 2,
      scale: 2,
    }
    const point = { x: 0.2, y: 0.3 }
    const moved = transformLassoPoint(point, center, transform)
    const back = inverseTransformLassoPoint(moved, center, transform)
    expect(back.x).toBeCloseTo(point.x, 8)
    expect(back.y).toBeCloseTo(point.y, 8)
    const frame = getLassoFramePoints(points, transform)
    expect(frame).toHaveLength(4)
  })

  it('cuts a selected block and moves it by an integer pixel offset', () => {
    const base = baseWithBlock()
    const result = renderLassoTransform(base, squarePolygon(), {
      dx: 100 / W,
      dy: 0,
      rotation: 0,
      scale: 1,
    })
    expect(result.rect).not.toBeNull()
    const source = (100 * W + 100) * 4
    const target = (100 * W + 200) * 4
    expect(result.pixels[source + 3]).toBe(0)
    expect(result.pixels[target]).toBe(255)
    expect(result.pixels[target + 1]).toBe(20)
    expect(result.pixels[target + 3]).toBe(255)
  })

  it('rotates and uniformly scales selected pixels around the frame center', () => {
    const result = renderLassoTransform(baseWithBlock(), squarePolygon(), {
      dx: 0,
      dy: 0,
      rotation: Math.PI / 4,
      scale: 0.5,
    })
    expect(result.rect).not.toBeNull()
    let count = 0
    for (let i = 3; i < result.pixels.length; i += 4) {
      if (result.pixels[i])
        count++
    }
    expect(count).toBeGreaterThan(0)
    expect(count).toBeLessThan(30 * 30)
  })
})
