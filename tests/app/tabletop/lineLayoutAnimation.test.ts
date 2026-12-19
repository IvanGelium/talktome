import { describe, expect, it, vi } from 'vitest'
import { TabletopAnimationDirector } from '@/features/tabletop/engine/animationDirector'
import { makeChip, makeSession } from './fixtures'

vi.mock('@/features/tabletop/audio/tabletopSounds', () => ({
  playTabletopEntityLandingSound: vi.fn(),
  playTabletopTakeToHandSound: vi.fn(),
}))

describe('line layout animation', () => {
  it('converges cards into a 0.1-spaced strip, then spreads them in order', () => {
    const director = new TabletopAnimationDirector()
    const session = makeSession()
    session.chips.push(
      makeChip('a', {
        worldPos: { x: -5, y: -5 },
      }),
      makeChip('b', {
        worldPos: { x: -5, y: -5 },
        zIndex: 1,
      }),
    )
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000)

    const applied = director.enqueueCommand({
      type: 'move_entities',
      updates: [
        {
          id: 'a',
          kind: 'chip',
          x: 0,
          y: 0,
          rotation: 0,
        },
        {
          id: 'b',
          kind: 'chip',
          x: 1,
          y: 0,
          rotation: 0,
        },
      ],
      lineOrder: ['a', 'b'],
    }, session)
    expect(applied).toBe(true)

    const frameAtConvergence = director.getFrame(1200)
    expect(frameAtConvergence.transforms.get('a')).toMatchObject({ x: 0, y: 0 })
    expect(frameAtConvergence.transforms.get('b')).toMatchObject({ x: 0.1, y: 0 })

    const frameDuringSpread = director.getFrame(1332)
    expect(frameDuringSpread.transforms.get('a')).toMatchObject({ x: 0, y: 0 })
    expect(frameDuringSpread.transforms.get('b')?.x).toBeGreaterThan(0.1)
    expect(frameDuringSpread.transforms.get('b')?.y).toBe(0)

    director.getFrame(1600)
    expect(director.hasActive()).toBe(false)
    now.mockRestore()
  })
})
