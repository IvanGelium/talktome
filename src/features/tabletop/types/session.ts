import type { EntityCategory, FieldPatternType } from './gamepack'
import type { ChipSideConfig, TabletopChipConfig } from '@/features/tabletop/types/chipEditor'
import type { DiceRollPreset, DiceRollRecord } from '@/features/tabletop/types/dice'
import type { Vec2 } from '@/types/basic'

export type GridType = 'quad' | 'hex'

export interface TabletopGrid {
  enabled: boolean
  gridType: GridType
  cellUnits: number // размер основной клетки в юнитах (1, 2, 4...)
  subdivisions: number // вложенная сетка: 1 = выкл, 2 = 2x2 внутри клетки, 4 = 4x4
  lineWidth: number // толщина основной линии в пикселях (например, 1.0 .. 4.0)
  opacity: number // 0 .. 100 (прозрачность основной сетки; вложенная рисуется в 2 раза прозрачнее)
  rotation: number // 0 .. 360
  offset: Vec2
  color: string // Hex
}

export type TabletopPaintTool = 'brush' | 'eraser' | 'fill' | 'eyedropper' | 'select'

export interface TabletopBrushPreset {
  id: string
  name: string
  presetKey: string // ключ встроенной кисти libmypaint
  defaultSize: number
}

export interface TabletopPaintConfig {
  enabled: boolean
  allowedTools: TabletopPaintTool[]
  brushes: TabletopBrushPreset[]
  palette: string[]
  allowCustomColor: boolean
}

export interface SessionRules {
  restrictChipsToTeam: boolean // true: двигать фишку могут только участники её команды и GM
  allowAllToDraw: boolean // если false — рисуют только GM и команды с флагом canDraw
  snapChipsToGrid: boolean
}

export const SPECTATORS_TEAM_ID = 'spectators'

export interface TabletopTeam {
  id: string
  name: string
  color: string
  participants: string[]
  canDraw: boolean
}

export interface PlacedField {
  packInstanceId: string
  instanceId: string
  name: string
  fieldAssetKey: string
  patternType: FieldPatternType
  worldPos: Vec2
  size: Vec2
  tileScale?: Vec2
  rotation: number
  zIndex: number
  locked: boolean // защита от случайного сдвига во время игры
}

export interface PlacedChip {
  packInstanceId: string
  instanceId: string
  name: string
  entityType: EntityCategory
  kind?: string
  config: TabletopChipConfig
  backConfig?: ChipSideConfig // копируется из GamepackChipBackTemplate при спавне
  flippable: boolean
  isFlipped: boolean // false = лицо, true = рубашка
  worldPos: Vec2 // координаты центра фишки на столе
  rotation: number // градусы (0..360)
  zIndex: number
  gmOnly: boolean
  canTakeToHand: boolean
  teamId: string | null
  label?: string
}

export interface ChipStackItem {
  name: string
  config: TabletopChipConfig
  backConfig?: ChipSideConfig
  flippable: boolean
  canTakeToHand: boolean
  gmOnly: boolean
  teamId: string | null
  label?: string
}

export interface PlacedStack {
  packInstanceId: string
  instanceId: string
  name: string
  entityType: EntityCategory
  kind: string // общий идентификатор группы, по которому сущности объединяются в стопку
  worldPos: Vec2 // координаты центра стопки на столе
  aspectW: number // ширина в юнитах (наследуется от элементов стопки)
  aspectH: number // высота в юнитах
  scale: number // множитель размера
  rotation: number // градусы (0..360)
  zIndex: number
  isFlipped: boolean // true = лежит рубашкой вверх, false = лицом вверх
  locked: boolean // защита от случайного выделения и сдвига
  gmOnly: boolean // true = управлять может только мастер (GM)
  teamId: string | null // null = общая стопка для всех игроков
  items: ChipStackItem[] // массив элементов от низа стопки (0) к верху (length - 1)
}

export interface HandItem {
  id: string // уникальный ID элемента в руке
  packInstanceId?: string // сохраняем привязку к заспавненному паку
  name: string
  entityType: EntityCategory // 'card' | 'chip' | 'field'
  kind?: string // сохраняем группу стопки (например, 'poker-deck')
  config: TabletopChipConfig
  backConfig?: ChipSideConfig
  flippable: boolean
  canTakeToHand: boolean
  gmOnly: boolean
  teamId: string | null
  label?: string
}

export interface TabletopSession {
  id: string
  name: string
  updatedAt: number
  dicePresets: DiceRollPreset[]
  diceHistory: DiceRollRecord []

  // Среда и мир
  worldSize: Vec2
  baseColor: string // Hex цвета самого стола (по умолчанию белый)
  outColor: string // Hex цвета пространства за пределами стола (по умолчанию бежевый)
  grid: TabletopGrid
  paintConfig: TabletopPaintConfig
  rules: SessionRules

  // Участники и права
  gmPeerIds: string[] // список ID мастеров (GM)
  teams: TabletopTeam[]

  // Содержимое стола
  fields: PlacedField[]
  chips: PlacedChip[]
  stacks: PlacedStack[]
  hands: Record<string, HandItem[]>
  spawnedPacks: SpawnedPack[]
  drawingAssetKey: string | null // ключ слепка слоя рисовалки в media-db
}

export interface SpawnedPack {
  instanceId: string
  packId: string
  name: string
}

export interface ChipStackItem {
  name: string
  entityType: EntityCategory
  config: TabletopChipConfig
  backConfig?: ChipSideConfig
  flippable: boolean
  gmOnly: boolean
  teamId: string | null
}

export interface ChipStack {
  instanceId: string
  kind: string
  worldPos: Vec2
  aspectW: number
  aspectH: number
  scale: number
  rotation: number
  isFlipped: boolean
  gmOnly: boolean
  teamId: string | null
  zIndex: number
  items: ChipStackItem[] // от низа стопки (0) к верху (length - 1)
}
