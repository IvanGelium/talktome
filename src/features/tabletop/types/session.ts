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
  allowAllToDraw: boolean // если false — рисуют только GM и команды с флагом canDraw
  snapChipsToGrid: boolean
}

export type TabletopLightFlicker = 'steady' | 'candle' | 'torch' | 'lamp'

export interface TabletopLightSettings {
  id: string
  enabled: boolean
  x: number
  y: number
  height: number
  power: number // 0..100
  color: string // Hex
  flicker: TabletopLightFlicker
  flickerSpeed: number // 0..4
}

export interface TabletopLightingConfig {
  enabled: boolean
  ambient: number // 0..100, фоновая яркость стола при включённом свете
  /** Цвет фонового/общего света (hex). */
  ambientColor: string
  shadowSamples: number // 8..160 сэмплов на одну тень одного источника
  lights: TabletopLightSettings[]
}

export type TabletopDrawingTool = 'pencil' | 'eraser' | 'smudge'

export interface TabletopDrawingPoint {
  x: number // нормализованная координата стола 0..1
  y: number
  p: number // pressure 0..1
  dt: number // секунды с предыдущей точки, первая точка — 0
}

export interface TabletopDrawingBrushSettings {
  color: string
  /** Диаметр кисти в пикселях поверхности рисования (1280×960). */
  size: number
  hardness: number
  opacity: number
  /** Сила входного сглаживания движения кисти: 0 — выключено, 1 — максимум. */
  stabilization?: number
  /** Чувствительность к давлению пера: 0 — игнорировать, 1 — фактическое давление. */
  pressure?: number
}

export interface TabletopDrawingStroke {
  id: string
  kind: 'stroke'
  layerId?: string
  authorPeerId?: string
  undone?: boolean
  tool: TabletopDrawingTool
  seed: number
  points: TabletopDrawingPoint[]
  brush?: TabletopDrawingBrushSettings
  /** Замкнутый контур выделения: рисование ограничивается только этой областью. */
  clip?: Vec2[]
}

export interface TabletopDrawingMove {
  id: string
  kind: 'lasso_move'
  layerId?: string
  authorPeerId?: string
  undone?: boolean
  /** Замкнутый контур лассо в нормализованных координатах стола. */
  points: Vec2[]
  dx: number
  dy: number
  /** Поворот вокруг центра рамки выделения, радианы. */
  rotation?: number
  /** Равномерный масштаб вокруг центра рамки. */
  scale?: number
}

export interface TabletopDrawingFill {
  id: string
  kind: 'fill'
  layerId?: string
  authorPeerId?: string
  undone?: boolean
  /** Точка-затравка в нормализованных координатах стола. */
  x: number
  y: number
  color: string
  opacity: number
  /** Допуск сравнения цветов 0..1. */
  tolerance: number
  clip?: Vec2[]
}

export type TabletopDrawingOperation = TabletopDrawingStroke | TabletopDrawingMove | TabletopDrawingFill

export interface TabletopDrawingLayer {
  id: string
  name: string
  visible: boolean
  /** 0..1 */
  opacity: number
}

export interface TabletopDrawingDocument {
  operations: TabletopDrawingOperation[]
  /** Стек redo по автору; новое собственное действие очищает свой стек. */
  redoStacks: Record<string, string[]>
  /** Слои в порядке снизу вверх (как их рисует композитор). */
  layers: TabletopDrawingLayer[]
  /** Максимальное количество слоёв, включая базовый. */
  maxLayers: number
}

export const TABLETOP_MAX_PLAYERS = 10

export interface TabletopTeam {
  id: string
  name: string
  color: string
  canDraw: boolean
}

export interface PlayerSlot {
  slotId: string
  seatIndex: number
  peerId: string | null
  nickname: string
  avatarId: string
  teamId: string | null
  color: string
  /**
   * Центр аватара-сущности в мире. Необязателен для старых сохранений:
   * нормализуется в нормальную позицию вокруг стола.
   */
  worldPos?: Vec2
  rotation?: number
}

