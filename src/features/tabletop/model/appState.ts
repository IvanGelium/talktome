import type { LinePlacement, StackHoldDirection } from '@/features/tabletop/engine/gestureMath'
import type { GhostPathPreview } from '@/features/tabletop/engine/ghostMove'
import type { HitTarget } from '@/features/tabletop/engine/hitTest'
import type { RulerState } from '@/features/tabletop/model/ruler'
import type { HandItem, TabletopDrawingBrushSettings, TabletopFrameSideKey, TabletopPeekPair, TabletopSession } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'

export interface ContextMenuState {
  visible: boolean
  screenX: number
  screenY: number
  worldPos: Vec2
  mode: 'selection' | 'inspect' | 'tool'
  inspectedTarget: HitTarget | null
}

export interface GhostLinePreviewState {
  active: boolean
  originWorld: Vec2
  pointerWorld: Vec2
  angleDeg: number
  step: number
  placements: LinePlacement[]
  /** Если линия раскладывает содержимое одной стопки, это её instanceId. */
  spreadStackId?: string
}

export interface GhostMoveState {
  active: boolean
  anchorWorld: Vec2
  /** Точка мира под курсором в момент начала переноса: от неё считается смещение. */
  dragStartWorld: Vec2
  currentWorld: Vec2
  screenX: number
  screenY: number
  path: GhostPathPreview | null
  line: GhostLinePreviewState | null
  /** Для карты, взятой из руки: откуда визуально стартует бросок (точка аватара). */
  animationOriginWorld?: Vec2 | null
}

export interface StackPopupState {
  visible: boolean
  mode: 'draw' | 'merge'
  targetStackId: string
  screenX: number
  screenY: number
  count: number
  maxCount: number
  direction: StackHoldDirection
  recommendedHandSize: number
  recommendedRadius: number
  fullRadius: number
}

export interface FrameContentEditState {
  frameId: string
  side: TabletopFrameSideKey
}

export interface PeekState {
  targetSlotId: string | null
  hand: HandItem[] | null
  loading: boolean
  active: TabletopPeekPair[]
  mode: 'all' | 'random'
  randomIndex: number | null
  revealedItemIds: string[]
}

export interface TabletopAppState {
  session: TabletopSession | null
  localPeerId: string
  localNickname?: string
  activeTool: 'hand' | 'paint' | 'ruler'
  /** Высокоуровневый режим стола: 1 — пати-гейм, 3 — НРИ. */
  tabletopMode: 'party' | 'rpg'
  /** Режим создания фрейма: следующий драг по столу задаёт его размер и место. */
  frameCreateMode: boolean
  /** Мастер смотрит туман с позиции этой hero-фишки (null — обычный вид мастера). */
  gmVisionChipId?: string | null
  drawingTool: 'pencil' | 'eraser' | 'smudge' | 'lasso' | 'fill' | 'eyedropper'
  drawingBrush: TabletopDrawingBrushSettings
  activeDrawingLayerId: string
  drawingFillTolerance: number
  selectedIds: string[]
  hoveredId: string | null
  /** Чип, подсвеченный наведением на портрет в батл-трекере. */
  battleHoveredChipId: string | null
  /** Чип, на который наведён курсор на столе (для подсветки портрета). */
  battleHoveredStageChipId: string | null
  /** Локально открытый drawer настройки боя у мастера. */
  battleDrawerOpen: boolean
  /** ID предмета под курсором в своей руке (для F — переворота). */
  hoveredHandItemId: string | null
  contextMenu: ContextMenuState
  ghostMove: GhostMoveState
  stackPopup: StackPopupState
  isHoveringHandZone: boolean
  editingChipId: string | null
  editingHeroChipId: string | null
  editingFrameId: string | null
  editingFrameContent: FrameContentEditState | null
  ruler: RulerState
  peek: PeekState
}
