import { describe, expect, it } from 'vitest'
import { computeGhostPath, gridLocalToWorld } from '@/features/tabletop/engine/ghostMove'
import { computeRulerArea, getRulerLineTotals, RULER_CONE_ANGLES } from '@/features/tabletop/model/ruler'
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

  it('collects square-grid cells by 5-10-5 steps for a circle radius', () => {
    const grid = makeSession().grid
    const area = computeRulerArea('circle', { x: 0.5, y: 0.5 }, { x: 2.5, y: 0.5 }, grid)

    expect(area.stepCells).toBe(2)
    expect(area.cells).toHaveLength(21)
    expect(area.cells).toContainEqual({ x: 0, y: 0 })
    expect(area.cells).toContainEqual({ x: 2, y: 1 })
    expect(area.cells).not.toContainEqual({ x: 2, y: 2 })
  })

  it('collects hex cells by hex distance for a circle radius', () => {
    const grid = {
      ...makeSession().grid,
      gridType: 'hex' as const,
    }
    const area = computeRulerArea('circle', { x: 0, y: 0 }, { x: 1, y: 0 }, grid)

    expect(area.stepCells).toBe(1)
    expect(area.cells).toHaveLength(7)
    expect(area.cells).toContainEqual({ x: 0, y: 0 })
  })

  it('uses the selected cone angle against the grid-distance radius', () => {
    const grid = makeSession().grid
    const start = { x: 0.5, y: 0.5 }
    const end = { x: 3.5, y: 0.5 }
    const cone90 = computeRulerArea('cone90', start, end, grid)
    const cone60 = computeRulerArea('cone60', start, end, grid)

    expect(cone90.cells).toContainEqual({ x: 2, y: 2 })
    expect(cone60.cells).not.toContainEqual({ x: 2, y: 2 })
    expect(cone90.cells.length).toBeGreaterThan(cone60.cells.length)
  })

  it('keeps cell highlights aligned to a rotated grid', () => {
    const grid = {
      ...makeSession().grid,
      rotation: 90,
    }
    const start = gridLocalToWorld({ x: 0.5, y: 0.5 }, grid)
    const end = gridLocalToWorld({ x: 2.5, y: 0.5 }, grid)
    const area = computeRulerArea('line', start, end, grid)

    expect(area.rotation).toBe(90)
    expect(area.cells).toHaveLength(3)
    expect(area.cells[0]).toEqual({ x: start.x - 0.5, y: start.y - 0.5 })
  })

  it('returns no cells for a zero-radius area', () => {
    const grid = makeSession().grid
    const area = computeRulerArea('circle', { x: 1, y: 1 }, { x: 1, y: 1 }, grid)

    expect(area.cells).toEqual([])
  })

  it('offers cone angles from 30 degrees without the removed 15-degree mode', () => {
    expect(RULER_CONE_ANGLES).toEqual([30, 45, 60, 90, 120])
  })

  it('sums fixed line segments together with the current segment', () => {
    const path = (directCells: number, stepCells: number) => ({
      gridType: 'quad' as const,
      rotation: 0,
      cells: [],
      directCells,
      stepCells,
    })
    const totals = getRulerLineTotals({
      path: path(2.5, 3),
      lineSegments: [
        {
          startWorld: { x: 0, y: 0 },
          endWorld: { x: 4, y: 0 },
          path: path(4, 4),
        },
        {
          startWorld: { x: 4, y: 0 },
          endWorld: { x: 4, y: 5 },
          path: path(5, 5),
        },
      ],
    })
    expect(totals).toEqual({ directCells: 11.5, stepCells: 12 })
  })
})
