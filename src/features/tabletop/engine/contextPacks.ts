import type { AnchorSlot, ChipSideConfig, ChipStampPlacement } from '@/features/tabletop/types/chipEditor'
import type { DiceRollPreset } from '@/features/tabletop/types/dice'
import type {
  GamepackChipBackTemplate,
  GamepackChipTemplate,
  GamepackFieldTemplate,
  PackChipPlacement,
  TabletopGamepack,
} from '@/features/tabletop/types/gamepack'
import { createDefaultSideConfig } from '@/features/tabletop/engine/chipsDefaults'
import { createDicePreset } from '@/features/tabletop/model/diceActions'
import { tabletopDbService } from '@/services/db/apps/tabletopDb'
import { mediaDbService } from '@/services/db/mediaDb'

const GO_PACK_ID = 'builtin-pack-go-v1'
const ALIAS_PACK_ID = 'builtin-pack-alias-v1'
const HANABI_PACK_ID = 'builtin-pack-hanabi-v1'
const DND_HEROES_PACK_ID = 'builtin-pack-dnd-heroes-v1'
const DND_WILDS_PACK_ID = 'builtin-pack-dnd-wilds-v1'

function seedId(): string {
  return crypto.randomUUID()
}

function textStamp(text: string, slot: AnchorSlot, fontSize: number, color: string): ChipStampPlacement {
  return {
    id: seedId(),
    shapeId: 'none',
    fillType: 'solid',
    primaryColor: color,
    secondaryColor: color,
    pattern: 'solid',
    strokeColor: color,
    strokeWidth: 0,
    slot,
    scale: 1,
    rotation: 0,
    text,
    textColor: color,
    fontSize,
  }
}

function shapeStamp(shapeId: string, color: string, slot: AnchorSlot = 'center', scale = 0.58): ChipStampPlacement {
  return {
    id: seedId(),
    shapeId,
    fillType: 'solid',
    primaryColor: color,
    secondaryColor: color,
    pattern: 'solid',
    strokeColor: color,
    strokeWidth: 1,
    slot,
    scale,
    rotation: 0,
  }
}

function cardAnchor(side: ChipSideConfig): void {
  side.anchorBox = {
    type: 'quad',
    w: 120,
    h: 210,
    rot: 0,
    lock: false,
  }
}

function inkOn(hex: string): string {
  const match = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!match)
    return '#1f2937'
  const value = Number.parseInt(match[1]!, 16)
  const red = (value >> 16) & 255
  const green = (value >> 8) & 255
  const blue = value & 255
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue
  return luminance > 155
    ? '#1f2937'
    : '#fff7ed'
}

