import { describe, expect, it } from 'vitest'
import { buildChipSideSvg } from '@/features/tabletop/engine/chipBaker'
import { createDefaultSideConfig } from '@/features/tabletop/engine/chipsDefaults'
import { getAllShapes, getShapeDef } from '@/features/tabletop/engine/shapesRegistry'

describe('built-in chip shapes', () => {
  it('ships a large inline library with unique ids and usable geometry', () => {
    const shapes = getAllShapes()
    expect(shapes.length).toBeGreaterThanOrEqual(105)
    expect(new Set(shapes.map(shape => shape.id)).size).toBe(shapes.length)
    for (const shape of shapes) {
      expect(shape.name.length).toBeGreaterThan(0)
      expect(shape.innerSvg.length).toBeGreaterThan(5)
      expect(shape.innerSvg).not.toContain('<svg')
      expect(getShapeDef(shape.id).id).toBe(shape.id)
    }
    for (const id of [
      'hexagon',
      'star5',
      'shield',
      'skull',
      'bolt',
      'flame',
      'check',
      'eye',
      'paw',
      'coin',
      'dagger',
      'bow',
      'arrow',
      'water_wave',
      'ice_crystal',
      'bullet',
      'shield_kite',
      'heart_cracked',
      'shogi_piece',
      'shogi_king',
      'shogi_pawn',
      'rocket',
      'warning',
    ])
      expect(getShapeDef(id).id).toBe(id)
  })

  it('renders every built-in shape as a chip side without errors', () => {
    for (const shape of getAllShapes()) {
      const side = createDefaultSideConfig('circle')
      side.base.shapeId = shape.id
      const svg = buildChipSideSvg(side, 1, 1, true)
      expect(svg).toContain('<svg')
      expect(svg).toContain(shape.innerSvg)
    }
  })
})
