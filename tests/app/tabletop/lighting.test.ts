import { describe, expect, it } from 'vitest'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'
import {
  createDefaultLighting,
  getEntityHeight,
  getLightFlickerMultiplier,
  getShadowPowerScale,
  getShadowProjection,
  getShadowTailFade,
  getShadowWorldResolution,
  getStackHeight,
  hasAnimatedLighting,
  normalizeLightingConfig,
} from '@/features/tabletop/model/lighting'

describe('tabletop lighting config', () => {
  it('defaults to two symmetric warm lamps and a third spare light', () => {
    const session = createDefaultSession('host')
    expect(session.lighting.enabled).toBe(true)
    expect(session.lighting.shadowSamples).toBe(48)
    expect(session.lighting.ambient).toBe(10)
    expect(session.lighting.ambientColor).toBe('#ffffff')
    expect(session.lighting.lights).toHaveLength(3)
    expect(session.lighting.lights.filter(light => light.enabled)).toHaveLength(2)
    expect(session.lighting.lights[2]!.enabled).toBe(false)
    expect(session.lighting.lights[0]).toMatchObject({
      enabled: true,
      x: 4,
      y: 15,
      height: 30,
      power: 80,
      color: '#ffb36b',
      flicker: 'candle',
      flickerSpeed: 0.2,
    })
    expect(session.lighting.lights[1]).toMatchObject({
      enabled: true,
      x: 40,
      y: 15,
      height: 30,
      power: 80,
      color: '#ffb36b',
    })
    expect(session.baseColor).toBe('#6b4b32')
    expect(session.outColor).toBe('#161413')
  })

  it('clamps light positions, height, power, and speed', () => {
    const base = createDefaultLighting({ x: 40, y: 30 })
    const lighting = normalizeLightingConfig({
      ...base,
      enabled: true,
      ambient: 200,
      shadowSamples: 500,
      lights: [
        {
          ...base.lights[0]!,
          x: 200,
          y: -200,
          height: 1,
          power: 500,
          flickerSpeed: 99,
        },
      ],
    }, { x: 40, y: 30 })

    expect(lighting.enabled).toBe(true)
    expect(lighting.ambient).toBe(100)
    expect(lighting.shadowSamples).toBe(160)
    expect(lighting.lights).toHaveLength(3)
    expect(lighting.lights[0]!.x).toBe(60)
    expect(lighting.lights[0]!.y).toBe(-15)
    expect(lighting.lights[0]!.height).toBe(4)
    expect(lighting.lights[0]!.power).toBe(100)
    expect(lighting.lights[0]!.flickerSpeed).toBe(4)
  })

  it('normalizes the ambient color and falls back on invalid values', () => {
    const base = createDefaultLighting({ x: 40, y: 30 })
    expect(normalizeLightingConfig({ ...base, ambientColor: '#ff8800' }, { x: 40, y: 30 }).ambientColor).toBe('#ff8800')
    expect(normalizeLightingConfig({ ...base, ambientColor: 'red' }, { x: 40, y: 30 }).ambientColor).toBe('#ffffff')
  })

  it('normalizes the shadow sample slider to its new minimum', () => {
    const base = createDefaultLighting({ x: 40, y: 30 })
    const lighting = normalizeLightingConfig({
      ...base,
      shadowSamples: 1,
    }, { x: 40, y: 30 })
    expect(lighting.shadowSamples).toBe(48)
  })

  it('migrates a legacy five-light config without losing enabled lights', () => {
    const base = createDefaultLighting({ x: 40, y: 30 })
    const legacy = normalizeLightingConfig({
      ...base,
      lights: [
        { ...base.lights[0]!, id: 'a', enabled: false },
        { ...base.lights[1]!, id: 'b', enabled: false },
        { ...base.lights[2]!, id: 'c', enabled: false },
        { ...base.lights[0]!, id: 'legacy-on', enabled: true },
        { ...base.lights[1]!, id: 'legacy-on-2', enabled: true },
      ],
    }, { x: 40, y: 30 })

    expect(legacy.lights).toHaveLength(3)
    expect(legacy.lights.map(light => light.id)).toEqual(['legacy-on', 'legacy-on-2', 'a'])
    expect(legacy.lights.filter(light => light.enabled)).toHaveLength(2)
  })

  it('uses only enabled lights for animated flicker', () => {
    const lighting = createDefaultLighting({ x: 40, y: 30 })
    expect(hasAnimatedLighting(lighting)).toBe(true)
    lighting.enabled = false
    expect(hasAnimatedLighting(lighting)).toBe(false)
    lighting.enabled = true
    lighting.lights.forEach((light) => {
      light.flicker = 'steady'
    })
    expect(hasAnimatedLighting(lighting)).toBe(false)
    expect(getLightFlickerMultiplier(lighting.lights[0]!, 10)).toBe(1)
  })

  it('adds heights of stack items', () => {
    expect(getStackHeight([
      { entityType: 'card' },
      { entityType: 'card' },
      { entityType: 'chip' },
    ])).toBe(4)
  })

  it('gives fields enough height to cast a board shadow', () => {
    expect(getEntityHeight('field')).toBe(3)
  })
})