function roundedRect(ctx: OffscreenCanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + width - r, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + r)
  ctx.lineTo(x + width, y + height - r)
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
  ctx.lineTo(x + r, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function makeTokenTemplate(
  id: string,
  name: string,
  shapeId: string,
  fill: string,
  ink = inkOn(fill),
): GamepackChipTemplate {
  const side = createDefaultSideConfig('circle')
  side.base.primaryColor = fill
  side.base.secondaryColor = fill
  side.base.strokeColor = ink
  side.base.strokeWidth = 6
  side.base.fillType = 'solid'
  side.stamps = [
    shapeStamp(shapeId, ink, 'center', 0.58),
  ]
  return {
    id,
    name,
    entityType: 'chip',
    flippable: false,
    canTakeToHand: true,
    recommendedHandSize: 1,
    config: {
      aspectW: 1,
      aspectH: 1,
      scale: 0.95,
      front: side,
    },
  }
}

function makeCardBack(
  id: string,
  name: string,
  primaryColor: string,
  secondaryColor: string,
  accentColor: string,
  label: string,
): GamepackChipBackTemplate {
  const visual = createDefaultSideConfig('card_rect')
  cardAnchor(visual)
  visual.base.fillType = 'pattern'
  visual.base.primaryColor = primaryColor
  visual.base.secondaryColor = secondaryColor
  visual.base.pattern = 'diagonal'
  visual.base.strokeColor = accentColor
  visual.base.strokeWidth = 6
  visual.stamps = [
    shapeStamp('spark4', accentColor, 'top', 0.35),
    textStamp(label, 'center', 44, accentColor),
    shapeStamp('spark4', accentColor, 'bottom', 0.35),
  ]
  return {
    id,
    name,
    shapeId: 'card_rect',
    aspectW: 2,
    aspectH: 3,
    visual,
  }
}

function scenePlacement(templateId: string, x: number, y: number, isFlipped = false): PackChipPlacement {
  return {
    instanceId: seedId(),
    templateId,
    worldPos: { x, y },
    rotation: 0,
    ...(isFlipped
      ? { isFlipped: true }
      : {}),
  }
}

/* ------------------------------- Го ------------------------------- */

export async function createGoBoardBlob(): Promise<Blob> {
  const canvas = new OffscreenCanvas(1200, 1200)
  const ctx = canvas.getContext('2d')!
  const background = ctx.createLinearGradient(0, 0, 1200, 1200)
  background.addColorStop(0, '#d9ad67')
  background.addColorStop(0.55, '#ca9851')
  background.addColorStop(1, '#bf8740')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, 1200, 1200)

  const margin = 90
  const step = (1200 - margin * 2) / 8
  ctx.strokeStyle = '#4a2e13'
  ctx.lineWidth = 5
  for (let index = 0; index < 9; index++) {
    const offset = margin + index * step
    ctx.beginPath()
    ctx.moveTo(offset, margin)
    ctx.lineTo(offset, 1200 - margin)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(margin, offset)
    ctx.lineTo(1200 - margin, offset)
    ctx.stroke()
  }
  ctx.lineWidth = 8
  ctx.strokeRect(margin, margin, 1200 - margin * 2, 1200 - margin * 2)

  ctx.fillStyle = '#4a2e13'
  for (const [row, col] of [
    [2, 2],
    [2, 6],
    [4, 4],
    [6, 2],
    [6, 6],
  ]) {
    ctx.beginPath()
    ctx.arc(margin + col! * step, margin + row! * step, 11, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.fillStyle = 'rgba(54, 32, 9, 0.7)'
  ctx.font = '600 27px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let index = 0; index < 9; index++) {
    ctx.fillText(String.fromCharCode(65 + index), margin + index * step, 43)
    ctx.fillText(String(9 - index), 40, margin + index * step)
  }
  return canvas.convertToBlob({ type: 'image/png' })
}

function goStoneTemplate(id: string, name: string, color: string, stroke: string): GamepackChipTemplate {
  const side = createDefaultSideConfig('circle')
  side.base.primaryColor = color
  side.base.secondaryColor = color
  side.base.strokeColor = stroke
  side.base.strokeWidth = 7
  side.base.fillType = 'pattern'
  side.base.pattern = 'diagonal'
  side.doubleStroke = { enabled: false, color: stroke, width: 0 }
  return {
    id,
    name,
    entityType: 'chip',
    kind: id,
    flippable: false,
    canTakeToHand: true,
    recommendedHandSize: 1,
    config: {
      aspectW: 1,
      aspectH: 1,
      scale: 0.9,
      front: side,
    },
  }
}

export function buildGoPack(boardAssetKey: string): TabletopGamepack {
  const chips = [
    goStoneTemplate('go-stone-black', 'Чёрный камень', '#1f2937', '#0b1220'),
    goStoneTemplate('go-stone-white', 'Белый камень', '#f8fafc', '#94a3b8'),
  ]
  const sceneChips: PackChipPlacement[] = []
  for (const templateId of ['go-stone-black', 'go-stone-white']) {
    for (let index = 0; index < 81; index++) {
      sceneChips.push(scenePlacement(templateId, 21, templateId === 'go-stone-black'
        ? 5
        : 13))
    }
  }
  const field: GamepackFieldTemplate = {
    id: 'go-board-9x9',
    name: 'Доска го 9×9',
    fieldAssetKey: boardAssetKey,
    patternType: 'stretch',
    defaultSize: { x: 18, y: 18 },
  }
  return {
    id: GO_PACK_ID,
    name: 'Го (9×9)',
    description: 'Доска 9×9, 81 чёрный и 81 белый камень в запасе. Правила ведутся вручную.',
    coverAssetKey: boardAssetKey,
    version: '1.0.0',
    updatedAt: Date.now(),
    maxActivePlayers: 2,
    fieldTemplates: [field],
    chipBacks: [],
    chips,
    teams: [],
    sceneFields: [
      {
        instanceId: seedId(),
        templateId: field.id,
        worldPos: { x: 0, y: 0 },
        size: { ...field.defaultSize },
        rotation: 0,
        zIndex: 0,
      },
    ],
    sceneChips,
  }
}

/* ------------------------------ Алиас ----------------------------- */

const ALIAS_CATEGORIES = [
  {
    id: 'people',
    name: 'Люди',
    color: '#fde68a',
    accent: '#8a5a10',
    words: [
      'АКТЁР',
      'ВРАЧ',
      'ПОЖАРНЫЙ',
      'УЧИТЕЛЬ',
      'КОСМОНАВТ',
      'ПОВАР',
      'ПИРАТ',
      'РЫЦАРЬ',
      'ДЕТЕКТИВ',
      'ВОЛШЕБНИК',
      'ПЕНСИОНЕР',
      'БЛОГЕР',
      'ШПИОН',
      'СТЮАРД',
      'ПАРИКМАХЕР',
      'ВЕТЕРИНАР',
      'ФОТОГРАФ',
      'СПОРТСМЕН',
      'ПРОДАВЕЦ',
      'ПРОГРАММИСТ',
    ],
  },
  {
    id: 'actions',
    name: 'Действия',
    color: '#bbf7d0',
    accent: '#14532d',
    words: [
      'ПРЫГАТЬ',
      'ПЛАВАТЬ',
      'СМЕЯТЬСЯ',
      'ЧИХАТЬ',
      'ТАНЦЕВАТЬ',
      'ГОТОВИТЬ',
      'ЛЕТАТЬ',
      'КРИЧАТЬ',
      'СПАТЬ',
      'ОПАЗДЫВАТЬ',
      'ПРОСЫПАТЬСЯ',
      'ОБНИМАТЬСЯ',
      'ФОТОГРАФИРОВАТЬ',
      'ПЕРЕПЛЫТЬ',
      'ПОЗДОРОВАТЬСЯ',
      'ПОДСКАЛЬЗЫВАТЬСЯ',
      'ЖОНГЛИРОВАТЬ',
      'ПРЯТАТЬСЯ',
      'ЧИНИТЬ',
      'ДУМАТЬ',
    ],
  },
  {
    id: 'things',
    name: 'Вещи',
    color: '#bfdbfe',
    accent: '#1e3a8a',
    words: [
      'ЗОНТ',
      'ЧЕМОДАН',
      'ХОЛОДИЛЬНИК',
      'КАРУСЕЛЬ',
      'ГИТАРА',
      'ПЫЛЕСОС',
      'БИНОКЛЬ',
      'ТЕЛЕФОН',
      'ПОДУШКА',
      'БАТАРЕЙКА',
      'МОРОЖЕНОЕ',
      'РЮКЗАК',
      'ФОНАРИК',
      'КАЛЕНДАРЬ',
      'КЛЮЧ',
      'КНИГА',
      'ЧАСЫ',
      'ЗЕРКАЛО',
      'ШОКОЛАД',
      'ПАРАШЮТ',
    ],
  },
  {
    id: 'nature',
    name: 'Природа',
    color: '#fecdd3',
    accent: '#881337',
    words: [
      'ВУЛКАН',
      'РАДУГА',
      'МОЛНИЯ',
      'ЗАКАТ',
      'ПУСТЫНЯ',
      'ВОДОПАД',
      'СНЕГОПАД',
      'ЛЕДНИК',
      'ТАЙГА',
      'ОЗЕРО',
      'ВОЛНА',
      'ГРОЗА',
      'ТУМАН',
      'КОМЕТА',
      'ОСТРОВ',
      'ДЖУНГЛИ',
      'ПЕЩЕРА',
      'ЗЕМЛЕТРЯСЕНИЕ',
      'СОЛНЦЕ',
      'ПЛАНЕТА',
    ],
  },
] as const

function aliasWordSize(word: string): number {
  return Math.max(18, Math.min(54, Math.floor(300 / word.length)))
}

export async function createAliasCoverBlob(): Promise<Blob> {
  const canvas = new OffscreenCanvas(1000, 625)
  const ctx = canvas.getContext('2d')!
  const background = ctx.createLinearGradient(0, 0, 1000, 625)
  background.addColorStop(0, '#0f2f35')
  background.addColorStop(1, '#164e52')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, 1000, 625)

  ctx.strokeStyle = '#f3c667'
  ctx.lineWidth = 6
  ctx.strokeRect(28, 28, 944, 569)
  ctx.strokeStyle = 'rgba(243, 198, 103, 0.32)'
  ctx.lineWidth = 2
  ctx.strokeRect(42, 42, 916, 541)

  ctx.save()
  ctx.translate(500, 306)
  ctx.rotate(-0.07)
  ctx.fillStyle = '#fff7e6'
  roundedRect(ctx, -250, -154, 500, 308, 28)
  ctx.fill()
  ctx.strokeStyle = '#f3c667'
  ctx.lineWidth = 8
  ctx.stroke()
  ctx.fillStyle = '#143238'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '900 86px system-ui, sans-serif'
  ctx.fillText('ALIAS', 0, -48)
  ctx.font = '700 30px system-ui, sans-serif'
  ctx.fillText('УГАДАЙ СЛОВО', 0, 26)
  ctx.font = '600 21px system-ui, sans-serif'
  ctx.fillStyle = '#8a5a10'
  ctx.fillText('ЛЮДИ  ·  ДЕЙСТВИЯ  ·  ВЕЩИ  ·  ПРИРОДА', 0, 84)
  ctx.restore()

  ctx.fillStyle = '#f3c667'
  ctx.font = '700 26px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('КОМАНДА A', 265, 552)
  ctx.fillText('КОМАНДА Б', 735, 552)
  return canvas.convertToBlob({ type: 'image/png' })
}

