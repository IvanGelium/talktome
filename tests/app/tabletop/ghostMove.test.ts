import { describe, expect, it } from 'vitest'
import { computeGhostPath } from '@/features/tabletop/engine/ghostMove'
import { makeSession } from './fixtures'

describe('computeGhostPath', () => {
  it('builds a straight path on a square grid', () => {
    const grid = makeSession().grid
    const path = computeGhostPath({ x: 0.5, y: 0.5 }, { x: 2.5, y: 0.5 }, grid)

    expect(path.gridType).toBe('quad')
    expect(path.directCells).toBe(2)
    expect(path.stepCells).toBe(2)
    expect(path.cells).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
    ])
  })

  it('uses the 5-10-5 diagonal distance on a square grid', () => {
    const grid = makeSession().grid
    const path = computeGhostPath({ x: 0.5, y: 0.5 }, { x: 2.5, y: 2.5 }, grid)

    expect(path.stepCells).toBe(3)
    expect(path.cells).toHaveLength(3)
  })

  it('returns the starting hex for a zero-length path', () => {
    const grid = {
      ...makeSession().grid,
      gridType: 'hex' as const,
    }
    const path = computeGhostPath({ x: 10, y: 10 }, { x: 10, y: 10 }, grid)

    expect(path.gridType).toBe('hex')
    expect(path.stepCells).toBe(0)
    expect(path.cells).toHaveLength(1)
  })
})