export interface TabletopPeekPair {
  actorSlotId: string
  targetSlotId: string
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

export type TabletopFrameContentType = 'empty' | 'text' | 'image'
export type TabletopFrameTextAlign = 'left' | 'center' | 'right'

export interface TabletopFrameTextStyle {
  fontFamily: string
  /** Базовый размер в пикселях текстуры; при нехватке места текст уменьшается. */
  fontSize: number
  color: string
  align: TabletopFrameTextAlign
}

export interface TabletopFrameSide {
  contentType: TabletopFrameContentType
  text: string
  imageAssetKey?: string
  textStyle: TabletopFrameTextStyle
  /** Размер фрейма, под который запечена текстовая текстура. */
  textAssetSize?: Vec2
}

export type TabletopFrameSideKey = 'front' | 'back'

export interface TabletopFrame {
  instanceId: string
  entityType: 'frame'
  name: string
  worldPos: Vec2
  /** Только целые клетки-юниты. */
  size: Vec2
  rotation: number
  zIndex: number
  color: string
  /** Содержимое видимой сейчас стороны. */
  front: TabletopFrameSide
  back: TabletopFrameSide
  isFlipped: boolean
  /** Игроки могут перемещать, вращать и переворачивать фрейм. */
  playersCanControl: boolean
  /** Игроки могут редактировать содержимое фрейма. */
  playersCanEdit: boolean
}

export interface TabletopHeroChipFields {
  isHeroChip?: boolean
  /** Отображаемое имя героя (иначе берётся name фишки). */
  heroName?: string
  /** Базовая скорость в юнитах. */
  heroSpeed?: number
  /** Дальность зрения в ярком / тусклом / тёмном свете, в юнитах. */
  heroVisionBright?: number
  heroVisionDim?: number
  heroVisionDark?: number
  /** Игнорировать препятствия при расчёте обзора (на будущее). */
  heroAllSeeing?: boolean
  /** slotId игрока, соответствующего геройской фишке. */
  heroPlayerSlotId?: string | null
  /** id персонажа в будущем батл-трекере. */
  heroBattleTrackerId?: string | null
  /** Яркость фонаря 0..100. */
  heroFlashlightBrightness?: number
  heroFlashlightEnabled?: boolean
  /** Ослеплён: обзор/восприятие временно отключены. */
  heroBlinded?: boolean
  /** Фамильяры героя (instanceId фишек). */
  heroFamiliarChipIds?: string[]
  /** Старое одиночное поле для миграции сохранённых сессий. */
  heroFamiliarChipId?: string | null
  /** Для фишки-фамильяра/собственности: instanceId фишки-владельца. */
  masterId?: string | null
}

export interface PlacedChip extends TabletopHeroChipFields {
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
  recommendedHandSize?: number
  teamId: string | null
  label?: string
}

export interface ChipStackItem extends TabletopHeroChipFields {
  /** Заспавненный пак, из которого пришёл элемент (чтобы удаление пака чистило содержимое стопок). */
  packInstanceId?: string
  name: string
  config: TabletopChipConfig
  backConfig?: ChipSideConfig
  flippable: boolean
  canTakeToHand: boolean
  recommendedHandSize?: number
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

export interface HandItem extends TabletopHeroChipFields {
  id: string // уникальный ID элемента в руке
  packInstanceId?: string // сохраняем привязку к заспавненному паку
  name: string
  entityType: EntityCategory // 'card' | 'chip' | 'field'
  kind?: string // сохраняем группу стопки (например, 'poker-deck')
  config: TabletopChipConfig
  backConfig?: ChipSideConfig
  flippable: boolean
  canTakeToHand: boolean
  recommendedHandSize?: number
  /** Для владельца: true — карта лежит в руке закрытой. Другие видят инвертированную сторону. */
  isFlipped?: boolean
  gmOnly: boolean
  teamId: string | null
  label?: string
}

export interface TabletopStagingConfig {
  enabled: boolean
  axis: 'x' | 'y'
  cells: number
  borderWidth: number
  borderOpacity: number // 0..100, непрозрачность рамки staging
  borderColor: string
  /** Цвет крышки коробки, которой игроки видят staging-зону. */
  boxColor: string
  /** Надпись на крышке коробки; пустая строка — без надписи. */
  label: string
}

export type TabletopTimerKind = 'normal' | 'hidden' | 'flip' | 'chess' | 'cyclic'

export interface TabletopTimerInterval {
  name: string
  durationMs: number
  remainingMs: number
}

export interface TabletopTimer {
  id: string
  kind: TabletopTimerKind
  /** Один интервал у normal/hidden/flip, два у chess, N у cyclic. */
  intervals: TabletopTimerInterval[]
  activeIntervalIndex: number
  running: boolean
  /** Epoch ms начала текущего running-отрезка (для тика хоста). */
  startedAt: number | null
  /** Конечный таймер уже сработал и больше не идёт. */
  finished: boolean
  /** Растёт на каждом срабатывании: UI по нему запускает звук и вспышку. */
  alarmSerial: number
}

export interface TabletopPing {
  id: string
  x: number
  y: number
  /** Epoch ms хоста, когда пинг был отправлен. */
  at: number
  /** Кто отправил — для цвета/подписи. */
  peerId: string | null
}

export interface TabletopBattle {
  /** instanceId фишек на столе в порядке ходов. */
  combatantChipIds: string[]
  currentIndex: number
  /** Внутриигровая длительность одного полного раунда, секунд. */
  roundSeconds: number
  /** Сколько полных раундов уже завершено. */
  completedRounds: number
  /** Накопленное внутриигровое время, секунд. */
  elapsedSeconds: number
}

/**
 * Снимок фишки для комплекта: полный стейт, кроме позиции на столе и zIndex.
 * sourceChipId нужен, чтобы при спавне переназначить masterId/фамильяров
 * на новые instanceId внутри того же комплекта.
 */
export type TabletopChipKitChip = Omit<PlacedChip, 'instanceId' | 'worldPos' | 'zIndex'> & {
  sourceChipId: string
}

export interface TabletopChipKit {
  id: string
  name: string
  chips: TabletopChipKitChip[]
  createdAt: number
}

export interface TabletopDungeonPolygon {
  outer: Vec2[]
  holes: Vec2[][]
}

/** 0 — темно, 1 — тускло, 2 — ярко. */
export type TabletopDungeonLightLevel = 0 | 1 | 2

export interface TabletopDungeon {
  id: string
  /** Внешняя граница данжа: один простой полигон в мировых координатах. */
  bounds: Vec2[]
  /** Твёрдый монолит стен внутри bounds (PolyTree64: внешние контуры + дырки). */
  walls: TabletopDungeonPolygon[]
  baseLight: TabletopDungeonLightLevel
  /** Порог авто-очистки геометрии в юнитах (0 — выключено). */
  cleanThreshold?: number
  /** Задел под материалы пола/стен в будущем. */
  material?: string
}

export interface TabletopSession {
  id: string
  name: string
  updatedAt: number
  hostPeerId: string
  hostEpoch: number
  revision: number
  dicePresets: DiceRollPreset[]
  diceHistory: DiceRollRecord []
  /** Личная история скрытых бросков мастера; не попадает в снимки игроков. */
  gmDiceHistory?: DiceRollRecord[]
  /** Общие таймеры стола (синхронизируются через команды сессии). */
  timers?: TabletopTimer[]
  /** Короткоживущие пинги по столу. */
  pings?: TabletopPing[]
  /** Текущий бой (порядок ходов и внутриигровое время). */
  battle?: TabletopBattle | null
  /** Комплекты фишек, сохранённые в рамках этой сессии. */
  chipKits?: TabletopChipKit[]

