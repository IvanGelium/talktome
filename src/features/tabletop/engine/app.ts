import type { LassoTransform } from '@/features/drawing/model/lasso'
import type { TabletopCommand, TabletopNetworkAdapter, UndoEntry } from '@/features/tabletop/engine/commands'
import type { InputModifiers, LineLayout } from '@/features/tabletop/engine/gestureMath'
import type { KeybindingMap, TabletopActionId } from '@/features/tabletop/engine/hotkeys'
import type { TabletopAppState } from '@/features/tabletop/model/appState'
import type { DiceGroup } from '@/features/tabletop/types/dice'
import type { TabletopGamepack } from '@/features/tabletop/types/gamepack'
import type { PlacedChip, PlacedField, PlacedStack, TabletopDrawingFill, TabletopDrawingLayer, TabletopDrawingMove, TabletopDrawingPoint, TabletopDrawingStroke, TabletopFrame, TabletopFrameSide, TabletopFrameSideKey, TabletopFrameTextStyle, TabletopSession, TabletopTeam } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { reactive, toRaw, watch } from 'vue'
import { TabletopDrawingEngine } from '@/features/drawing/engine/drawingEngine'
import { applyPressureSensitivity, createDrawingDocument, createDrawingLayer, createDrawingStrokeSeed, DEFAULT_DRAWING_BRUSH, DRAWING_BASE_LAYER_ID, DRAWING_MAX_LAYERS_LIMIT, DRAWING_SURFACE_HEIGHT, DRAWING_SURFACE_WIDTH, getDrawingRedoCandidate, getDrawingUndoCandidate, MAX_DRAWING_BRUSH_SIZE, MAX_DRAWING_LASSO_POINTS, MIN_DRAWING_BRUSH_SIZE, normalizeDrawingDocument } from '@/features/drawing/model/drawing'
import { getLassoCenter, getLassoFramePoints, getTransformedLassoPoints, IDENTITY_LASSO_TRANSFORM, isIdentityLassoTransform, LASSO_ASPECT, normalizeLassoRotation, pointInPolygon, transformLassoPoint } from '@/features/drawing/model/lasso'
import { playTabletopCommandSound } from '@/features/tabletop/audio/tabletopSounds'
import { TabletopAnimationDirector } from '@/features/tabletop/engine/animationDirector'
import { validateTabletopCommand } from '@/features/tabletop/engine/authority'
import { Camera2D } from '@/features/tabletop/engine/camera2d'
import { applyCommandToSession, buildInverseCommand } from '@/features/tabletop/engine/commands'
import { getLineLayoutItems, stackSpreadPlacementId } from '@/features/tabletop/engine/gestureMath'
import { isHostRandomRequest, resolveHostRandomRequest } from '@/features/tabletop/engine/hostIntents'
import { ARTIST_KEYBINDINGS, DEFAULT_KEYBINDINGS } from '@/features/tabletop/engine/hotkeys'
import { TabletopInputController } from '@/features/tabletop/engine/inputController'
import { getCardThrowRotation } from '@/features/tabletop/model/cardMotion'
import { createChipKitSpawnChips } from '@/features/tabletop/model/chipKits'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'
import { createDicePreset, withoutDicePreset } from '@/features/tabletop/model/diceActions'
import { applyDungeonShape, clipDungeonWallsToBounds, createDungeonFromBounds, findNearestFloorPosition, getChipFootprint, getStackFootprint, isFootprintPositionValid, makeCirclePolygon, makeRectPolygon, normalizeDungeons } from '@/features/tabletop/model/dungeon'
import { dungeonEditor, resetDungeonDraft } from '@/features/tabletop/model/dungeonEditor'
import { createEmptyFrameSide, DEFAULT_FRAME_TEXT_STYLE, FRAME_DEFAULT_COLOR, FRAME_MAX_SIZE, FRAME_MIN_SIZE, FRAME_TEXT_MAX_LENGTH, FRAME_TEXT_SIZE, isFrameSize, normalizeFrame, normalizeFrameSide, normalizeFrameTextStyle, renderFrameTextCanvas } from '@/features/tabletop/model/frame'
import { createPlacedChipFromHand, getCarriedChipIds, getHandItem } from '@/features/tabletop/model/handActions'
import { pickHeroChipFields } from '@/features/tabletop/model/heroChips'
import { hasAnimatedLighting, LIGHT_FLICKER_REFRESH_MS, normalizeLightingConfig } from '@/features/tabletop/model/lighting'
import { getPlayerSlot, getPlayerSlotById, normalizePlayerTokenLayout, PLAYER_TOKEN_HALF_SIZE } from '@/features/tabletop/model/playerSlots'
import {
  canGroupSelectedIntoStack,
  canMergeSelectedIntoStack,
  canMergeSelectedWithChip,
  canTakeAnySelectedToHand,
} from '@/features/tabletop/model/selectors'
import {
  planFlipStack,
  planGroupSelectedIntoStacks,
  planMergeSelectedWithChip,
  planSplitStack,
} from '@/features/tabletop/model/stackActions'
import { normalizeStagingConfig } from '@/features/tabletop/model/staging'
import { normalizeTabletopPings } from '@/features/tabletop/model/tabletopPings'
import { normalizeTabletopTimers } from '@/features/tabletop/model/timers'
import { t } from '@/i18n'
import { assetVersions, mediaDbService } from '@/services/db/mediaDb'
import { getEffectiveRenderDpr, RENDER_DPR_CAP } from './renderBudget'
import { GraphicsContext } from './renderer'

const FRAME_IMAGE_MAX_TEXTURE_SIDE = 2048

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob)
        resolve(blob)
      else
        reject(new Error(t('tabletop.failed_to_bake_frame_contents')))
    }, 'image/png')
  })
}

async function saveFrameTextAsset(
  frameName: string,
  text: string,
  style: TabletopFrameTextStyle,
  size: Vec2 = FRAME_TEXT_SIZE,
): Promise<string> {
  if (text.length > FRAME_TEXT_MAX_LENGTH)
    throw new Error(t('tabletop.frame_text_too_long', { count: FRAME_TEXT_MAX_LENGTH }))
  const { canvas } = renderFrameTextCanvas(text, normalizeFrameTextStyle(style), size)
  const blob = await canvasToBlob(canvas)
  const assetKey = `frame-text-${crypto.randomUUID()}`
  await mediaDbService.saveAsset(assetKey, t('tabletop.text_label', { name: frameName }), 'app', blob)
  return assetKey
}

async function saveFrameImageAsset(frameName: string, file: Blob): Promise<string> {
  if (!file.type.startsWith('image/'))
    throw new Error(t('tabletop.buffer_does_not_contain_image'))
  const bitmap = await createImageBitmap(file)
  try {
    let contentBlob = file
    const maxSide = Math.max(bitmap.width, bitmap.height)
    if (maxSide > FRAME_IMAGE_MAX_TEXTURE_SIDE) {
      const ratio = FRAME_IMAGE_MAX_TEXTURE_SIDE / maxSide
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
      const ctx = canvas.getContext('2d')
      if (!ctx)
        throw new Error(t('tabletop.canvas2d_is_not_available'))
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      contentBlob = await canvasToBlob(canvas)
    }
    const assetKey = `frame-image-${crypto.randomUUID()}`
    await mediaDbService.saveAsset(assetKey, t('tabletop.image_label', { name: frameName }), 'app', contentBlob)
    return assetKey
  }
  finally {
    bitmap.close()
  }
}

class TabletopApplication {
  gfx: GraphicsContext | null = null

  camera = new Camera2D()

  state = reactive<TabletopAppState>({
    session: null,
    isHoveringHandZone: false,
    editingChipId: null,
    editingHeroChipId: null,
    editingFrameId: null,
    editingFrameContent: null,
    localPeerId: 'local-host',
    localNickname: '',
    activeTool: 'hand',
    tabletopMode: 'party',
    frameCreateMode: false,
    gmVisionChipId: null,
    drawingTool: 'pencil',
    drawingBrush: { ...DEFAULT_DRAWING_BRUSH },
    activeDrawingLayerId: DRAWING_BASE_LAYER_ID,
    drawingFillTolerance: 0.12,
    selectedIds: [],
    hoveredId: null,
    battleHoveredChipId: null,
    battleHoveredStageChipId: null,
    battleDrawerOpen: false,
    hoveredHandItemId: null,
    contextMenu: {
      visible: false,
      screenX: 0,
      screenY: 0,
      worldPos: { x: 0, y: 0 },
      mode: 'tool',
      inspectedTarget: null,
    },
    ghostMove: {
      active: false,
      anchorWorld: { x: 0, y: 0 },
      dragStartWorld: { x: 0, y: 0 },
      currentWorld: { x: 0, y: 0 },
      screenX: 0,
      screenY: 0,
      path: null,
      line: null,
      animationOriginWorld: null,
    },
    stackPopup: {
      visible: false,
      mode: 'draw',
      targetStackId: '',
      screenX: 0,
      screenY: 0,
      count: 1,
      maxCount: 1,
      direction: 'top',
      recommendedHandSize: 6,
      recommendedRadius: 0,
      fullRadius: 0,
    },
    ruler: {
      active: false,
      shape: 'line',
      startWorld: { x: 0, y: 0 },
      endWorld: { x: 0, y: 0 },
      screenX: 0,
      screenY: 0,
      path: null,
      lineSegments: [],
    },
    peek: {
      targetSlotId: null,
      hand: null,
      loading: false,
      active: [],
      mode: 'all',
      randomIndex: null,
      revealedItemIds: [],
    },
  })

  private canvas: HTMLCanvasElement | null = null
  private rafId: number | null = null

  private lastTime = 0
  private lastLightingRenderAt = Number.NEGATIVE_INFINITY
  private renderDirty = true
  private stateWatchStop: (() => void) | null = null
  private assetWatchStop: (() => void) | null = null
  private resizeObserver: ResizeObserver | null = null
  private viewportWidth = 0
  private viewportHeight = 0
  /** Транзиентные pointer-координаты: их не нужно делать reactive (частые обновления). */
  pointerWorld: Vec2 = { x: 0, y: 0 }
  pointerScreen: Vec2 = { x: 0, y: 0 }

  private network: TabletopNetworkAdapter | null = null
  animations = new TabletopAnimationDirector()
  drawing = new TabletopDrawingEngine()
  private drawingStroke: { stroke: TabletopDrawingStroke, lastEventTime: number } | null = null
  private drawingStabilized: Vec2 | null = null
  private drawingToolBeforeEyedropper: Exclude<TabletopAppState['drawingTool'], 'eyedropper'> = 'pencil'
  private lassoDraft: Vec2[] | null = null
  private lassoSelection: Vec2[] | null = null
  private lassoTransform: LassoTransform = { ...IDENTITY_LASSO_TRANSFORM }
  private lassoDrag: {
    mode: 'move' | 'rotate' | 'scale'
    startPoint: Vec2
    startTransform: LassoTransform
    startAngle: number
    startDistance: number
  } | null = null

  private undoStack: UndoEntry[] = []
  private redoStack: UndoEntry[] = []

  keybindings = reactive<KeybindingMap>({ ...DEFAULT_KEYBINDINGS })
  private viewportEl: HTMLElement | null = null
  private actionHandlers: Record<TabletopActionId, (modifiers?: InputModifiers) => void> = {
    tool_hand: () => this.setTabletopMode('party'),
    tool_paint: () => this.setActiveTool('paint'),
    tool_ruler: () => this.setTabletopMode('rpg'),
    flip_selected: () => this.flipSelected(),
    move_selected: () => this.startGhostMove(),
    rotate_cw: modifiers => this.rotateSelected(modifiers?.shift ? 15 : 45),
    rotate_ccw: modifiers => this.rotateSelected(modifiers?.shift
      ? -15
      : -45),
    take_to_hand: () => this.takeCarriedChipsToHand(),
    group_stack: () => this.groupSelectedIntoStack(),
    select_all: () => this.selectAll(),
    delete_selected: () => this.deleteSelected(),
    undo: () => this.undo(),
    redo: () => this.redo(),
    tool_pencil: () => this.setDrawingTool('pencil'),
    tool_eraser: () => this.setDrawingTool('eraser'),
    tool_smudge: () => this.setDrawingTool('smudge'),
    tool_lasso: () => this.setDrawingTool('lasso'),
    tool_fill: () => this.setDrawingTool('fill'),
    tool_eyedropper: () => this.setDrawingTool('eyedropper'),
    new_layer: () => this.addDrawingLayer(),
    brush_size_down: () => this.adjustBrushSize(-1),
    brush_size_up: () => this.adjustBrushSize(1),
    toggle_fullscreen: () => this.toggleFullscreen(),
    cancel_action: () => this.cancelAction(),
  }

  constructor() {
    this.drawing.onUpdate = (update) => {
      if (!this.gfx)
        return
      const deferMipmaps = update.deferMipmaps === true
      if (
        update.x === 0
        && update.y === 0
        && update.width === DRAWING_SURFACE_WIDTH
        && update.height === DRAWING_SURFACE_HEIGHT
      ) {
        this.gfx.setDrawingSurface(update.layerId, update.width, update.height, update.pixels, deferMipmaps)
      }
      else {
        this.gfx.updateDrawingRegion(update.layerId, update.x, update.y, update.width, update.height, update.pixels, deferMipmaps)
      }
      this.invalidateRender()
    }
  }

  private input = new TabletopInputController(this)

  setViewportElement(el: HTMLElement | null) {
    this.viewportEl = el
  }

  setNetworkAdapter(adapter: TabletopNetworkAdapter | null) {
    this.network = adapter
  }

  handleKeyboardAction(actionId: TabletopActionId, modifiers?: InputModifiers) {
    this.actionHandlers[actionId]?.(modifiers)
  }

  getLineLayoutSelection() {
    const session = this.state.session
    if (!session)
      return null
    return getLineLayoutItems(session, this.state.selectedIds)
  }

  private syncKeybindingsForTool(): void {
    const next = this.state.activeTool === 'paint'
      ? ARTIST_KEYBINDINGS
      : DEFAULT_KEYBINDINGS
    for (const key of Object.keys(this.keybindings))
      delete this.keybindings[key]
    Object.assign(this.keybindings, next)
  }

  pingAt(world: Vec2) {
    const session = this.state.session
    if (!session || !Number.isFinite(world.x) || !Number.isFinite(world.y))
      return
    if (world.x < 0 || world.y < 0 || world.x > session.worldSize.x || world.y > session.worldSize.y)
      return
    void this.dispatch({
      type: 'ping_spot',
      id: crypto.randomUUID(),
      x: world.x,
      y: world.y,
    })
  }

  resetRulerState() {
    this.state.ruler.active = false
    this.state.ruler.path = null
    this.state.ruler.lineSegments = []
  }

  setTabletopMode(mode: TabletopAppState['tabletopMode']) {
    this.state.tabletopMode = mode
    this.state.frameCreateMode = false
    dungeonEditor.active = false
    resetDungeonDraft()
    this.setActiveTool('hand')
    this.resetRulerState()
  }

