import type { GhostPathPreview } from '@/features/tabletop/engine/ghostMove'
import type { HitTarget } from '@/features/tabletop/engine/hitTest'
import type { RulerState } from '@/features/tabletop/model/ruler'
import type { HandItem, TabletopDrawingBrushSettings, TabletopPeekPair, TabletopSession } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'

export interface ContextMenuState {
  visible: boolean
  screenX: number
  screenY: number
  worldPos: Vec2
  mode: 'selection' | 'inspect' | 'tool'
  inspectedTarget: HitTarget | null
}

export interface GhostMoveState {
  active: boolean
  anchorWorld: Vec2
  currentWorld: Vec2
  screenX: number
  screenY: number
  path: GhostPathPreview | null
}

export interface StackPopupState {
  visible: boolean
  mode: 'draw' | 'merge'
  targetStackId: string
  screenX: number
  screenY: number
  count: number
  maxCount: number
}

export interface PeekState {
  targetSlotId: string | null
  hand: HandItem[] | null
  loading: boolean
  active: TabletopPeekPair[]
  mode: 'all' | 'random'
  randomIndex: number | null
}

export interface TabletopAppState {
  session: TabletopSession | null
  localPeerId: string
  localNickname?: string
  activeTool: 'hand' | 'paint' | 'ruler'
  drawingTool: 'pencil' | 'eraser' | 'smudge' | 'lasso' | 'fill' | 'eyedropper'
  drawingBrush: TabletopDrawingBrushSettings
  activeDrawingLayerId: string
  drawingFillTolerance: number
  selectedIds: string[]
  contextMenu: ContextMenuState
  ghostMove: GhostMoveState
  stackPopup: StackPopupState
  isHoveringHandZone: boolean
  editingChipId: string | null
  ruler: RulerState
  peek: PeekState
}
