import { describe, expect, it } from 'vitest'
import {
  hitTestBox,
  hitTestTopEntity,
  isPointInRotatedRect,
} from '@/features/tabletop/engine/hitTest'
import { makeChip, makeSession, makeStack } from './fixtures'

describe('hit testing', () => {
  it('includes the border of an unrotated rectangle', () => {
    expect(isPointInRotatedRect({ x: 2, y: 0 }, { x: 0, y: 0 }, 4, 2, 0)).toBe(true)
    expect(isPointInRotatedRect({ x: 2.01, y: 0 }, { x: 0, y: 0 }, 4, 2, 0)).toBe(false)
  })

  it('accounts for rotation', () => {
    expect(isPointInRotatedRect({ x: 0, y: 1.5 }, { x: 0, y: 0 }, 4, 1, 90)).toBe(true)
    expect(isPointInRotatedRect({ x: 1.5, y: 0 }, { x: 0, y: 0 }, 4, 1, 90)).toBe(false)
  })

  it('returns the topmost chip and respects exclusions', () => {
    const session = makeSession()
    session.chips.push(
      makeChip('bottom', { zIndex: 1 }),
      makeChip('top', { zIndex: 3 }),
    )

    expect(hitTestTopEntity(session, { x: 0, y: 0 })?.id).toBe('top')
    expect(hitTestTopEntity(session, { x: 0, y: 0 }, {
      excludeIds: new Set(['top']),
    })?.id)
      .toBe('bottom')
  })

  it('returns an overlapping stack before a single chip regardless of zIndex', () => {
    const session = makeSession()
    session.chips.push(makeChip('chip', { zIndex: 100 }))
    session.stacks.push(makeStack('stack', { zIndex: 0 }))
    expect(hitTestTopEntity(session, { x: 0, y: 0 })?.id).toBe('stack')
  })

  it('finds entities by their center in a selection box', () => {
    const session = makeSession()
    session.chips.push(
      makeChip('inside', {
        worldPos: { x: 4, y: 4 },
      }),
      makeChip('outside', {
        worldPos: { x: 20, y: 20 },
      }),
    )

    expect(hitTestBox(session, { x: 0, y: 0 }, { x: 10, y: 10 })).toEqual([
      { kind: 'chip', id: 'inside' },
    ])
  })
})
