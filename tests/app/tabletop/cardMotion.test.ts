import { describe, expect, it } from 'vitest'
import { getCardThrowRotation } from '@/features/tabletop/model/cardMotion'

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
})