  toggleRulerTool() {
    if (this.state.activeTool === 'paint' || this.state.tabletopMode !== 'rpg')
      return
    if (this.state.activeTool === 'ruler') {
      this.setActiveTool('hand')
      return
    }
    this.resetRulerState()
    this.setActiveTool('ruler')
  }

  setRulerShape(shape: TabletopAppState['ruler']['shape']) {
    if (this.state.tabletopMode !== 'rpg' || this.state.activeTool === 'paint')
      return
    if (this.state.activeTool === 'ruler' && this.state.ruler.shape === shape) {
      this.setActiveTool('hand')
      return
    }
    this.state.ruler.shape = shape
    this.resetRulerState()
    this.setActiveTool('ruler')
  }

  setActiveTool(tool: TabletopAppState['activeTool']) {
    if (dungeonEditor.active && tool !== 'hand') {
      dungeonEditor.active = false
      resetDungeonDraft()
    }
    if (this.state.activeTool === 'ruler' && tool !== 'ruler')
      this.resetRulerState()
    if (this.state.frameCreateMode && tool !== 'hand')
      this.state.frameCreateMode = false
    this.state.activeTool = tool
    this.state.contextMenu.visible = false
    if (tool !== 'paint')
      this.clearLassoSelection()
    this.syncKeybindingsForTool()
  }

  setFrameCreateMode(active: boolean): void {
    if (active && this.state.activeTool === 'paint')
      return
    if (active) {
      dungeonEditor.active = false
      resetDungeonDraft()
      if (this.state.activeTool !== 'hand')
        this.setActiveTool('hand')
      this.cancelGhostMove()
      this.state.contextMenu.visible = false
      this.state.stackPopup.visible = false
    }
    this.state.frameCreateMode = active
    if (!active)
      this.input.selectionBox = null
    this.invalidateRender()
  }

  toggleFrameCreateMode(): void {
    this.setFrameCreateMode(!this.state.frameCreateMode)
  }

  adjustBrushSize(direction: -1 | 1): void {
    const current = this.state.drawingBrush.size
    const step = current <= 10
      ? 1
      : current <= 40
        ? 2
        : current <= 100
          ? 5
          : 10
    this.state.drawingBrush.size = Math.min(
      MAX_DRAWING_BRUSH_SIZE,
      Math.max(MIN_DRAWING_BRUSH_SIZE, current + direction * step),
    )
  }

  selectAll = () => {
    const session = this.state.session
    if (!session)
      return
    this.state.selectedIds = [
      ...session.fields.filter(field => !field.locked).map(field => field.instanceId),
      ...session.frames.map(frame => frame.instanceId),
      ...session.chips.map(chip => chip.instanceId),
      ...session.stacks.filter(stack => !stack.locked).map(stack => stack.instanceId),
    ]
    this.state.contextMenu.visible = false
  }

  cancelAction = () => {
    if (dungeonEditor.draft.length > 0) {
      resetDungeonDraft()
      return
    }
    if (dungeonEditor.active) {
      this.setDungeonEditActive(false)
      return
    }
    if (this.state.frameCreateMode) {
      this.setFrameCreateMode(false)
      return
    }
    if (this.lassoDraft || this.lassoSelection || this.lassoDrag) {
      this.clearLassoSelection()
      return
    }
    if (this.state.ghostMove.active) {
      this.cancelGhostMove()
      return
    }
    if (this.state.stackPopup.visible) {
      this.state.stackPopup.visible = false
      return
    }
    if (this.state.contextMenu.visible) {
      this.state.contextMenu.visible = false
      return
    }
    if (this.state.ruler.active) {
      this.resetRulerState()
      return
    }
    if (this.state.selectedIds.length > 0) {
      this.state.selectedIds = []
      return
    }
    this.setActiveTool('hand')
  }

  getLocalSlotId(): string | null {
    const session = this.state.session
    if (!session)
      return null
    return getPlayerSlot(session, this.state.localPeerId)?.slotId ?? null
  }

  private getPlayerSlotWorldTarget(slotId: string): { x: number, y: number } | null {
    const session = this.state.session
    const slot = session
      ? getPlayerSlotById(session, slotId)
      : undefined
    if (!slot?.worldPos)
      return null
    return { x: slot.worldPos.x, y: slot.worldPos.y }
  }

  /** Экранная позиция аватара (относительно canvas) для всплывающей руки. */
  getPlayerTokenScreenState(slotId: string): {
    x: number
    y: number
    radius: number
    viewportWidth: number
    viewportHeight: number
  } | null {
    if (!this.canvas)
      return null
    const session = this.state.session
    const slot = session
      ? getPlayerSlotById(session, slotId)
      : undefined
    if (!slot?.worldPos)
      return null
    const dx = (slot.worldPos.x - this.camera.x) * this.camera.zoom
    const dy = (slot.worldPos.y - this.camera.y) * this.camera.zoom
    const cos = Math.cos(this.camera.rotation)
    const sin = Math.sin(this.camera.rotation)
    const rect = this.canvas.getBoundingClientRect()
    return {
      x: rect.width * 0.5 + dx * cos - dy * sin,
      y: rect.height * 0.5 + dx * sin + dy * cos,
      radius: PLAYER_TOKEN_HALF_SIZE * this.camera.zoom,
      viewportWidth: rect.width,
      viewportHeight: rect.height,
    }
  }

  /** UI-колбэк клика по собственному аватару (войс-ченджер). */
  onLocalAvatarClick?: () => void

  handlePlayerAvatarClick(slotId: string): void {
    const session = this.state.session
    const slot = session
      ? getPlayerSlotById(session, slotId)
      : undefined
    if (!slot?.peerId)
      return
    if (slotId === this.getLocalSlotId()) {
      this.closePlayerHand()
      this.onLocalAvatarClick?.()
      return
    }
    if (this.state.peek.targetSlotId === slotId) {
      this.closePlayerHand()
      return
    }
    if (this.state.peek.targetSlotId)
      this.closePlayerHand()
    void import('@/features/tabletop/net/session').then(module => module.requestTabletopPeek(slotId, 'all'))
  }

  closePlayerHand(): void {
    if (!this.state.peek.targetSlotId)
      return
    void import('@/features/tabletop/net/session').then(module => module.stopTabletopPeek())
  }

  private refreshPeekViewsAfterChange(): void {
    const session = this.state.session
    if (!session)
      return
    if (session.hostPeerId === this.state.localPeerId && this.state.peek.targetSlotId) {
      const hand = session.hands[this.state.peek.targetSlotId] ?? []
      this.state.peek.hand = JSON.parse(JSON.stringify(hand))
      const ids = new Set(hand.map(item => item.id))
      this.state.peek.revealedItemIds = this.state.peek.revealedItemIds.filter(id => ids.has(id))
      if (this.state.peek.mode === 'random' && this.state.peek.randomIndex !== null && hand.length > 0)
        this.state.peek.randomIndex = Math.min(this.state.peek.randomIndex, hand.length - 1)
    }
    this.network?.pushPeekUpdates?.()
  }

  private triggerTabletopEffects(cmd: TabletopCommand, sessionBefore: TabletopSession): void {
    if (!this.animations.enqueueCommand(cmd, sessionBefore, {
      localSlotId: this.getLocalSlotId(),
      playerTarget: slotId => this.getPlayerSlotWorldTarget(slotId),
    })) {
      playTabletopCommandSound(cmd, sessionBefore)
    }
  }

  private syncDrawingDocument(): void {
    const document = this.state.session?.drawing ?? createDrawingDocument()
    void this.drawing.setDocument(document).then(() => {
      this.gfx?.retainDrawingLayers(new Set(document.layers.map(layer => layer.id)))
      this.invalidateRender()
    }).catch((error) => {
      console.error('[Drawing] Не удалось загрузить слой рисования:', error)
    })
  }

  private ensureActiveDrawingLayer(): void {
    const layers = this.state.session?.drawing.layers
    if (!layers || layers.length === 0)
      return
    if (layers.some(layer => layer.id === this.state.activeDrawingLayerId))
      return
    this.state.activeDrawingLayerId = layers.some(layer => layer.id === DRAWING_BASE_LAYER_ID)
      ? DRAWING_BASE_LAYER_ID
      : layers[0]!.id
  }

  private applyDrawingCommand(cmd: TabletopCommand): void {
    this.ensureActiveDrawingLayer()
    if (cmd.type === 'undo_drawing_operation' || cmd.type === 'redo_drawing_operation') {
      this.syncDrawingDocument()
      return
    }
    if (cmd.type === 'draw_stroke') {
      void this.drawing.applyCommittedOperation(cmd.stroke).catch((error) => {
        console.error('[Drawing] Не удалось применить штрих:', error)
      })
      return
    }
    if (cmd.type === 'move_drawing_selection') {
      void this.drawing.applyCommittedOperation(cmd.operation).catch((error) => {
        console.error('[Drawing] Не удалось применить перемещение:', error)
      })
      return
    }
    if (cmd.type === 'fill_drawing') {
      void this.drawing.applyCommittedOperation(cmd.operation).catch((error) => {
        console.error('[Drawing] Не удалось применить заливку:', error)
      })
      return
    }
    if (cmd.type === 'add_drawing_layer' || cmd.type === 'remove_drawing_layer') {
      this.ensureActiveDrawingLayer()
      this.syncDrawingDocument()
      return
    }
    if (
      cmd.type === 'update_drawing_layer'
      || cmd.type === 'move_drawing_layer'
      || cmd.type === 'update_drawing_max_layers'
    ) {
      this.ensureActiveDrawingLayer()
      this.invalidateRender()
    }
  }

  private normalizeDrawingWorld(world: Vec2): Vec2 | null {
    const session = this.state.session
    if (!session)
      return null
    return {
      x: Math.min(1, Math.max(0, world.x / session.worldSize.x)),
      y: Math.min(1, Math.max(0, world.y / session.worldSize.y)),
    }
  }

  private clearLassoSelection(): void {
    if (!this.lassoDraft && !this.lassoSelection && !this.lassoDrag && isIdentityLassoTransform(this.lassoTransform))
      return
    this.lassoDraft = null
    this.lassoSelection = null
    this.lassoDrag = null
    this.lassoTransform = { ...IDENTITY_LASSO_TRANSFORM }
    void this.drawing.cancelLassoPreview().catch((error) => {
      console.error('[Drawing] Не удалось сбросить превью выделения:', error)
    })
    this.invalidateRender()
  }

  setDrawingTool(tool: TabletopAppState['drawingTool']): void {
    if (this.state.drawingTool === tool)
      return
    if (tool === 'eyedropper' && this.state.drawingTool !== 'eyedropper')
      this.drawingToolBeforeEyedropper = this.state.drawingTool
    this.state.drawingTool = tool
  }

  clearDrawingSelection(): void {
    this.clearLassoSelection()
  }

  setActiveDrawingLayer(layerId: string): void {
    const layers = this.state.session?.drawing.layers
    if (!layers?.some(layer => layer.id === layerId))
      return
    this.state.activeDrawingLayerId = layerId
  }

  private nextDrawingLayerName(): string {
    const layers = this.state.session?.drawing.layers ?? []
    let number = layers.filter(layer => layer.id !== DRAWING_BASE_LAYER_ID).length + 1
    let name = t('tabletop.layer_number', { number })
    while (layers.some(layer => layer.name === name)) {
      number++
      name = t('tabletop.layer_number', { number })
    }
    return name
  }

  addDrawingLayer(): void {
    const session = this.state.session
    if (!session || session.drawing.layers.length >= session.drawing.maxLayers)
      return
    const layer: TabletopDrawingLayer = createDrawingLayer(this.nextDrawingLayerName())
    void this.dispatch({
      type: 'add_drawing_layer',
      layer,
      afterId: this.state.activeDrawingLayerId,
    }).then((applied) => {
      if (applied && this.state.session?.drawing.layers.some(item => item.id === layer.id))
        this.state.activeDrawingLayerId = layer.id
    })
  }

  updateDrawingLayer(id: string, patch: { name?: string, visible?: boolean, opacity?: number }): void {
    void this.dispatch({ type: 'update_drawing_layer', id, patch })
  }

  moveDrawingLayer(id: string, direction: 'up' | 'down'): void {
    void this.dispatch({ type: 'move_drawing_layer', id, direction })
  }

  removeDrawingLayer(id: string): void {
    void this.dispatch({ type: 'remove_drawing_layer', id })
  }

  updateDrawingMaxLayers(maxLayers: number): void {
    if (!Number.isInteger(maxLayers))
      return
    const clamped = Math.min(DRAWING_MAX_LAYERS_LIMIT, Math.max(1, maxLayers))
    void this.dispatch({ type: 'update_drawing_max_layers', maxLayers: clamped })
  }

  canRemoveDrawingLayer(id: string): boolean {
    const session = this.state.session
    if (!session || id === DRAWING_BASE_LAYER_ID)
      return false
    return true
  }

  private fillDrawingAt(world: Vec2): void {
    const session = this.state.session
    const point = this.normalizeDrawingWorld(world)
    if (!session || !point)
      return
    const clip = this.lassoSelection
      ? getTransformedLassoPoints(this.lassoSelection, this.lassoTransform)
      : undefined
    const operation: TabletopDrawingFill = {
      id: crypto.randomUUID(),
      kind: 'fill',
      layerId: this.state.activeDrawingLayerId,
      authorPeerId: this.state.localPeerId,
      x: point.x,
      y: point.y,
      color: this.state.drawingBrush.color,
      opacity: this.state.drawingBrush.opacity,
      tolerance: this.state.drawingFillTolerance,
      clip,
    }
    void (async () => {
      await this.drawing.applyCommittedOperation(operation)
      const applied = await this.dispatch({ type: 'fill_drawing', operation })
      if (!applied)
        this.syncDrawingDocument()
    })().catch((error) => {
      console.error('[Drawing] Не удалось выполнить заливку:', error)
    })
  }

