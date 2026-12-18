import { describe, expect, it } from 'vitest'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'
import {
  createDefaultLighting,
  getLightFlickerMultiplier,
  getStackHeight,
  hasAnimatedLighting,
  normalizeLightingConfig,
} from '@/features/tabletop/model/lighting'

describe('tabletop lighting config', () => {
  it('defaults to five disabled lights and off', () => {
    const session = createDefaultSession('host')
    expect(session.lighting.enabled).toBe(false)
    expect(session.lighting.lights).toHaveLength(5)
    expect(session.lighting.lights.every(light => light.enabled)).toBe(true)
  })

  it('clamps light positions, height, power, and speed', () => {
    const base = createDefaultLighting({ x: 40, y: 30 })
    const lighting = normalizeLightingConfig({
      ...base,
      enabled: true,
      ambient: 200,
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
    expect(lighting.lights).toHaveLength(5)
    expect(lighting.lights[0]!.x).toBe(60)
    expect(lighting.lights[0]!.y).toBe(-15)
    expect(lighting.lights[0]!.height).toBe(4)
    expect(lighting.lights[0]!.power).toBe(100)
    expect(lighting.lights[0]!.flickerSpeed).toBe(4)
  })

  it('uses only enabled lights for animated flicker', () => {
    const lighting = createDefaultLighting({ x: 40, y: 30 })
    expect(hasAnimatedLighting(lighting)).toBe(false)
    lighting.enabled = true
    expect(hasAnimatedLighting(lighting)).toBe(true)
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
})
