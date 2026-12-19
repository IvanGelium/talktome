import { describe, expect, it, vi } from 'vitest'
import { playTabletopEntityLandingSound } from '@/features/tabletop/audio/tabletopSounds'
import { TabletopAnimationDirector } from '@/features/tabletop/engine/animationDirector'
import { makeSession, makeStack } from './fixtures'

vi.mock('@/features/tabletop/audio/tabletopSounds', () => ({
  playTabletopEntityLandingSound: vi.fn(),
  playTabletopTakeToHandSound: vi.fn(),
}))

describe('stack movement animation', () => {
  it('moves a card stack with chip easing, duration and landing sound', () => {
    const director = new TabletopAnimationDirector()
    const session = makeSession()
    session.stacks.push(makeStack('deck', {
      entityType: 'card',
      worldPos: { x: 3, y: 4 },
    }))
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000)

    const applied = director.enqueueCommand({
      type: 'move_entities',
      updates: [
        {
          id: 'deck',
          kind: 'stack',
          x: 8,
          y: 4,
        },
      ],
    }, session)
    expect(applied).toBe(true)

    // Половина chip-анимации (160 мс): ease-in-out даёт ровно половину пути.
    expect(director.getFrame(1080).transforms.get('deck')).toMatchObject({ x: 5.5 })
    expect(playTabletopEntityLandingSound).toHaveBeenCalledWith('chip', expect.any(Number))

    // Через 160 мс chip-анимация уже закончилась (у card-броска было бы 190 мс).
    expect(director.getFrame(1165).transforms.has('deck')).toBe(false)
    now.mockRestore()
  })
})