describe('tabletop shadow projection', () => {
  it('is zero for a flat caster and grows with elevation', () => {
    expect(getShadowProjection(0, 26)).toEqual({ stretch: 0, expansion: 0 })
    const low = getShadowProjection(2, 26)
    const high = getShadowProjection(20, 26)
    expect(low.stretch).toBeGreaterThan(0)
    expect(high.stretch).toBeGreaterThan(low.stretch)
    expect(high.expansion).toBeGreaterThan(low.expansion)
  })

  it('keeps shadows shorter than the previous formula', () => {
    for (const ratio of [0.1, 0.3, 0.6, 1]) {
      const reach = 1 - Math.exp(-ratio * 1.35)
      const legacyStretch = reach * 1.35
      const legacyExpansion = reach * 0.38
      const projection = getShadowProjection(ratio * 26, 26)
      expect(projection.stretch).toBeLessThan(legacyStretch)
      expect(projection.expansion).toBeLessThan(legacyExpansion)
    }
  })

  it('clamps the ratio when the caster is above the light', () => {
    expect(getShadowProjection(26, 26)).toEqual(getShadowProjection(260, 26))
    expect(getShadowProjection(10, 0)).toEqual(getShadowProjection(10, 1))
  })

  it('lengthens shadows as the light power grows', () => {
    const weak = getShadowProjection(20, 26, 20)
    const medium = getShadowProjection(20, 26, 70)
    const strong = getShadowProjection(20, 26, 100)
    expect(strong.stretch).toBeGreaterThan(medium.stretch)
    expect(medium.stretch).toBeGreaterThan(weak.stretch)
    expect(strong.expansion).toBeGreaterThan(weak.expansion)
    expect(getShadowPowerScale(0)).toBeLessThan(getShadowPowerScale(50))
    expect(getShadowPowerScale(50)).toBeLessThan(getShadowPowerScale(100))
  })
})

describe('tabletop shadow light coupling', () => {
  it('erases only the tail of the shadow as ambient light grows', () => {
    expect(getShadowTailFade(1, 0)).toBe(1)
    expect(getShadowTailFade(0.5, -10)).toBe(1)
    expect(getShadowTailFade(0.3, 100)).toBe(1)
    expect(getShadowTailFade(0.5, 100)).toBeLessThan(1)
    expect(getShadowTailFade(1, 100)).toBe(0)
    expect(getShadowTailFade(1, 150)).toBe(0)
    expect(getShadowTailFade(0.5, 80)).toBeGreaterThan(getShadowTailFade(0.5, 100))
  })

  it('keeps the near part of the shadow longer than the far one', () => {
    expect(getShadowTailFade(0.1, 70)).toBe(1)
    expect(getShadowTailFade(0.1, 70)).toBeGreaterThan(getShadowTailFade(0.7, 70))
  })

  it('maps the world-space shadow mask to up to 2048 px on its long side', () => {
    expect(getShadowWorldResolution({ x: 50, y: 30 })).toEqual({ width: 2048, height: 1229 })
    expect(getShadowWorldResolution({ x: 200, y: 200 })).toEqual({ width: 2048, height: 2048 })
    expect(getShadowWorldResolution({ x: 200, y: 30 })).toEqual({ width: 2048, height: 307 })
  })
})
