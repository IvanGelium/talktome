import { describe, expect, it } from 'vitest'
import { applyPressureSensitivity, DEFAULT_DRAWING_BRUSH } from '@/features/drawing/model/drawing'

describe('pen pressure sensitivity', () => {
  it('uses raw pressure at 100% and ignores it at 0%', () => {
    expect(DEFAULT_DRAWING_BRUSH.pressure).toBe(1)
    expect(applyPressureSensitivity(0.2, 1)).toBeCloseTo(0.2)
    expect(applyPressureSensitivity(0.2, 0)).toBe(1)
  })

  it('blends raw pressure with a neutral full stroke for intermediate values', () => {
    expect(applyPressureSensitivity(0.2, 0.5)).toBeCloseTo(0.6)
    expect(applyPressureSensitivity(0, 0.5)).toBe(0.5)
    expect(applyPressureSensitivity(1, 0.5)).toBe(1)
  })
})
