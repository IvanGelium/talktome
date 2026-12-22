import type { Camera2D } from '@/features/tabletop/engine/camera2d'
import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type { InputModifiers, LineLayout } from '@/features/tabletop/engine/gestureMath'
import type { KeybindingMap, TabletopActionId } from '@/features/tabletop/engine/hotkeys'
import type { TabletopAppState } from '@/features/tabletop/model/appState'
import type { PlacedChip, PlacedStack, TabletopDungeon } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { computeLineLayout, getLineLayoutItems, getStackSpreadLayoutItems, readInputModifiers, resolveStackHoldDirection, STACK_HOLD_FULL_FRACTION, STACK_HOLD_RECOMMENDED_FRACTION, STACK_HOLD_START_MS, stackHoldCountByDistance } from '@/features/tabletop/engine/gestureMath'
import { computeGhostPath } from '@/features/tabletop/engine/ghostMove'
import { hitTestBox, hitTestTopEntity } from '@/features/tabletop/engine/hitTest'
import { isTypingTarget, serializeKeyEvent } from '@/features/tabletop/engine/hotkeys'
import { canInteractWithChip, isGameMaster } from '@/features/tabletop/engine/sessionActions'
import { translateDungeonClamped } from '@/features/tabletop/model/dungeon'
import { dungeonEditor, resetDungeonDraft } from '@/features/tabletop/model/dungeonEditor'
import { recommendedHandSizeOfStack } from '@/features/tabletop/model/handSize'
import { constrainPlayerTokenPosition, hitTestPlayerToken } from '@/features/tabletop/model/playerSlots'
import { computeRulerArea } from '@/features/tabletop/model/ruler'
import { isPointInStaging } from '@/features/tabletop/model/staging'

interface SelectionBox {
  start: Vec2
  end: Vec2
}

interface RotatingTarget {
  id: string
  kind: 'chip' | 'field' | 'frame' | 'stack' | 'player'
  center: Vec2
  initialRotation: number
  currentRotation: number
  editingChipId: string | null
}

interface PlayerGesture {
  slotId: string
  startWorld: Vec2
  startSlotWorld: Vec2
  startedRotation: number
  moved: boolean
}

interface GhostCommitResult {
  id: string
  center: Vec2
  rotation: number
}

interface StackHoldAction {
  type: 'draw' | 'merge'
  stackId: string
  maxCount: number
  screenX: number
  screenY: number
  originScreenX: number
  originScreenY: number
  startedAt: number | null
  pointerId: number
  recommendedHandSize: number
}

type HoldKind = 'item' | 'player' | 'ghostRotate' | 'stackSpread' | 'stackDraw' | 'stackMerge' | 'ghostMerge' | 'line'

