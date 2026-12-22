import type { ChipLightSettings, ChipSideConfig } from '@/features/tabletop/types/chipEditor'
import type {
  CardVariant,
  ChipTemplateDef,
  GamepackDeck,
  GamepackPalette,
  LocalizedPackValue,
  PackChipPlacement,
  PackFieldPlacement,
  PackTeamDef,
  TabletopGamepack,
} from '@/features/tabletop/types/gamepack'
import { createDefaultSideConfig } from '@/features/tabletop/engine/chipsDefaults'

export const REFERENCE_POKER_PACK_ID = 'reference-poker-v2'
const POKER_FELT_ASSET_KEY = 'tabletop-reference-poker-felt-v2'

const RANKS = [
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
  'A',
] as const
const RANK_ORDER: Record<string, number> = Object.fromEntries(RANKS.map((rank, index) => [rank, index]))
const RANK_RU: Record<string, string> = {
  J: 'В',
  Q: 'Д',
  K: 'К',
  A: 'Т',
}

const SUITS = [
  {
    id: 'spade',
    name: 'Пики',
    shape: 'spade',
    paletteKey: 'spadesColor',
  },
  {
    id: 'club',
    name: 'Трефы',
    shape: 'club',
    paletteKey: 'clubsColor',
  },
  {
    id: 'heart',
    name: 'Черви',
    shape: 'heart',
    paletteKey: 'heartsColor',
  },
  {
    id: 'diamond',
    name: 'Бубны',
    shape: 'diamond',
    paletteKey: 'diamondsColor',
  },
] as const

const CLASSIC_PALETTE: GamepackPalette = {
  id: 'classic',
  name: 'Классика',
  values: {
    paper: '#ffffff',
    ink: '#334155',
    heartsColor: '#dc2626',
    diamondsColor: '#dc2626',
    clubsColor: '#1e293b',
    spadesColor: '#1e293b',
    backColor: '#991b1b',
    backAccent: '#dc2626',
  },
}

const VINTAGE_PALETTE: GamepackPalette = {
  id: 'vintage',
  name: 'Винтаж',
  values: {
    paper: '#f4ead5',
    ink: '#3a2f25',
    heartsColor: '#a12828',
    diamondsColor: '#a12828',
    clubsColor: '#2b2a28',
    spadesColor: '#2b2a28',
    backColor: '#5b2b2b',
    backAccent: '#8c3c3c',
  },
}

function makeCardFront(): ChipSideConfig {
  const side = createDefaultSideConfig('card_rect')
  side.base.primaryColor = '$paper'
  side.base.strokeColor = '$ink'
  side.base.strokeWidth = 4
  side.anchorBox = {
    type: 'quad',
    w: 120,
    h: 210,
    rot: 0,
    lock: false,
  }
  side.stamps = [
    {
      id: 'center-suit',
      shapeId: '$suitShape',
      fillType: 'solid',
      primaryColor: '$suitColor',
      secondaryColor: '$suitColor',
      pattern: 'solid',
      strokeColor: '$suitColor',
      strokeWidth: 1,
      slot: 'center',
      scale: 0.45,
      rotation: 0,
    },
    {
      id: 'corner-top-left',
      shapeId: 'none',
      fillType: 'solid',
      primaryColor: '$suitColor',
      secondaryColor: '$suitColor',
      pattern: 'solid',
      strokeColor: '$suitColor',
      strokeWidth: 0,
      slot: 'top-left',
      scale: 1,
      rotation: 0,
      text: '{{rank}}',
      textColor: '$suitColor',
      fontSize: 34,
    },
    {
      id: 'corner-bottom-right',
      shapeId: 'none',
      fillType: 'solid',
      primaryColor: '$suitColor',
      secondaryColor: '$suitColor',
      pattern: 'solid',
      strokeColor: '$suitColor',
      strokeWidth: 0,
      slot: 'bottom-right',
      scale: 1,
      rotation: 180,
      text: '{{rank}}',
      textColor: '$suitColor',
      fontSize: 34,
    },
  ]
  return side
}

function makeCardBack(): ChipSideConfig {
  const back = createDefaultSideConfig('card_rect')
  back.base = {
    shapeId: 'card_rect',
    fillType: 'pattern',
    primaryColor: '$backColor',
    secondaryColor: '$backAccent',
    pattern: 'diagonal',
    strokeColor: '#ffffff',
    strokeWidth: 6,
  }
  return back
}

function buildCardTemplates(): ChipTemplateDef[] {
  const root: ChipTemplateDef = {
    id: 'poker-card',
    name: 'Карта',
    entityType: 'card',
    kind: 'poker-card',
    isTwoSided: true,
    canTakeToHand: true,
    recommendedHandSize: 6,
    abstract: true,
    variables: [
      { key: 'rank', type: 'text', defaultValue: '2' },
      { key: 'suitShape', type: 'shape', defaultValue: 'spade' },
      { key: 'suitColor', type: 'color', defaultValue: '#1e293b' },
    ],
    config: {
      aspectW: 2,
      aspectH: 3,
      scale: 1,
      front: makeCardFront(),
      back: makeCardBack(),
    },
  }
  const suits: ChipTemplateDef[] = SUITS.map(suit => ({
    id: `poker-card-${suit.id}`,
    name: `Карта · ${suit.name}`,
    parentId: 'poker-card',
    entityType: 'card',
    kind: 'poker-card',
    isTwoSided: true,
    canTakeToHand: true,
    recommendedHandSize: 6,
    abstract: true,
    config: {},
    variables: [
      { key: 'suitShape', type: 'shape', defaultValue: suit.shape },
      { key: 'suitColor', type: 'color', defaultValue: `$${suit.paletteKey}` },
    ],
  }))
  return [root, ...suits]
}

