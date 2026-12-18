import type { GhostPathPreview } from '@/services/apps/tabletop/ghostMove'
import type { HitTarget } from '@/services/apps/tabletop/hitTest'
import type { RulerState } from '@/services/apps/tabletop/model/ruler'
import type { TabletopSession } from '@/types/apps/tabletop/session'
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

export interface TabletopAppState {
  session: TabletopSession | null
  localPeerId: string
  activeTool: 'hand' | 'paint' | 'ruler'
  selectedIds: string[]
  contextMenu: ContextMenuState
  ghostMove: GhostMoveState
  stackPopup: StackPopupState
  isHoveringHandZone: boolean
  editingChipId: string | null
  ruler: RulerState
}
