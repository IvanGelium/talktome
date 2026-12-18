import { describe, expect, it } from 'vitest'
import { computeGhostPath } from '@/services/apps/tabletop/ghostMove'
import { computeRulerArea } from '@/services/apps/tabletop/model/ruler'
import { makeSession } from './fixtures'

describe('computeRulerArea', () => {
  it('returns the normal ghost path for a line ruler', () => {
    const grid = makeSession().grid
    const start = { x: 0.5, y: 0.5 }
    const end = { x: 2.5, y: 0.5 }

    expect(computeRulerArea('line', start, end, grid)).toEqual(
      computeGhostPath(start, end, grid),
    )
  })

  it('collects square-grid cells inside a cube area', () => {
    const grid = makeSession().grid
    const area = computeRulerArea('cube', { x: 0.2, y: 0.2 }, { x: 1.8, y: 1.8 }, grid)

    expect(area.cells).toHaveLength(4)
    expect(area.cells).toContainEqual({ x: 0, y: 0 })
    expect(area.cells).toContainEqual({ x: 1, y: 1 })
  })

  it('returns no cells for a zero-radius area', () => {
    const grid = makeSession().grid
    const area = computeRulerArea('circle', { x: 1, y: 1 }, { x: 1, y: 1 }, grid)

    expect(area.cells).toEqual([])
  })
})
