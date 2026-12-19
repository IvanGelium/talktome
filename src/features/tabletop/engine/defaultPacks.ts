import type {
  GamepackChipBackTemplate,
  GamepackChipTemplate,
  PackChipPlacement,
  PackTeamDef,
  TabletopGamepack,
} from '@/features/tabletop/types/gamepack'
import { createDefaultSideConfig } from '@/features/tabletop/engine/chipsDefaults'
import { ensureContextGamepacks } from '@/features/tabletop/engine/contextPacks'
import { tabletopDbService } from '@/services/db/apps/tabletopDb'
import { mediaDbService } from '@/services/db/mediaDb'

const POKER_PACK_ID = 'builtin-pack-poker-v3'
const CHESS_PACK_ID = 'builtin-pack-chess-v2'

async function createChessBoardBlob(): Promise<Blob> {
  const size = 512
  const cell = size / 8
  const canvas = new OffscreenCanvas(size, size)
  const ctx = canvas.getContext('2d')!

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      ctx.fillStyle = (row + col) % 2 === 0
        ? '#f0d9b5'
        : '#b58863'
      ctx.fillRect(col * cell, row * cell, cell, cell)
    }
  }
  ctx.strokeStyle = '#4a3525'
  ctx.lineWidth = 8
  ctx.strokeRect(0, 0, size, size)

  return canvas.convertToBlob({ type: 'image/png' })
}

async function createPokerFeltBlob(): Promise<Blob> {
  const w = 800
  const h = 500
  const canvas = new OffscreenCanvas(w, h)
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#1b5e3a'
  ctx.fillRect(0, 0, w, h)

  ctx.strokeStyle = '#d4af37'
  ctx.lineWidth = 6
  ctx.strokeRect(24, 24, w - 48, h - 48)

  return canvas.convertToBlob({ type: 'image/png' })
}

