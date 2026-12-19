import { describe, expect, it } from 'vitest'
import { getCardThrowRotation, snapRotationDeg } from '@/features/tabletop/model/cardMotion'

describe('card throw orientation', () => {
  it('turns a portrait card by a quarter turn for a horizontal throw', () => {
    expect(getCardThrowRotation(2, 3, 5, 0)).toBe(270)
  })

  it('keeps a landscape card aligned along its travel direction', () => {
    expect(getCardThrowRotation(3, 2, 5, 0)).toBe(0)
  })

  it('does not rotate square cards or zero-distance moves', () => {
    expect(getCardThrowRotation(2, 2, 5, 0)).toBeNull()
    expect(getCardThrowRotation(2, 3, 0, 0)).toBeNull()
  })

  it('does not turn a card when movement is shorter than the minimum distance', () => {
    expect(getCardThrowRotation(2, 3, 1.9, 0, 2)).toBeNull()
    expect(getCardThrowRotation(2, 3, 0, -1.99, 2)).toBeNull()
    expect(getCardThrowRotation(2, 3, 2, 0, 2)).toBe(270)
  })

  it('snaps arbitrary angles to a 15-degree quantum', () => {
    expect(snapRotationDeg(7)).toBe(0)
    expect(snapRotationDeg(8)).toBe(15)
    expect(snapRotationDeg(-5)).toBe(0)
    expect(snapRotationDeg(359)).toBe(0)
    expect(snapRotationDeg(374)).toBe(15)
  })
})