export function buildAliasPack(coverAssetKey: string): TabletopGamepack {
  const back = makeCardBack('alias-back', 'Рубашка Алиас', '#0b3b45', '#155e75', '#fbbf24', 'ALIAS')
  const chips: GamepackChipTemplate[] = []
  const sceneChips: PackChipPlacement[] = []

  for (const category of ALIAS_CATEGORIES) {
    category.words.forEach((word, index) => {
      const side = createDefaultSideConfig('card_rect')
      cardAnchor(side)
      side.base.primaryColor = category.color
      side.base.secondaryColor = category.color
      side.base.strokeColor = category.accent
      side.base.strokeWidth = 5
      side.stamps = [
        textStamp('ALIAS', 'top', 17, category.accent),
        textStamp(word, 'center', aliasWordSize(word), category.accent),
        textStamp(category.name.toUpperCase(), 'bottom', 20, category.accent),
      ]
      const templateId = `alias-word-${category.id}-${index}`
      chips.push({
        id: templateId,
        name: word,
        entityType: 'card',
        kind: 'alias-deck',
        flippable: true,
        canTakeToHand: true,
        recommendedHandSize: 1,
        backId: back.id,
        config: {
          aspectW: 2,
          aspectH: 3,
          scale: 1,
          front: side,
        },
      })
      sceneChips.push(scenePlacement(templateId, 22, 6, true))
    })
  }

  const field: GamepackFieldTemplate = {
    id: 'alias-table',
    name: 'Стол Алиаса',
    fieldAssetKey: coverAssetKey,
    patternType: 'stretch',
    defaultSize: { x: 20, y: 12.5 },
  }
  return {
    id: ALIAS_PACK_ID,
    name: 'Алиас (Русский)',
    description: '80 слов в 4 категориях. Тяните карту в руку открытой — её видит объясняющий и не видят остальные.',
    coverAssetKey,
    version: '1.0.0',
    updatedAt: Date.now(),
    maxActivePlayers: 8,
    fieldTemplates: [field],
    chipBacks: [back],
    chips,
    teams: [
      {
        id: 'alias-team-a',
        name: 'Команда А',
        color: '#fbbf24',
        canDraw: false,
      },
      {
        id: 'alias-team-b',
        name: 'Команда Б',
        color: '#38bdf8',
        canDraw: false,
      },
    ],
    sceneFields: [
      {
        instanceId: seedId(),
        templateId: field.id,
        worldPos: { x: 0, y: 0 },
        size: { ...field.defaultSize },
        rotation: 0,
        zIndex: 0,
      },
    ],
    sceneChips,
  }
}

/* ------------------------------ Ханаби ----------------------------- */

const HANABI_COLORS = [
  {
    id: 'white',
    name: 'Белый',
    fill: '#f8fafc',
    ink: '#334155',
  },
  {
    id: 'red',
    name: 'Красный',
    fill: '#dc2626',
    ink: '#fff7ed',
  },
  {
    id: 'blue',
    name: 'Синий',
    fill: '#2563eb',
    ink: '#eff6ff',
  },
  {
    id: 'green',
    name: 'Зелёный',
    fill: '#16a34a',
    ink: '#f0fdf4',
  },
  {
    id: 'yellow',
    name: 'Жёлтый',
    fill: '#eab308',
    ink: '#3f2f0a',
  },
] as const
const HANABI_COUNTS = [3, 2, 2, 2, 1] as const