  beginDrawingStroke(world: { x: number, y: number }, pressure: number, eventTime: number): void {
    const session = this.state.session
    if (!session)
      return
    if (this.state.drawingTool === 'fill') {
      this.fillDrawingAt(world)
      return
    }
    if (this.state.drawingTool === 'eyedropper') {
      const normalized = this.normalizeDrawingWorld(world)
      if (normalized) {
        void this.drawing.pickColor(normalized.x, normalized.y, this.state.activeDrawingLayerId).then((color) => {
          if (!color)
            return
          this.state.drawingBrush.color = color
          this.state.drawingTool = this.drawingToolBeforeEyedropper
        }).catch((error) => {
          console.error('[Drawing] Не удалось взять цвет:', error)
        })
      }
      return
    }
    if (this.state.drawingTool === 'lasso') {
      this.beginLassoGesture(world)
      return
    }
    if (this.drawingStroke)
      return
    if (world.x < 0 || world.y < 0 || world.x > session.worldSize.x || world.y > session.worldSize.y)
      return

    const normalized = {
      x: Math.min(1, Math.max(0, world.x / session.worldSize.x)),
      y: Math.min(1, Math.max(0, world.y / session.worldSize.y)),
    }
    this.drawingStabilized = { ...normalized }
    const brush = { ...this.state.drawingBrush }
    const point: TabletopDrawingPoint = {
      ...normalized,
      p: applyPressureSensitivity(pressure, brush.pressure ?? 1),
      dt: 0,
    }
    const layerId = this.state.activeDrawingLayerId
    const clip = this.lassoSelection
      ? getTransformedLassoPoints(this.lassoSelection, this.lassoTransform)
      : undefined
    const stroke: TabletopDrawingStroke = {
      id: crypto.randomUUID(),
      kind: 'stroke',
      layerId,
      authorPeerId: this.state.localPeerId,
      tool: this.state.drawingTool,
      seed: createDrawingStrokeSeed(),
      points: [point],
      brush,
      clip,
    }
    this.drawingStroke = { stroke, lastEventTime: eventTime }
    void this.drawing.beginLocalStroke(
      stroke.id,
      stroke.tool,
      stroke.seed,
      point,
      brush,
      layerId,
      clip,
    ).catch((error) => {
      console.error('[Drawing] Не удалось начать штрих:', error)
    })
  }

  continueDrawingStroke(world: { x: number, y: number }, pressure: number, eventTime: number): void {
    if (this.lassoDraft || this.lassoDrag) {
      this.continueLassoGesture(world)
      return
    }
    const session = this.state.session
    const active = this.drawingStroke
    if (!session || !active)
      return

    const dtMs = Math.min(10000, Math.max(1, Math.round(eventTime - active.lastEventTime)))
    active.lastEventTime = eventTime
    const normalized = {
      x: Math.min(1, Math.max(0, world.x / session.worldSize.x)),
      y: Math.min(1, Math.max(0, world.y / session.worldSize.y)),
    }
    const stabilization = Math.min(1, Math.max(0, active.stroke.brush?.stabilization ?? 0))
    let position = normalized
    if (stabilization > 0 && this.drawingStabilized) {
      const alpha = 1 - stabilization * 0.9
      position = {
        x: this.drawingStabilized.x + (normalized.x - this.drawingStabilized.x) * alpha,
        y: this.drawingStabilized.y + (normalized.y - this.drawingStabilized.y) * alpha,
      }
    }
    this.drawingStabilized = { ...position }
    const point: TabletopDrawingPoint = {
      ...position,
      p: applyPressureSensitivity(pressure, active.stroke.brush?.pressure ?? 1),
      dt: dtMs / 1000,
    }
    active.stroke.points.push(point)
    void this.drawing.addLocalPoint(point).catch((error) => {
      console.error('[Drawing] Не удалось добавить точку штриха:', error)
    })
  }

  private isNearLassoHandle(point: Vec2, handle: Vec2): boolean {
    const session = this.state.session
    if (!session)
      return false
    const tolerance = 12 / Math.max(this.camera.zoom, 0.01)
    return Math.hypot(
      (point.x - handle.x) * session.worldSize.x,
      (point.y - handle.y) * session.worldSize.y,
    ) <= tolerance
  }

  private getLassoHandles(): { scale: Vec2[], rotate: Vec2 } | null {
    const selection = this.lassoSelection
    const session = this.state.session
    if (!selection || selection.length < 3 || !session)
      return null
    const frame = getLassoFramePoints(selection, this.lassoTransform)
    const center = getLassoCenter(selection)
    const transformedCenter = transformLassoPoint(center, center, this.lassoTransform)
    const topCenter = {
      x: (frame[0].x + frame[1].x) / 2,
      y: (frame[0].y + frame[1].y) / 2,
    }
    const topWorld = {
      x: topCenter.x * session.worldSize.x,
      y: topCenter.y * session.worldSize.y,
    }
    const centerWorld = {
      x: transformedCenter.x * session.worldSize.x,
      y: transformedCenter.y * session.worldSize.y,
    }
    const dx = topWorld.x - centerWorld.x
    const dy = topWorld.y - centerWorld.y
    const length = Math.hypot(dx, dy)
    if (length < 1e-6)
      return null
    const margin = 12 / Math.max(this.camera.zoom, 0.01)
    return {
      scale: frame,
      rotate: {
        x: (topWorld.x + dx / length * margin) / session.worldSize.x,
        y: (topWorld.y + dy / length * margin) / session.worldSize.y,
      },
    }
  }

  private beginLassoDrag(mode: 'move' | 'rotate' | 'scale', point: Vec2): void {
    const selection = this.lassoSelection
    if (!selection)
      return
    const center = getLassoCenter(selection)
    const centerNow = {
      x: center.x + this.lassoTransform.dx,
      y: center.y + this.lassoTransform.dy,
    }
    const startAngle = Math.atan2(
      point.y - centerNow.y,
      (point.x - centerNow.x) * LASSO_ASPECT,
    )
    const startDistance = Math.max(
      1e-4,
      Math.hypot((point.x - centerNow.x) * LASSO_ASPECT, point.y - centerNow.y),
    )
    this.lassoDraft = null
    this.lassoDrag = {
      mode,
      startPoint: { ...point },
      startTransform: { ...this.lassoTransform },
      startAngle,
      startDistance,
    }
    void this.drawing.beginLassoPreview(selection, this.state.activeDrawingLayerId).catch((error) => {
      console.error('[Drawing] Не удалось начать превью выделения:', error)
    })
    this.invalidateRender()
  }

  private beginLassoGesture(world: Vec2): void {
    const point = this.normalizeDrawingWorld(world)
    if (!point)
      return
    if (this.lassoSelection && !this.lassoDraft) {
      const handles = this.getLassoHandles()
      if (handles && this.isNearLassoHandle(point, handles.rotate)) {
        this.beginLassoDrag('rotate', point)
        return
      }
      if (handles?.scale.some(handle => this.isNearLassoHandle(point, handle))) {
        this.beginLassoDrag('scale', point)
        return
      }
      const transformed = getTransformedLassoPoints(this.lassoSelection, this.lassoTransform)
      if (pointInPolygon(point, transformed)) {
        this.beginLassoDrag('move', point)
        return
      }
    }
    this.lassoSelection = null
    this.lassoDrag = null
    this.lassoTransform = { ...IDENTITY_LASSO_TRANSFORM }
    this.lassoDraft = [point]
    this.invalidateRender()
  }

  private continueLassoGesture(world: Vec2): void {
    const session = this.state.session
    const point = this.normalizeDrawingWorld(world)
    if (!session || !point)
      return
    if (this.lassoDrag) {
      const selection = this.lassoSelection
      if (!selection)
        return
      const drag = this.lassoDrag
      const center = getLassoCenter(selection)
      const centerNow = {
        x: center.x + drag.startTransform.dx,
        y: center.y + drag.startTransform.dy,
      }
      const next = { ...this.lassoTransform }
      if (drag.mode === 'move') {
        const rawDx = drag.startTransform.dx + point.x - drag.startPoint.x
        const rawDy = drag.startTransform.dy + point.y - drag.startPoint.y
        next.dx = Math.round(rawDx * DRAWING_SURFACE_WIDTH) / DRAWING_SURFACE_WIDTH
        next.dy = Math.round(rawDy * DRAWING_SURFACE_HEIGHT) / DRAWING_SURFACE_HEIGHT
      }
      else if (drag.mode === 'rotate') {
        const angle = Math.atan2(
          point.y - centerNow.y,
          (point.x - centerNow.x) * LASSO_ASPECT,
        )
        next.rotation = normalizeLassoRotation(
          drag.startTransform.rotation + angle - drag.startAngle,
        )
      }
      else {
        const distance = Math.max(
          1e-4,
          Math.hypot((point.x - centerNow.x) * LASSO_ASPECT, point.y - centerNow.y),
        )
        next.scale = Math.min(8, Math.max(0.05, drag.startTransform.scale * distance / drag.startDistance))
      }
      this.lassoTransform = next
      this.invalidateRender()
      void this.drawing.updateLassoPreview(next).catch((error) => {
        console.error('[Drawing] Не удалось обновить превью выделения:', error)
      })
      return
    }
    if (!this.lassoDraft)
      return
    const last = this.lassoDraft[this.lassoDraft.length - 1]!
    const distance = Math.hypot(
      (point.x - last.x) * session.worldSize.x,
      (point.y - last.y) * session.worldSize.y,
    )
    if (distance < 0.12)
      return
    if (this.lassoDraft.length >= MAX_DRAWING_LASSO_POINTS)
      return
    this.lassoDraft.push(point)
    this.invalidateRender()
  }

  endDrawingStroke(): void {
    if (this.lassoDraft || this.lassoDrag) {
      this.endLassoGesture()
      return
    }
    const active = this.drawingStroke
    if (!active)
      return
    this.drawingStroke = null
    this.drawingStabilized = null
    const stroke = active.stroke
    const layerId = stroke.layerId ?? this.state.activeDrawingLayerId
    void (async () => {
      try {
        await this.drawing.endLocalStroke()
      }
      finally {
        this.gfx?.refreshDrawingMipmaps(layerId)
      }
      const applied = await this.dispatch({ type: 'draw_stroke', stroke })
      if (!applied)
        this.syncDrawingDocument()
    })().catch((error) => {
      console.error('[Drawing] Не удалось завершить штрих:', error)
    })
  }

  private endLassoGesture(): void {
    if (this.lassoDrag) {
      const drag = this.lassoDrag
      this.lassoDrag = null
      const selection = this.lassoSelection
      const transform = { ...this.lassoTransform }
      if (!selection) {
        void this.drawing.cancelLassoPreview().catch(() => {})
        this.invalidateRender()
        return
      }
      if (isIdentityLassoTransform(transform)) {
        this.lassoTransform = { ...IDENTITY_LASSO_TRANSFORM }
        void this.drawing.cancelLassoPreview().catch((error) => {
          console.error('[Drawing] Не удалось сбросить превью выделения:', error)
        })
        this.invalidateRender()
        return
      }
      const operation: TabletopDrawingMove = {
        id: crypto.randomUUID(),
        kind: 'lasso_move',
        layerId: this.state.activeDrawingLayerId,
        authorPeerId: this.state.localPeerId,
        points: selection.map(point => ({ ...point })),
        dx: transform.dx,
        dy: transform.dy,
        rotation: transform.rotation,
        scale: transform.scale,
      }
      const mode = drag.mode
      this.lassoSelection = getTransformedLassoPoints(selection, transform).map(point => ({
        x: Math.min(1, Math.max(0, point.x)),
        y: Math.min(1, Math.max(0, point.y)),
      }))
      this.lassoTransform = { ...IDENTITY_LASSO_TRANSFORM }
      this.invalidateRender()
      void (async () => {
        await this.drawing.commitLassoPreview(operation)
        const applied = await this.dispatch({ type: 'move_drawing_selection', operation })
        if (!applied)
          this.syncDrawingDocument()
      })().catch((error) => {
        console.error(`[Drawing] Не удалось ${mode === 'rotate'
          ? 'повернуть'
          : mode === 'scale'
            ? 'масштабировать'
            : 'переместить'} выделение:`, error)
      })
      return
    }
    if (!this.lassoDraft)
      return
    let points = this.lassoDraft.map(point => ({ ...point }))
    this.lassoDraft = null
    if (points.length > 3) {
      const first = points[0]!
      const last = points[points.length - 1]!
      if (Math.hypot(first.x - last.x, first.y - last.y) < 0.001)
        points = points.slice(0, -1)
    }
    this.lassoSelection = points.length >= 3
      ? points
      : null
    this.lassoTransform = { ...IDENTITY_LASSO_TRANSFORM }
    this.invalidateRender()
  }

  async dispatch(
    cmd: TabletopCommand,
    options?: { fromNetwork?: boolean, skipUndo?: boolean },
  ): Promise<TabletopCommand | null> {
    const session = this.state.session
    if (!session)
      return null

    if (options?.fromNetwork) {
      this.triggerTabletopEffects(cmd, session)
      applyCommandToSession(session, cmd)
      this.applyDrawingCommand(cmd)
      return cmd
    }

    const inverse = options?.skipUndo
      ? null
      : buildInverseCommand(session, cmd)

    if (this.network && !this.network.isHost) {
      const beforeSnapshot = !options?.skipUndo
        && !inverse
        && isHostRandomRequest(cmd)
        ? JSON.parse(JSON.stringify(session)) as TabletopSession
        : null
      const applied = await this.network.submitIntent(cmd)
      if (!applied)
        return null
      const undoInverse = inverse
        ?? (beforeSnapshot
          ? buildInverseCommand(beforeSnapshot, applied)
          : null)
      if (undoInverse) {
        this.redoStack = []
        this.undoStack.push({ forward: applied, inverse: undoInverse })
        if (this.undoStack.length > 30)
          this.undoStack.shift()
      }
      return applied
    }

    let action = cmd
    if (isHostRandomRequest(cmd)) {
      const resolved = resolveHostRandomRequest(session, this.state.localPeerId, cmd)
      if (typeof resolved === 'string') {
        console.warn(`[Tabletop] Не удалось выполнить случайное действие: ${resolved}`)
        return null
      }
      action = resolved
    }

    const validationError = validateTabletopCommand(session, this.state.localPeerId, action)
    if (validationError) {
      console.warn(`[Tabletop] Команда отклонена: ${validationError}`)
      return null
    }

    if (action.type === 'draw_stroke') {
      action = {
        ...action,
        stroke: { ...action.stroke, authorPeerId: this.state.localPeerId },
      }
    }
    else if (action.type === 'move_drawing_selection') {
      action = {
        ...action,
        operation: { ...action.operation, authorPeerId: this.state.localPeerId },
      }
    }
    if (action.type === 'timer_action') {
      action = {
        ...action,
        at: Date.now(),
      }
    }
    if (action.type === 'ping_spot') {
      action = {
        ...action,
        at: Date.now(),
        peerId: this.state.localPeerId,
      }
    }

    const actionInverse = options?.skipUndo
      ? null
      : buildInverseCommand(session, action)

    this.triggerTabletopEffects(action, session)
    applyCommandToSession(session, action)
    this.applyDrawingCommand(action)
    session.revision += 1

    if (actionInverse) {
      this.redoStack = []
      this.undoStack.push({ forward: action, inverse: actionInverse })
      if (this.undoStack.length > 30)
        this.undoStack.shift()
    }

    if (this.network?.isHost)
      this.network.broadcastCommit(action, this.state.localPeerId)

    this.refreshPeekViewsAfterChange()
    return action
  }

