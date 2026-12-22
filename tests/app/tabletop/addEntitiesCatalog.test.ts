import type { TabletopGamepack } from '@/features/tabletop/types/gamepack'
import { describe, expect, it } from 'vitest'
import { buildAddableEntities, filterAddableEntities } from '@/features/tabletop/model/addEntitiesCatalog'

const pack = {
  schemaVersion: 2,
  id: 'pack-1',
  name: 'Pack One',
  meta: { locale: null, tags: [] },
  fieldTemplates: [
    { id: 'field-a', name: 'Steppe', patternType: 'tile' },
  ],
  templates: [
    {
      id: 'card-a',
      name: 'Ace',
      entityType: 'card',
      kind: 'coin',
      config: {},
    },
    {
      id: 'chip-a',
      name: 'Token',
      entityType: 'chip',
      kind: 'token',
      config: {},
    },
  ],
  variants: [],
  decks: [],
  palettes: [],
} as unknown as TabletopGamepack

describe('addable entities catalog', () => {
  it('exposes packs plus field and chip templates with their sources', () => {
    const options = buildAddableEntities([pack])
    expect(options.map(option => option.key)).toEqual([
      'pack:pack-1',
      'field:pack-1:field-a',
      'item:pack-1:card-a',
      'item:pack-1:chip-a',
    ])
    expect(options.map(option => option.kind)).toEqual(['pack', 'field', 'card', 'chip'])
    expect(options.map(option => option.source)).toEqual([
      'pack',
      'field-template',
      'chip-template',
      'chip-template',
    ])
  })

  it('filters by type and searches case-insensitively by name or kind', () => {
    const options = buildAddableEntities([pack])
    expect(filterAddableEntities(options, 'coin', 'all').map(option => option.key)).toEqual(['item:pack-1:card-a'])
    expect(filterAddableEntities(options, 'PACK one', 'all')).toHaveLength(4)
    expect(filterAddableEntities(options, 'token', 'chip').map(option => option.name)).toEqual(['Token'])
    expect(filterAddableEntities(options, '', 'card').map(option => option.name)).toEqual(['Ace'])
    expect(filterAddableEntities(options, 'missing', 'all')).toEqual([])
  })
})