export async function createHanabiMatBlob(): Promise<Blob> {
  const canvas = new OffscreenCanvas(1200, 750)
  const ctx = canvas.getContext('2d')!
  const background = ctx.createLinearGradient(0, 0, 1200, 750)
  background.addColorStop(0, '#0f172a')
  background.addColorStop(1, '#312e81')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, 1200, 750)

  ctx.strokeStyle = '#818cf8'
  ctx.lineWidth = 4
  ctx.strokeRect(26, 26, 1148, 698)

  ctx.fillStyle = '#f8fafc'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '900 74px system-ui, sans-serif'
  ctx.fillText('ХАНАБИ', 600, 92)
  ctx.fillStyle = '#c7d2fe'
  ctx.font = '600 24px system-ui, sans-serif'
  ctx.fillText('КООПЕРАТИВНАЯ ИГРА · 50 КАРТ · 5 ЦВЕТОВ', 600, 142)

  HANABI_COLORS.forEach((color, index) => {
    const x = 190 + index * 205
    ctx.fillStyle = color.fill
    ctx.beginPath()
    ctx.arc(x, 248, 56, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#f8fafc'
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.fillStyle = color.fill
    ctx.font = '700 26px system-ui, sans-serif'
    ctx.fillText(color.name.toUpperCase(), x, 330)
    for (let value = 1; value <= 5; value++) {
      ctx.fillStyle = value === 1
        ? color.fill
        : 'rgba(248,250,252,0.16)'
      ctx.beginPath()
      ctx.arc(x - 68 + (value - 1) * 34, 374, 13, 0, Math.PI * 2)
      ctx.fill()
    }
  })

  ctx.fillStyle = '#e0e7ff'
  ctx.font = '600 25px system-ui, sans-serif'
  ctx.fillText('Берите карты в руку в ЗАКРЫТУЮ: свои значения вы не видите, но видите чужие.', 600, 470)
  ctx.fillStyle = '#c7d2fe'
  ctx.font = '500 22px system-ui, sans-serif'
  ctx.fillText('Подсказка называет цвет или число. 8 подсказок и 3 ошибки — на фишках ниже.', 600, 512)
  ctx.fillStyle = '#fbbf24'
  ctx.font = '700 22px system-ui, sans-serif'
  ctx.fillText('Ошибок: 3        Подсказок: 8', 600, 580)
  return canvas.convertToBlob({ type: 'image/png' })
}

function hanabiCardSide(color: (typeof HANABI_COLORS)[number], value: number): ChipSideConfig {
  const side = createDefaultSideConfig('card_rect')
  cardAnchor(side)
  side.base.primaryColor = color.fill
  side.base.secondaryColor = color.fill
  side.base.strokeColor = color.id === 'white'
    ? '#64748b'
    : '#f8fafc'
  side.base.strokeWidth = 6
  side.stamps = [
    textStamp('ХАНАБИ', 'top', 18, color.ink),
    textStamp(String(value), 'center', 110, color.ink),
    textStamp(color.name.toUpperCase(), 'bottom', 21, color.ink),
  ]
  return side
}

export function buildHanabiPack(matAssetKey: string): TabletopGamepack {
  const back = makeCardBack('hanabi-back', 'Рубашка Ханаби', '#1e1b4b', '#4338ca', '#fde68a', 'ХАНАБИ')
  const chips: GamepackChipTemplate[] = []
  const sceneChips: PackChipPlacement[] = []

  HANABI_COLORS.forEach((color) => {
    for (let value = 1; value <= 5; value++) {
      const templateId = `hanabi-${color.id}-${value}`
      chips.push({
        id: templateId,
        name: `${value} · ${color.name}`,
        entityType: 'card',
        kind: 'hanabi-deck',
        flippable: true,
        canTakeToHand: true,
        recommendedHandSize: 1,
        backId: back.id,
        config: {
          aspectW: 2,
          aspectH: 3,
          scale: 1,
          front: hanabiCardSide(color, value),
        },
      })
      for (let copy = 0; copy < HANABI_COUNTS[value - 1]!; copy++)
        sceneChips.push(scenePlacement(templateId, 21, 5, true))
    }
  })

  chips.push(makeTokenTemplate('hanabi-hint', 'Подсказка', 'spark4', '#0284c7'))
  chips.push(makeTokenTemplate('hanabi-error', 'Ошибка', 'flame', '#b91c1c'))
  for (let index = 0; index < 8; index++)
    sceneChips.push(scenePlacement('hanabi-hint', 19.5 + (index % 4) * 1.3, 8.8 + Math.floor(index / 4) * 1.3))
  for (let index = 0; index < 3; index++)
    sceneChips.push(scenePlacement('hanabi-error', 19.5 + index * 1.3, 12 + 1.1))

  const field: GamepackFieldTemplate = {
    id: 'hanabi-guide',
    name: 'Памятка Ханаби',
    fieldAssetKey: matAssetKey,
    patternType: 'stretch',
    defaultSize: { x: 18, y: 11.25 },
  }
  return {
    id: HANABI_PACK_ID,
    name: 'Ханаби',
    description: 'Кооперативная Ханаби: 50 карт пяти цветов, 8 подсказок и 3 ошибки. Берите карты в руку в закрытую — свои значения скрыты, чужие видны.',
    coverAssetKey: matAssetKey,
    version: '1.0.0',
    updatedAt: Date.now(),
    maxActivePlayers: 5,
    fieldTemplates: [field],
    chipBacks: [back],
    chips,
    teams: [],
    sceneFields: [
      {
        instanceId: seedId(),
        templateId: field.id,
        worldPos: { x: 0, y: 0 },
        size: { ...field.defaultSize },
        rotation: 0,
        zIndex: 0,
      },
    ],
    sceneChips,
  }
}

/* ------------------------------ D&D ------------------------------- */