function buildPokerPack(feltAssetKey: string): TabletopGamepack {
  const backRed: GamepackChipBackTemplate = {
    id: 'poker-back-red',
    name: 'Рубашка (Красная)',
    shapeId: 'card_rect',
    aspectW: 2,
    aspectH: 3,
    visual: {
      ...createDefaultSideConfig('card_rect'),
      base: {
        shapeId: 'card_rect',
        fillType: 'pattern',
        primaryColor: '#991b1b',
        secondaryColor: '#dc2626',
        pattern: 'diagonal',
        strokeColor: '#ffffff',
        strokeWidth: 6,
      },
    },
  }

  const suits = [
    { id: 'spade', name: 'Пики', color: '#1e293b' },
    { id: 'club', name: 'Трефы', color: '#1e293b' },
    { id: 'heart', name: 'Червы', color: '#dc2626' },
    { id: 'diamond', name: 'Бубны', color: '#dc2626' },
  ] as const

  const ranks = [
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
  ]
  const chips: GamepackChipTemplate[] = []
  const sceneChips: PackChipPlacement[] = []

  // 52 игральные карты
  for (const suit of suits) {
    for (const rank of ranks) {
      const side = createDefaultSideConfig('card_rect')
      side.base.primaryColor = '#ffffff'
      side.base.strokeColor = '#334155'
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
          id: crypto.randomUUID(),
          shapeId: suit.id,
          fillType: 'solid',
          primaryColor: suit.color,
          secondaryColor: suit.color,
          pattern: 'solid',
          strokeColor: suit.color,
          strokeWidth: 1,
          slot: 'center',
          scale: 0.45,
          rotation: 0,
        },
        {
          id: crypto.randomUUID(),
          shapeId: 'none',
          fillType: 'solid',
          primaryColor: suit.color,
          secondaryColor: suit.color,
          pattern: 'solid',
          strokeColor: suit.color,
          strokeWidth: 0,
          slot: 'top-left',
          scale: 1,
          rotation: 0,
          text: rank,
          textColor: suit.color,
          fontSize: 34,
        },
        {
          id: crypto.randomUUID(),
          shapeId: 'none',
          fillType: 'solid',
          primaryColor: suit.color,
          secondaryColor: suit.color,
          pattern: 'solid',
          strokeColor: suit.color,
          strokeWidth: 0,
          slot: 'bottom-right',
          scale: 1,
          rotation: 180,
          text: rank,
          textColor: suit.color,
          fontSize: 34,
        },
      ]

      const chipId = `card-${suit.id}-${rank}`
      chips.push({
        id: chipId,
        name: `${rank} ${suit.name}`,
        entityType: 'card',
        kind: 'poker-deck',
        flippable: true,
        canTakeToHand: true,
        recommendedHandSize: 6,
        backId: backRed.id,
        config: {
          aspectW: 2,
          aspectH: 3,
          scale: 1,
          front: side,
        },
      })

      // Кладем все 52 карты в центр сукна рубашкой вверх
      sceneChips.push({
        instanceId: crypto.randomUUID(),
        templateId: chipId,
        worldPos: { x: 12, y: 7.5 },
        rotation: 0,
        isFlipped: true,
        gmOnly: false,
      })
    }
  }

  // Покерные фишки (номиналы 5, 25, 100)
  const pokerChipsMeta = [
    {
      val: '5',
      color: '#dc2626',
      accent: '#ffffff',
      dy: -1.3,
    },
    {
      val: '25',
      color: '#16a34a',
      accent: '#ffffff',
      dy: 0,
    },
    {
      val: '100',
      color: '#1e293b',
      accent: '#eab308',
      dy: 1.3,
    },
  ]

  // 6 мест вокруг покерного сукна (24x15)
  const seatPositions = [
    { x: 5, y: 2.5 },
    { x: 12, y: 2.5 },
    { x: 19, y: 2.5 },
    { x: 5, y: 12.5 },
    { x: 12, y: 12.5 },
    { x: 19, y: 12.5 },
  ]

  for (const pc of pokerChipsMeta) {
    const side = createDefaultSideConfig('circle')
    side.base.primaryColor = pc.color
    side.base.strokeColor = pc.accent
    side.base.strokeWidth = 8
    side.doubleStroke = { enabled: true, color: pc.color, width: 4 }
    side.stamps = [
      {
        id: crypto.randomUUID(),
        shapeId: 'none',
        fillType: 'solid',
        primaryColor: pc.accent,
        secondaryColor: pc.accent,
        pattern: 'solid',
        strokeColor: pc.accent,
        strokeWidth: 0,
        slot: 'center',
        scale: 1,
        rotation: 0,
        text: pc.val,
        textColor: pc.accent,
        fontSize: 54,
      },
    ]

    const chipId = `poker-chip-${pc.val}`
    chips.push({
      id: chipId,
      name: `Фишка ${pc.val}`,
      entityType: 'chip',
      kind: `poker-chip-${pc.val}`,
      flippable: false,
      canTakeToHand: true,
      recommendedHandSize: 6,
      config: {
        aspectW: 1,
        aspectH: 1,
        scale: 1,
        front: side,
      },
    })

    // На каждое из 6 мест кладем стопку из 10 фишек каждого номинала
    for (const seat of seatPositions) {
      for (let i = 0; i < 10; i++) {
        sceneChips.push({
          instanceId: crypto.randomUUID(),
          templateId: chipId,
          worldPos: { x: seat.x + pc.dy, y: seat.y },
          rotation: 0,
          isFlipped: false,
          gmOnly: false,
        })
      }
    }
  }

  return {
    id: POKER_PACK_ID,
    name: 'Покер (Стандарт)',
    description: 'Колода из 52 карт с рубашкой и покерные фишки',
    coverAssetKey: feltAssetKey,
    version: '1.0.0',
    updatedAt: Date.now(),
    maxActivePlayers: 6,
    fieldTemplates: [
      {
        id: 'poker-table-felt',
        name: 'Покерное сукно',
        fieldAssetKey: feltAssetKey,
        patternType: 'stretch',
        defaultSize: { x: 24, y: 15 },
      },
    ],
    chipBacks: [backRed],
    chips,
    teams: [],
    sceneFields: [
      {
        instanceId: 'poker-scene-felt-1',
        templateId: 'poker-table-felt',
        worldPos: { x: 0, y: 0 },
        size: { x: 24, y: 15 },
        rotation: 0,
        zIndex: 0,
      },
    ],
    sceneChips,
  }
}