function rankValue(rank: string): LocalizedPackValue {
  if (rank in RANK_RU) {
    return {
      universal: rank,
      byLocale: { ru: RANK_RU[rank]! },
    }
  }
  return { universal: rank }
}

function buildCardVariants(): CardVariant[] {
  const variants: CardVariant[] = []
  SUITS.forEach((suit, suitIndex) => {
    RANKS.forEach((rank) => {
      variants.push({
        id: `poker-${suit.id}-${rank}`,
        templateId: `poker-card-${suit.id}`,
        name: `${rank} ${suit.name}`,
        values: {
          rank: rankValue(rank),
        },
        sortOrder: suitIndex * 100 + (RANK_ORDER[rank]! + 1),
        paletteId: 'classic',
      })
    })
  })
  return variants
}

function makePokerChipTemplate(value: string, color: string, accent: string): ChipTemplateDef {
  const side = createDefaultSideConfig('circle')
  side.base.primaryColor = color
  side.base.strokeColor = accent
  side.base.strokeWidth = 8
  side.doubleStroke = { enabled: true, color, width: 4 }
  side.stamps = [
    {
      id: `poker-chip-value-${value}`,
      shapeId: 'none',
      fillType: 'solid',
      primaryColor: accent,
      secondaryColor: accent,
      pattern: 'solid',
      strokeColor: accent,
      strokeWidth: 0,
      slot: 'center',
      scale: 1,
      rotation: 0,
      text: value,
      textColor: accent,
      fontSize: 54,
    },
  ]
  const light: ChipLightSettings = {
    enabled: false,
    level: 'bright',
    radius: 8,
    intensity: 70,
    color: '#ffb36b',
  }
  return {
    id: `poker-chip-${value}`,
    name: `Фишка ${value}`,
    entityType: 'chip',
    kind: `poker-chip-${value}`,
    isTwoSided: false,
    canTakeToHand: true,
    recommendedHandSize: 6,
    config: {
      aspectW: 1,
      aspectH: 1,
      scale: 1,
      front: side,
      light,
    },
  }
}

function buildSceneChips(variants: CardVariant[]): PackChipPlacement[] {
  const placements: PackChipPlacement[] = []
  for (const variant of variants) {
    placements.push({
      instanceId: `scene-${variant.id}`,
      templateId: variant.id,
      worldPos: { x: 12, y: 7.5 },
      rotation: 0,
      isFlipped: true,
      gmOnly: false,
    })
  }
  const chipDefs = [
    {
      value: '5',
      color: '#dc2626',
      accent: '#ffffff',
      dy: -1.3,
    },
    {
      value: '25',
      color: '#16a34a',
      accent: '#ffffff',
      dy: 0,
    },
    {
      value: '100',
      color: '#1e293b',
      accent: '#eab308',
      dy: 1.3,
    },
  ]
  const seats = [
    { x: 5, y: 2.5 },
    { x: 12, y: 2.5 },
    { x: 19, y: 2.5 },
    { x: 5, y: 12.5 },
    { x: 12, y: 12.5 },
    { x: 19, y: 12.5 },
  ]
  for (const chip of chipDefs) {
    for (const seat of seats) {
      for (let i = 0; i < 10; i++) {
        placements.push({
          instanceId: `scene-poker-chip-${chip.value}-${seat.x}-${seat.y}-${i}`,
          templateId: `poker-chip-${chip.value}`,
          worldPos: { x: seat.x + chip.dy, y: seat.y },
          rotation: 0,
          isFlipped: false,
          gmOnly: false,
        })
      }
    }
  }
  return placements
}

export function buildReferencePokerPack(feltAssetKey = POKER_FELT_ASSET_KEY): TabletopGamepack {
  const templates = [
    ...buildCardTemplates(),
    makePokerChipTemplate('5', '#dc2626', '#ffffff'),
    makePokerChipTemplate('25', '#16a34a', '#ffffff'),
    makePokerChipTemplate('100', '#1e293b', '#eab308'),
  ]
  const variants = buildCardVariants()
  const deck: GamepackDeck = {
    id: 'poker-deck',
    name: 'Покерная колода',
    variantIds: [...variants].sort((a, b) => a.sortOrder - b.sortOrder).map(variant => variant.id),
    paletteId: 'classic',
  }
  const sceneFields: PackFieldPlacement[] = [
    {
      instanceId: 'poker-scene-felt-1',
      templateId: 'poker-table-felt',
      worldPos: { x: 0, y: 0 },
      size: { x: 24, y: 15 },
      rotation: 0,
      zIndex: 0,
    },
  ]
  const teams: PackTeamDef[] = []
  return {
    schemaVersion: 2,
    id: REFERENCE_POKER_PACK_ID,
    name: 'Покер — эталон',
    description: 'Эталонный пак покера на шаблонах V2: 52 карты из вариантов, 4 масти, 2 палитры, рубашка и покерные фишки.',
    coverAssetKey: feltAssetKey,
    version: '2.0.0',
    updatedAt: Date.now(),
    maxActivePlayers: 6,
    meta: {
      locale: 'ru',
      players: { min: 2, max: 8 },
      tags: ['party', 'beer', 'cards'],
    },
    fieldTemplates: [
      {
        id: 'poker-table-felt',
        name: 'Покерное сукно',
        fieldAssetKey: feltAssetKey,
        patternType: 'stretch',
        defaultSize: { x: 24, y: 15 },
      },
    ],
    templates,
    variants,
    decks: [deck],
    palettes: [CLASSIC_PALETTE, VINTAGE_PALETTE],
    teams,
    sceneFields,
    sceneChips: buildSceneChips(variants),
    dicePresets: [],
  }
}