const HERO_TOKENS = [
  {
    id: 'warrior',
    name: 'Воин',
    shape: 'sword',
    fill: '#991b1b',
  },
  {
    id: 'paladin',
    name: 'Паладин',
    shape: 'holy',
    fill: '#b45309',
  },
  {
    id: 'barbarian',
    name: 'Варвар',
    shape: 'battle_axe',
    fill: '#9a3412',
  },
  {
    id: 'rogue',
    name: 'Плут',
    shape: 'dagger',
    fill: '#334155',
  },
  {
    id: 'ranger',
    name: 'Следопыт',
    shape: 'bow',
    fill: '#166534',
  },
  {
    id: 'mage',
    name: 'Маг',
    shape: 'wand',
    fill: '#6d28d9',
  },
  {
    id: 'cleric',
    name: 'Жрец',
    shape: 'ankh',
    fill: '#ca8a04',
  },
  {
    id: 'bard',
    name: 'Бард',
    shape: 'feather',
    fill: '#be185d',
  },
  {
    id: 'druid',
    name: 'Друид',
    shape: 'leaf',
    fill: '#15803d',
  },
  {
    id: 'warlock',
    name: 'Колдун',
    shape: 'eye',
    fill: '#4c1d95',
  },
  {
    id: 'monk',
    name: 'Монах',
    shape: 'fist',
    fill: '#0f766e',
  },
  {
    id: 'artificer',
    name: 'Артефактор',
    shape: 'gear',
    fill: '#475569',
  },
  {
    id: 'blacksmith',
    name: 'Кузнец',
    shape: 'warhammer',
    fill: '#713f12',
  },
  {
    id: 'innkeeper',
    name: 'Трактирщик',
    shape: 'potion',
    fill: '#a16207',
  },
  {
    id: 'merchant',
    name: 'Купец',
    shape: 'coin',
    fill: '#92400e',
  },
  {
    id: 'guard',
    name: 'Стражник',
    shape: 'helmet',
    fill: '#1d4ed8',
  },
  {
    id: 'monarch',
    name: 'Монарх',
    shape: 'crown',
    fill: '#9f1239',
  },
  {
    id: 'alchemist',
    name: 'Алхимик',
    shape: 'potion',
    fill: '#0f766e',
  },
  {
    id: 'traveler',
    name: 'Путник',
    shape: 'footprint',
    fill: '#57534e',
  },
  {
    id: 'hero',
    name: 'Герой',
    shape: 'star5',
    fill: '#dc2626',
  },
] as const

const CITY_TOKENS = [
  {
    id: 'city',
    name: 'Город',
    shape: 'castle',
    fill: '#92400e',
  },
  {
    id: 'village',
    name: 'Деревня',
    shape: 'house',
    fill: '#a16207',
  },
  {
    id: 'tavern',
    name: 'Таверна',
    shape: 'potion',
    fill: '#9a3412',
  },
  {
    id: 'forge',
    name: 'Кузница',
    shape: 'warhammer',
    fill: '#78350f',
  },
  {
    id: 'temple',
    name: 'Храм',
    shape: 'ankh',
    fill: '#6d28d9',
  },
  {
    id: 'market',
    name: 'Рынок',
    shape: 'coin',
    fill: '#b45309',
  },
  {
    id: 'townhall',
    name: 'Ратуша',
    shape: 'scroll',
    fill: '#1e40af',
  },
  {
    id: 'guild',
    name: 'Гильдия',
    shape: 'crown',
    fill: '#7e22ce',
  },
  {
    id: 'port',
    name: 'Порт',
    shape: 'anchor',
    fill: '#0369a1',
  },
  {
    id: 'fortress',
    name: 'Крепость',
    shape: 'shield',
    fill: '#475569',
  },
  {
    id: 'tower',
    name: 'Башня',
    shape: 'tower',
    fill: '#3f3f46',
  },
  {
    id: 'bridge',
    name: 'Мост',
    shape: 'bridge',
    fill: '#78350f',
  },
  {
    id: 'ruins',
    name: 'Руины',
    shape: 'skull',
    fill: '#57534e',
  },
  {
    id: 'cave',
    name: 'Пещера',
    shape: 'mountain',
    fill: '#44403c',
  },
  {
    id: 'forest_place',
    name: 'Лес',
    shape: 'tree',
    fill: '#166534',
  },
  {
    id: 'library',
    name: 'Библиотека',
    shape: 'book',
    fill: '#1e3a8a',
  },
  {
    id: 'arena',
    name: 'Арена',
    shape: 'target',
    fill: '#7f1d1d',
  },
  {
    id: 'graveyard',
    name: 'Кладбище',
    shape: 'ghost',
    fill: '#312e81',
  },
  {
    id: 'mine',
    name: 'Шахта',
    shape: 'gem',
    fill: '#475569',
  },
  {
    id: 'road',
    name: 'Дорога',
    shape: 'map',
    fill: '#854d0e',
  },
] as const

const WILD_ANIMALS = [
  {
    id: 'wolf',
    name: 'Волк',
    shape: 'paw',
    fill: '#57534e',
  },
  {
    id: 'bear',
    name: 'Медведь',
    shape: 'paw',
    fill: '#78350f',
  },
  {
    id: 'boar',
    name: 'Кабан',
    shape: 'paw',
    fill: '#7c2d12',
  },
  {
    id: 'deer',
    name: 'Олень',
    shape: 'footprint',
    fill: '#854d0e',
  },
  {
    id: 'eagle',
    name: 'Орёл',
    shape: 'bird',
    fill: '#1e293b',
  },
  {
    id: 'owl',
    name: 'Сова',
    shape: 'eye',
    fill: '#3f3f46',
  },
  {
    id: 'snake',
    name: 'Змея',
    shape: 'snake',
    fill: '#15803d',
  },
  {
    id: 'spider',
    name: 'Паук',
    shape: 'spider',
    fill: '#1f2937',
  },
  {
    id: 'rat',
    name: 'Крыса',
    shape: 'paw',
    fill: '#6b7280',
  },
  {
    id: 'horse',
    name: 'Лошадь',
    shape: 'horse',
    fill: '#78350f',
  },
  {
    id: 'frog',
    name: 'Лягушка',
    shape: 'frog',
    fill: '#4d7c0f',
  },
  {
    id: 'shark',
    name: 'Акула',
    shape: 'fish',
    fill: '#0369a1',
  },
  {
    id: 'fish',
    name: 'Рыба',
    shape: 'fish',
    fill: '#0e7490',
  },
  {
    id: 'mushroom',
    name: 'Гриб',
    shape: 'mushroom',
    fill: '#a16207',
  },
] as const