function blurActiveTextControl(): void {
  if (typeof document === 'undefined')
    return
  const active = document.activeElement
  if (!(active instanceof HTMLElement))
    return
  if (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT' || active.isContentEditable)
    active.blur()
}

function getDrawingPressure(event: PointerEvent): number {
  if (event.pointerType === 'mouse')
    return 0.5
  const pressure = Number.isFinite(event.pressure)
    ? event.pressure
    : 0
  // Некоторые драйверы планшетов присылают 0 на первом касании.
  // 0.5 — нейтральное давление кисти, а не почти невидимый штрих.
  return pressure > 0
    ? Math.min(1, Math.max(0.05, pressure))
    : 0.5
}

export interface TabletopInputHost {
  state: TabletopAppState
  pointerWorld: Vec2
  pointerScreen: Vec2
  camera: Camera2D
  keybindings: KeybindingMap
  dispatch: (command: TabletopCommand) => void
  handleKeyboardAction: (actionId: TabletopActionId, modifiers?: InputModifiers) => void
  invalidateRender: () => void
  pingAt: (world: Vec2) => void
  beginDrawingStroke: (world: { x: number, y: number }, pressure: number, eventTime: number) => void
  continueDrawingStroke: (world: { x: number, y: number }, pressure: number, eventTime: number) => void
  endDrawingStroke: () => void
  canMergeSelectedIntoStack: (target: PlacedStack) => boolean
  canMergeSelectedWithChip: (target: PlacedChip) => boolean
  takeCarriedChipsToHand: () => void
  cancelGhostMove: () => void
  commitGhostMove: (options?: { forRotation?: boolean }) => void | Promise<GhostCommitResult | null>
  commitGhostLineLayout: (layout: LineLayout) => void
  mergeSelectedWithChip: (target: PlacedChip) => void
  drawFromStackToGhost: (stackId: string, count: number, from: 'top' | 'bottom' | 'random', screenX?: number, screenY?: number) => void
  shuffleStackById: (stackId: string) => void
  splitStackInHalf: (stackId: string) => void
  takeChipToHand: (chipId: string, isFlipped?: boolean) => void
  drawStackTopToHand: (stackId: string) => void
  mergeSelectedIntoStack: (targetStackId: string, mode: 'top' | 'bottom' | 'random') => void
  startGhostMove: (screenX?: number, screenY?: number) => void
  flipHandItem: (itemId: string) => void
  /** Клик по аватару игрока: открыть/переключить его руку. */
  handlePlayerAvatarClick?: (slotId: string) => void
  /** Открыть быстрый ввод текста для видимой стороны фрейма. */
  openFrameContentEditor?: (frameId: string) => void
  /** Клик по пустому месту: закрыть открытую руку игрока. */
  closePlayerHand?: () => void
  /** Режим создания фрейма: включение/выключение. */
  setFrameCreateMode?: (active: boolean) => void
  /** Создать фрейм по прямоугольнику в мировых координатах. */
  createFrameFromWorldRect?: (start: Vec2, end: Vec2) => boolean
  /** Редактор данжа. */
  setDungeonEditActive?: (active: boolean) => void
  snapDungeonPoint?: (point: Vec2) => Vec2
  applyDungeonBox?: (start: Vec2, end: Vec2, tool: 'rect' | 'circle') => void
  addDungeonDraftPoint?: (point: Vec2) => void
  commitDungeonDraft?: () => void
  commitDungeonPreview?: () => void
}

interface DungeonDragState {
  kind: 'move' | 'vertex'
  dungeonId: string
  startWorld: Vec2
  original: TabletopDungeon
  vertexIndex?: number
  pointerId: number
}

const HOVER_HOTKEY_ACTIONS = new Set<TabletopActionId>([
  'flip_selected',
  'rotate_cw',
  'rotate_ccw',
  'move_selected',
  'take_to_hand',
])

export class TabletopInputController {
  selectionBox: SelectionBox | null = null

  private isSpacePressed = false
  private holdTimer: number | null = null
  private holdKind: HoldKind | null = null
  private rotatingTarget: RotatingTarget | null = null
  private playerGesture: PlayerGesture | null = null
  private pendingGhostRotation: { chipId: string, pointerId: number } | null = null
  private lineOriginWorld: { x: number, y: number } | null = null
  private isPanning = false
  private lastPointer = { x: 0, y: 0 }
  private stackHoldAction: StackHoldAction | null = null
  private dungeonDrag: DungeonDragState | null = null
  private pointerDownScreen = { x: 0, y: 0 }
  private paintPointerId: number | null = null
  private canvas: HTMLCanvasElement | null = null

  constructor(private readonly host: TabletopInputHost) {}

  bind(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    canvas.addEventListener('contextmenu', this.onContextMenu)
    canvas.addEventListener('pointerdown', this.onPointerDown)
    canvas.addEventListener('pointermove', this.onPointerMove)
    canvas.addEventListener('pointerup', this.onPointerUp)
    canvas.addEventListener('pointercancel', this.onPointerCancel)
    window.addEventListener('pointermove', this.onWindowPointerMove)
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    canvas.addEventListener('wheel', this.onWheel, { passive: false })
  }

  unbind() {
    const canvas = this.canvas
    if (!canvas)
      return

    canvas.removeEventListener('contextmenu', this.onContextMenu)
    canvas.removeEventListener('pointerdown', this.onPointerDown)
    canvas.removeEventListener('pointermove', this.onPointerMove)
    canvas.removeEventListener('pointerup', this.onPointerUp)
    canvas.removeEventListener('pointercancel', this.onPointerCancel)
    window.removeEventListener('pointermove', this.onWindowPointerMove)
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    canvas.removeEventListener('wheel', this.onWheel)
    this.canvas = null
  }

  private setBattleHoveredStageChipId(id: string | null): void {
    if (this.host.state.battleHoveredStageChipId === id)
      return
    this.host.state.battleHoveredStageChipId = id
  }

  private setHoveredId(id: string | null): void {
    if (this.host.state.hoveredId === id)
      return
    this.host.state.hoveredId = id
    this.host.invalidateRender()
  }

  private hitTestTopAt(
    world: Vec2,
    options?: { ignoreLockedFields?: boolean, excludeIds?: Set<string> },
  ): ReturnType<typeof hitTestTopEntity> {
    const session = this.host.state.session
    if (!session)
      return null
    const isGM = isGameMaster(session, this.host.state.localPeerId)
    if (!isGM && isPointInStaging(session, world))
      return null
    const hit = hitTestTopEntity(session, world, options)
    if (hit && !isGM && hit.kind !== 'field' && hit.kind !== 'frame'
      && isPointInStaging(session, hit.item.worldPos)) {
      return null
    }
    return hit
  }

  private isHitAllowed(hit: NonNullable<ReturnType<typeof hitTestTopEntity>>): boolean {
    const session = this.host.state.session!
    if (hit.kind === 'field')
      return isGameMaster(session, this.host.state.localPeerId)
    if (hit.kind === 'frame') {
      return isGameMaster(session, this.host.state.localPeerId)
        || hit.item.playersCanControl
        || hit.item.playersCanEdit
    }
    return canInteractWithChip(session, this.host.state.localPeerId, hit.item)
  }

  private updateHoverFromEvent(e: PointerEvent): void {
    if (!this.canvas || !this.host.state.session || this.host.state.activeTool !== 'hand' || this.host.state.frameCreateMode) {
      this.setHoveredId(null)
      this.setBattleHoveredStageChipId(null)
      return
    }
    const rect = this.canvas.getBoundingClientRect()
    const world = this.host.camera.screenToWorld(
      e.clientX - rect.left,
      e.clientY - rect.top,
      rect.width,
      rect.height,
    )
    const hit = this.hitTestTopAt(world, { ignoreLockedFields: true })
    this.setBattleHoveredStageChipId(hit?.kind === 'chip'
      && this.host.state.session.battle?.combatantChipIds.includes(hit.id)
      ? hit.id
      : null)
    this.setHoveredId(hit && this.isHitAllowed(hit)
      ? hit.id
      : null)
  }

  private onPointerLeave = () => {
    this.setHoveredId(null)
    this.setBattleHoveredStageChipId(null)
  }

  private onWindowBlur = () => {
    this.cancelActivePointerGesture()
  }

  private applyHoverTargetForAction(actionId: TabletopActionId): boolean {
    if (actionId === 'flip_selected' && this.host.state.hoveredHandItemId) {
      this.host.flipHandItem(this.host.state.hoveredHandItemId)
      return true
    }
    if (!HOVER_HOTKEY_ACTIONS.has(actionId))
      return false
    const hoveredId = this.host.state.hoveredId
    const session = this.host.state.session
    if (!hoveredId || !session)
      return false
    const exists = session.chips.some(item => item.instanceId === hoveredId)
      || session.stacks.some(item => item.instanceId === hoveredId)
      || session.fields.some(item => item.instanceId === hoveredId)
      || session.frames.some(item => item.instanceId === hoveredId)
    if (!exists) {
      this.setHoveredId(null)
      return false
    }
    if (this.host.state.selectedIds.includes(hoveredId))
      return false
    this.host.state.selectedIds = [hoveredId]
    this.host.invalidateRender()
    return false
  }

  private hideStackHold(): void {
    this.host.state.stackPopup.visible = false
  }

  private beginStackHold(): void {
    const act = this.stackHoldAction
    if (!act)
      return
    act.startedAt = performance.now()
    const popup = this.host.state.stackPopup
    popup.visible = true
    popup.mode = act.type === 'draw'
      ? 'draw'
      : 'merge'
    popup.targetStackId = act.stackId
    popup.screenX = act.originScreenX
    popup.screenY = act.originScreenY
    popup.count = 1
    popup.maxCount = act.maxCount
    popup.direction = 'top'
    popup.recommendedHandSize = act.recommendedHandSize
    const height = this.canvas?.getBoundingClientRect().height ?? 0
    popup.recommendedRadius = height * 0.5 * STACK_HOLD_RECOMMENDED_FRACTION
    popup.fullRadius = height * 0.5 * STACK_HOLD_FULL_FRACTION
  }

  private updateStackHoldPointer(e: PointerEvent): void {
    if (!this.canvas)
      return
    const act = this.stackHoldAction
    if (!act || act.startedAt === null)
      return
    const rect = this.canvas.getBoundingClientRect()
    const sx = e.clientX - rect.left
    const sy = e.clientY - rect.top
    const origin = { x: act.originScreenX, y: act.originScreenY }
    const current = { x: sx, y: sy }
    const distance = Math.hypot(current.x - origin.x, current.y - origin.y)
    const popup = this.host.state.stackPopup
    popup.recommendedRadius = rect.height * 0.5 * STACK_HOLD_RECOMMENDED_FRACTION
    popup.fullRadius = rect.height * 0.5 * STACK_HOLD_FULL_FRACTION
    if (act.type === 'draw') {
      popup.count = stackHoldCountByDistance({
        distance,
        height: rect.height,
        maxCount: act.maxCount,
        recommendedHandSize: act.recommendedHandSize,
      })
    }
    act.screenX = sx
    act.screenY = sy
    popup.direction = resolveStackHoldDirection(origin, current)
  }

  private clearHoldTimer(): void {
    if (this.holdTimer !== null) {
      window.clearTimeout(this.holdTimer)
      this.holdTimer = null
    }
    this.holdKind = null
  }

  private cancelActivePointerGesture(): void {
    this.clearHoldTimer()
    this.pendingGhostRotation = null
    this.stackHoldAction = null
    this.hideStackHold()
    if (this.playerGesture && this.host.state.session) {
      const slot = this.host.state.session.playerSlots.find(item => item.slotId === this.playerGesture!.slotId)
      if (slot) {
        slot.worldPos = { ...this.playerGesture.startSlotWorld }
        slot.rotation = this.playerGesture.startedRotation
      }
      this.playerGesture = null
    }
    if (this.rotatingTarget && this.host.state.session) {
      const { id, kind, initialRotation } = this.rotatingTarget
      if (kind === 'chip') {
        const c = this.host.state.session.chips.find(item => item.instanceId === id)
        if (c)
          c.rotation = initialRotation
      }
      else if (kind === 'field') {
        const f = this.host.state.session.fields.find(item => item.instanceId === id)
        if (f)
          f.rotation = initialRotation
      }
      else if (kind === 'frame') {
        const f = this.host.state.session.frames.find(item => item.instanceId === id)
        if (f)
          f.rotation = initialRotation
      }
    }
    this.rotatingTarget = null
    this.selectionBox = null
    this.isPanning = false
    this.lineOriginWorld = null
    if (this.paintPointerId !== null) {
      this.paintPointerId = null
      this.host.endDrawingStroke()
    }
    if (this.host.state.ghostMove.line) {
      this.host.state.ghostMove.line = null
      this.host.invalidateRender()
    }
    this.host.invalidateRender()
  }

  private armStackHold(type: 'draw' | 'merge', stackId: string, maxCount: number, e: PointerEvent, screenX: number, screenY: number): void {
    this.holdKind = type === 'draw'
      ? 'stackDraw'
      : 'ghostMerge'
    this.stackHoldAction = {
      type,
      stackId,
      maxCount,
      screenX,
      screenY,
      originScreenX: screenX,
      originScreenY: screenY,
      startedAt: null,
      pointerId: e.pointerId,
      recommendedHandSize: Math.min(maxCount, Math.max(1, recommendedHandSizeOfStack(this.host.state.session?.stacks.find(stack => stack.instanceId === stackId)))),
    }
    this.holdTimer = window.setTimeout(() => {
      this.holdTimer = null
      this.beginStackHold()
    }, STACK_HOLD_START_MS)
    this.canvas?.setPointerCapture(e.pointerId)
  }

  private enterStackSpreadPreview(stackId: string): void {
    this.holdTimer = null
    this.holdKind = null
    const session = this.host.state.session
    const stack = session?.stacks.find(item => item.instanceId === stackId)
    if (!session || !this.host.state.ghostMove.active || !stack)
      return
    const items = getStackSpreadLayoutItems(stack)
    if (items.length < 2)
      return
    const origin = this.lineOriginWorld ?? this.host.state.ghostMove.currentWorld
    const layout = computeLineLayout({
      origin,
      pointer: this.host.state.ghostMove.currentWorld,
      items,
    })
    if (!layout)
      return
    this.host.state.ghostMove.path = null
    this.host.state.ghostMove.line = {
      active: true,
      originWorld: layout.origin,
      pointerWorld: layout.pointer,
      angleDeg: layout.angleDeg,
      step: layout.step,
      placements: layout.placements,
      spreadStackId: stackId,
    }
    this.lineOriginWorld = null
    this.host.invalidateRender()
  }

  private enterLinePreview(): void {
    const session = this.host.state.session
    if (!session || !this.host.state.ghostMove.active)
      return
    const items = getLineLayoutItems(session, this.host.state.selectedIds)
    if (!items)
      return
    const origin = this.lineOriginWorld ?? this.host.state.ghostMove.currentWorld
    const layout = computeLineLayout({
      origin,
      pointer: this.host.state.ghostMove.currentWorld,
      items,
    })
    if (!layout)
      return
    this.host.state.ghostMove.path = null
    this.host.state.ghostMove.line = {
      active: true,
      originWorld: layout.origin,
      pointerWorld: layout.pointer,
      angleDeg: layout.angleDeg,
      step: layout.step,
      placements: layout.placements,
    }
    this.lineOriginWorld = null
    this.host.invalidateRender()
  }

  private updateLinePreview(world: { x: number, y: number }): void {
    const session = this.host.state.session
    const line = this.host.state.ghostMove.line
    if (!session || !line?.active)
      return
    const items = line.spreadStackId
      ? (() => {
          const stack = session.stacks.find(item => item.instanceId === line.spreadStackId)
          return stack
            ? getStackSpreadLayoutItems(stack)
            : null
        })()
      : getLineLayoutItems(session, this.host.state.selectedIds)
    if (!items)
      return
    const layout = computeLineLayout({
      origin: line.originWorld,
      pointer: world,
      items,
    })
    if (!layout)
      return
    this.host.state.ghostMove.line = {
      active: true,
      originWorld: layout.origin,
      pointerWorld: layout.pointer,
      angleDeg: layout.angleDeg,
      step: layout.step,
      placements: layout.placements,
      ...(line.spreadStackId
        ? { spreadStackId: line.spreadStackId }
        : {}),
    }
    this.host.invalidateRender()
  }

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault()
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (isTypingTarget(e.target)) {
      const target = e.target as HTMLElement | null
      const isNumberField = target?.tagName === 'INPUT' && (target as HTMLInputElement).type === 'number'
      // В number-поле пробел/командные хоткеи не печатают значение — отдаём их игре.
      // Обычные цифры и буквы при этом продолжают редактировать поле.
      if (!isNumberField || !(e.code === 'Space' || e.ctrlKey || e.metaKey))
        return
      target.blur()
    }

    if (e.code === 'Space') {
      e.preventDefault()
      this.isSpacePressed = true
      return
    }

    const combo = serializeKeyEvent(e)
    let actionId = this.host.keybindings[combo]
    if (!actionId && e.shiftKey) {
      const parts = combo.split('+')
      const shiftIndex = parts.indexOf('Shift')
      if (shiftIndex >= 0) {
        parts.splice(shiftIndex, 1)
        actionId = this.host.keybindings[parts.join('+')]
      }
    }
    if (!actionId)
      return

    e.preventDefault()
    if (this.applyHoverTargetForAction(actionId))
      return
    if (actionId === 'cancel_action')
      this.cancelActivePointerGesture()
    this.host.handleKeyboardAction(actionId, readInputModifiers(e))
  }

  private onKeyUp = (e: KeyboardEvent) => {
    if (e.code === 'Space') {
      this.isSpacePressed = false
    }
  }

  private tryEmptyTablePing(e: PointerEvent, world: Vec2): boolean {
    if (e.button !== 0 || !e.altKey || this.host.state.activeTool !== 'hand')
      return false
    if (this.host.state.ghostMove.active)
      return false
    const session = this.host.state.session
    if (!session || !Number.isFinite(world.x) || !Number.isFinite(world.y))
      return false
    if (world.x < 0 || world.y < 0 || world.x > session.worldSize.x || world.y > session.worldSize.y)
      return false
    if (!isGameMaster(session, this.host.state.localPeerId) && isPointInStaging(session, world))
      return false
    const hit = this.hitTestTopAt(world, { ignoreLockedFields: true })
    if (hit && hit.kind !== 'field')
      return false
    this.host.pingAt(world)
    return true
  }

  private tryStackModifierAction(e: PointerEvent, world: { x: number, y: number }): boolean {
    if (this.host.state.activeTool !== 'hand')
      return false
    // В режиме переноса Alt+клик — это бросок на цель (слияние), а не действие с рукой.
    if (this.host.state.ghostMove.active)
      return false
    if (e.button !== 0 && e.button !== 2)
      return false
    const alt = e.altKey === true
    const ctrl = e.ctrlKey === true || e.metaKey === true
    if (!alt && !ctrl)
      return false
    const session = this.host.state.session
    if (!session)
      return false
    const hit = this.hitTestTopAt(world, { ignoreLockedFields: true })
    if (!hit || !this.isHitAllowed(hit))
      return false

    if (hit.kind === 'stack') {
      if (alt)
        this.host.drawStackTopToHand(hit.id)
      else
        this.host.shuffleStackById(hit.id)
    }
    else if (hit.kind === 'chip') {
      this.host.takeChipToHand(hit.id, ctrl && !alt)
    }
    else {
      return false
    }
    this.host.state.contextMenu.visible = false
    return true
  }

  private commitRulerLineSegment(world: Vec2): void {
    const ruler = this.host.state.ruler
    const session = this.host.state.session
    if (!session || ruler.shape !== 'line')
      return
    const path = computeRulerArea('line', ruler.startWorld, world, session.grid)
    if (path.directCells <= 0 && path.stepCells <= 0)
      return
    ruler.lineSegments = [
      ...(ruler.lineSegments ?? []),
      {
        startWorld: { ...ruler.startWorld },
        endWorld: { ...world },
        path,
      },
    ]
  }

  private onPointerDown = (e: PointerEvent) => {
    if (!this.canvas || !this.host.state.session)
      return
    // Клик по canvas завершает редактирование поля и возвращает управление игре.
    blurActiveTextControl()
    if (this.host.state.contextMenu.visible) {
      this.host.state.contextMenu.visible = false
    }
    if (this.host.state.stackPopup.visible) {
      this.host.state.stackPopup.visible = false
    }
    this.setHoveredId(null)

    const rect = this.canvas.getBoundingClientRect()
    const screenX = e.clientX - rect.left
    const screenY = e.clientY - rect.top
    const world = this.host.camera.screenToWorld(screenX, screenY, rect.width, rect.height)
    this.host.pointerScreen = { x: screenX, y: screenY }
    this.host.pointerWorld = world

    if (this.tryStackModifierAction(e, world))
      return
    if (this.tryEmptyTablePing(e, world))
      return

    // 0.4. Редактор данжа: перехватывает указатель раньше фишек/фреймов.
    if (dungeonEditor.active) {
      if (e.button === 2) {
        if (dungeonEditor.draft.length > 0)
          resetDungeonDraft()
        else
          this.host.setDungeonEditActive?.(false)
        return
      }
      if (e.button === 0) {
        if (dungeonEditor.tool === 'polygon') {
          const snapped = this.host.snapDungeonPoint?.(world) ?? world
          const draft = dungeonEditor.draft
          if (draft.length >= 3) {
            const first = draft[0]!
            if (Math.hypot(snapped.x - first.x, snapped.y - first.y) <= Math.max(0.5, 12 / Math.max(1, this.host.camera.zoom))) {
              void this.host.commitDungeonDraft?.()
              return
            }
          }
          this.host.addDungeonDraftPoint?.(snapped)
          return
        }
        if (dungeonEditor.tool === 'move') {
          const target = this.host.state.session?.dungeons?.find(item => item.id === dungeonEditor.targetId)
          if (!target)
            return
          const threshold = Math.max(0.35, 12 / Math.max(1, this.host.camera.zoom))
          let vertexIndex = -1
          target.bounds.forEach((point, index) => {
            if (vertexIndex < 0 && Math.hypot(point.x - world.x, point.y - world.y) <= threshold)
              vertexIndex = index
          })
          this.dungeonDrag = {
            kind: vertexIndex >= 0
              ? 'vertex'
              : 'move',
            dungeonId: target.id,
            startWorld: { ...world },
            original: JSON.parse(JSON.stringify(target)) as TabletopDungeon,
            ...(vertexIndex >= 0
              ? { vertexIndex }
              : {}),
            pointerId: e.pointerId,
          }
          this.canvas.setPointerCapture(e.pointerId)
          return
        }
        this.selectionBox = {
          start: { ...world },
          end: { ...world },
        }
        this.canvas.setPointerCapture(e.pointerId)
        return
      }
      return
    }

    // 0.5. Режим создания фрейма: драг по столу рисует рамку будущего фрейма.
    if (this.host.state.frameCreateMode && e.button === 2) {
      this.host.setFrameCreateMode?.(false)
      return
    }
    if (e.button === 0 && this.host.state.frameCreateMode) {
      this.host.state.selectedIds = []
      this.selectionBox = {
        start: { ...world },
        end: { ...world },
      }
      this.host.invalidateRender()
      this.canvas.setPointerCapture(e.pointerId)
      return
    }

    // 0. Линейка
    if (e.button === 0 && this.host.state.activeTool === 'ruler') {
      const ruler = this.host.state.ruler
      const continueLine = ruler.shape === 'line' && ruler.active && e.shiftKey === true
      if (continueLine) {
        this.commitRulerLineSegment(world)
      }
      else {
        ruler.lineSegments = []
      }
      ruler.active = true
      ruler.startWorld = { ...world }
      ruler.endWorld = { ...world }
      ruler.screenX = screenX
      ruler.screenY = screenY
      ruler.path = computeRulerArea(
        ruler.shape,
        world,
        world,
        this.host.state.session.grid,
      )
      this.canvas.setPointerCapture(e.pointerId)
      return
    }

    // 1. Если уже летим в режиме призрака
    if (this.host.state.ghostMove.active) {
      if (e.button === 0 && this.host.state.isHoveringHandZone) {
        this.host.takeCarriedChipsToHand()
        return
      }
      if (e.button === 2) {
        this.host.cancelGhostMove()
        return
      }
      if (e.button === 0) {
        const carryingIds = new Set(this.host.state.selectedIds)
        const hit = this.hitTestTopAt(world, {
          ignoreLockedFields: true,
          excludeIds: carryingIds,
        })
        const altClick = e.altKey === true
        const session = this.host.state.session

        this.pointerDownScreen = { x: screenX, y: screenY }
        this.clearHoldTimer()

        // Alt(Opt)+клик — слияние с целью под курсором (как было раньше).
        if (altClick && hit && hit.kind === 'stack' && !carryingIds.has(hit.id) && this.host.canMergeSelectedIntoStack(hit.item)) {
          this.armStackHold('merge', hit.id, 1, e, screenX, screenY)
          return
        }
        if (altClick && hit && hit.kind === 'chip' && !carryingIds.has(hit.id) && this.host.canMergeSelectedWithChip(hit.item)) {
          this.host.mergeSelectedWithChip(hit.item)
          return
        }

        // Для нескольких карт/фишек зажатие на месте включает предпросмотр линии.
        if (getLineLayoutItems(session, this.host.state.selectedIds)) {
          this.lineOriginWorld = { ...this.host.state.ghostMove.currentWorld }
          this.holdKind = 'line'
          this.holdTimer = window.setTimeout(() => {
            this.holdTimer = null
            this.holdKind = null
            this.enterLinePreview()
          }, STACK_HOLD_START_MS)
          this.canvas.setPointerCapture(e.pointerId)
          return
        }

        // Одиночная карта/фишка: короткий клик просто ставит, удержание — ставит и
        // включает вращение. Обычный клик по другой карте/стопке больше не сливает.
        const onlyId = !altClick && this.host.state.selectedIds.length === 1
          ? this.host.state.selectedIds[0]
          : null
        if (onlyId && session.chips.some(chip => chip.instanceId === onlyId)) {
          this.holdKind = 'ghostRotate'
          this.holdTimer = window.setTimeout(() => {
            this.beginGhostRotateHold(onlyId, e.pointerId)
          }, STACK_HOLD_START_MS)
          this.canvas.setPointerCapture(e.pointerId)
          return
        }
        if (onlyId) {
          const stack = session.stacks.find(item => item.instanceId === onlyId)
          if (stack && stack.items.length >= 2) {
            this.lineOriginWorld = { ...this.host.state.ghostMove.currentWorld }
            this.holdKind = 'stackSpread'
            this.holdTimer = window.setTimeout(() => {
              this.enterStackSpreadPreview(onlyId)
            }, STACK_HOLD_START_MS)
            this.canvas.setPointerCapture(e.pointerId)
            return
          }
        }

        // Клик (в том числе по карте/стопке) — просто поставить призраков на стол.
        this.host.commitGhostMove()
      }
      return
    }

    // 2. Обработка ПКМ
    if (e.button === 2) {
      if (this.host.state.activeTool !== 'hand') {
        this.host.state.contextMenu = {
          visible: true,
          screenX,
          screenY,
          worldPos: world,
          mode: 'tool',
          inspectedTarget: null,
        }
        return
      }

      const hit = this.hitTestTopAt(world, { ignoreLockedFields: false })

      if (hit) {
        if (this.host.state.selectedIds.length > 1 && this.host.state.selectedIds.includes(hit.id)) {
          this.host.state.contextMenu = {
            visible: true,
            screenX,
            screenY,
            worldPos: world,
            mode: 'selection',
            inspectedTarget: null,
          }
        }
        else {
          this.host.state.selectedIds = [hit.id]
          this.host.state.contextMenu = {
            visible: true,
            screenX,
            screenY,
            worldPos: world,
            mode: 'inspect',
            inspectedTarget: hit,
          }
        }
      }
      else {
        this.host.state.selectedIds = []
        this.host.state.contextMenu = {
          visible: true,
          screenX,
          screenY,
          worldPos: world,
          mode: 'tool',
          inspectedTarget: null,
        }
      }
      return
    }

    // 3. Панорамирование камеры: СКМ или Пробел + ЛКМ
    if (e.button === 1 || (e.button === 0 && this.isSpacePressed)) {
      this.isPanning = true
      this.lastPointer = { x: e.clientX, y: e.clientY }
      this.canvas.setPointerCapture(e.pointerId)
      return
    }

    // 4. ЛКМ в режиме рисования — обычная кисть/ластик
    if (e.button === 0 && this.host.state.activeTool === 'paint') {
      const pressure = getDrawingPressure(e)
      this.paintPointerId = e.pointerId
      this.host.beginDrawingStroke(world, pressure, e.timeStamp)
      this.canvas.setPointerCapture(e.pointerId)
      e.preventDefault()
      return
    }

    // 5. ЛКМ в режиме "Рука"
    if (e.button === 0 && this.host.state.activeTool === 'hand') {
      if (e.altKey) {
        const frameHit = this.hitTestTopAt(world, { ignoreLockedFields: true })
        if (frameHit?.kind === 'frame'
          && (isGameMaster(this.host.state.session, this.host.state.localPeerId) || frameHit.item.playersCanEdit)) {
          this.host.openFrameContentEditor?.(frameHit.item.instanceId)
          this.host.closePlayerHand?.()
          return
        }
      }
      const player = hitTestPlayerToken(this.host.state.session, world)
      if (player?.worldPos) {
        this.clearHoldTimer()
        this.host.state.selectedIds = []
        this.host.state.contextMenu.visible = false
        this.pointerDownScreen = { x: screenX, y: screenY }
        this.playerGesture = {
          slotId: player.slotId,
          startWorld: { ...world },
          startSlotWorld: { ...player.worldPos },
          startedRotation: player.rotation ?? 0,
          moved: false,
        }
        this.holdKind = 'player'
        this.holdTimer = window.setTimeout(() => {
          this.holdTimer = null
          this.holdKind = null
          const gesture = this.playerGesture
          if (!gesture)
            return
          const slot = this.host.state.session?.playerSlots.find(item => item.slotId === gesture.slotId)
          if (!slot?.worldPos)
            return
          this.rotatingTarget = {
            editingChipId: '',
            id: gesture.slotId,
            kind: 'player',
            center: { ...slot.worldPos },
            initialRotation: gesture.startedRotation,
            currentRotation: gesture.startedRotation,
          }
        }, STACK_HOLD_START_MS)
        this.canvas.setPointerCapture(e.pointerId)
        return
      }
      this.host.closePlayerHand?.()

      const hit = this.hitTestTopAt(world, { ignoreLockedFields: true })

      if (hit) {
        const allowed = this.isHitAllowed(hit)

        if (allowed) {
          this.pointerDownScreen = { x: screenX, y: screenY }
          if (this.holdTimer !== null) {
            clearTimeout(this.holdTimer)
            this.holdTimer = null
          }

          if (e.shiftKey) {
            const idx = this.host.state.selectedIds.indexOf(hit.id)
            if (idx >= 0)
              this.host.state.selectedIds.splice(idx, 1)
            else this.host.state.selectedIds.push(hit.id)
            return
          }

          // Зажатие стопки включает колесо добора, даже если до этого были выделены другие карты.
          // Блокируем добор только когда это часть группового выделения самой стопки.
          const stackIsPartOfMultiSelection = this.host.state.selectedIds.length > 1
            && this.host.state.selectedIds.includes(hit.id)
          if (hit.kind === 'stack' && !stackIsPartOfMultiSelection) {
            this.host.state.selectedIds = []
            this.armStackHold('draw', hit.id, hit.item.items.length, e, screenX, screenY)
            return
          }

          // Фишка / поле / группа -> короткий клик = ghostMove, удержание = вращение
          if (!this.host.state.selectedIds.includes(hit.id)) {
            this.host.state.selectedIds = [hit.id]
          }

          const center = hit.kind === 'field' || hit.kind === 'frame'
            ? { x: hit.item.worldPos.x + hit.item.size.x * 0.5, y: hit.item.worldPos.y + hit.item.size.y * 0.5 }
            : { x: hit.item.worldPos.x, y: hit.item.worldPos.y }

          this.holdKind = 'item'
          this.holdTimer = window.setTimeout(() => {
            this.holdTimer = null
            this.holdKind = null
            this.rotatingTarget = {
              editingChipId: '',
              id: hit.id,
              kind: hit.kind,
              center,
              initialRotation: hit.item.rotation,
              currentRotation: hit.item.rotation,
            }
          }, STACK_HOLD_START_MS)
          return
        }
      }

      // Клик по пустому месту — рисуем рамку выделения
      if (!e.shiftKey)
        this.host.state.selectedIds = []
      this.selectionBox = {
        start: { ...world },
        end: { ...world },
      }
      this.host.invalidateRender()
      this.canvas.setPointerCapture(e.pointerId)
    }
  }

  private onPointerMove = (e: PointerEvent) => {
    if (!this.canvas)
      return

    const rect = this.canvas.getBoundingClientRect()
    const pointerScreenX = e.clientX - rect.left
    const pointerScreenY = e.clientY - rect.top
    this.host.pointerScreen = { x: pointerScreenX, y: pointerScreenY }
    this.host.pointerWorld = this.host.camera.screenToWorld(
      pointerScreenX,
      pointerScreenY,
      rect.width,
      rect.height,
    )

    if (this.paintPointerId === e.pointerId && this.host.state.activeTool === 'paint' && this.host.state.session) {
      const rect = this.canvas.getBoundingClientRect()
      const world = this.host.camera.screenToWorld(
        e.clientX - rect.left,
        e.clientY - rect.top,
        rect.width,
        rect.height,
      )
      const pressure = getDrawingPressure(e)
      this.host.continueDrawingStroke(world, pressure, e.timeStamp)
      e.preventDefault()
      return
    }

    // Ждём подтверждения переноса перед стартом вращения (у гостя — ответ хоста).
    if (this.pendingGhostRotation)
      return

    if (this.playerGesture && this.host.state.session && this.rotatingTarget?.kind !== 'player') {
      const gesture = this.playerGesture
      const distance = Math.hypot(
        pointerScreenX - this.pointerDownScreen.x,
        pointerScreenY - this.pointerDownScreen.y,
      )
      if (distance <= 6 && !gesture.moved)
        return
      if (this.holdTimer !== null) {
        clearTimeout(this.holdTimer)
        this.holdTimer = null
        this.holdKind = null
      }
      gesture.moved = true
      const candidate = constrainPlayerTokenPosition(this.host.state.session.worldSize, {
        x: gesture.startSlotWorld.x + this.host.pointerWorld.x - gesture.startWorld.x,
        y: gesture.startSlotWorld.y + this.host.pointerWorld.y - gesture.startWorld.y,
      })
      if (candidate) {
        const slot = this.host.state.session.playerSlots.find(item => item.slotId === gesture.slotId)
        if (slot) {
          slot.worldPos = candidate
          this.host.invalidateRender()
        }
      }
      return
    }

    if (this.stackHoldAction && this.stackHoldAction.startedAt !== null) {
      this.updateStackHoldPointer(e)
      return
    }

    if (this.host.state.ghostMove.line?.active && this.canvas && this.host.state.session) {
      const rect = this.canvas.getBoundingClientRect()
      const screenX = e.clientX - rect.left
      const screenY = e.clientY - rect.top
      const world = this.host.camera.screenToWorld(screenX, screenY, rect.width, rect.height)
      this.host.state.ghostMove.screenX = screenX
      this.host.state.ghostMove.screenY = screenY
      this.host.state.ghostMove.currentWorld = world
      this.host.state.ghostMove.path = null
      this.updateLinePreview(world)
      return
    }

    // ghostRotate не отменяется движением: курсор во время удержания продолжает
    // вести призрак; иначе повторный startGhostMove сбрасывает точку старта.
    if (this.holdTimer !== null && this.holdKind !== 'line' && this.holdKind !== 'ghostRotate' && this.holdKind !== 'stackSpread' && this.canvas) {
      const rect = this.canvas.getBoundingClientRect()
      const sx = e.clientX - rect.left
      const sy = e.clientY - rect.top
      const dist = Math.hypot(sx - this.pointerDownScreen.x, sy - this.pointerDownScreen.y)

      if (dist > 6) {
        clearTimeout(this.holdTimer)
        this.holdTimer = null
        this.holdKind = null

        if (this.stackHoldAction) {
          const act = this.stackHoldAction
          this.stackHoldAction = null
          if (act.type === 'draw') {
            this.host.drawFromStackToGhost(act.stackId, 1, 'top', sx, sy)
          }
          else {
            this.host.mergeSelectedIntoStack(act.stackId, 'top')
          }
        }
        else {
          this.host.startGhostMove(sx, sy)
        }
      }
      return
    }

    if (this.host.state.ruler.active && this.host.state.session && this.canvas) {
      const rect = this.canvas.getBoundingClientRect()
      const screenX = e.clientX - rect.left
      const screenY = e.clientY - rect.top
      const world = this.host.camera.screenToWorld(screenX, screenY, rect.width, rect.height)

      this.host.state.ruler.endWorld = world
      this.host.state.ruler.screenX = screenX
      this.host.state.ruler.screenY = screenY
      this.host.state.ruler.path = computeRulerArea(
        this.host.state.ruler.shape,
        this.host.state.ruler.startWorld,
        world,
        this.host.state.session.grid,
      )
      return
    }

    if (this.host.state.ghostMove.active && this.host.state.session) {
      this.updateGhostPointerPosition(e.clientX, e.clientY)
      return
    }

    if (this.rotatingTarget && this.canvas && this.host.state.session) {
      const rect = this.canvas.getBoundingClientRect()
      const world = this.host.camera.screenToWorld(
        e.clientX - rect.left,
        e.clientY - rect.top,
        rect.width,
        rect.height,
      )
      this.applyRotatingTargetFromWorld(world)
      return
    }

    if (this.isPanning) {
      const dx = e.clientX - this.lastPointer.x
      const dy = e.clientY - this.lastPointer.y
      this.lastPointer = { x: e.clientX, y: e.clientY }
      this.host.camera.panByScreenDelta(dx, dy)
      return
    }

    if (this.dungeonDrag && this.host.state.session && this.canvas) {
      const drag = this.dungeonDrag
      const session = this.host.state.session
      const rect = this.canvas.getBoundingClientRect()
      const world = this.host.camera.screenToWorld(
        e.clientX - rect.left,
        e.clientY - rect.top,
        rect.width,
        rect.height,
      )
      if (drag.kind === 'vertex' && drag.vertexIndex !== undefined) {
        const point = this.host.snapDungeonPoint
          ? this.host.snapDungeonPoint(world)
          : { ...world }
        const bounds = drag.original.bounds.map((p, i) => i === drag.vertexIndex
          ? { ...point }
          : { ...p })
        drag.original = { ...drag.original, bounds }
        dungeonEditor.preview = drag.original
      }
      else if (drag.kind === 'move') {
        const dx = world.x - drag.startWorld.x
        const dy = world.y - drag.startWorld.y
        dungeonEditor.preview = translateDungeonClamped(drag.original, dx, dy, session.worldSize)
      }
      this.host.invalidateRender()
      return
    }

    if (this.selectionBox) {
      const rect = this.canvas.getBoundingClientRect()
      this.selectionBox.end = this.host.camera.screenToWorld(
        e.clientX - rect.left,
        e.clientY - rect.top,
        rect.width,
        rect.height,
      )
      this.host.invalidateRender()
    }
    else {
      this.updateHoverFromEvent(e)
    }
  }

  private updateGhostPointerPosition(clientX: number, clientY: number): void {
    if (!this.canvas || !this.host.state.session)
      return
    if (!this.host.state.ghostMove.active || this.host.state.ghostMove.line?.active)
      return
    const rect = this.canvas.getBoundingClientRect()
    const screenX = clientX - rect.left
    const screenY = clientY - rect.top
    const world = this.host.camera.screenToWorld(screenX, screenY, rect.width, rect.height)

    this.host.state.ghostMove.screenX = screenX
    this.host.state.ghostMove.screenY = screenY
    this.host.state.ghostMove.currentWorld = world

    if (this.host.state.session.grid.enabled) {
      this.host.state.ghostMove.path = computeGhostPath(
        this.host.state.ghostMove.anchorWorld,
        world,
        this.host.state.session.grid,
      )
    }
    else {
      this.host.state.ghostMove.path = null
    }
  }

  private beginGhostRotateHold(chipId: string, pointerId: number): void {
    this.holdTimer = null
    this.holdKind = null
    if (!this.host.state.ghostMove.active || !this.host.state.selectedIds.includes(chipId))
      return

    const result = this.host.commitGhostMove({ forRotation: true })
    this.pendingGhostRotation = { chipId, pointerId }
    void Promise.resolve(result).then((commit) => {
      const pending = this.pendingGhostRotation
      if (!pending || pending.chipId !== chipId || pending.pointerId !== pointerId)
        return
      this.pendingGhostRotation = null
      if (!commit)
        return
      this.rotatingTarget = {
        editingChipId: '',
        id: commit.id,
        kind: 'chip',
        center: { ...commit.center },
        initialRotation: commit.rotation,
        currentRotation: commit.rotation,
      }
      this.host.invalidateRender()
    }).catch((error) => {
      console.error('[Tabletop] Не удалось перейти к вращению после переноса:', error)
    })
  }

  private applyRotatingTargetFromWorld(world: Vec2): void {
    const target = this.rotatingTarget
    const session = this.host.state.session
    if (!target || !session)
      return
    const angleRad = Math.atan2(world.y - target.center.y, world.x - target.center.x)
    // +90°, чтобы верх фишки смотрел прямо на курсор; всегда квант 15°.
    const rawDeg = (angleRad * 180) / Math.PI + 90
    const snappedDeg = (Math.round(rawDeg / 15) * 15 + 360) % 360
    target.currentRotation = snappedDeg

    if (target.kind === 'chip') {
      const chip = session.chips.find(item => item.instanceId === target.id)
      if (chip)
        chip.rotation = snappedDeg
    }
    else if (target.kind === 'field') {
      const field = session.fields.find(item => item.instanceId === target.id)
      if (field)
        field.rotation = snappedDeg
    }
    else if (target.kind === 'frame') {
      const frame = session.frames.find(item => item.instanceId === target.id)
      if (frame)
        frame.rotation = snappedDeg
    }
    else if (target.kind === 'player') {
      const player = session.playerSlots.find(item => item.slotId === target.id)
      if (player)
        player.rotation = snappedDeg
    }
    // live-вращение меняет session.rotation напрямую, без dispatch/revision
    this.host.invalidateRender()
  }

  /** HandTray лежит поверх canvas и перехватывает pointermove — не даём призраку там замирать. */
  private onWindowPointerMove = (e: PointerEvent) => {
    if (!this.canvas || e.target === this.canvas)
      return
    this.updateGhostPointerPosition(e.clientX, e.clientY)
  }

  private onPointerUp = (e: PointerEvent) => {
    if (this.dungeonDrag) {
      this.dungeonDrag = null
      this.canvas?.releasePointerCapture(e.pointerId)
      void this.host.commitDungeonPreview?.()
      return
    }
    if (this.paintPointerId === e.pointerId) {
      this.paintPointerId = null
      this.host.endDrawingStroke()
      this.canvas?.releasePointerCapture(e.pointerId)
      this.updateHoverFromEvent(e)
      return
    }

    if (this.pendingGhostRotation) {
      this.pendingGhostRotation = null
      this.canvas?.releasePointerCapture(e.pointerId)
      return
    }

    if (this.holdTimer !== null && (this.holdKind === 'ghostRotate' || this.holdKind === 'stackSpread')) {
      const isStackSpread = this.holdKind === 'stackSpread'
      this.clearHoldTimer()
      if (isStackSpread)
        this.lineOriginWorld = null
      this.canvas?.releasePointerCapture(e.pointerId)
      void this.host.commitGhostMove()
      return
    }

    if (this.playerGesture) {
      const gesture = this.playerGesture
      if (this.rotatingTarget?.kind !== 'player') {
        this.playerGesture = null
        this.clearHoldTimer()
        this.canvas?.releasePointerCapture(e.pointerId)
        const session = this.host.state.session
        const slot = session?.playerSlots.find(item => item.slotId === gesture.slotId)
        if (session && slot) {
          if (gesture.moved) {
            const finalPosition = slot.worldPos
              ? { ...slot.worldPos }
              : { ...gesture.startSlotWorld }
            slot.worldPos = { ...gesture.startSlotWorld }
            slot.rotation = gesture.startedRotation
            if (finalPosition.x !== gesture.startSlotWorld.x || finalPosition.y !== gesture.startSlotWorld.y) {
              this.host.dispatch({
                type: 'move_entities',
                updates: [
                  {
                    id: gesture.slotId,
                    kind: 'player',
                    x: finalPosition.x,
                    y: finalPosition.y,
                  },
                ],
              })
            }
            this.host.invalidateRender()
          }
          else {
            this.host.handlePlayerAvatarClick?.(gesture.slotId)
          }
        }
        return
      }
    }

    if (this.host.state.ghostMove.line?.active && this.canvas) {
      const rect = this.canvas.getBoundingClientRect()
      const world = this.host.camera.screenToWorld(
        e.clientX - rect.left,
        e.clientY - rect.top,
        rect.width,
        rect.height,
      )
      this.updateLinePreview(world)
      const line = this.host.state.ghostMove.line
      if (line) {
        this.host.commitGhostLineLayout({
          origin: line.originWorld,
          pointer: line.pointerWorld,
          angleDeg: line.angleDeg,
          step: line.step,
          placements: line.placements,
          ...(line.spreadStackId
            ? { spreadStackId: line.spreadStackId }
            : {}),
        })
      }
      this.clearHoldTimer()
      this.lineOriginWorld = null
      this.canvas.releasePointerCapture(e.pointerId)
      return
    }

    if (this.stackHoldAction) {
      const act = this.stackHoldAction
      if (this.holdTimer !== null) {
        this.clearHoldTimer()
        this.stackHoldAction = null
        this.canvas?.releasePointerCapture(e.pointerId)
        if (act.type === 'draw') {
          // Короткий клик по колоде — обычное выделение + режим перемещения,
          // как у чипов/полей/фреймов. Добор карт остаётся на удержании (колесо)
          // и на Alt+клике.
          this.host.state.selectedIds = [act.stackId]
          this.host.startGhostMove(act.screenX, act.screenY)
        }
        else {
          this.host.mergeSelectedIntoStack(act.stackId, 'top')
        }
        return
      }

      const direction = this.host.state.stackPopup.direction
      const count = this.host.state.stackPopup.count
      this.stackHoldAction = null
      this.holdKind = null
      this.hideStackHold()
      this.canvas?.releasePointerCapture(e.pointerId)
      if (direction === 'cancel')
        return
      if (act.type === 'draw') {
        this.host.drawFromStackToGhost(act.stackId, count, direction, act.screenX, act.screenY)
      }
      else {
        this.host.mergeSelectedIntoStack(act.stackId, direction)
      }
      return
    }

    if (this.host.state.ruler.active && !this.isPanning) {
      if (this.host.state.ruler.shape !== 'line') {
        this.host.state.ruler.active = false
        this.host.state.ruler.path = null
      }
      this.canvas?.releasePointerCapture(e.pointerId)
      return
    }

    if (this.isPanning) {
      this.isPanning = false
      this.canvas?.releasePointerCapture(e.pointerId)
    }

    if (this.holdTimer !== null && this.holdKind === 'line') {
      this.clearHoldTimer()
      this.lineOriginWorld = null
      this.canvas?.releasePointerCapture(e.pointerId)
      this.host.commitGhostMove()
      return
    }

    if (this.holdTimer !== null) {
      this.clearHoldTimer()
      this.canvas?.releasePointerCapture(e.pointerId)
      if (this.canvas) {
        const rect = this.canvas.getBoundingClientRect()
        this.host.startGhostMove(e.clientX - rect.left, e.clientY - rect.top)
      }
      return
    }

    // Если вращали сущность — фиксируем результат в dispatch (для P2P и стека Undo)
    if (this.rotatingTarget && this.host.state.session) {
      const { id, kind, initialRotation, currentRotation } = this.rotatingTarget
      this.rotatingTarget = null
      this.canvas?.releasePointerCapture(e.pointerId)

      if (initialRotation !== currentRotation) {
        // Возвращаем исходный угол на долю мс, чтобы buildInverseCommand записал правильный откат
        if (kind === 'chip') {
          const c = this.host.state.session.chips.find(item => item.instanceId === id)
          if (c)
            c.rotation = initialRotation
        }
        else if (kind === 'field') {
          const f = this.host.state.session.fields.find(item => item.instanceId === id)
          if (f)
            f.rotation = initialRotation
        }
        else if (kind === 'frame') {
          const f = this.host.state.session.frames.find(item => item.instanceId === id)
          if (f)
            f.rotation = initialRotation
        }
        else if (kind === 'player') {
          const s = this.host.state.session.playerSlots.find(item => item.slotId === id)
          if (s)
            s.rotation = initialRotation
        }
        this.host.dispatch({
          type: 'rotate_entities',
          updates: [
            { id, kind, rotation: currentRotation },
          ],
        })
      }
      if (kind === 'player')
        this.playerGesture = null
      return
    }

    if (this.selectionBox && this.host.state.session) {
      if (dungeonEditor.active) {
        const box = this.selectionBox
        this.selectionBox = null
        this.canvas?.releasePointerCapture(e.pointerId)
        const tool = dungeonEditor.tool === 'circle'
          ? 'circle'
          : 'rect'
        this.host.applyDungeonBox?.(box.start, box.end, tool)
        this.host.invalidateRender()
        return
      }
      if (this.host.state.frameCreateMode) {
        const box = this.selectionBox
        this.selectionBox = null
        this.canvas?.releasePointerCapture(e.pointerId)
        const created = this.host.createFrameFromWorldRect?.(box.start, box.end) === true
        if (created)
          this.host.setFrameCreateMode?.(false)
        this.host.invalidateRender()
        return
      }
      const hits = hitTestBox(this.host.state.session, this.selectionBox.start, this.selectionBox.end)
      const allowedIds = hits
        .filter((h) => {
          if (h.kind === 'field')
            return isGameMaster(this.host.state.session!, this.host.state.localPeerId)
          if (h.kind === 'frame') {
            const frame = this.host.state.session!.frames.find(item => item.instanceId === h.id)
            return isGameMaster(this.host.state.session!, this.host.state.localPeerId)
              || Boolean(frame && (frame.playersCanControl || frame.playersCanEdit))
          }
          const item = h.kind === 'chip'
            ? this.host.state.session!.chips.find(c => c.instanceId === h.id)
            : this.host.state.session!.stacks.find(s => s.instanceId === h.id)
          if (item && !isGameMaster(this.host.state.session!, this.host.state.localPeerId)
            && isPointInStaging(this.host.state.session!, item.worldPos)) {
            return false
          }
          return item
            ? canInteractWithChip(this.host.state.session!, this.host.state.localPeerId, item)
            : false
        })
        .map(h => h.id)

      if (e.shiftKey) {
        const merged = new Set([
          ...this.host.state.selectedIds,
          ...allowedIds,
        ])
        const arrayFromMerged = Array.from(merged)
        this.host.state.selectedIds = arrayFromMerged.length > 1
          ? arrayFromMerged
          : []
      }
      else {
        this.host.state.selectedIds = allowedIds.length > 1
          ? allowedIds
          : []
      }

      this.selectionBox = null
      this.host.invalidateRender()
      this.canvas?.releasePointerCapture(e.pointerId)
    }
  }

  private onPointerCancel = (e: PointerEvent) => {
    this.cancelActivePointerGesture()
    this.canvas?.releasePointerCapture(e.pointerId)
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault()
    if (!this.canvas)
      return

    const rect = this.canvas.getBoundingClientRect()
    const zoomFactor = e.deltaY < 0
      ? 1.15
      : 1 / 1.15
    this.host.camera.zoomAtScreenPoint(
      zoomFactor,
      e.clientX - rect.left,
      e.clientY - rect.top,
      rect.width,
      rect.height,
    )
  }
}
