import { describe, expect, it } from 'vitest'
import {
  diffTemplatePatch,
  generateVariantsForDeck,
  getMergedTemplateConfig,
  getPackSpawnableTemplates,
  mergeTemplateConfig,
  resolveDeck,
  resolvePackTemplateForSpawn,
  resolveTemplate,
  resolveVariant,
} from '@/features/tabletop/model/packTemplates'
import { buildReferencePokerPack, REFERENCE_POKER_PACK_ID } from '@/features/tabletop/model/referencePoker'

describe('pack V2 templates and variants', () => {
  it('builds a reference poker pack with 7 templates, 52 variants and one deck', () => {
    const pack = buildReferencePokerPack()
    expect(pack.schemaVersion).toBe(2)
    expect(pack.id).toBe(REFERENCE_POKER_PACK_ID)
    expect(pack.templates).toHaveLength(8)
    expect(pack.variants).toHaveLength(52)
    expect(pack.decks).toHaveLength(1)
    expect(pack.decks[0]!.variantIds).toHaveLength(52)
    expect(new Set(pack.variants.map(item => item.id)).size).toBe(52)
    expect(pack.templates.filter(item => item.abstract)).toHaveLength(5)
  })

  it('resolves inheritance, stamps and color tokens', () => {
    const pack = buildReferencePokerPack()
    const card = resolveVariant(pack, 'poker-heart-2')
    expect(card).not.toBeNull()
    expect(card!.kind).toBe('poker-card')
    expect(card!.isTwoSided).toBe(true)
    expect(card!.backConfig).toBeTruthy()
    expect(card!.config.aspectW).toBe(2)
    expect(card!.config.front.stamps.find(stamp => stamp.id === 'center-suit')!.shapeId).toBe('heart')
    expect(card!.config.front.stamps.find(stamp => stamp.id === 'center-suit')!.primaryColor).toBe('#dc2626')
    expect(card!.config.front.stamps.find(stamp => stamp.id === 'corner-top-left')!.text).toBe('2')
    expect(card!.config.front.base.primaryColor).toBe('#ffffff')
    expect(JSON.stringify(card!.config)).not.toContain('$suit')
    expect(JSON.stringify(card!.config)).not.toContain('{{rank}}')
    expect(card!.backConfig!.base.primaryColor).toBe('#991b1b')
  })

  it('uses localized rank values for the active locale', () => {
    const pack = buildReferencePokerPack()
    const ru = resolveVariant(pack, 'poker-heart-J', { locale: 'ru', paletteId: 'classic' })
    const en = resolveVariant(pack, 'poker-heart-J', { locale: 'en', paletteId: 'classic' })
    expect(ru!.config.front.stamps.find(stamp => stamp.id === 'corner-top-left')!.text).toBe('В')
    expect(en!.config.front.stamps.find(stamp => stamp.id === 'corner-top-left')!.text).toBe('J')
    const numeric = resolveVariant(pack, 'poker-heart-10', { locale: 'ru' })
    expect(numeric!.config.front.stamps.find(stamp => stamp.id === 'corner-top-left')!.text).toBe('10')
  })

  it('applies a palette to the same variants without new variants', () => {
    const pack = buildReferencePokerPack()
    const classic = resolveDeck(pack, 'poker-deck').find(item => item.id === 'poker-heart-2')!
    const deck = pack.decks[0]!
    deck.paletteId = 'vintage'
    const vintage = resolveDeck(pack, 'poker-deck').find(item => item.id === 'poker-heart-2')!
    expect(classic.config.front.base.primaryColor).toBe('#ffffff')
    expect(vintage.config.front.base.primaryColor).toBe('#f4ead5')
    expect(vintage.config.front.stamps.find(stamp => stamp.id === 'center-suit')!.primaryColor).toBe('#a12828')
  })

  it('sorts deck by sortOrder and exposes only non-abstract templates to the catalog', () => {
    const pack = buildReferencePokerPack()
    const deck = resolveDeck(pack, 'poker-deck')
    expect(deck).toHaveLength(52)
    expect(deck[0]!.name).toBe('2 Пики')
    const spawnable = getPackSpawnableTemplates(pack)
    expect(spawnable.some(item => item.id === 'poker-card')).toBe(false)
    expect(spawnable.some(item => item.id === 'poker-chip-5')).toBe(true)
    expect(spawnable.some(item => item.id === 'poker-heart-A')).toBe(true)
    expect(resolvePackTemplateForSpawn(pack, 'poker-chip-5')!.config.front.stamps[0]!.text).toBe('5')
  })

  it('keeps mandatory kind and inherits isTwoSided=false for single-sided chips', () => {
    const pack = buildReferencePokerPack()
    const chip = resolvePackTemplateForSpawn(pack, 'poker-chip-25')!
    expect(chip.kind).toBe('poker-chip-25')
    expect(chip.isTwoSided).toBe(false)
    expect(chip.backConfig).toBeUndefined()
  })

  it('generates deck variants from variable axes with sortOrder, names and idempotence', () => {
    const pack = buildReferencePokerPack()
    pack.variants = []
    pack.decks.push({ id: 'test-deck', name: 'Test', variantIds: [] })
    const added = generateVariantsForDeck(pack, 'test-deck', 'poker-card-heart', { rank: '2, 3, 4' }, {
      sortStart: 10,
      sortStep: 5,
      namePattern: '{{template}} {{rank}}',
      paletteId: 'vintage',
    })
    expect(added).toBe(3)
    expect(pack.decks.find(deck => deck.id === 'test-deck')!.variantIds).toHaveLength(3)
    const generated = pack.variants.filter(item => item.templateId === 'poker-card-heart')
    expect(generated.map(item => item.sortOrder)).toEqual([10, 15, 20])
    expect(generated[0]!.name).toBe('Карта · Черви 2')
    expect(generated[0]!.values).toEqual({ rank: '2' })
    expect(generated[0]!.paletteId).toBe('vintage')
    expect(generateVariantsForDeck(pack, 'test-deck', 'poker-card-heart', { rank: '2, 3, 4' }, {
      sortStart: 10,
      sortStep: 5,
      namePattern: '{{template}} {{rank}}',
      paletteId: 'vintage',
    })).toBe(0)
    expect(pack.decks.find(deck => deck.id === 'test-deck')!.variantIds).toHaveLength(3)
  })

  it('builds a minimal diff for a side edit and keeps inherited variables intact', () => {
    const pack = buildReferencePokerPack()
    const base = resolveTemplate(pack, 'poker-card-heart', { paletteId: 'classic' })!
    const draft = JSON.parse(JSON.stringify(base)) as typeof base
    draft.config.front.stamps.find(stamp => stamp.id === 'center-suit')!.scale = 0.7
    draft.config.front.stamps.find(stamp => stamp.id === 'center-suit')!.rotation = 5
    const view = (resolved: typeof base) => ({
      aspectW: resolved.config.aspectW,
      aspectH: resolved.config.aspectH,
      scale: resolved.config.scale,
      front: resolved.config.front,
      ...(resolved.backConfig
        ? { back: resolved.backConfig }
        : {}),
    })
    const diff = diffTemplatePatch(view(base), view(draft)) as Record<string, unknown>
    expect(diff).toEqual({
      front: {
        stamps: [
          { id: 'center-suit', scale: 0.7, rotation: 5 },
        ],
      },
    })

    const template = pack.templates.find(item => item.id === 'poker-card-heart')!
    template.config = mergeTemplateConfig(template.config, diff) as typeof template.config
    const after = resolveTemplate(pack, 'poker-card-heart', { paletteId: 'classic' })!
    expect(after.config.front.stamps.find(stamp => stamp.id === 'center-suit')!.scale).toBe(0.7)
    expect(after.config.front.stamps.find(stamp => stamp.id === 'center-suit')!.shapeId).toBe('heart')
    // Переменная цвета и наследование рубашки не были затёрты диффом.
    const vintage = resolveTemplate(pack, 'poker-card-heart', { paletteId: 'vintage' })!
    expect(vintage.config.front.base.primaryColor).toBe('#f4ead5')
  })

  it('encodes stamp deletion in a diff without replacing the whole staged list', () => {
    const pack = buildReferencePokerPack()
    const base = resolveTemplate(pack, 'poker-card-heart', { paletteId: 'classic' })!
    const draft = JSON.parse(JSON.stringify(base)) as typeof base
    draft.config.front.stamps = draft.config.front.stamps.filter(stamp => stamp.id !== 'corner-bottom-right')
    const diff = diffTemplatePatch({ front: base.config.front }, { front: draft.config.front }) as Record<string, unknown>
    expect(JSON.stringify(diff)).toContain('$delete')
    const template = pack.templates.find(item => item.id === 'poker-card-heart')!
    template.config = mergeTemplateConfig(template.config, diff) as typeof template.config
    const after = resolveTemplate(pack, 'poker-card-heart', { paletteId: 'classic' })!
    expect(after.config.front.stamps.some(stamp => stamp.id === 'corner-bottom-right')).toBe(false)
    expect(after.config.front.stamps.find(stamp => stamp.id === 'center-suit')!.shapeId).toBe('heart')
  })

  it('keeps raw variable bindings in the merged template config', () => {
    const pack = buildReferencePokerPack()
    const raw = getMergedTemplateConfig(pack, 'poker-card-heart')
    const center = raw.front?.stamps?.find(stamp => stamp.id === 'center-suit')
    const corner = raw.front?.stamps?.find(stamp => stamp.id === 'corner-top-left')
    expect(center?.shapeId).toBe('$suitShape')
    expect(corner?.text).toBe('{{rank}}')
    expect(raw.front?.base?.primaryColor).toBe('$paper')
    expect(pack.templates.find(item => item.id === 'poker-card-heart')!.variables!.find(v => v.key === 'suitShape')!.type).toBe('shape')
  })
})