const WILD_MONSTERS = [
  {
    id: 'goblin',
    name: 'Гоблин',
    shape: 'goblin',
    fill: '#166534',
  },
  {
    id: 'orc',
    name: 'Орк',
    shape: 'goblin',
    fill: '#365314',
  },
  {
    id: 'troll',
    name: 'Тролль',
    shape: 'fist',
    fill: '#4d7c0f',
  },
  {
    id: 'ogre',
    name: 'Огр',
    shape: 'mace',
    fill: '#713f12',
  },
  {
    id: 'dragon',
    name: 'Дракон',
    shape: 'dragon',
    fill: '#991b1b',
  },
  {
    id: 'wyvern',
    name: 'Виверна',
    shape: 'dragon',
    fill: '#b45309',
  },
  {
    id: 'lich',
    name: 'Лич',
    shape: 'skull',
    fill: '#4c1d95',
  },
  {
    id: 'skeleton',
    name: 'Скелет',
    shape: 'skull',
    fill: '#64748b',
  },
  {
    id: 'zombie',
    name: 'Зомби',
    shape: 'footprint',
    fill: '#4d7c0f',
  },
  {
    id: 'ghost',
    name: 'Призрак',
    shape: 'ghost',
    fill: '#1e3a8a',
  },
  {
    id: 'vampire',
    name: 'Вампир',
    shape: 'bat',
    fill: '#7f1d1d',
  },
  {
    id: 'beholder',
    name: 'Бехолдер',
    shape: 'eye',
    fill: '#581c87',
  },
  {
    id: 'slime',
    name: 'Слизь',
    shape: 'slime',
    fill: '#65a30d',
  },
  {
    id: 'mimic',
    name: 'Мимик',
    shape: 'chest',
    fill: '#78350f',
  },
  {
    id: 'werewolf',
    name: 'Оборотень',
    shape: 'paw',
    fill: '#374151',
  },
  {
    id: 'hydra',
    name: 'Гидра',
    shape: 'snake',
    fill: '#166534',
  },
] as const

const WILD_PLACES = [
  {
    id: 'forest',
    name: 'Лес',
    shape: 'tree',
    fill: '#15803d',
  },
  {
    id: 'swamp',
    name: 'Болото',
    shape: 'water_wave',
    fill: '#166534',
  },
  {
    id: 'river',
    name: 'Река',
    shape: 'water_wave',
    fill: '#0369a1',
  },
  {
    id: 'lake',
    name: 'Озеро',
    shape: 'drop_round',
    fill: '#0284c7',
  },
  {
    id: 'mountains',
    name: 'Горы',
    shape: 'mountain',
    fill: '#64748b',
  },
  {
    id: 'cave',
    name: 'Пещера',
    shape: 'mountain',
    fill: '#44403c',
  },
  {
    id: 'camp',
    name: 'Лагерь',
    shape: 'campfire',
    fill: '#c2410c',
  },
  {
    id: 'ruins',
    name: 'Руины',
    shape: 'tower',
    fill: '#6b7280',
  },
  {
    id: 'bridge',
    name: 'Мост',
    shape: 'bridge',
    fill: '#78350f',
  },
  {
    id: 'road',
    name: 'Дорога',
    shape: 'map',
    fill: '#a16207',
  },
  {
    id: 'fog',
    name: 'Туман',
    shape: 'cloud',
    fill: '#64748b',
  },
  {
    id: 'storm',
    name: 'Гроза',
    shape: 'bolt',
    fill: '#ca8a04',
  },
  {
    id: 'treasure',
    name: 'Сокровище',
    shape: 'chest',
    fill: '#b45309',
  },
  {
    id: 'lair',
    name: 'Логово',
    shape: 'skull',
    fill: '#57534e',
  },
  {
    id: 'hut',
    name: 'Хижина',
    shape: 'house',
    fill: '#78350f',
  },
  {
    id: 'shrine',
    name: 'Храм',
    shape: 'ankh',
    fill: '#6d28d9',
  },
] as const

function makeDndDicePresets(): DiceRollPreset[] {
  return [
    createDicePreset('Проверка (d20)', [
      { count: 1, die: 20 },
    ]),
    createDicePreset('Атака (d20 + 5)', [
      { count: 1, die: 20 },
    ], 5),
    createDicePreset('Урон (2d6)', [
      { count: 2, die: 6 },
    ]),
    createDicePreset('Инициатива (d20)', [
      { count: 1, die: 20 },
    ]),
  ]
}

function drawPine(ctx: OffscreenCanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  ctx.fillStyle = color
  ctx.fillRect(x - size * 0.08, y, size * 0.16, size * 0.55)
  ctx.beginPath()
  ctx.moveTo(x, y - size)
  ctx.lineTo(x + size * 0.55, y - size * 0.15)
  ctx.lineTo(x - size * 0.55, y - size * 0.15)
  ctx.closePath()
  ctx.fill()
}

function drawMountain(ctx: OffscreenCanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x, y - size)
  ctx.lineTo(x + size, y + size * 0.45)
  ctx.lineTo(x - size, y + size * 0.45)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(248, 250, 252, 0.78)'
  ctx.beginPath()
  ctx.moveTo(x, y - size)
  ctx.lineTo(x + size * 0.35, y - size * 0.36)
  ctx.lineTo(x, y - size * 0.5)
  ctx.lineTo(x - size * 0.3, y - size * 0.3)
  ctx.closePath()
  ctx.fill()
}

function drawCompass(ctx: OffscreenCanvasRenderingContext2D, x: number, y: number, radius: number): void {
  ctx.strokeStyle = '#6b4b28'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#6b4b28'
  ctx.beginPath()
  ctx.moveTo(x, y - radius * 0.88)
  ctx.lineTo(x + radius * 0.22, y)
  ctx.lineTo(x, y + radius * 0.88)
  ctx.lineTo(x - radius * 0.22, y)
  ctx.closePath()
  ctx.fill()
}