function buildChessPack(boardAssetKey: string): TabletopGamepack {
  const whiteTeam: PackTeamDef = {
    id: 'chess-team-white',
    name: 'Белые',
    color: '#f8fafc',
    canDraw: true,
  }
  const blackTeam: PackTeamDef = {
    id: 'chess-team-black',
    name: 'Черные',
    color: '#1e293b',
    canDraw: true,
  }

  const pieces = [
    { code: 'P', name: 'Пешка', shape: 'circle' },
    { code: 'R', name: 'Ладья', shape: 'square' },
    { code: 'N', name: 'Конь', shape: 'diamond' },
    { code: 'B', name: 'Слон', shape: 'eight_star' },
    { code: 'Q', name: 'Ферзь', shape: 'crown' },
    { code: 'K', name: 'Король', shape: 'crown' },
  ] as const

  const sides = [
    {
      id: 'white',
      label: 'Белые',
      teamId: whiteTeam.id,
      fill: '#f8fafc',
      text: '#0f172a',
      stroke: '#334155',
    },
    {
      id: 'black',
      label: 'Черные',
      teamId: blackTeam.id,
      fill: '#1e293b',
      text: '#f8fafc',
      stroke: '#94a3b8',
    },
  ] as const

  const chips: GamepackChipTemplate[] = []

  for (const sideMeta of sides) {
    for (const p of pieces) {
      const side = createDefaultSideConfig('circle')
      side.base.primaryColor = sideMeta.fill
      side.base.strokeColor = sideMeta.stroke
      side.base.strokeWidth = 6

      side.stamps = [
        {
          id: crypto.randomUUID(),
          shapeId: p.shape,
          fillType: 'solid',
          primaryColor: sideMeta.text,
          secondaryColor: sideMeta.text,
          pattern: 'solid',
          strokeColor: sideMeta.text,
          strokeWidth: 1,
          slot: 'center',
          scale: 0.55,
          rotation: 0,
        },
        {
          id: crypto.randomUUID(),
          shapeId: 'none',
          fillType: 'solid',
          primaryColor: sideMeta.text,
          secondaryColor: sideMeta.text,
          pattern: 'solid',
          strokeColor: sideMeta.text,
          strokeWidth: 0,
          slot: 'bottom',
          scale: 1,
          rotation: 0,
          text: p.code,
          textColor: sideMeta.text,
          fontSize: 34,
        },
      ]

      chips.push({
        id: `chess-${sideMeta.id}-${p.code}`,
        name: `${p.name} (${sideMeta.label})`,
        entityType: 'chip',
        flippable: false,
        canTakeToHand: false,
        recommendedHandSize: 6,
        config: {
          aspectW: 1,
          aspectH: 1,
          scale: 1,
          front: side,
        },
      })
    }
  }

  // Классическая начальная расстановка 32 фигур на доске 8x8
  const backRank = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
  const sceneChips: PackChipPlacement[] = []

  for (let col = 0; col < 8; col++) {
    sceneChips.push({
      instanceId: crypto.randomUUID(),
      templateId: `chess-black-${backRank[col]}`,
      worldPos: { x: col + 0.5, y: 0.5 },
      rotation: 0,
      teamId: blackTeam.id,
    })
    sceneChips.push({
      instanceId: crypto.randomUUID(),
      templateId: 'chess-black-P',
      worldPos: { x: col + 0.5, y: 1.5 },
      rotation: 0,
      teamId: blackTeam.id,
    })

    sceneChips.push({
      instanceId: crypto.randomUUID(),
      templateId: 'chess-white-P',
      worldPos: { x: col + 0.5, y: 6.5 },
      rotation: 0,
      teamId: whiteTeam.id,
    })
    sceneChips.push({
      instanceId: crypto.randomUUID(),
      templateId: `chess-white-${backRank[col]}`,
      worldPos: { x: col + 0.5, y: 7.5 },
      rotation: 0,
      teamId: whiteTeam.id,
    })
  }
  return {
    id: CHESS_PACK_ID,
    name: 'Шахматы (Классика)',
    description: 'Доска 8×8 и полный набор белых и черных фигур',
    coverAssetKey: boardAssetKey,
    version: '1.0.0',
    updatedAt: Date.now(),
    maxActivePlayers: 2,
    fieldTemplates: [
      {
        id: 'chess-board-8x8',
        name: 'Шахматная доска 8×8',
        fieldAssetKey: boardAssetKey,
        patternType: 'stretch',
        defaultSize: { x: 8, y: 8 },
      },
    ],
    chipBacks: [],
    chips,
    teams: [whiteTeam, blackTeam],
    sceneFields: [
      {
        instanceId: 'chess-scene-board-1',
        templateId: 'chess-board-8x8',
        worldPos: { x: 0, y: 0 },
        size: { x: 8, y: 8 },
        rotation: 0,
        zIndex: 0,
      },
    ],
    sceneChips,
  }
}
export async function ensureDefaultGamepacks(): Promise<void> {
  const existingChess = await tabletopDbService.getPack(CHESS_PACK_ID)
  if (!existingChess) {
    const boardBlob = await createChessBoardBlob()
    const boardKey = 'tabletop-builtin-chess-board'
    await mediaDbService.saveAsset(boardKey, 'Шахматная доска 8x8', 'app', boardBlob)
    await tabletopDbService.savePack(buildChessPack(boardKey))
  }
  const existingPoker = await tabletopDbService.getPack(POKER_PACK_ID)
  if (!existingPoker) {
    const feltBlob = await createPokerFeltBlob()
    const feltKey = 'tabletop-builtin-poker-felt'
    await mediaDbService.saveAsset(feltKey, 'Покерное сукно', 'app', feltBlob)
    await tabletopDbService.savePack(buildPokerPack(feltKey))
  }
  await ensureContextGamepacks()
}