  async applyHostIntent(actorPeerId: string, requestId: string, cmd: TabletopCommand): Promise<void> {
    const session = this.state.session
    if (!session)
      return

    let action = cmd
    if (isHostRandomRequest(cmd)) {
      const resolved = resolveHostRandomRequest(session, actorPeerId, cmd)
      if (typeof resolved === 'string') {
        this.network?.rejectIntent?.(requestId, resolved)
        return
      }
      action = resolved
    }

    const validationError = validateTabletopCommand(session, actorPeerId, action)
    if (validationError) {
      this.network?.rejectIntent?.(requestId, validationError)
      return
    }

    if (action.type === 'draw_stroke') {
      action = {
        ...action,
        stroke: { ...action.stroke, authorPeerId: actorPeerId },
      }
    }
    else if (action.type === 'move_drawing_selection') {
      action = {
        ...action,
        operation: { ...action.operation, authorPeerId: actorPeerId },
      }
    }
    if (action.type === 'timer_action') {
      action = {
        ...action,
        at: Date.now(),
      }
    }
    if (action.type === 'ping_spot') {
      action = {
        ...action,
        at: Date.now(),
        peerId: actorPeerId,
      }
    }

    this.triggerTabletopEffects(action, session)
    applyCommandToSession(session, action)
    this.applyDrawingCommand(action)
    session.revision += 1
    this.network?.broadcastCommit(action, actorPeerId, requestId)
    this.refreshPeekViewsAfterChange()
  }

  applyAuthoritativeCommit(revision: number, hostEpoch: number, cmd: TabletopCommand): boolean {
    const session = this.state.session
    if (!session || session.hostEpoch !== hostEpoch)
      return false
    this.triggerTabletopEffects(cmd, session)
    applyCommandToSession(session, cmd, {
      omitOtherHands: true,
      localSlotId: getPlayerSlot(session, this.state.localPeerId)?.slotId ?? null,
    })
    this.applyDrawingCommand(cmd)
    session.revision = revision
    return true
  }

