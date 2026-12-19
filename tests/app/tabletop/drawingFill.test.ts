import { describe, expect, it } from 'vitest'
import { DRAWING_SURFACE_HEIGHT, DRAWING_SURFACE_WIDTH } from '@/features/drawing/model/drawing'
import { renderFill } from '@/features/drawing/model/fill'
import { validateTabletopCommand } from '@/features/tabletop/engine/authority'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'

const W = DRAWING_SURFACE_WIDTH
const H = DRAWING_SURFACE_HEIGHT

function pixel(pixels: Uint8Array, x: number, y: number): number[] {
  const i = (y * W + x) * 4
  return [
    ...pixels.slice(i, i + 4),
  ]
}

describe('drawing fill', () => {
  it('fills only the connected area and blocks at an opaque border', () => {
    const base = new Uint8Array(W * H * 4)
    for (let x = 0; x < W; x++) {
      const i = (20 * W + x) * 4
      base[i] = 255
      base[i + 3] = 255
    }
    const result = renderFill(base, {
      x: 0.5,
      y: 0.1,
      color: '#00ff00',
      opacity: 1,
      tolerance: 0,
    })
    expect(result.rect).not.toBeNull()
    expect(pixel(result.pixels, 10, 25)).toEqual([0, 255, 0, 255])
    expect(pixel(result.pixels, 10, 5)).toEqual([0, 0, 0, 0])
  })

  it('respects a lasso clip mask and supports tolerance', () => {
    const base = new Uint8Array(W * H * 4)
    base[100 * W + 100] = 250
    base[(100 * W + 100) * 4 + 3] = 255
    const clip = [
      { x: 0.05, y: 0.05 },
      { x: 0.15, y: 0.05 },
      { x: 0.15, y: 0.15 },
      { x: 0.05, y: 0.15 },
    ]
    const result = renderFill(base, {
      x: 0.1,
      y: 0.1,
      color: '#ff0000',
      opacity: 1,
      tolerance: 0.09,
      clip,
    })
    expect(result.rect).not.toBeNull()
    expect(pixel(result.pixels, 110, 100)).toEqual([255, 0, 0, 255])
    expect(pixel(result.pixels, 10, 100)).toEqual([0, 0, 0, 0])
  })

  it('validates fill commands', () => {
    const session = createDefaultSession('host')
    const operation = {
      id: 'fill-1',
      kind: 'fill' as const,
      layerId: 'base',
      authorPeerId: 'host',
      x: 0.2,
      y: 0.3,
      color: '#ff0000',
      opacity: 1,
      tolerance: 0.1,
    }
    expect(validateTabletopCommand(session, 'host', { type: 'fill_drawing', operation })).toBeNull()
    expect(validateTabletopCommand(session, 'host', {
      type: 'fill_drawing',
      operation: { ...operation, id: 'fill-2', color: 'bad' },
    })).toContain('цвет')
    expect(validateTabletopCommand(session, 'host', {
      type: 'fill_drawing',
      operation: { ...operation, id: 'fill-3', tolerance: 2 },
    })).toContain('допуск')
  })
})
