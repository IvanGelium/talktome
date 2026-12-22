import type { TabletopGamepack } from '@/features/tabletop/types/gamepack'
import { localeState } from '@/i18n'

export function createEmptyGamepack(): TabletopGamepack {
  return {
    schemaVersion: 2,
    id: crypto.randomUUID(),
    name: '',
    description: '',
    coverAssetKey: '',
    version: '1.0.0',
    updatedAt: Date.now(),
    maxActivePlayers: 4,
    restrictToTeams: false,
    meta: {
      locale: localeState.current || 'ru',
      players: { min: 1, max: 4 },
      tags: [],
    },
    fieldTemplates: [],
    templates: [],
    variants: [],
    decks: [],
    palettes: [],
    dicePresets: [],
    teams: [],
    sceneFields: [],
    sceneChips: [],
  }
}