  applyAuthoritativeSnapshot(snapshot: TabletopSession): void {
    snapshot.lighting = normalizeLightingConfig(snapshot.lighting, snapshot.worldSize)
    snapshot.staging = normalizeStagingConfig(snapshot.staging)
    snapshot.drawing = normalizeDrawingDocument(snapshot.drawing)
    normalizePlayerTokenLayout(snapshot)
    if (!Array.isArray(snapshot.frames))
      snapshot.frames = []
    snapshot.frames = snapshot.frames.map(normalizeFrame)
    snapshot.dungeons = normalizeDungeons((snapshot as Partial<typeof snapshot>).dungeons)
    snapshot.timers = normalizeTabletopTimers(snapshot.timers)
    snapshot.pings = normalizeTabletopPings(snapshot.pings)
    this.undoStack = []
    this.redoStack = []
    this.state.selectedIds = []
    this.state.hoveredId = null
    this.state.battleHoveredChipId = null
    this.state.battleHoveredStageChipId = null
    this.state.hoveredHandItemId = null
    this.state.contextMenu.visible = false
    this.state.stackPopup.visible = false
    this.state.ghostMove.active = false
    this.state.ghostMove.line = null
    this.state.ghostMove.animationOriginWorld = null
    this.state.editingHeroChipId = null
    this.state.battleDrawerOpen = false
    this.state.gmVisionChipId = null
    this.animations.clear()
    this.clearPeekView()
    this.state.session = snapshot
    this.state.activeDrawingLayerId = DRAWING_BASE_LAYER_ID
    this.drawingStroke = null
    this.drawingStabilized = null
    this.lassoDraft = null
    this.lassoSelection = null
    this.lassoDrag = null
    this.lassoTransform = { ...IDENTITY_LASSO_TRANSFORM }
    this.syncDrawingDocument()
    this.camera.x = this.camera.targetX = snapshot.worldSize.x * 0.5
    this.camera.y = this.camera.targetY = snapshot.worldSize.y * 0.5
    if (this.canvas) {
      const rect = this.canvas.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        const fitZoom = Math.min(
          rect.width / Math.max(snapshot.worldSize.x, 1),
          rect.height / Math.max(snapshot.worldSize.y, 1),
        )
        this.camera.zoom = this.camera.targetZoom = fitZoom * 0.8
      }
    }
    if (snapshot.hostPeerId === this.state.localPeerId)
      void this.refreshOutdatedFrameTexts()
  }

  clearSession(): void {
    this.undoStack = []
    this.redoStack = []
    this.state.selectedIds = []
    this.state.hoveredId = null
    this.state.battleHoveredChipId = null
    this.state.battleHoveredStageChipId = null
    this.state.hoveredHandItemId = null
    this.state.contextMenu.visible = false
    this.state.stackPopup.visible = false
    this.state.ghostMove.active = false
    this.state.ghostMove.line = null
    this.state.ghostMove.animationOriginWorld = null
    this.state.editingHeroChipId = null
    this.state.battleDrawerOpen = false
    this.animations.clear()
    this.clearPeekState()
    this.state.session = null
    this.state.activeDrawingLayerId = DRAWING_BASE_LAYER_ID
    this.drawingStroke = null
    this.drawingStabilized = null
    this.lassoDraft = null
    this.lassoSelection = null
    this.lassoDrag = null
    this.lassoTransform = { ...IDENTITY_LASSO_TRANSFORM }
    this.syncDrawingDocument()
  }

  clearPeekState(): void {
    this.clearPeekView()
    this.state.peek.active = []
  }

  clearPeekView(): void {
    this.state.peek.targetSlotId = null
    this.state.peek.hand = null
    this.state.peek.loading = false
    this.state.peek.mode = 'all'
    this.state.peek.randomIndex = null
    this.state.peek.revealedItemIds = []
  }

  private undoDrawing(): void {
    const session = this.state.session
    if (!session)
      return
    const candidate = getDrawingUndoCandidate(session.drawing.operations, this.state.localPeerId)
    if (!candidate)
      return
    void this.dispatch({ type: 'undo_drawing_operation', operationId: candidate.id })
  }

  private redoDrawing(): void {
    const session = this.state.session
    if (!session)
      return
    const candidate = getDrawingRedoCandidate(
      session.drawing.operations,
      session.drawing.redoStacks,
      this.state.localPeerId,
    )
    if (!candidate)
      return
    void this.dispatch({ type: 'redo_drawing_operation', operationId: candidate.id })
  }

  private undoTabletop(): void {
    const entry = this.undoStack.pop()
    if (!entry)
      return
    void this.dispatch(entry.inverse, { skipUndo: true }).then((applied) => {
      if (!applied) {
        this.undoStack.push(entry)
        return
      }
      this.redoStack.push(entry)
      if (this.redoStack.length > 30)
        this.redoStack.shift()
    })
  }

  private redoTabletop(): void {
    const entry = this.redoStack.pop()
    if (!entry)
      return
    void this.dispatch(entry.forward, { skipUndo: true }).then((applied) => {
      if (!applied) {
        this.redoStack.push(entry)
        return
      }
      this.undoStack.push(entry)
      if (this.undoStack.length > 30)
        this.undoStack.shift()
    })
  }

  undo = () => {
    if (this.state.activeTool === 'paint')
      this.undoDrawing()
    else
      this.undoTabletop()
  }

  redo = () => {
    if (this.state.activeTool === 'paint')
      this.redoDrawing()
    else
      this.redoTabletop()
  }

  toggleFullscreen = async () => {
    const target = this.viewportEl ?? this.canvas?.parentElement
    if (!target)
      return

    if (!document.fullscreenElement) {
      await target.requestFullscreen().catch(() => {})
    }
    else {
      await document.exitFullscreen().catch(() => {})
    }
  }

  canTakeAnySelectedToHand(): boolean {
    return canTakeAnySelectedToHand(this.state.session, this.state.selectedIds)
  }

  takeCarriedChipsToHand = (isFlipped = false) => {
    const session = this.state.session
    if (!session)
      return
    const slotId = this.getLocalSlotId()
    if (!slotId)
      return

    const validChipIds = getCarriedChipIds(session, this.state.selectedIds)

    this.cancelGhostMove()
    this.state.selectedIds = []
    this.state.hoveredHandItemId = null

    if (validChipIds.length === 0)
      return

    void this.dispatch({
      type: 'take_to_hand',
      slotId,
      chipIds: validChipIds,
      handItemIds: validChipIds.map(() => crypto.randomUUID()),
      isFlipped,
    })
  }

  takeChipToHand = (chipId: string, isFlipped = false) => {
    const session = this.state.session
    const slotId = this.getLocalSlotId()
    if (!session || !slotId)
      return
    if (!getCarriedChipIds(session, [chipId]).length)
      return

    this.cancelGhostMove()
    this.state.selectedIds = []
    this.state.hoveredHandItemId = null
    void this.dispatch({
      type: 'take_to_hand',
      slotId,
      chipIds: [chipId],
      handItemIds: [
        crypto.randomUUID(),
      ],
      isFlipped,
    })
  }

  drawStackTopToHand = (stackId: string) => {
    const session = this.state.session
    const slotId = this.getLocalSlotId()
    if (!session || !slotId)
      return
    const stack = session.stacks.find(entry => entry.instanceId === stackId)
    if (!stack || stack.items.length === 0 || !stack.items[stack.items.length - 1]!.canTakeToHand)
      return

    this.state.stackPopup.visible = false
    this.state.selectedIds = []
    this.state.hoveredHandItemId = null
    void this.dispatch({
      type: 'request_draw_to_hand',
      stackId,
      slotId,
    })
  }

  flipHandItem = (itemId: string) => {
    const session = this.state.session
    const slotId = this.getLocalSlotId()
    if (!session || !slotId)
      return
    const item = session.hands[slotId]?.find(entry => entry.id === itemId)
    if (!item || !item.flippable)
      return
    void this.dispatch({ type: 'flip_hand_item', slotId, itemId })
  }

  stealHandItem = async (fromSlotId: string, itemId: string) => {
    const session = this.state.session
    const toSlotId = this.getLocalSlotId()
    if (!session || !toSlotId || fromSlotId === toSlotId)
      return
    const item = this.state.peek.hand?.find(entry => entry.id === itemId)
    if (!item)
      return
    const accepted = await this.dispatch({
      type: 'steal_from_hand',
      fromSlotId,
      toSlotId,
      item: JSON.parse(JSON.stringify(item)),
    })
    if (!accepted)
      return
    const peek = this.state.peek
    if (peek.targetSlotId === fromSlotId && peek.hand) {
      peek.hand = peek.hand.filter(entry => entry.id !== itemId)
      peek.revealedItemIds = peek.revealedItemIds.filter(id => id !== itemId)
      if (peek.mode === 'random' && peek.randomIndex !== null && peek.hand.length > 0)
        peek.randomIndex = Math.min(peek.randomIndex, peek.hand.length - 1)
    }
  }

  playHandItemToTable = async (
    handIndex: number,
    options?: { faceDown?: boolean, quick?: boolean, clientX?: number, clientY?: number },
  ) => {
    const session = this.state.session
    if (!session)
      return
    const slotId = this.getLocalSlotId()
    if (!slotId)
      return
    const item = getHandItem(session, slotId, handIndex)
    if (!item)
      return

    const spawnedChip = createPlacedChipFromHand(session, item, {
      x: this.camera.x,
      y: this.camera.y,
    }, options?.faceDown === true
      ? true
      : undefined)
    if (options?.quick && session.dungeons?.length) {
      const clamped = this.clampChipTargetToDungeon(spawnedChip, spawnedChip.worldPos.x, spawnedChip.worldPos.y, spawnedChip.rotation)
      spawnedChip.worldPos = clamped
    }
    this.state.isHoveringHandZone = false
    this.state.hoveredHandItemId = null
    const accepted = await this.dispatch({
      type: 'play_from_hand',
      slotId,
      itemIndex: handIndex,
      chip: spawnedChip,
    })
    if (!accepted)
      return
    this.state.selectedIds = [spawnedChip.instanceId]
    if (!options?.quick) {
      const rect = this.canvas?.getBoundingClientRect()
      const screenX = rect && options?.clientX !== undefined
        ? options.clientX - rect.left
        : undefined
      const screenY = rect && options?.clientY !== undefined
        ? options.clientY - rect.top
        : undefined
      const animationOriginWorld = this.getPlayerSlotWorldTarget(slotId)
      this.startGhostMove(screenX, screenY, {
        alignCenterToPointer: true,
        ...(animationOriginWorld
          ? { animationOriginWorld }
          : {}),
      })
    }
  }

  rollDice = (groups: DiceGroup[], modifier = 0, presetName?: string, hidden = false) => {
    const session = this.state.session
    if (!session || groups.length === 0)
      return
    if (!hidden) {
      void this.dispatch({
        type: 'request_dice_roll',
        groups,
        modifier,
        presetName,
      })
      return
    }
    if (session.hostPeerId !== this.state.localPeerId)
      return

    // Скрытый бросок мастера не становится командой/ревизией и не рассылается:
    // результат сразу попадает только в его локальную историю.
    const resolved = resolveHostRandomRequest(session, this.state.localPeerId, {
      type: 'request_dice_roll',
      groups,
      modifier,
      presetName,
    })
    if (typeof resolved === 'string' || resolved.type !== 'dice_roll')
      return
    const history = session.gmDiceHistory ?? (session.gmDiceHistory = [])
    history.unshift(resolved.record)
    if (history.length > 50)
      history.length = 50
    this.triggerTabletopEffects(resolved, session)
  }

  addDicePreset = (name: string, groups: DiceGroup[], modifier = 0) => {
    if (!this.state.session)
      return
    void this.dispatch({
      type: 'set_dice_presets',
      presets: [
        ...this.state.session.dicePresets,
        createDicePreset(name, groups, modifier),
      ],
    })
  }

  removeDicePreset = (presetId: string) => {
    if (!this.state.session)
      return
    void this.dispatch({
      type: 'set_dice_presets',
      presets: withoutDicePreset(this.state.session.dicePresets, presetId),
    })
  }

  initNewSession(hostPeerId: string, hostNickname = t('call.gm'), sessionId?: string, hostAvatarId = 'dog') {
    this.animations.clear()
    this.undoStack = []
    this.redoStack = []
    const session = createDefaultSession(hostPeerId, hostNickname, sessionId, hostAvatarId)
    this.state.session = session
    this.state.activeDrawingLayerId = DRAWING_BASE_LAYER_ID
    this.drawingStroke = null
    this.drawingStabilized = null
    this.lassoDraft = null
    this.lassoSelection = null
    this.lassoDrag = null
    this.lassoTransform = { ...IDENTITY_LASSO_TRANSFORM }
    this.syncDrawingDocument()
    this.camera.x = this.camera.targetX = session.worldSize.x * 0.5
    this.camera.y = this.camera.targetY = session.worldSize.y * 0.5
  }

  loadSavedSession(
    saved: TabletopSession,
    hostNickname = this.state.localNickname || t('call.gm'),
    hostAvatarId = 'dog',
  ): boolean {
    const current = this.state.session
    if (!current || !Array.isArray(saved.playerSlots) || saved.playerSlots.length === 0)
      return false

    const next = JSON.parse(JSON.stringify(saved)) as TabletopSession
    next.lighting = normalizeLightingConfig(next.lighting, next.worldSize)
    next.id = current.id
    next.hostPeerId = this.state.localPeerId
    next.hostEpoch = current.hostEpoch + 1
    next.revision = 0
    next.updatedAt = Date.now()

    for (const slot of next.playerSlots) {
      if (!slot.avatarId)
        slot.avatarId = 'dog'
    }

    if (!getPlayerSlot(next, this.state.localPeerId)) {
      const hostSlot = next.playerSlots.find(slot => slot.seatIndex === 0) ?? next.playerSlots[0]
      if (!hostSlot)
        return false
      hostSlot.peerId = this.state.localPeerId
      hostSlot.nickname = hostNickname
      hostSlot.avatarId = hostAvatarId
    }

    this.applyAuthoritativeSnapshot(next)
    return true
  }

  invalidateRender(): void {
    this.renderDirty = true
  }

  mount(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.gfx = new GraphicsContext(canvas)
    this.gfx.onAssetMissing = key => this.network?.requestAsset?.(key)
    this.gfx.onContentReady = () => this.invalidateRender()
    this.input.bind(canvas)
    void this.drawing.ensureReady().catch((error) => {
      console.error('[Drawing] Не удалось загрузить libmypaint WASM:', error)
    })
    if (this.state.session)
      this.syncDrawingDocument()

    if (this.state.session) {
      const rect = canvas.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        const fitZoom = Math.min(
          rect.width / this.state.session.worldSize.x,
          rect.height / this.state.session.worldSize.y,
        )
        this.camera.zoom = this.camera.targetZoom = fitZoom * 0.8
      }
    }

    const initialRect = canvas.getBoundingClientRect()
    this.viewportWidth = initialRect.width
    this.viewportHeight = initialRect.height
    this.renderDirty = true

    this.stateWatchStop?.()
    // Не deep-watch всего state: при тысячах элементов в стопках обход reactive-графа
    // на каждый pointermove съедает кадр. Следим только за дешёвыми «ключами»
    // render-состояния; остальные изменения приходят через revision или invalidateRender.
    const stopSceneWatch = watch(
      () => [
        this.state.session,
        this.state.session?.revision,
        this.state.localPeerId,
        this.state.hoveredId,
        this.state.battleHoveredChipId,
        this.state.battleHoveredStageChipId,
        this.state.hoveredHandItemId,
        this.state.activeTool,
        this.state.drawingTool,
        this.state.activeDrawingLayerId,
        this.state.isHoveringHandZone,
        this.state.ghostMove,
        this.state.ghostMove.active,
        this.state.ghostMove.currentWorld,
        this.state.ghostMove.screenX,
        this.state.ghostMove.screenY,
        this.state.ghostMove.path,
        this.state.ghostMove.line,
        this.state.ruler.active,
        this.state.ruler.startWorld,
        this.state.ruler.endWorld,
        this.state.ruler.screenX,
        this.state.ruler.screenY,
        this.state.ruler.path,
        this.state.ruler.lineSegments,
      ],
      () => { this.renderDirty = true },
    )
    const stopSelectionWatch = watch(
      () => this.state.selectedIds.join('\u0000'),
      () => { this.renderDirty = true },
    )
    this.stateWatchStop = () => {
      stopSceneWatch()
      stopSelectionWatch()
    }
    this.assetWatchStop?.()
    this.assetWatchStop = watch(
      () => Object.values(assetVersions).reduce((sum, version) => sum + version, 0),
      () => { this.renderDirty = true },
    )
    this.resizeObserver?.disconnect()
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.renderDirty = true
      })
      this.resizeObserver.observe(canvas)
    }

    this.lastTime = performance.now()
    this.lastLightingRenderAt = Number.NEGATIVE_INFINITY
    const loop = (now: number) => {
      const dt = Math.min((now - this.lastTime) / 1000, 0.1)
      this.lastTime = now

      this.game_update(dt)
      const session = this.state.session
      const animatedLighting = hasAnimatedLighting(session?.lighting)
      const lightingFrameDue = animatedLighting
        && now - this.lastLightingRenderAt >= LIGHT_FLICKER_REFRESH_MS
      if (
        this.renderDirty
        || this.animations.hasActive()
        || lightingFrameDue
      ) {
        this.render_update()
        this.renderDirty = false
        this.lastLightingRenderAt = now
      }

      this.rafId = requestAnimationFrame(loop)
    }
    this.rafId = requestAnimationFrame(loop)
  }

  unmount() {
    if (this.rafId !== null)
      cancelAnimationFrame(this.rafId)
    this.rafId = null
    this.input.unbind()
    this.stateWatchStop?.()
    this.stateWatchStop = null
    this.assetWatchStop?.()
    this.assetWatchStop = null
    this.resizeObserver?.disconnect()
    this.resizeObserver = null
    this.gfx?.destroy()
    this.gfx = null
    this.canvas = null
  }

  game_update(dt: number) {
    const previousX = this.camera.x
    const previousY = this.camera.y
    const previousZoom = this.camera.zoom
    if (this.state.session && this.canvas) {
      this.camera.update(
        dt,
        this.state.session.worldSize,
        this.viewportWidth,
        this.viewportHeight,
      )
    }
    else {
      this.camera.update(dt)
    }
    if (
      Math.abs(this.camera.x - previousX) > 0.0001
      || Math.abs(this.camera.y - previousY) > 0.0001
      || Math.abs(this.camera.zoom - previousZoom) > 0.0001
    ) {
      this.renderDirty = true
    }
  }

  render_update() {
    const rawSession = this.state.session
    if (!this.gfx || !this.canvas || !rawSession)
      return

    const session = toRaw(rawSession)
    const selectedIds = toRaw(this.state.selectedIds)

    const rect = this.canvas.getBoundingClientRect()
    this.viewportWidth = rect.width
    this.viewportHeight = rect.height
    const devicePixelRatio = window.devicePixelRatio || 1
    const hasDrawing = session.drawing.operations.some(operation => !operation.undone)
      || this.state.activeTool === 'paint'
    this.gfx.resize(
      rect.width,
      rect.height,
      hasDrawing
        ? Math.min(devicePixelRatio, RENDER_DPR_CAP)
        : getEffectiveRenderDpr(rect.width, rect.height, devicePixelRatio),
    )
    const animationFrame = this.animations.getFrame()
    if (this.state.ghostMove.active) {
      for (const id of selectedIds)
        animationFrame.hiddenIds.add(id)
    }
    this.gfx.renderScene(
      session,
      this.camera,
      rect.width,
      rect.height,
      animationFrame,
      session.hostPeerId !== this.state.localPeerId,
      this.getLocalSlotId(),
    )
    this.gfx.renderSelectionOverlay(session, this.camera, rect.width, rect.height, {
      // Во время переноса исходники скрыты, а призрак рисуется отдельно в renderGhostMoveOverlay.
      selectedIds: new Set(this.state.ghostMove.active
        ? []
        : selectedIds),
      selectionBox: this.input.selectionBox,
      hoveredId: this.state.ghostMove.active ? null : this.state.hoveredId,
      battleTurnChipId: this.state.activeTool === 'paint'
        ? null
        : session.battle?.combatantChipIds[session.battle.currentIndex] ?? null,
      battleHoverChipId: this.state.activeTool === 'paint'
        ? null
        : this.state.battleHoveredChipId,
    })

    const lassoPoints = this.lassoDraft
      ?? (this.lassoSelection
        ? getTransformedLassoPoints(this.lassoSelection, this.lassoTransform)
        : null)
    if (lassoPoints && lassoPoints.length > 1) {
      const selection = this.lassoSelection && !this.lassoDraft
        ? this.lassoSelection
        : null
      const handles = selection
        ? this.getLassoHandles()
        : null
      this.gfx.renderDrawingLassoOverlay(
        session,
        this.camera,
        rect.width,
        rect.height,
        lassoPoints,
        {
          frame: selection
            ? getLassoFramePoints(selection, this.lassoTransform)
            : null,
          scaleHandles: handles?.scale ?? [],
          rotateHandle: handles?.rotate ?? null,
        },
      )
    }

    if (this.state.ruler.active) {
      for (const segment of this.state.ruler.lineSegments ?? []) {
        this.gfx.renderRulerOverlay(
          session,
          this.camera,
          rect.width,
          rect.height,
          segment.path,
        )
      }
      if (this.state.ruler.path) {
        this.gfx.renderRulerOverlay(
          session,
          this.camera,
          rect.width,
          rect.height,
          this.state.ruler.path,
        )
      }
    }
    if (this.state.ghostMove.active) {
      const gm = this.state.ghostMove
      this.gfx.renderGhostMoveOverlay(
        session,
        this.camera,
        rect.width,
        rect.height,
        {
          activeIds: new Set(selectedIds),
          delta: {
            x: gm.currentWorld.x - gm.dragStartWorld.x,
            y: gm.currentWorld.y - gm.dragStartWorld.y,
          },
          path: gm.line?.active ? null : gm.path,
          placements: gm.line?.active ? gm.line.placements : null,
          stackSpreadId: gm.line?.active
            ? (gm.line.spreadStackId ?? null)
            : null,
        },
      )
    }
    if (session.hostPeerId !== this.state.localPeerId) {
      this.gfx.renderStagingBox(session, this.camera, rect.width, rect.height)
    }
    else {
      // Рамка — только для мастера: ему она показывает границу staging-зоны.
      this.gfx.renderStagingBorder(session, this.camera, rect.width, rect.height)
    }
  }

  canGroupSelectedIntoStack(): boolean {
    return canGroupSelectedIntoStack(this.state.session, this.state.selectedIds)
  }

  groupSelectedIntoStack = () => {
    const session = this.state.session
    if (!session)
      return

    const commands = planGroupSelectedIntoStacks(session, this.state.selectedIds)
    if (commands.length === 0)
      return

    for (const command of commands)
      void this.dispatch(command)

    this.state.selectedIds = []
    this.state.contextMenu.visible = false
  }

  drawFromStackToGhost = async (stackId: string, count: number, from: 'top' | 'bottom' | 'random', screenX?: number, screenY?: number) => {
    const session = this.state.session
    if (!session)
      return

    const applied = await this.dispatch({
      type: 'request_draw_from_stack',
      stackId,
      count,
      from,
    })
    if (!applied)
      return

    const spawnedChips = applied.type === 'update_stack_items' || applied.type === 'ungroup_stack'
      ? (applied.spawnedChips ?? [])
      : []
    this.state.stackPopup.visible = false
    this.state.selectedIds = spawnedChips.map(chip => chip.instanceId)
    this.startGhostMove(screenX, screenY, { alignCenterToPointer: true })
  }

  // Подмешивание текущих выделенных сущностей в целевую стопку
  mergeSelectedIntoStack = async (targetStackId: string, mode: 'top' | 'bottom' | 'random') => {
    const session = this.state.session
    if (!session)
      return

    const applied = await this.dispatch({
      type: 'request_merge_into_stack',
      targetStackId,
      selectedIds: [...this.state.selectedIds],
      mode,
    })
    if (!applied)
      return

    this.cancelGhostMove()
    this.state.selectedIds = []
    this.state.stackPopup.visible = false
  }

  splitStackInHalf = async (stackId: string) => {
    const session = this.state.session
    if (!session)
      return
    const plan = planSplitStack(session, stackId)
    if (!plan)
      return

    if (!await this.dispatch(plan.command))
      return
    this.state.contextMenu.visible = false
  }

  shuffleStackById = (stackId: string) => {
    const session = this.state.session
    if (!session)
      return
    if (!session.stacks.some(stack => stack.instanceId === stackId))
      return

    void this.dispatch({ type: 'request_shuffle_stack', stackId })
    this.state.contextMenu.visible = false
  }

  canMergeSelectedWithChip(targetChip: PlacedChip): boolean {
    return canMergeSelectedWithChip(this.state.session, this.state.selectedIds, targetChip)
  }

  mergeSelectedWithChip = (targetChip: PlacedChip) => {
    const session = this.state.session
    if (!session)
      return
    const plan = planMergeSelectedWithChip(session, this.state.selectedIds, targetChip)
    if (!plan)
      return

    void this.dispatch(plan.command)

    this.cancelGhostMove()
    this.state.selectedIds = []
  }

  canMergeSelectedIntoStack(target: PlacedStack): boolean {
    return canMergeSelectedIntoStack(this.state.session, this.state.selectedIds, target)
  }

  flipStackById = (stackId: string) => {
    const session = this.state.session
    if (!session)
      return
    const command = planFlipStack(session, stackId)
    if (!command)
      return

    this.dispatch(command)
    this.state.contextMenu.visible = false
  }

  addFieldToTable(assetKey: string, name: string) {
    const session = this.state.session
    if (!session)
      return
    const { worldSize } = session
    void this.dispatch({
      type: 'spawn_pack_entities',
      teams: [],
      fields: [
        {
          instanceId: crypto.randomUUID(),
          packInstanceId: '',
          name,
          fieldAssetKey: assetKey,
          patternType: 'stretch',
          worldPos: { x: 0, y: 0 },
          size: { x: worldSize.x, y: worldSize.y },
          tileScale: { x: 4, y: 4 },
          rotation: 0,
          zIndex: session.fields.length,
          locked: false,
        },
      ],
      chips: [],
      stacks: [],
    })
  }

  async spawnPack(pack: TabletopGamepack): Promise<boolean> {
    const session = this.state.session
    if (!session)
      return false

    // 1. Вычисляем общий размер (Bounding Box) сцены пака
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity

    for (const pf of pack.sceneFields ?? []) {
      minX = Math.min(minX, pf.worldPos.x)
      minY = Math.min(minY, pf.worldPos.y)
      maxX = Math.max(maxX, pf.worldPos.x + pf.size.x)
      maxY = Math.max(maxY, pf.worldPos.y + pf.size.y)
    }

    for (const pc of pack.sceneChips ?? []) {
      const tpl = pack.chips.find(c => c.id === pc.templateId)
      const hw = tpl
        ? (tpl.config.aspectW * tpl.config.scale) * 0.5
        : 0.5
      const hh = tpl
        ? (tpl.config.aspectH * tpl.config.scale) * 0.5
        : 0.5
      minX = Math.min(minX, pc.worldPos.x - hw)
      minY = Math.min(minY, pc.worldPos.y - hh)
      maxX = Math.max(maxX, pc.worldPos.x + hw)
      maxY = Math.max(maxY, pc.worldPos.y + hh)
    }

    const hasBounds = Number.isFinite(minX) && Number.isFinite(minY)
    const offsetX = hasBounds
      ? -minX
      : 0
    const offsetY = hasBounds
      ? -minY
      : 0
    const packW = hasBounds
      ? Math.max(1, maxX - minX)
      : 0
    const packH = hasBounds
      ? Math.max(1, maxY - minY)
      : 0
    const worldSize = {
      x: Math.max(session.worldSize.x, Math.ceil(packW)),
      y: Math.max(session.worldSize.y, Math.ceil(packH)),
    }

    const rawAnchorX = Math.round(this.camera.x - packW * 0.5)
    const rawAnchorY = Math.round(this.camera.y - packH * 0.5)
    const anchorX = Math.max(0, Math.min(worldSize.x - packW, rawAnchorX)) + offsetX
    const anchorY = Math.max(0, Math.min(worldSize.y - packH, rawAnchorY)) + offsetY
    const packInstanceId = crypto.randomUUID()

    // 2. Команды пака
    const createdTeams: TabletopTeam[] = []
    const teamIdMap = new Map<string, string>()
    for (const pTeam of pack.teams ?? []) {
      let existing = session.teams.find(t => t.name.toLowerCase() === pTeam.name.toLowerCase())
      if (!existing) {
        existing = {
          id: crypto.randomUUID(),
          name: pTeam.name,
          color: pTeam.color,
          canDraw: pTeam.canDraw,
        }
        createdTeams.push(existing)
      }
      teamIdMap.set(pTeam.id, existing.id)
    }

    // 3. Игровые поля
    const spawnedFields: PlacedField[] = []
    let maxFieldZ = session.fields.reduce((max, f) => Math.max(max, f.zIndex), -1)
    for (const pf of pack.sceneFields ?? []) {
      const tpl = pack.fieldTemplates.find(f => f.id === pf.templateId)
      if (!tpl)
        continue
      maxFieldZ += 1
      spawnedFields.push({
        instanceId: crypto.randomUUID(),
        packInstanceId,
        name: tpl.name,
        fieldAssetKey: tpl.fieldAssetKey,
        patternType: tpl.patternType,
        worldPos: { x: anchorX + pf.worldPos.x, y: anchorY + pf.worldPos.y },
        size: { ...pf.size },
        tileScale: tpl.tileScale
          ? { ...tpl.tileScale }
          : { x: 4, y: 4 },
        rotation: pf.rotation,
        zIndex: maxFieldZ + pf.zIndex,
        locked: false,
      })
    }

    // 4. Группируем одинаковые kind в стопки, одиночные кладём как PlacedChip
    const spawnedChips: PlacedChip[] = []
    const spawnedStacks: PlacedStack[] = []
    const buckets = new Map<string, PlacedChip[]>()
    let maxChipZ = session.chips.reduce((max, c) => Math.max(max, c.zIndex), -1)
    let maxStackZ = session.stacks.reduce((max, s) => Math.max(max, s.zIndex), -1)

    for (const pc of pack.sceneChips ?? []) {
      const tpl = pack.chips.find(c => c.id === pc.templateId)
      if (!tpl)
        continue
      maxChipZ += 1
      const backTpl = tpl.flippable && tpl.backId
        ? pack.chipBacks.find(b => b.id === tpl.backId)
        : undefined
      const chipObj: PlacedChip = {
        instanceId: crypto.randomUUID(),
        packInstanceId,
        name: tpl.name,
        entityType: tpl.entityType ?? 'chip',
        kind: tpl.kind,
        config: JSON.parse(JSON.stringify(tpl.config)),
        backConfig: backTpl
          ? JSON.parse(JSON.stringify(backTpl.visual))
          : undefined,
        flippable: tpl.flippable,
        canTakeToHand: tpl.canTakeToHand,
        recommendedHandSize: tpl.recommendedHandSize,
        isFlipped: pc.isFlipped ?? false,
        gmOnly: pc.gmOnly ?? false,
        worldPos: { x: anchorX + pc.worldPos.x, y: anchorY + pc.worldPos.y },
        rotation: pc.rotation,
        zIndex: maxChipZ,
        teamId: pc.teamId
          ? (teamIdMap.get(pc.teamId) ?? null)
          : null,
        label: pc.label,
      }

      if (tpl.kind) {
        const key = `${tpl.kind}:${chipObj.worldPos.x}:${chipObj.worldPos.y}`
        const list = buckets.get(key) ?? []
        list.push(chipObj)
        buckets.set(key, list)
      }
      else {
        spawnedChips.push(chipObj)
      }
    }

    for (const list of buckets.values()) {
      if (list.length === 1) {
        spawnedChips.push(list[0]!)
      }
      else if (list.length > 1) {
        const first = list[0]!
        maxStackZ += 1
        spawnedStacks.push({
          instanceId: crypto.randomUUID(),
          packInstanceId,
          name: t('tabletop.stack_label', { kind: (first.kind) }),
          entityType: first.entityType,
          kind: first.kind!,
          worldPos: { ...first.worldPos },
          aspectW: first.config.aspectW,
          aspectH: first.config.aspectH,
          scale: first.config.scale,
          rotation: first.rotation,
          zIndex: maxStackZ,
          isFlipped: first.isFlipped,
          locked: false,
          gmOnly: first.gmOnly,
          teamId: first.teamId,
          items: list.map(c => ({
            packInstanceId,
            name: c.name,
            entityType: c.entityType,
            config: c.config,
            backConfig: c.backConfig,
            flippable: c.flippable,
            canTakeToHand: c.canTakeToHand,
            recommendedHandSize: c.recommendedHandSize,
            gmOnly: c.gmOnly,
            teamId: c.teamId,
            label: c.label,
          })),
        })
      }
    }

    const applied = await this.dispatch({
      type: 'spawn_pack_entities',
      teams: createdTeams,
      fields: spawnedFields,
      chips: spawnedChips,
      stacks: spawnedStacks,
      worldSize,
      spawnedPack: {
        instanceId: packInstanceId,
        packId: pack.id,
        name: pack.name,
        addedKind: 'pack',
        restrictToTeams: Boolean(pack.restrictToTeams),
        teamIds: [
          ...new Set(teamIdMap.values()),
        ],
      },
      dicePresets: pack.dicePresets
        ? JSON.parse(JSON.stringify(pack.dicePresets))
        : undefined,
    })
    return Boolean(applied)
  }

  async spawnSingleFieldFromPack(pack: TabletopGamepack, templateId: string): Promise<boolean> {
    const session = this.state.session
    const template = pack.fieldTemplates.find(item => item.id === templateId)
    if (!session || !template)
      return false
    const packInstanceId = crypto.randomUUID()
    const size = {
      x: Math.max(1, Math.round(template.defaultSize.x)),
      y: Math.max(1, Math.round(template.defaultSize.y)),
    }
    const field: PlacedField = {
      instanceId: crypto.randomUUID(),
      packInstanceId,
      name: template.name,
      fieldAssetKey: template.fieldAssetKey,
      patternType: template.patternType,
      worldPos: {
        x: Math.round((this.camera.x - size.x * 0.5) * 2) / 2,
        y: Math.round((this.camera.y - size.y * 0.5) * 2) / 2,
      },
      size,
      tileScale: template.tileScale
        ? { ...template.tileScale }
        : { x: 4, y: 4 },
      rotation: 0,
      zIndex: session.fields.reduce((max, item) => Math.max(max, item.zIndex), -1) + 1,
      locked: false,
    }
    const applied = await this.dispatch({
      type: 'spawn_pack_entities',
      teams: [],
      fields: [field],
      chips: [],
      stacks: [],
      spawnedPack: {
        instanceId: packInstanceId,
        packId: pack.id,
        name: template.name,
        restrictToTeams: false,
        teamIds: [],
        addedKind: 'field',
        templateId: template.id,
        templateKind: template.patternType,
      },
    })
    if (applied)
      this.state.selectedIds = [field.instanceId]
    return Boolean(applied)
  }

  async spawnSingleChipFromPack(pack: TabletopGamepack, templateId: string): Promise<boolean> {
    const session = this.state.session
    const template = pack.chips.find(item => item.id === templateId)
    if (!session || !template)
      return false
    const packInstanceId = crypto.randomUUID()
    const backTpl = template.flippable && template.backId
      ? pack.chipBacks.find(item => item.id === template.backId)
      : undefined
    const chip: PlacedChip = {
      instanceId: crypto.randomUUID(),
      packInstanceId,
      name: template.name,
      entityType: template.entityType ?? 'chip',
      kind: template.kind,
      config: JSON.parse(JSON.stringify(template.config)),
      backConfig: backTpl
        ? JSON.parse(JSON.stringify(backTpl.visual))
        : undefined,
      flippable: template.flippable,
      isFlipped: false,
      worldPos: { x: this.camera.x, y: this.camera.y },
      rotation: 0,
      zIndex: session.chips.reduce((max, item) => Math.max(max, item.zIndex), -1) + 1,
      gmOnly: false,
      canTakeToHand: template.canTakeToHand,
      recommendedHandSize: template.recommendedHandSize,
      teamId: null,
    }
    const applied = await this.dispatch({
      type: 'spawn_pack_entities',
      teams: [],
      fields: [],
      chips: [chip],
      stacks: [],
      spawnedPack: {
        instanceId: packInstanceId,
        packId: pack.id,
        name: template.name,
        restrictToTeams: false,
        teamIds: [],
        addedKind: template.entityType ?? 'chip',
        templateId: template.id,
        templateKind: template.kind,
      },
    })
    if (applied)
      this.state.selectedIds = [chip.instanceId]
    return Boolean(applied)
  }

  async spawnChipKit(kitId: string): Promise<boolean> {
    const session = this.state.session
    if (!session || session.hostPeerId !== this.state.localPeerId)
      return false
    const kit = session.chipKits?.find(item => item.id === kitId)
    if (!kit)
      return false
    const maxZ = session.chips.reduce((max, chip) => Math.max(max, chip.zIndex), -1)
    const chips = createChipKitSpawnChips(
      kit,
      session.worldSize,
      { x: this.camera.x, y: this.camera.y },
      maxZ + 1,
    )
    if (chips.length === 0)
      return false
    const applied = await this.dispatch({ type: 'chip_kit_spawn', kitId, chips })
    if (applied) {
      this.state.selectedIds = chips.map(chip => chip.instanceId)
      this.state.battleHoveredChipId = null
      this.state.battleHoveredStageChipId = null
    }
    return Boolean(applied)
  }

  private addFrameAt(x: number, y: number, size: Vec2): void {
    const session = this.state.session
    if (!session || session.hostPeerId !== this.state.localPeerId)
      return
    if (session.frames.length >= 200)
      return
    const frame: TabletopFrame = {
      instanceId: crypto.randomUUID(),
      entityType: 'frame',
      name: t('tabletop.frame_number', { number: (session.frames.length + 1) }),
      worldPos: { x, y },
      size: { ...size },
      rotation: 0,
      zIndex: session.frames.reduce((max, item) => Math.max(max, item.zIndex), -1) + 1,
      color: FRAME_DEFAULT_COLOR,
      front: {
        contentType: 'text',
        text: '',
        textStyle: { ...DEFAULT_FRAME_TEXT_STYLE },
      },
      back: createEmptyFrameSide(),
      isFlipped: false,
      playersCanControl: false,
      playersCanEdit: false,
    }
    this.state.contextMenu.visible = false
    void this.dispatch({ type: 'add_frame', frame }).then((applied) => {
      if (applied)
        this.state.selectedIds = [frame.instanceId]
    })
  }

  createFrame(): void {
    const session = this.state.session
    if (!session || session.hostPeerId !== this.state.localPeerId)
      return
    const size = { ...FRAME_TEXT_SIZE }
    const x = Math.max(0, Math.min(session.worldSize.x - size.x, Math.round((this.camera.x - size.x * 0.5) * 2) / 2))
    const y = Math.max(0, Math.min(session.worldSize.y - size.y, Math.round((this.camera.y - size.y * 0.5) * 2) / 2))
    this.addFrameAt(x, y, size)
  }

  /** Создаёт фрейм по нарисованному на столе прямоугольнику (мировые координаты). */
  createFrameFromWorldRect(start: Vec2, end: Vec2): boolean {
    const session = this.state.session
    if (!session || session.hostPeerId !== this.state.localPeerId)
      return false
    const rawWidth = Math.abs(end.x - start.x)
    const rawHeight = Math.abs(end.y - start.y)
    if (rawWidth < 0.5 || rawHeight < 0.5)
      return false
    const width = Math.max(FRAME_MIN_SIZE, Math.min(FRAME_MAX_SIZE, Math.round(rawWidth)))
    const height = Math.max(FRAME_MIN_SIZE, Math.min(FRAME_MAX_SIZE, Math.round(rawHeight)))
    const x = Math.max(0, Math.min(session.worldSize.x - width, Math.round(Math.min(start.x, end.x) * 2) / 2))
    const y = Math.max(0, Math.min(session.worldSize.y - height, Math.round(Math.min(start.y, end.y) * 2) / 2))
    this.addFrameAt(x, y, { x: width, y: height })
    return true
  }

  canControlFrame(frame: TabletopFrame): boolean {
    const session = this.state.session
    if (!session)
      return false
    return session.hostPeerId === this.state.localPeerId || frame.playersCanControl
  }

  canEditFrame(frame: TabletopFrame): boolean {
    const session = this.state.session
    if (!session)
      return false
    return session.hostPeerId === this.state.localPeerId || frame.playersCanEdit
  }

  openFrameContentEditor(frameId: string): void {
    const session = this.state.session
    const frame = session?.frames.find(item => item.instanceId === frameId)
    if (!session || !frame || !this.canEditFrame(frame))
      return
    this.state.editingFrameContent = {
      frameId,
      side: frame.isFlipped ? 'back' : 'front',
    }
    this.state.contextMenu.visible = false
  }

  async saveFrameContent(
    frameId: string,
    sideKey: TabletopFrameSideKey,
    value: string,
  ): Promise<boolean> {
    const session = this.state.session
    const frame = session?.frames.find(item => item.instanceId === frameId)
    if (!session || !frame || !this.canEditFrame(frame))
      return false
    const text = value.replace(/\r\n?/g, '\n')
    if (text.length > FRAME_TEXT_MAX_LENGTH)
      throw new Error(t('tabletop.frame_text_too_long', { count: FRAME_TEXT_MAX_LENGTH }))
    const current = normalizeFrameSide(JSON.parse(JSON.stringify(frame[sideKey])) as TabletopFrameSide)
    const next: TabletopFrameSide = text.trim()
      ? {
          ...current,
          contentType: 'text',
          text,
          imageAssetKey: undefined,
        }
      : {
          ...current,
          contentType: 'empty',
          text: '',
          imageAssetKey: undefined,
        }
    return this.saveFrameEdit(
      frameId,
      sideKey === 'front'
        ? next
        : frame.front,
      sideKey === 'back'
        ? next
        : frame.back,
    )
  }

  updateFrame(id: string, patch: Partial<Pick<TabletopFrame, 'color' | 'size' | 'isFlipped' | 'front' | 'back' | 'playersCanControl' | 'playersCanEdit'>>): void {
    const session = this.state.session
    if (!session)
      return
    const frame = session.frames.find(item => item.instanceId === id)
    const nextSize = patch.size
    const sizeChanged = Boolean(frame && nextSize
      && (nextSize.x !== frame.size.x || nextSize.y !== frame.size.y))
    if (!frame || !sizeChanged || !nextSize) {
      void this.dispatch({ type: 'update_frame', id, patch })
      return
    }
    void this.dispatchFrameUpdateWithRebakedText(frame, patch, nextSize)
  }

  /** При смене размера фрейма перепекает текст, чтобы текстура совпала с новым aspect ratio. */
  private async dispatchFrameUpdateWithRebakedText(
    frame: TabletopFrame,
    patch: Partial<Pick<TabletopFrame, 'color' | 'size' | 'isFlipped' | 'front' | 'back' | 'playersCanControl' | 'playersCanEdit'>>,
    size: Vec2,
  ): Promise<void> {
    const rebake = async (side: TabletopFrameSide): Promise<TabletopFrameSide> => {
      if (side.contentType !== 'text' || !side.text.trim())
        return side
      return {
        ...side,
        imageAssetKey: await saveFrameTextAsset(frame.name, side.text, side.textStyle, size),
        textAssetSize: { ...size },
      }
    }
    const front = await rebake(patch.front ?? frame.front)
    const back = await rebake(patch.back ?? frame.back)
    if (!this.state.session?.frames.some(item => item.instanceId === frame.instanceId))
      return
    await this.dispatch({
      type: 'update_frame',
      id: frame.instanceId,
      patch: { ...patch, front, back },
    })
  }

  /** Перепекает текстовые стороны, запечённые под старый/чужой размер фрейма. */
  async refreshOutdatedFrameTexts(): Promise<void> {
    const session = this.state.session
    if (!session || session.hostPeerId !== this.state.localPeerId)
      return
    for (const frame of [...session.frames]) {
      for (const key of ['front', 'back'] as const) {
        const side = frame[key]
        if (side.contentType !== 'text' || !side.text.trim())
          continue
        if (side.textAssetSize
          && side.textAssetSize.x === frame.size.x
          && side.textAssetSize.y === frame.size.y) {
          continue
        }
        const assetKey = await saveFrameTextAsset(frame.name, side.text, side.textStyle, frame.size)
        const current = this.state.session?.frames.find(item => item.instanceId === frame.instanceId)
        if (!current)
          continue
        const nextSide: TabletopFrameSide = {
          ...current[key],
          imageAssetKey: assetKey,
          textAssetSize: { ...frame.size },
        }
        await this.dispatch({
          type: 'update_frame',
          id: frame.instanceId,
          patch: key === 'front'
            ? { front: nextSide }
            : { back: nextSide },
        }, { skipUndo: true })
      }
    }
  }

  removeFrame(instanceId: string): void {
    const session = this.state.session
    if (!session || session.hostPeerId !== this.state.localPeerId)
      return
    void this.dispatch({ type: 'remove_frame', instanceId }).then((applied) => {
      if (applied && this.state.selectedIds.includes(instanceId))
        this.state.selectedIds = this.state.selectedIds.filter(id => id !== instanceId)
    })
  }

  deleteEntities(ids: string[]): void {
    const session = this.state.session
    if (!session || session.hostPeerId !== this.state.localPeerId)
      return
    const existing = new Set<string>([
      ...session.chips.map(item => item.instanceId),
      ...session.stacks.map(item => item.instanceId),
      ...session.fields.map(item => item.instanceId),
      ...session.frames.map(item => item.instanceId),
    ])
    const targets = [
      ...new Set(ids),
    ].filter(id => existing.has(id))
    if (targets.length === 0)
      return
    this.state.contextMenu.visible = false
    void this.dispatch({ type: 'remove_entities', ids: targets }).then((applied) => {
      if (!applied)
        return
      const removed = new Set(targets)
      this.state.selectedIds = this.state.selectedIds.filter(id => !removed.has(id))
      if (this.state.hoveredId && removed.has(this.state.hoveredId))
        this.state.hoveredId = null
      if (this.state.battleHoveredChipId && removed.has(this.state.battleHoveredChipId))
        this.state.battleHoveredChipId = null
      if (this.state.battleHoveredStageChipId && removed.has(this.state.battleHoveredStageChipId))
        this.state.battleHoveredStageChipId = null
    })
  }

  /** Delete: выделение, а если его нет — сущность под курсором. Только мастер. */
  deleteSelected = () => {
    const session = this.state.session
    if (!session || session.hostPeerId !== this.state.localPeerId)
      return
    const ids = this.state.selectedIds.length > 0
      ? [...this.state.selectedIds]
      : this.state.hoveredId
        ? [this.state.hoveredId]
        : []
    if (ids.length > 0)
      this.deleteEntities(ids)
  }

  async pasteFrameText(frameId: string, value: string, sideKey: TabletopFrameSideKey = 'front'): Promise<boolean> {
    const session = this.state.session
    if (!session)
      return false
    const frame = session.frames.find(item => item.instanceId === frameId)
    if (!frame)
      return false
    const text = value.replace(/\r\n?/g, '\n')
    if (!text.trim())
      return false
    if (text.length > FRAME_TEXT_MAX_LENGTH)
      throw new Error(t('tabletop.frame_text_too_long', { count: FRAME_TEXT_MAX_LENGTH }))
    const style = normalizeFrameTextStyle(frame[sideKey].textStyle)
    const assetKey = await saveFrameTextAsset(frame.name, text, style, frame.size)
    if (!this.state.session?.frames.some(item => item.instanceId === frameId))
      return false
    const side: TabletopFrameSide = {
      ...normalizeFrameSide(frame[sideKey]),
      contentType: 'text',
      text,
      textStyle: style,
      imageAssetKey: assetKey,
      textAssetSize: { ...frame.size },
    }
    const applied = await this.dispatch({
      type: 'update_frame',
      id: frameId,
      patch: sideKey === 'front'
        ? { front: side }
        : { back: side },
    })
    return Boolean(applied)
  }

  async pasteFrameImage(frameId: string, file: Blob, sideKey: TabletopFrameSideKey = 'front'): Promise<boolean> {
    const session = this.state.session
    if (!session)
      return false
    const frame = session.frames.find(item => item.instanceId === frameId)
    if (!frame)
      return false
    const assetKey = await saveFrameImageAsset(frame.name, file)
    if (!this.state.session?.frames.some(item => item.instanceId === frameId))
      return false
    const side: TabletopFrameSide = {
      ...normalizeFrameSide(frame[sideKey]),
      contentType: 'image',
      text: '',
      imageAssetKey: assetKey,
      textAssetSize: undefined,
    }
    const applied = await this.dispatch({
      type: 'update_frame',
      id: frameId,
      patch: sideKey === 'front'
        ? { front: side }
        : { back: side },
    })
    return Boolean(applied)
  }

  async createFrameImageAsset(file: Blob, frameName = ''): Promise<string> {
    return saveFrameImageAsset(frameName, file)
  }

  async saveFrameEdit(
    frameId: string,
    front: TabletopFrameSide,
    back: TabletopFrameSide,
    size?: Vec2,
    color?: string,
    flags?: Pick<TabletopFrame, 'playersCanControl' | 'playersCanEdit'>,
  ): Promise<boolean> {
    const session = this.state.session
    if (!session)
      return false
    const frame = session.frames.find(item => item.instanceId === frameId)
    if (!frame)
      return false
    if (size && !isFrameSize(size))
      throw new Error(t('tabletop.frame_size_must_be_an_integer_number_of_units'))

    const nextSize = size ?? frame.size
    const prepare = async (source: TabletopFrameSide): Promise<TabletopFrameSide> => {
      const side = normalizeFrameSide(JSON.parse(JSON.stringify(source)) as TabletopFrameSide)
      if (side.text.length > FRAME_TEXT_MAX_LENGTH)
        throw new Error(t('tabletop.frame_text_too_long', { count: FRAME_TEXT_MAX_LENGTH }))
      if (side.contentType === 'text') {
        if (side.text.trim()) {
          side.imageAssetKey = await saveFrameTextAsset(frame.name, side.text, side.textStyle, nextSize)
          side.textAssetSize = { ...nextSize }
        }
        else {
          side.imageAssetKey = undefined
          side.textAssetSize = undefined
        }
      }
      else if (side.contentType === 'empty') {
        side.imageAssetKey = undefined
        side.textAssetSize = undefined
      }
      else if (side.contentType === 'image') {
        side.textAssetSize = undefined
      }
      return side
    }

    const nextFront = await prepare(front)
    const nextBack = await prepare(back)
    if (!this.state.session?.frames.some(item => item.instanceId === frameId))
      return false
    const applied = await this.dispatch({
      type: 'update_frame',
      id: frameId,
      patch: {
        front: nextFront,
        back: nextBack,
        ...(size
          ? { size }
          : {}),
        ...(flags || {}),
      },
    })
    return Boolean(applied)
  }

  /** Текущая рамка драга инструмента данжа (для превью круга). */
  getDungeonDragBox(): { start: Vec2, end: Vec2 } | null {
    return this.input.selectionBox
  }

  setDungeonEditActive(active: boolean): void {
    dungeonEditor.active = active
    resetDungeonDraft()
    this.state.contextMenu.visible = false
    this.state.selectedIds = []
    if (active) {
      this.state.frameCreateMode = false
      this.cancelGhostMove()
      if (this.state.activeTool !== 'hand')
        this.setActiveTool('hand')
      if (!dungeonEditor.targetId)
        dungeonEditor.targetId = this.state.session?.dungeons?.[0]?.id ?? null
    }
  }

  setDungeonTool(tool: typeof dungeonEditor.tool): void {
    dungeonEditor.tool = tool
    resetDungeonDraft()
  }

  setDungeonMode(mode: typeof dungeonEditor.mode): void {
    dungeonEditor.mode = mode
  }

  selectDungeon(id: string | null): void {
    dungeonEditor.targetId = id
    resetDungeonDraft()
  }

  snapDungeonPoint(point: Vec2): Vec2 {
    const session = this.state.session
    const clamped = session
      ? {
          x: Math.max(0, Math.min(session.worldSize.x, point.x)),
          y: Math.max(0, Math.min(session.worldSize.y, point.y)),
        }
      : { ...point }
    if (!dungeonEditor.snap || !session?.grid.enabled)
      return clamped
    const cell = session.grid.cellUnits || 1
    const offX = session.grid.offset?.x ?? 0
    const offY = session.grid.offset?.y ?? 0
    return {
      x: Math.max(0, Math.min(session.worldSize.x, Math.round((clamped.x - offX) / cell) * cell + offX)),
      y: Math.max(0, Math.min(session.worldSize.y, Math.round((clamped.y - offY) / cell) * cell + offY)),
    }
  }

  private getDungeonForEdit() {
    const session = this.state.session
    if (!session || !dungeonEditor.targetId)
      return null
    return session.dungeons?.find(item => item.id === dungeonEditor.targetId) ?? null
  }

  async applyDungeonBox(start: Vec2, end: Vec2, tool: 'rect' | 'circle'): Promise<void> {
    const session = this.state.session
    if (!session || session.hostPeerId !== this.state.localPeerId)
      return
    const a = this.snapDungeonPoint(start)
    const b = this.snapDungeonPoint(end)
    if (Math.abs(a.x - b.x) < 0.2 || Math.abs(a.y - b.y) < 0.2)
      return
    const shape = tool === 'circle'
      ? makeCirclePolygon({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, Math.min(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) / 2, 20)
      : makeRectPolygon(a, b)
    if (!dungeonEditor.targetId) {
      const dungeon = createDungeonFromBounds(makeRectPolygon(a, b), crypto.randomUUID(), 0)
      dungeon.cleanThreshold = dungeonEditor.cleanThreshold
      const applied = await this.dispatch({ type: 'set_dungeon', dungeon })
      if (applied) {
        dungeonEditor.targetId = dungeon.id
        this.resolveDungeonChipCollisions()
      }
      return
    }
    await this.applyDungeonBrushShape(shape)
  }

  private async applyDungeonBrushShape(shape: Vec2[]): Promise<void> {
    const dungeon = this.getDungeonForEdit()
    const session = this.state.session
    if (!dungeon || !session)
      return
    const base = { ...dungeon, cleanThreshold: dungeonEditor.cleanThreshold }
    const next = await applyDungeonShape(base, shape, dungeonEditor.mode)
    if (JSON.stringify(next) === JSON.stringify(base))
      return
    const applied = await this.dispatch({ type: 'set_dungeon', dungeon: next })
    if (applied)
      this.resolveDungeonChipCollisions()
  }

  addDungeonDraftPoint(point: Vec2): void {
    dungeonEditor.draft = [
      ...dungeonEditor.draft,
      this.snapDungeonPoint(point),
    ]
  }

  async commitDungeonDraft(): Promise<void> {
    if (dungeonEditor.draft.length < 3) {
      resetDungeonDraft()
      return
    }
    const shape = dungeonEditor.draft
    resetDungeonDraft()
    if (!dungeonEditor.targetId) {
      const dungeon = createDungeonFromBounds(shape, crypto.randomUUID(), 0)
      dungeon.cleanThreshold = dungeonEditor.cleanThreshold
      const applied = await this.dispatch({ type: 'set_dungeon', dungeon })
      if (applied) {
        dungeonEditor.targetId = dungeon.id
        this.resolveDungeonChipCollisions()
      }
      return
    }
    await this.applyDungeonBrushShape(shape)
  }

  async commitDungeonPreview(): Promise<void> {
    const preview = dungeonEditor.preview
    dungeonEditor.preview = null
    if (!preview)
      return
    if (!this.state.session)
      return
    const next = await clipDungeonWallsToBounds(preview)
    const applied = await this.dispatch({ type: 'set_dungeon', dungeon: next })
    if (applied)
      this.resolveDungeonChipCollisions()
  }

  async updateDungeonBaseLight(level: 0 | 1 | 2): Promise<void> {
    const dungeon = this.getDungeonForEdit()
    if (!dungeon)
      return
    await this.dispatch({
      type: 'set_dungeon',
      dungeon: { ...dungeon, baseLight: level },
    })
  }

  setDungeonCleanThreshold(value: number): void {
    dungeonEditor.cleanThreshold = Math.max(0, Math.min(4, Number.isFinite(value)
      ? value
      : 0))
  }

  /** Выталкивает фишки/стопки, оказавшиеся в стенах после правки данжа. */
  resolveDungeonChipCollisions(): void {
    const session = this.state.session
    if (!session?.dungeons?.length)
      return
    const updates: Array<{ id: string, kind: 'chip' | 'stack', x: number, y: number }> = []
    for (const chip of session.chips) {
      if (isFootprintPositionValid(session.dungeons, getChipFootprint(chip, chip.worldPos, chip.rotation)))
        continue
      const pos = findNearestFloorPosition(
        session.dungeons,
        center => getChipFootprint(chip, center, chip.rotation),
        chip.worldPos,
        session.worldSize,
      )
      if (pos) {
        updates.push({
          id: chip.instanceId,
          kind: 'chip',
          x: pos.x,
          y: pos.y,
        })
      }
    }
    for (const stack of session.stacks) {
      if (isFootprintPositionValid(session.dungeons, getStackFootprint(stack, stack.worldPos, stack.rotation)))
        continue
      const pos = findNearestFloorPosition(
        session.dungeons,
        center => getStackFootprint(stack, center, stack.rotation),
        stack.worldPos,
        session.worldSize,
      )
      if (pos) {
        updates.push({
          id: stack.instanceId,
          kind: 'stack',
          x: pos.x,
          y: pos.y,
        })
      }
    }
    if (updates.length > 0)
      void this.dispatch({ type: 'move_entities', updates })
  }

  removeField(instanceId: string) {
    if (!this.state.session)
      return
    const target = this.state.session.fields.find(f => f.instanceId === instanceId)
    if (!target)
      return

    if (target.packInstanceId) {
      void this.removePackInstance(target.packInstanceId)
    }
    else {
      void this.dispatch({ type: 'remove_field', instanceId })
    }
  }

  async removePackInstance(packInstanceId: string): Promise<void> {
    await this.dispatch({ type: 'remove_pack_instance', packInstanceId })
  }

  startGhostMove = (screenX?: number, screenY?: number, options?: { alignCenterToPointer?: boolean, animationOriginWorld?: Vec2 }) => {
    const session = this.state.session
    if (!session || this.state.selectedIds.length === 0)
      return

    // Вычисляем геометрический центр выделенных объектов как якорь
    let sumX = 0
    let sumY = 0
    let count = 0

    for (const id of this.state.selectedIds) {
      const chip = session.chips.find(c => c.instanceId === id)

      const stack = session.stacks.find(s => s.instanceId === id)
      if (stack) {
        sumX += stack.worldPos.x
        sumY += stack.worldPos.y
        count += 1
        continue
      }

      if (chip) {
        sumX += chip.worldPos.x
        sumY += chip.worldPos.y
        count += 1
        continue
      }
      const field = session.fields.find(f => f.instanceId === id)
      if (field) {
        sumX += field.worldPos.x + field.size.x * 0.5
        sumY += field.worldPos.y + field.size.y * 0.5
        count += 1
      }
      const frame = session.frames.find(f => f.instanceId === id)
      if (frame) {
        sumX += frame.worldPos.x + frame.size.x * 0.5
        sumY += frame.worldPos.y + frame.size.y * 0.5
        count += 1
      }
    }

    if (count === 0)
      return
    const anchor = { x: sumX / count, y: sumY / count }

    const startScreenX = screenX ?? this.pointerScreen.x
    const startScreenY = screenY ?? this.pointerScreen.y
    const startWorld = screenX !== undefined && screenY !== undefined && this.canvas
      ? (() => {
          const rect = this.canvas!.getBoundingClientRect()
          return this.camera.screenToWorld(screenX, screenY, rect.width, rect.height)
        })()
      : this.pointerWorld

    this.state.contextMenu.visible = false
    this.state.hoveredId = null
    this.state.ghostMove = {
      active: true,
      anchorWorld: anchor,
      // Для свежевзятых из колоды карт центрируем группу под курсором;
      // для обычного перетаскивания сохраняем точку захвата без скачка.
      dragStartWorld: options?.alignCenterToPointer
        ? { ...anchor }
        : { ...startWorld },
      currentWorld: { ...startWorld },
      screenX: startScreenX,
      screenY: startScreenY,
      path: null,
      line: null,
      animationOriginWorld: options?.animationOriginWorld
        ? { ...options.animationOriginWorld }
        : null,
    }
  }

  private clampChipTargetToDungeon(chip: PlacedChip, x: number, y: number, rotation: number): Vec2 {
    const session = this.state.session
    if (!session?.dungeons?.length)
      return { x, y }
    if (isFootprintPositionValid(session.dungeons, getChipFootprint(chip, { x, y }, rotation)))
      return { x, y }
    return findNearestFloorPosition(
      session.dungeons,
      center => getChipFootprint(chip, center, rotation),
      { x, y },
      session.worldSize,
    ) ?? { x, y }
  }

  private clampStackTargetToDungeon(stack: PlacedStack, x: number, y: number): Vec2 {
    const session = this.state.session
    if (!session?.dungeons?.length)
      return { x, y }
    if (isFootprintPositionValid(session.dungeons, getStackFootprint(stack, { x, y }, stack.rotation)))
      return { x, y }
    return findNearestFloorPosition(
      session.dungeons,
      center => getStackFootprint(stack, center, stack.rotation),
      { x, y },
      session.worldSize,
    ) ?? { x, y }
  }

  commitGhostMove = async (options?: { forRotation?: boolean }): Promise<{ id: string, center: Vec2, rotation: number } | null> => {
    const session = this.state.session
    const gm = this.state.ghostMove
    if (!session || !gm.active)
      return null

    const dx = gm.currentWorld.x - gm.dragStartWorld.x
    const dy = gm.currentWorld.y - gm.dragStartWorld.y

    // Находим текущие максимальные zIndex по каждому слою
    let maxChipZ = session.chips.reduce((m, c) => Math.max(m, c.zIndex), -1)
    let maxStackZ = session.stacks.reduce((m, s) => Math.max(m, s.zIndex), -1)
    let maxFieldZ = session.fields.reduce((m, f) => Math.max(m, f.zIndex), -1)
    let maxFrameZ = session.frames.reduce((m, f) => Math.max(m, f.zIndex), -1)

    // Сортируем выделенные сущности по их текущему zIndex (от нижних к верхним),
    // чтобы при назначении новых zIndex сохранить их относительный порядок друг относительно друга!
    const selectedChips = session.chips
      .filter(c => this.state.selectedIds.includes(c.instanceId))
      .sort((a, b) => a.zIndex - b.zIndex)

    const selectedStacks = session.stacks
      .filter(s => this.state.selectedIds.includes(s.instanceId))
      .sort((a, b) => a.zIndex - b.zIndex)

    const selectedFields = session.fields
      .filter(f => this.state.selectedIds.includes(f.instanceId))
      .sort((a, b) => a.zIndex - b.zIndex)

    const selectedFrames = session.frames
      .filter(f => this.state.selectedIds.includes(f.instanceId))
      .sort((a, b) => a.zIndex - b.zIndex)

    const singleChip = this.state.selectedIds.length === 1 && selectedChips.length === 1
      ? selectedChips[0]!
      : null

    const updates: Array<{ id: string, kind: 'field' | 'frame' | 'chip' | 'stack', x: number, y: number, zIndex?: number, rotation?: number }> = []
    const cellUnits = session.grid.cellUnits > 0
      ? session.grid.cellUnits
      : 1
    const cardThrowMinDistance = cellUnits * 2

    for (const c of selectedChips) {
      maxChipZ += 1
      const rotation = c.entityType === 'card'
        ? getCardThrowRotation(c.config.aspectW, c.config.aspectH, dx, dy, cardThrowMinDistance)
        : null
      const target = this.clampChipTargetToDungeon(c, c.worldPos.x + dx, c.worldPos.y + dy, rotation ?? c.rotation)
      updates.push({
        id: c.instanceId,
        kind: 'chip',
        x: target.x,
        y: target.y,
        zIndex: maxChipZ,
        rotation: rotation ?? undefined,
      })
    }

    for (const s of selectedStacks) {
      maxStackZ += 1
      // Стопка двигается как фишка: без доворота по направлению броска.
      const target = this.clampStackTargetToDungeon(s, s.worldPos.x + dx, s.worldPos.y + dy)
      updates.push({
        id: s.instanceId,
        kind: 'stack',
        x: target.x,
        y: target.y,
        zIndex: maxStackZ,
      })
    }

    for (const f of selectedFields) {
      maxFieldZ += 1
      updates.push({
        id: f.instanceId,
        kind: 'field',
        x: f.worldPos.x + dx,
        y: f.worldPos.y + dy,
        zIndex: maxFieldZ,
      })
    }

    for (const f of selectedFrames) {
      maxFrameZ += 1
      updates.push({
        id: f.instanceId,
        kind: 'frame',
        x: f.worldPos.x + dx,
        y: f.worldPos.y + dy,
        zIndex: maxFrameZ,
      })
    }

    let dispatchPromise: Promise<TabletopCommand | null> | null = null
    if (updates.length > 0) {
      const animationOriginWorld = gm.animationOriginWorld
      dispatchPromise = this.dispatch({
        type: 'move_entities',
        updates,
        ...(animationOriginWorld
          ? {
              animationOriginWorld: { ...animationOriginWorld },
            }
          : {}),
      })
    }
    this.cancelGhostMove()
    if (this.state.selectedIds.length === 1) {
      this.state.selectedIds = []
    }

    if (!options?.forRotation || !singleChip || !dispatchPromise)
      return null
    const applied = await dispatchPromise
    if (!applied)
      return null
    // При удержании важно сразу видеть вращение, а не анимацию перелёта.
    this.animations.clearEntity(singleChip.instanceId)
    const moved = this.state.session?.chips.find(chip => chip.instanceId === singleChip.instanceId)
    if (!moved)
      return null
    this.invalidateRender()
    return {
      id: moved.instanceId,
      center: { ...moved.worldPos },
      rotation: moved.rotation,
    }
  }

  commitGhostLineLayout = (layout: LineLayout) => {
    if (layout.spreadStackId) {
      this.commitGhostStackSpread(layout, layout.spreadStackId)
      return
    }
    const session = this.state.session
    const gm = this.state.ghostMove
    if (!session || !gm.active || !gm.line || layout.placements.length === 0)
      return

    const placementById = new Map(layout.placements.map(placement => [placement.id, placement]))
    const selectedChips = session.chips
      .filter(chip => placementById.has(chip.instanceId))
      .sort((a, b) => a.zIndex - b.zIndex)
    const selectedStacks = session.stacks
      .filter(stack => placementById.has(stack.instanceId))
      .sort((a, b) => a.zIndex - b.zIndex)

    let maxChipZ = session.chips.reduce((max, chip) => Math.max(max, chip.zIndex), -1)
    let maxStackZ = session.stacks.reduce((max, stack) => Math.max(max, stack.zIndex), -1)
    const updates: Array<{ id: string, kind: 'chip' | 'stack', x: number, y: number, zIndex: number, rotation: number }> = []

    for (const chip of selectedChips) {
      const placement = placementById.get(chip.instanceId)!
      maxChipZ += 1
      updates.push({
        id: chip.instanceId,
        kind: 'chip',
        x: placement.x,
        y: placement.y,
        zIndex: maxChipZ,
        rotation: placement.rotation,
      })
    }
    for (const stack of selectedStacks) {
      const placement = placementById.get(stack.instanceId)!
      maxStackZ += 1
      updates.push({
        id: stack.instanceId,
        kind: 'stack',
        x: placement.x,
        y: placement.y,
        zIndex: maxStackZ,
        rotation: placement.rotation,
      })
    }

    if (updates.length > 0) {
      void this.dispatch({
        type: 'move_entities',
        updates,
        lineOrder: layout.placements.map(placement => placement.id),
      })
    }
    this.cancelGhostMove()
    if (this.state.selectedIds.length === 1)
      this.state.selectedIds = []
  }

  private commitGhostStackSpread = (layout: LineLayout, stackId: string): void => {
    const session = this.state.session
    const gm = this.state.ghostMove
    if (!session || !gm.active || !gm.line)
      return
    const stack = session.stacks.find(item => item.instanceId === stackId)
    if (!stack || stack.items.length < 2 || layout.placements.length !== stack.items.length)
      return
    const placementById = new Map(layout.placements.map(placement => [placement.id, placement]))
    let maxChipZ = session.chips.reduce((max, chip) => Math.max(max, chip.zIndex), -1)
    const chips: PlacedChip[] = []
    for (const [index, item] of stack.items.entries()) {
      const placement = placementById.get(stackSpreadPlacementId(stack.instanceId, index))
      if (!placement)
        return
      maxChipZ += 1
      chips.push({
        instanceId: crypto.randomUUID(),
        packInstanceId: item.packInstanceId ?? stack.packInstanceId,
        name: item.name,
        entityType: item.entityType,
        kind: stack.kind,
        config: JSON.parse(JSON.stringify(item.config)),
        backConfig: item.backConfig
          ? JSON.parse(JSON.stringify(item.backConfig))
          : undefined,
        flippable: item.flippable,
        isFlipped: stack.isFlipped,
        worldPos: { x: placement.x, y: placement.y },
        rotation: placement.rotation,
        zIndex: maxChipZ,
        gmOnly: item.gmOnly,
        canTakeToHand: item.canTakeToHand,
        recommendedHandSize: item.recommendedHandSize,
        teamId: item.teamId,
        label: item.label,
        ...pickHeroChipFields(item),
      })
    }
    void this.dispatch({ type: 'ungroup_stack', stackId: stack.instanceId, chips })
    this.cancelGhostMove()
    if (this.state.selectedIds.length === 1)
      this.state.selectedIds = []
  }

  cancelGhostMove = () => {
    this.state.isHoveringHandZone = false
    this.state.ghostMove.active = false
    this.state.ghostMove.path = null
    this.state.ghostMove.line = null
    this.state.ghostMove.animationOriginWorld = null
    if (this.state.selectedIds.length === 1)
      this.state.selectedIds = []
  }

  flipSelected = () => {
    const session = this.state.session
    if (!session)
      return
    const updates = session.chips
      .filter(c => this.state.selectedIds.includes(c.instanceId) && c.flippable)
      .map(c => ({ id: c.instanceId, isFlipped: !c.isFlipped }))

    if (updates.length > 0) {
      void this.dispatch({ type: 'flip_chips', updates })
    }

    for (const stackId of this.state.selectedIds) {
      const command = planFlipStack(session, stackId)
      if (command)
        void this.dispatch(command)
    }
    for (const frame of session.frames) {
      if (this.state.selectedIds.includes(frame.instanceId))
        this.updateFrame(frame.instanceId, { isFlipped: !frame.isFlipped })
    }
    this.state.contextMenu.visible = false
  }

  rotateSelected = (deltaDeg: number) => {
    const session = this.state.session
    if (!session)
      return
    const updates: Array<{ id: string, kind: 'field' | 'frame' | 'chip' | 'stack', rotation: number }> = []

    for (const id of this.state.selectedIds) {
      const stack = session.stacks.find(s => s.instanceId === id)
      if (stack)
        updates.push({ id, kind: 'stack', rotation: (stack.rotation + deltaDeg + 360) % 360 })

      const chip = session.chips.find(c => c.instanceId === id)
      if (chip)
        updates.push({ id, kind: 'chip', rotation: (chip.rotation + deltaDeg + 360) % 360 })
      const field = session.fields.find(f => f.instanceId === id)
      if (field)
        updates.push({ id, kind: 'field', rotation: (field.rotation + deltaDeg + 360) % 360 })
      const frame = session.frames.find(f => f.instanceId === id)
      if (frame)
        updates.push({ id, kind: 'frame', rotation: (frame.rotation + deltaDeg + 360) % 360 })
    }

    if (updates.length > 0) {
      this.dispatch({ type: 'rotate_entities', updates })
    }
  }
}

export const TtApp = new TabletopApplication()