export async function createHeroesMapBlob(): Promise<Blob> {
  const canvas = new OffscreenCanvas(1600, 1000)
  const ctx = canvas.getContext('2d')!
  const background = ctx.createLinearGradient(0, 0, 1600, 1000)
  background.addColorStop(0, '#ecdbb7')
  background.addColorStop(1, '#d5bd91')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, 1600, 1000)
  for (let index = 0; index < 1600; index++) {
    ctx.fillStyle = index % 2 === 0
      ? 'rgba(95, 68, 35, 0.035)'
      : 'rgba(255, 250, 230, 0.05)'
    ctx.fillRect((index * 173) % 1600, (index * 311) % 1000, 2, 2)
  }
  ctx.strokeStyle = '#694a27'
  ctx.lineWidth = 18
  ctx.strokeRect(25, 25, 1550, 950)
  ctx.strokeStyle = '#b3915f'
  ctx.lineWidth = 4
  ctx.strokeRect(45, 45, 1510, 910)

  ctx.strokeStyle = '#7fbfcc'
  ctx.lineWidth = 86
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(1300, -30)
  ctx.bezierCurveTo(1180, 260, 1430, 520, 1220, 1030)
  ctx.stroke()
  ctx.strokeStyle = '#a5d9e0'
  ctx.lineWidth = 20
  ctx.stroke()

  ctx.strokeStyle = '#a5804d'
  ctx.lineWidth = 24
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.moveTo(90, 590)
  ctx.bezierCurveTo(360, 490, 490, 660, 760, 545)
  ctx.bezierCurveTo(950, 470, 1090, 560, 1270, 505)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(760, 545)
  ctx.bezierCurveTo(820, 730, 710, 800, 640, 930)
  ctx.stroke()

  const blocks = [
    {
      x: 330,
      y: 310,
      w: 290,
      h: 170,
      label: 'РЫНОК',
    },
    {
      x: 680,
      y: 235,
      w: 250,
      h: 190,
      label: 'РАТУША',
    },
    {
      x: 990,
      y: 250,
      w: 250,
      h: 150,
      label: 'ХРАМ',
    },
    {
      x: 430,
      y: 735,
      w: 270,
      h: 150,
      label: 'КУЗНИЦА',
    },
    {
      x: 870,
      y: 705,
      w: 270,
      h: 170,
      label: 'ТАВЕРНА',
    },
    {
      x: 1200,
      y: 700,
      w: 220,
      h: 190,
      label: 'ПОРТ',
    },
  ]
  for (const block of blocks) {
    ctx.fillStyle = 'rgba(246, 226, 190, 0.93)'
    roundedRect(ctx, block.x, block.y, block.w, block.h, 20)
    ctx.fill()
    ctx.strokeStyle = '#8f6b40'
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.fillStyle = '#6b4b28'
    ctx.font = '800 34px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(block.label, block.x + block.w / 2, block.y + block.h / 2)
  }

  for (let index = 0; index < 14; index++)
    drawPine(ctx, 86 + (index % 3) * 72, 250 + Math.floor(index / 3) * 85, 40, '#53794c')
  drawMountain(ctx, 1330, 170, 84, '#8a8378')
  drawMountain(ctx, 1450, 185, 68, '#999184')
  drawCompass(ctx, 1440, 850, 72)

  ctx.fillStyle = '#50371c'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = '900 70px system-ui, sans-serif'
  ctx.fillText('ГЕРОИ И ГОРОДА', 80, 128)
  ctx.font = '600 27px system-ui, sans-serif'
  ctx.fillStyle = '#7c5b33'
  ctx.fillText('D&D · карта для приключений', 84, 175)
  return canvas.convertToBlob({ type: 'image/png' })
}

