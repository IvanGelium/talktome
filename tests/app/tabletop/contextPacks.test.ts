import { describe, expect, it, vi } from 'vitest'
import { buildAliasPack, buildDndHeroesPack, buildDndWildsPack, buildGoPack, buildHanabiPack } from '@/features/tabletop/engine/contextPacks'
import { getAllShapes } from '@/features/tabletop/engine/shapesRegistry'

vi.mock('@/services/db/apps/tabletopDb', () => ({ tabletopDbService: {} }))
vi.mock('@/services/db/mediaDb', () => ({ mediaDbService: {} }))

const packs = [
  buildGoPack('go-board'),
  buildAliasPack('alias-cover'),
  buildHanabiPack('hanabi-mat'),
  buildDndHeroesPack('heroes-map'),
  buildDndWildsPack('wilds-map'),
]

describe('built-in context packs', () => {
  it('ships five distinct packs with valid template references', () => {
    expect(packs.map(pack => pack.name)).toEqual([
      'Го (9×9)',
      'Алиас (Русский)',
      'Ханаби',
      'D&D: Герои и города',
      'D&D: Звери и дикие земли',
    ])
    expect(new Set(packs.map(pack => pack.id)).size).toBe(5)

    for (const pack of packs) {
      expect(pack.description.length).toBeGreaterThan(20)
      expect(pack.coverAssetKey.length).toBeGreaterThan(0)
      const templateIds = new Set(pack.chips.map(chip => chip.id))
      expect(templateIds.size).toBe(pack.chips.length)
      const fieldIds = new Set(pack.fieldTemplates.map(field => field.id))
      expect(fieldIds.size).toBe(pack.fieldTemplates.length)
      const backIds = new Set(pack.chipBacks.map(back => back.id))

      for (const placement of pack.sceneChips) {
        expect(templateIds.has(placement.templateId)).toBe(true)
        const template = pack.chips.find(chip => chip.id === placement.templateId)!
        expect(template.backId === undefined || backIds.has(template.backId)).toBe(true)
      }
      for (const placement of pack.sceneFields)
        expect(fieldIds.has(placement.templateId)).toBe(true)

      const extents = pack.sceneChips.map((placement) => {
        const template = pack.chips.find(chip => chip.id === placement.templateId)!
        return {
          x: placement.worldPos.x,
          y: placement.worldPos.y,
          hw: template.config.aspectW * template.config.scale * 0.5,
          hh: template.config.aspectH * template.config.scale * 0.5,
        }
      })
      for (const field of pack.sceneFields) {
        extents.push({
          x: field.worldPos.x + field.size.x * 0.5,
          y: field.worldPos.y + field.size.y * 0.5,
          hw: field.size.x * 0.5,
          hh: field.size.y * 0.5,
        })
      }
      const minX = Math.min(...extents.map(extent => extent.x - extent.hw))
      const maxX = Math.max(...extents.map(extent => extent.x + extent.hw))
      const minY = Math.min(...extents.map(extent => extent.y - extent.hh))
      const maxY = Math.max(...extents.map(extent => extent.y + extent.hh))
      expect(maxX - minX).toBeLessThanOrEqual(30)
      expect(maxY - minY).toBeLessThanOrEqual(30)
    }
  })

  it('has the expected card and token counts', () => {
    const byId = new Map(packs.map(pack => [pack.id, pack]))
    const go = byId.get('builtin-pack-go-v1')!
    expect(go.sceneChips.filter(chip => chip.templateId === 'go-stone-black')).toHaveLength(81)
    expect(go.sceneChips.filter(chip => chip.templateId === 'go-stone-white')).toHaveLength(81)

    const alias = byId.get('builtin-pack-alias-v1')!
    expect(alias.chips.filter(chip => chip.entityType === 'card')).toHaveLength(80)
    expect(alias.sceneChips).toHaveLength(80)

    const hanabi = byId.get('builtin-pack-hanabi-v1')!
    expect(hanabi.chips.filter(chip => chip.entityType === 'card')).toHaveLength(25)
    expect(hanabi.sceneChips.filter(chip => hanabi.chips.find(t => t.id === chip.templateId)?.kind === 'hanabi-deck')).toHaveLength(50)
    expect(hanabi.sceneChips.filter(chip => chip.templateId === 'hanabi-hint')).toHaveLength(8)
    expect(hanabi.sceneChips.filter(chip => chip.templateId === 'hanabi-error')).toHaveLength(3)

    const heroes = byId.get('builtin-pack-dnd-heroes-v1')!
    expect(heroes.chips).toHaveLength(40)
    const wilds = byId.get('builtin-pack-dnd-wilds-v1')!
    expect(wilds.chips).toHaveLength(46)
    expect(heroes.dicePresets?.length).toBeGreaterThanOrEqual(4)
    expect(wilds.dicePresets?.length).toBeGreaterThanOrEqual(4)
  })

  it('uses only stamps from the built-in shape registry', () => {
    const known = new Set(getAllShapes().map(shape => shape.id))
    for (const pack of packs) {
      for (const template of pack.chips) {
        for (const stamp of template.config.front.stamps) {
          if (stamp.shapeId !== 'none')
            expect(known.has(stamp.shapeId)).toBe(true)
        }
      }
      for (const back of pack.chipBacks) {
        for (const stamp of back.visual.stamps) {
          if (stamp.shapeId !== 'none')
            expect(known.has(stamp.shapeId)).toBe(true)
        }
      }
    }
  })
})
