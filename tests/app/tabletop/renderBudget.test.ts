import { describe, expect, it } from 'vitest'
import { getEffectiveRenderDpr, MAX_RENDER_PIXELS } from '@/features/tabletop/engine/renderBudget'

describe('render resolution budget', () => {
  it('keeps a regular 1080p monitor at FullHD', () => {
    expect(getEffectiveRenderDpr(1920, 1080, 1)).toBe(1)
    expect(getEffectiveRenderDpr(1366, 768, 1)).toBe(1)
  })

  it('caps 4K and 2K-class canvases at 2560x1440 pixels', () => {
    const dpr4k = getEffectiveRenderDpr(3840, 2160, 1)
    expect(3840 * dpr4k).toBeCloseTo(2560, 5)
    expect(2160 * dpr4k).toBeCloseTo(1440, 5)
    expect(2560 * getEffectiveRenderDpr(2560, 1440, 1)).toBeCloseTo(2560, 5)
    expect(1920 * getEffectiveRenderDpr(1920, 1080, 2)).toBeCloseTo(2560, 5)
  })

  it('never exceeds the pixel budget or the DPR cap', () => {
    for (const [w, h, dpr] of [
      [3840, 2160, 1],
      [1920, 1080, 2],
      [2560, 1600, 2],
      [5000, 3000, 2],
    ]) {
      const effective = getEffectiveRenderDpr(w!, h!, dpr!)
      expect(w! * h! * effective * effective).toBeLessThanOrEqual(MAX_RENDER_PIXELS + 1)
      expect(effective).toBeLessThanOrEqual(1.5)
    }
  })
})