export async function createWildsMapBlob(): Promise<Blob> {
  const canvas = new OffscreenCanvas(1600, 1000)
  const ctx = canvas.getContext('2d')!
  const background = ctx.createLinearGradient(0, 0, 1600, 1000)
  background.addColorStop(0, '#d7e2bd')
  background.addColorStop(1, '#a7bf8b')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, 1600, 1000)
  for (let index = 0; index < 1300; index++) {
    ctx.fillStyle = index % 2 === 0
      ? 'rgba(42, 74, 35, 0.045)'
      : 'rgba(248, 255, 225, 0.06)'
    ctx.fillRect((index * 197) % 1600, (index * 311) % 1000, 2, 2)
  }
  ctx.strokeStyle = '#3e5834'
  ctx.lineWidth = 18
  ctx.strokeRect(25, 25, 1550, 950)
  ctx.strokeStyle = '#8ba87b'
  ctx.lineWidth = 4
  ctx.strokeRect(45, 45, 1510, 910)

  ctx.fillStyle = '#76b8cf'
  ctx.beginPath()
  ctx.ellipse(1140, 720, 270, 135, -0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#b3dce6'
  ctx.lineWidth = 10
  ctx.stroke()
  ctx.strokeStyle = '#4f9fbe'
  ctx.lineWidth = 60
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(1280, 60)
  ctx.bezierCurveTo(1120, 260, 1260, 450, 1040, 620)
  ctx.stroke()

  const mountainPoints: Array<[number, number, number]> = [
    [240, 330, 70],
    [310, 500, 62],
    [165, 560, 50],
    [360, 250, 54],
    [260, 680, 66],
    [470, 180, 48],
  ]
  for (const [x, y, size] of mountainPoints)
    drawMountain(ctx, x + 220, y, size, '#6d746a')
  for (let index = 0; index < 22; index++)
    drawPine(ctx, 110 + (index % 6) * 76, 260 + Math.floor(index / 6) * 95, 38, '#346442')

  ctx.fillStyle = 'rgba(71, 140, 117, 0.7)'
  for (let index = 0; index < 9; index++) {
    ctx.beginPath()
    ctx.ellipse(1040 + (index % 3) * 140, 250 + Math.floor(index / 3) * 92, 62, 31, 0.2, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.strokeStyle = '#a68c55'
  ctx.lineWidth = 18
  ctx.setLineDash([35, 25])
  ctx.beginPath()
  ctx.moveTo(230, 850)
  ctx.bezierCurveTo(590, 770, 720, 550, 980, 545)
  ctx.bezierCurveTo(1190, 540, 1190, 380, 1430, 310)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.fillStyle = '#30492b'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = '900 70px system-ui, sans-serif'
  ctx.fillText('ДИКИЕ ЗЕМЛИ', 82, 130)
  ctx.font = '600 27px system-ui, sans-serif'
  ctx.fillStyle = '#4e6b40'
  ctx.fillText('D&D · звери, монстры и дикая местность', 86, 177)

  const labels: Array<[string, number, number]> = [
    ['ЛЕС', 230, 780],
    ['БОЛОТО', 1090, 330],
    ['ОЗЕРО', 1120, 875],
    ['РУИНЫ', 1310, 555],
    ['ЛАГЕРЬ', 530, 620],
  ]
  for (const [text, x, y] of labels) {
    ctx.fillStyle = '#33492b'
    ctx.font = '700 30px system-ui, sans-serif'
    ctx.fillText(text, x, y)
  }
  drawCompass(ctx, 1440, 850, 72)
  return canvas.convertToBlob({ type: 'image/png' })
}

function tokenList(prefix: string, raw: readonly { id: string, name: string, shape: string, fill: string }[], chips: GamepackChipTemplate[]): string[] {
  return raw.map((entry) => {
    const id = `${prefix}-${entry.id}`
    chips.push(makeTokenTemplate(id, entry.name, entry.shape, entry.fill))
    return id
  })
}

function scatterTokens(templateIds: string[], scene: PackChipPlacement[], startY: number): void {
  const columns = 12
  templateIds.forEach((templateId, index) => {
    scene.push(scenePlacement(templateId, 1.25 + (index % columns) * 2.05, startY + Math.floor(index / columns) * 2.05))
  })
}

export function buildDndHeroesPack(mapAssetKey: string): TabletopGamepack {
  const chips: GamepackChipTemplate[] = []
  const heroes = tokenList('dnd-hero', HERO_TOKENS, chips)
  const cities = tokenList('dnd-city', CITY_TOKENS, chips)
  const sceneChips: PackChipPlacement[] = []
  scatterTokens(heroes, sceneChips, 17.4)
  scatterTokens(cities, sceneChips, 21.7)
  const field: GamepackFieldTemplate = {
    id: 'dnd-heroes-map',
    name: 'Карта города и окрестностей',
    fieldAssetKey: mapAssetKey,
    patternType: 'stretch',
    defaultSize: { x: 26, y: 16 },
  }
  return {
    id: DND_HEROES_PACK_ID,
    name: 'D&D: Герои и города',
    description: '20 героев и персонажей, 20 городских локаций, карта города и d20-пресеты для проверок, атаки, урона и инициативы.',
    coverAssetKey: mapAssetKey,
    version: '1.0.0',
    updatedAt: Date.now(),
    maxActivePlayers: 6,
    dicePresets: makeDndDicePresets(),
    fieldTemplates: [field],
    chipBacks: [],
    chips,
    teams: [],
    sceneFields: [
      {
        instanceId: seedId(),
        templateId: field.id,
        worldPos: { x: 0, y: 0 },
        size: { ...field.defaultSize },
        rotation: 0,
        zIndex: 0,
      },
    ],
    sceneChips,
  }
}

export function buildDndWildsPack(mapAssetKey: string): TabletopGamepack {
  const chips: GamepackChipTemplate[] = []
  const animals = tokenList('dnd-animal', WILD_ANIMALS, chips)
  const monsters = tokenList('dnd-monster', WILD_MONSTERS, chips)
  const places = tokenList('dnd-wild', WILD_PLACES, chips)
  const sceneChips: PackChipPlacement[] = []
  scatterTokens(animals, sceneChips, 17.4)
  scatterTokens(monsters, sceneChips, 21.5)
  scatterTokens(places, sceneChips, 25.6)
  const field: GamepackFieldTemplate = {
    id: 'dnd-wilds-map',
    name: 'Карта диких земель',
    fieldAssetKey: mapAssetKey,
    patternType: 'stretch',
    defaultSize: { x: 26, y: 16 },
  }
  return {
    id: DND_WILDS_PACK_ID,
    name: 'D&D: Звери и дикие земли',
    description: '14 зверей, 16 монстров, 16 локаций дикой местности, карта и d20-пресеты для проверок, атаки, урона и инициативы.',
    coverAssetKey: mapAssetKey,
    version: '1.0.0',
    updatedAt: Date.now(),
    maxActivePlayers: 6,
    dicePresets: makeDndDicePresets(),
    fieldTemplates: [field],
    chipBacks: [],
    chips,
    teams: [],
    sceneFields: [
      {
        instanceId: seedId(),
        templateId: field.id,
        worldPos: { x: 0, y: 0 },
        size: { ...field.defaultSize },
        rotation: 0,
        zIndex: 0,
      },
    ],
    sceneChips,
  }
}

export async function ensureContextGamepacks(): Promise<void> {
  if (!await tabletopDbService.getPack(GO_PACK_ID)) {
    const boardBlob = await createGoBoardBlob()
    const boardAssetKey = 'tabletop-builtin-go-board-v1'
    await mediaDbService.saveAsset(boardAssetKey, 'Доска го 9×9', 'app', boardBlob)
    await tabletopDbService.savePack(buildGoPack(boardAssetKey))
  }
  if (!await tabletopDbService.getPack(ALIAS_PACK_ID)) {
    const coverBlob = await createAliasCoverBlob()
    const coverAssetKey = 'tabletop-builtin-alias-cover-v1'
    await mediaDbService.saveAsset(coverAssetKey, 'Стол Алиаса', 'app', coverBlob)
    await tabletopDbService.savePack(buildAliasPack(coverAssetKey))
  }
  if (!await tabletopDbService.getPack(HANABI_PACK_ID)) {
    const matBlob = await createHanabiMatBlob()
    const matAssetKey = 'tabletop-builtin-hanabi-mat-v1'
    await mediaDbService.saveAsset(matAssetKey, 'Памятка Ханаби', 'app', matBlob)
    await tabletopDbService.savePack(buildHanabiPack(matAssetKey))
  }
  if (!await tabletopDbService.getPack(DND_HEROES_PACK_ID)) {
    const mapBlob = await createHeroesMapBlob()
    const mapAssetKey = 'tabletop-builtin-dnd-heroes-map-v1'
    await mediaDbService.saveAsset(mapAssetKey, 'D&D: Герои и города', 'app', mapBlob)
    await tabletopDbService.savePack(buildDndHeroesPack(mapAssetKey))
  }
  if (!await tabletopDbService.getPack(DND_WILDS_PACK_ID)) {
    const mapBlob = await createWildsMapBlob()
    const mapAssetKey = 'tabletop-builtin-dnd-wilds-map-v1'
    await mediaDbService.saveAsset(mapAssetKey, 'D&D: Дикие земли', 'app', mapBlob)
    await tabletopDbService.savePack(buildDndWildsPack(mapAssetKey))
  }
}