  // Среда и мир
  worldSize: Vec2
  baseColor: string // Hex цвета самого стола (по умолчанию белый)
  outColor: string // Hex цвета пространства за пределами стола (по умолчанию бежевый)
  grid: TabletopGrid
  staging: TabletopStagingConfig
  paintConfig: TabletopPaintConfig
  rules: SessionRules
  lighting: TabletopLightingConfig
  drawing: TabletopDrawingDocument

  // Участники и права
  playerSlots: PlayerSlot[]
  teams: TabletopTeam[]

  // Содержимое стола
  fields: PlacedField[]
  frames: TabletopFrame[]
  chips: PlacedChip[]
  stacks: PlacedStack[]
  hands: Record<string, HandItem[]>
  spawnedPacks: SpawnedPack[]
  dungeons: TabletopDungeon[]
  drawingAssetKey: string | null // ключ слепка слоя рисовалки в media-db
}

export type AddedEntityKind = 'pack' | EntityCategory

export interface SpawnedPack {
  instanceId: string
  packId: string
  name: string
  restrictToTeams: boolean
  teamIds: string[]
  /** Что было добавлено через диалог добавления: пак целиком или отдельная сущность. */
  addedKind?: AddedEntityKind
  /** id шаблона пака для сброса одиночной добавленной сущности. */
  templateId?: string
  /** kind шаблона для показа в списке. */
  templateKind?: string
}

export interface ChipStackItem extends TabletopHeroChipFields {
  name: string
  entityType: EntityCategory
  config: TabletopChipConfig
  backConfig?: ChipSideConfig
  flippable: boolean
  gmOnly: boolean
  recommendedHandSize?: number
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
