import { describe, expect, it } from 'vitest'
import { buildChipStampMaskSvg } from '@/features/tabletop/engine/chipBaker'
import { createDefaultSideConfig } from '@/features/tabletop/engine/chipsDefaults'
import { createMaterialDetailTexture } from '@/features/tabletop/engine/materialTextures'
import { getShapeDef } from '@/features/tabletop/engine/shapesRegistry'

describe('material detail texture', () => {
  it('is a deterministic RGBA tile', () => {
    const first = createMaterialDetailTexture(64)
    const second = createMaterialDetailTexture(64)
    expect(first.width).toBe(64)
    expect(first.height).toBe(64)
    expect(first.pixels).toHaveLength(64 * 64 * 4)
    expect(Array.from(first.pixels)).toEqual(Array.from(second.pixels))
  })

  it('has variation in every channel', () => {
    const { pixels } = createMaterialDetailTexture(64)
    for (let channel = 0; channel < 4; channel++) {
      let min = 255
      let max = 0
      for (let i = channel; i < pixels.length; i += 4) {
        min = Math.min(min, pixels[i]!)
        max = Math.max(max, pixels[i]!)
      }
      expect(max - min).toBeGreaterThan(40)
    }
  })
})

describe('chip stamp material mask', () => {
  it('contains only stamps on a transparent background', () => {
    const side = createDefaultSideConfig('circle')
    side.stamps.push({
      id: 'stamp-1',
      slot: 'center',
      scale: 0.5,
      rotation: 0,
      shapeId: 'star5',
      fillType: 'solid',
      primaryColor: '#ff0000',
      secondaryColor: '#0000ff',
      pattern: 'solid',
      strokeColor: '#000000',
      strokeWidth: 2,
      text: 'Hi',
      textColor: '#000000',
      fontSize: 24,
    })

    const svg = buildChipStampMaskSvg(side, 1, 1)
    expect(svg).toContain(getShapeDef('star5').innerSvg)
    expect(svg).toContain('fill="#ffffff"')
    expect(svg).toContain('>Hi</text>')
    expect(svg).not.toContain(getShapeDef('circle').innerSvg)
    expect(svg).not.toContain('#ff0000')
  })

  it('stays empty without stamps', () => {
    const svg = buildChipStampMaskSvg(createDefaultSideConfig('circle'), 1, 1)
    expect(svg).toContain('<svg')
    expect(svg).not.toContain('<g transform="translate(')
  })
})
