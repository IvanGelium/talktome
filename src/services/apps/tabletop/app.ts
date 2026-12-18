import type { TabletopCommand, TabletopNetworkAdapter, UndoEntry } from '@/services/apps/tabletop/commands'
import type { GhostPathPreview } from '@/services/apps/tabletop/ghostMove'
import type { HitTarget } from '@/services/apps/tabletop/hitTest'
import type { KeybindingMap, TabletopActionId } from '@/services/apps/tabletop/hotkeys'
import type { DiceGroup } from '@/types/apps/tabletop/dice'
import type { PackTeamDef, TabletopGamepack } from '@/types/apps/tabletop/gamepack'
import type { ChipStackItem, PlacedChip, PlacedField, PlacedStack, TabletopGrid, TabletopSession, TabletopTeam } from '@/types/apps/tabletop/session'
import type { Vec2 } from '@/types/basic'
import { ta } from 'date-fns/locale'
import { reactive } from 'vue'
import { Camera2D } from '@/services/apps/tabletop/camera2d'
import { applyCommandToSession, buildInverseCommand } from '@/services/apps/tabletop/commands'
import { executeDiceRoll } from '@/services/apps/tabletop/diceRoller'
import { computeGhostPath } from '@/services/apps/tabletop/ghostMove'
import { hitTestBox, hitTestTopEntity } from '@/services/apps/tabletop/hitTest'
import { DEFAULT_KEYBINDINGS, isTypingTarget, serializeKeyEvent } from '@/services/apps/tabletop/hotkeys'
import { canInteractWithChip, isGameMaster } from '@/services/apps/tabletop/sessionActions'
import { GraphicsContext } from './renderer'

export interface ContextMenuState {
  visible: boolean
  screenX: number
  screenY: number
  worldPos: { x: number, y: number }
  mode: 'selection' | 'inspect' | 'tool'
  inspectedTarget: HitTarget | null
}

export interface GhostMoveState {
  active: boolean
  anchorWorld: { x: number, y: number }
  currentWorld: { x: number, y: number }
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
export type RulerShape = 'line' | 'circle' | 'cone' | 'cube'

export interface RulerState {
  active: boolean
  shape: RulerShape
  startWorld: Vec2
  endWorld: Vec2
  screenX: number
  screenY: number
  path: GhostPathPreview | null
}

export function computeRulerArea(
  shape: RulerShape,
  startWorld: Vec2,
  endWorld: Vec2,
  grid: TabletopGrid,
): GhostPathPreview {
  const basePath = computeGhostPath(startWorld, endWorld, grid)
  if (shape === 'line') {
    return basePath
  }

  const unit = Math.max(0.5, grid.cellUnits)
  const ox = grid.offset.x
  const oy = grid.offset.y
  const radius = Math.hypot(endWorld.x - startWorld.x, endWorld.y - startWorld.y)

  if (radius < 0.05) {
    return { ...basePath, cells: [] }
  }

  const dirAngle = Math.atan2(endWorld.y - startWorld.y, endWorld.x - startWorld.x)
  const cells: Vec2[] = []

  // Перебираем ограничивающий квадрат вокруг зоны действия с шагом сетки
  const minCol = Math.floor((startWorld.x - radius - ox) / unit)
  const maxCol = Math.ceil((startWorld.x + radius - ox) / unit)
  const minRow = Math.floor((startWorld.y - radius - oy) / unit)
  const maxRow = Math.ceil((startWorld.y + radius - oy) / unit)

  const isHex = grid.gridType === 'hex'
  const hexRowStep = unit * 0.8660254 // sqrt(3)/2 для pointy-top гексов

  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      // Координаты центра клетки или гекса
      let cx: number
      let cy: number
      if (isHex) {
        const rowShift = Math.abs(r % 2) === 1
          ? unit * 0.5
          : 0
        cx = ox + c * unit + rowShift
        cy = oy + r * hexRowStep
      }
      else {
        cx = ox + (c + 0.5) * unit
        cy = oy + (r + 0.5) * unit
      }

      const dx = cx - startWorld.x
      const dy = cy - startWorld.y
      const dist = Math.hypot(dx, dy)

      let inside = false
      if (shape === 'circle') {
        inside = dist <= radius + unit * 0.1
      }
      else if (shape === 'cone') {
        if (dist <= radius + unit * 0.1) {
          const cellAngle = Math.atan2(dy, dx)
          let diff = Math.abs(cellAngle - dirAngle)
          if (diff > Math.PI)
            diff = 2 * Math.PI - diff
          // Конус 60 градусов (по 30 градусов в каждую сторону от оси)
          inside = diff <= Math.PI / 6 + 0.05
        }
      }
      else if (shape === 'cube') {
        const minX = Math.min(startWorld.x, endWorld.x)
        const maxX = Math.max(startWorld.x, endWorld.x)
        const minY = Math.min(startWorld.y, endWorld.y)
        const maxY = Math.max(startWorld.y, endWorld.y)
        inside = cx >= minX && cx <= maxX && cy >= minY && cy <= maxY
      }

      if (inside) {
        cells.push(isHex
          ? { x: cx, y: cy }
          : { x: ox + c * unit, y: oy + r * unit })
      }
    }
  }

  return {
    gridType: grid.gridType,
    cells,
    directCells: basePath.directCells,
    stepCells: basePath.stepCells,
  }
}

export function createDefaultSession(hostPeerId: string): TabletopSession {
  return {
    id: crypto.randomUUID(),
    name: 'Новый стол',
    updatedAt: Date.now(),
    worldSize: { x: 40, y: 30 },
    baseColor: '#ffffff',
    outColor: '#e8dfd1', // теплый бежевый фон
    grid: {
      enabled: true,
      gridType: 'quad',
      opacity: 30,
      rotation: 0,
      cellUnits: 1,
      subdivisions: 1,
      lineWidth: 1.5,
      offset: { x: 0, y: 0 },
      color: '#000000',
    },
    paintConfig: {
      enabled: true,
      allowedTools: ['brush', 'eraser'],
      brushes: [],
      palette: [
        '#1e1e1e',
        '#d9383a',
        '#2b7de9',
        '#2ea043',
      ],
      allowCustomColor: true,
    },
    rules: {
      restrictChipsToTeam: false,
      allowAllToDraw: true,
      snapChipsToGrid: false,
    },
    gmPeerIds: [hostPeerId],
    teams: [],
    fields: [],
    chips: [],
    stacks: [],
    hands: {},
    spawnedPacks: [],
    drawingAssetKey: null,
    diceHistory: [],
    dicePresets: [],
  }
}

class TabletopApplication {
  gfx: GraphicsContext | null = null
  private selectionBox: { start: { x: number, y: number }, end: { x: number, y: number } } | null = null
  private isSpacePressed = false
  private holdTimer: number | null = null
  private rotatingTarget: {
    id: string
    kind: 'chip' | 'field' | 'stack'
    center: { x: number, y: number }
    initialRotation: number
    currentRotation: number
    editingChipId: string | null
  } | null = null

  camera = new Camera2D()

  state = reactive<{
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

  }>({
    session: null,
    isHoveringHandZone: false,
    editingChipId: null,
    localPeerId: 'local-host',
    activeTool: 'hand',
    selectedIds: [],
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
      currentWorld: { x: 0, y: 0 },
      screenX: 0,
      screenY: 0,
      path: null,
    },
    stackPopup: {
      visible: false,
      mode: 'draw',
      targetStackId: '',
      screenX: 0,
      screenY: 0,
      count: 1,
      maxCount: 1,
    } as StackPopupState,
    ruler: {
      active: false,
      shape: 'line',
      startWorld: { x: 0, y: 0 },
      endWorld: { x: 0, y: 0 },
      screenX: 0,
      screenY: 0,
      path: null as GhostPathPreview | null,
    },
  })

  private canvas: HTMLCanvasElement | null = null
  private rafId: number | null = null

  private lastTime = 0
  private isPanning = false
  private lastPointer = { x: 0, y: 0 }

  private network: TabletopNetworkAdapter | null = null
  private undoStack: UndoEntry[] = []

  private stackHoldAction: {
    type: 'draw' | 'merge'
    stackId: string
    maxCount: number
    screenX: number
    screenY: number
  } | null = null

  private pointerDownScreen = { x: 0, y: 0 }

  keybindings = reactive<KeybindingMap>({ ...DEFAULT_KEYBINDINGS })
  private viewportEl: HTMLElement | null = null
  private actionHandlers: Record<TabletopActionId, () => void> = {
    tool_hand: () => { /* переключим на 'hand' на следующем шаге */ },
    tool_paint: () => { /* переключим на 'paint' */ },
    tool_ruler: () => { /* переключим на 'ruler' */ },
    flip_selected: () => { /* перевернем выделенные фишки */ },
    move_selected: () => { /* включим ghostMove */ },
    rotate_cw: () => { /* поворот выделенного на +45° */ },
    rotate_ccw: () => { /* поворот выделенного на -45° */ },
    take_to_hand: () => { /* убрать в руку */ },
    group_stack: () => { /* собрать в стопку */ },
    undo: () => { /* откат последнего шага */ },
    toggle_fullscreen: () => this.toggleFullscreen(),
    cancel_action: () => { /* отмена ghostMove / снятие выделения */ },
  }

  setViewportElement(el: HTMLElement | null) {
    this.viewportEl = el
  }

  setNetworkAdapter(adapter: TabletopNetworkAdapter | null) {
    this.network = adapter
  }

  dispatch(cmd: TabletopCommand, options?: { fromNetwork?: boolean, skipUndo?: boolean }) {
    const session = this.state.session
    if (!session)
      return

    if (!options?.fromNetwork && !options?.skipUndo) {
      const inverse = buildInverseCommand(session, cmd)
      if (inverse) {
        this.undoStack.push({ forward: cmd, inverse })
        if (this.undoStack.length > 30)
          this.undoStack.shift()
      }
    }

    applyCommandToSession(session, cmd)

    if (!options?.fromNetwork && this.network) {
      this.network.sendCommand(cmd)
    }
  }

  undo = () => {
    const entry = this.undoStack.pop()
    if (!entry)
      return
    this.dispatch(entry.inverse, { skipUndo: true })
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

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault()
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (isTypingTarget(e.target))
      return

    if (e.code === 'Space') {
      e.preventDefault()
      this.isSpacePressed = true
      return
    }

    const combo = serializeKeyEvent(e)
    const actionId = this.keybindings[combo]
    if (!actionId)
      return

    e.preventDefault()
    this.actionHandlers[actionId]?.()
  }

  private onKeyUp = (e: KeyboardEvent) => {
    if (e.code === 'Space') {
      this.isSpacePressed = false
    }
  }

  canTakeAnySelectedToHand(): boolean {
    const session = this.state.session
    if (!session || this.state.selectedIds.length === 0)
      return false
    return session.chips.some(
      c => this.state.selectedIds.includes(c.instanceId) && c.canTakeToHand,
    )
  }

  takeCarriedChipsToHand = () => {
    const session = this.state.session
    if (!session)
      return

    const validChipIds = session.chips
      .filter(c => this.state.selectedIds.includes(c.instanceId) && c.canTakeToHand)
      .map(c => c.instanceId)

    this.cancelGhostMove()
    this.state.selectedIds = []

    if (validChipIds.length === 0)
      return

    this.dispatch({
      type: 'take_to_hand',
      peerId: this.state.localPeerId,
      chipIds: validChipIds,
    })
  }

  playHandItemToGhost = (handIndex: number, faceDown = false, clientX?: number, clientY?: number) => {
    const session = this.state.session
    if (!session || !this.canvas)
      return
    const myHand = session.hands[this.state.localPeerId]
    if (!myHand || !myHand[handIndex])
      return

    const rect = this.canvas.getBoundingClientRect()
    const screenX = clientX !== undefined
      ? clientX - rect.left
      : rect.width * 0.5
    const screenY = clientY !== undefined
      ? clientY - rect.top
      : rect.height * 0.5
    const spawnWorld = this.camera.screenToWorld(screenX, screenY, rect.width, rect.height)

    const item = myHand[handIndex]!
    const maxZ = session.chips.reduce((m, c) => Math.max(m, c.zIndex), -1)

    const spawnedChip: PlacedChip = {
      instanceId: crypto.randomUUID(),
      packInstanceId: item.packInstanceId ?? '',
      name: item.name,
      entityType: item.entityType ?? 'chip',
      kind: item.kind,
      config: JSON.parse(JSON.stringify(item.config)),
      backConfig: item.backConfig
        ? JSON.parse(JSON.stringify(item.backConfig))
        : undefined,
      flippable: item.flippable,
      canTakeToHand: item.canTakeToHand,
      isFlipped: faceDown && item.flippable,
      gmOnly: item.gmOnly,
      worldPos: { ...spawnWorld },
      rotation: 0,
      zIndex: maxZ + 1,
      teamId: item.teamId,
      label: item.label,
    }

    this.state.isHoveringHandZone = false
    this.dispatch({
      type: 'play_from_hand',
      peerId: this.state.localPeerId,
      itemIndex: handIndex,
      chip: spawnedChip,
    })

    this.state.selectedIds = [spawnedChip.instanceId]
    this.startGhostMove(screenX, screenY)
  }

  rollDice = (groups: DiceGroup[], modifier = 0, presetName?: string) => {
    if (!this.state.session || groups.length === 0)
      return

    const record = executeDiceRoll(groups, modifier, {
      peerId: this.state.localPeerId,
      peerName: this.state.localPeerId, // при интеграции со звонилкой подставишь ник участника
      presetName,
    })

    this.dispatch({
      type: 'dice_roll',
      record,
    })
  }

  addDicePreset = (name: string, groups: DiceGroup[], modifier = 0) => {
    if (!this.state.session)
      return
    this.state.session.dicePresets.push({
      id: crypto.randomUUID(),
      name,
      groups: JSON.parse(JSON.stringify(groups)),
      modifier,
    })
  }

  removeDicePreset = (presetId: string) => {
    if (!this.state.session)
      return
    this.state.session.dicePresets = this.state.session.dicePresets.filter(
      p => p.id !== presetId,
    )
  }

  initNewSession(hostPeerId: string) {
    const session = createDefaultSession(hostPeerId)
    this.state.session = session
    this.camera.x = this.camera.targetX = session.worldSize.x * 0.5
    this.camera.y = this.camera.targetY = session.worldSize.y * 0.5
  }

  mount(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.gfx = new GraphicsContext(canvas)
    this.bindEvents(canvas)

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

    this.lastTime = performance.now()
    const loop = (now: number) => {
      const dt = Math.min((now - this.lastTime) / 1000, 0.1)
      this.lastTime = now

      this.game_update(dt)
      this.render_update()

      this.rafId = requestAnimationFrame(loop)
    }
    this.rafId = requestAnimationFrame(loop)
  }

  unmount() {
    if (this.rafId !== null)
      cancelAnimationFrame(this.rafId)
    this.rafId = null
    if (this.canvas)
      this.unbindEvents(this.canvas)
    this.gfx?.destroy()
    this.gfx = null
    this.canvas = null
  }

  game_update(dt: number) {
    if (this.state.session && this.canvas) {
      const rect = this.canvas.getBoundingClientRect()
      this.camera.update(dt, this.state.session.worldSize, rect.width, rect.height)
    }
    else {
      this.camera.update(dt)
    }
  }

  render_update() {
    if (!this.gfx || !this.canvas || !this.state.session)
      return

    const rect = this.canvas.getBoundingClientRect()
    this.gfx.resize(rect.width, rect.height, window.devicePixelRatio || 1)
    this.gfx.renderScene(this.state.session, this.camera, rect.width, rect.height)
    this.gfx.renderSelectionOverlay(this.state.session, this.camera, rect.width, rect.height, {
      selectedIds: new Set(this.state.selectedIds),
      selectionBox: this.selectionBox,
    })

    if (this.state.ruler.active && this.state.ruler.path) {
      this.gfx.renderRulerOverlay(
        this.state.session,
        this.camera,
        rect.width,
        rect.height,
        this.state.ruler.path,
      )
    }
    if (this.state.ghostMove.active) {
      const gm = this.state.ghostMove
      this.gfx.renderGhostMoveOverlay(
        this.state.session,
        this.camera,
        rect.width,
        rect.height,
        {
          activeIds: new Set(this.state.selectedIds),
          delta: {
            x: gm.currentWorld.x - gm.anchorWorld.x,
            y: gm.currentWorld.y - gm.anchorWorld.y,
          },
          path: gm.path,
        },
      )
    }
  }

  canGroupSelectedIntoStack(): boolean {
    const session = this.state.session
    if (!session || this.state.selectedIds.length < 2)
      return false

    const kinds = new Set<string>()
    let validCount = 0

    for (const id of this.state.selectedIds) {
      const chip = session.chips.find(c => c.instanceId === id)
      if (chip) {
        if (!chip.kind)
          return false
        kinds.add(chip.kind)
        validCount += 1
        continue
      }
      const stack = session.stacks.find(s => s.instanceId === id)
      if (stack) {
        if (!stack.kind)
          return false
        kinds.add(stack.kind)
        validCount += 1
      }
    }

    return validCount >= 2 && kinds.size === 1
  }

  groupSelectedIntoStack = () => {
    const session = this.state.session
    if (!session || !this.canGroupSelectedIntoStack())
      return

    const items: ChipStackItem[] = []
    const removedChipIds: string[] = []
    let sumX = 0
    let sumY = 0
    let count = 0
    let kind = ''
    let aspectW = 1
    let aspectH = 1
    let scale = 1
    let hasBack = false
    let gmOnly = false
    let teamId: string | null = null

    for (const id of this.state.selectedIds) {
      const chip = session.chips.find(c => c.instanceId === id)
      if (chip) {
        kind = chip.kind!
        aspectW = chip.config.aspectW
        aspectH = chip.config.aspectH
        scale = chip.config.scale
        if (chip.flippable && chip.backConfig)
          hasBack = true
        if (chip.gmOnly)
          gmOnly = true
        if (chip.teamId)
          teamId = chip.teamId

        sumX += chip.worldPos.x
        sumY += chip.worldPos.y
        count += 1
        removedChipIds.push(chip.instanceId)

        items.push({
          name: chip.name,
          entityType: chip.entityType,
          config: JSON.parse(JSON.stringify(chip.config)),
          backConfig: chip.backConfig
            ? JSON.parse(JSON.stringify(chip.backConfig))
            : undefined,
          flippable: chip.flippable,
          canTakeToHand: chip.canTakeToHand,
          gmOnly: chip.gmOnly,
          teamId: chip.teamId,
          label: chip.label,
        })
      }
    }

    if (items.length < 2)
      return

    const maxZ = session.stacks.reduce((max, s) => Math.max(max, s.zIndex), -1)
    const stack: PlacedStack = {
      instanceId: crypto.randomUUID(),
      name: `Стопка ${kind}`,
      packInstanceId: '',
      entityType: items[0]?.entityType ?? 'chip',
      kind,
      worldPos: { x: sumX / count, y: sumY / count },
      aspectW,
      aspectH,
      scale,
      rotation: 0,
      zIndex: maxZ + 1,
      isFlipped: hasBack,
      locked: false,
      gmOnly,
      teamId,
      items,
    }

    this.dispatch({
      type: 'group_into_stack',
      removedChipIds,
      stack,
    })

    this.state.selectedIds = []
    this.state.contextMenu.visible = false
  }

  drawFromStackToGhost = (stackId: string, count: number, from: 'top' | 'bottom' | 'random', screenX?: number, screenY?: number) => {
    const session = this.state.session
    if (!session)
      return
    const stack = session.stacks.find(s => s.instanceId === stackId)
    if (!stack || stack.items.length === 0)
      return

    const itemsCopy = [...stack.items]
    const drawnItems: ChipStackItem[] = []
    const actualCount = Math.min(count, itemsCopy.length)

    for (let i = 0; i < actualCount; i++) {
      if (from === 'top') {
        drawnItems.push(itemsCopy.pop()!)
      }
      else if (from === 'bottom') {
        drawnItems.push(itemsCopy.shift()!)
      }
      else {
        const idx = Math.floor(Math.random() * itemsCopy.length)
        drawnItems.push(itemsCopy.splice(idx, 1)[0]!)
      }
    }

    // Если в колоде осталась 1 карта — превращаем её обратно в одиночный PlacedChip
    if (itemsCopy.length <= 1) {
      const lastItem = itemsCopy[0]
      const restoredChips: PlacedChip[] = lastItem
        ? [
            {
              instanceId: crypto.randomUUID(),
              packInstanceId: stack.packInstanceId,
              name: lastItem.name,
              entityType: lastItem.entityType,
              kind: stack.kind,
              config: lastItem.config,
              backConfig: lastItem.backConfig,
              flippable: lastItem.flippable,
              canTakeToHand: lastItem.canTakeToHand,
              isFlipped: stack.isFlipped,
              gmOnly: lastItem.gmOnly,
              worldPos: { ...stack.worldPos },
              rotation: stack.rotation,
              zIndex: stack.zIndex,
              teamId: lastItem.teamId,
              label: lastItem.label,
            },
          ]
        : []
      this.dispatch({ type: 'ungroup_stack', stackId: stack.instanceId, chips: restoredChips })
    }
    else {
      this.dispatch({ type: 'update_stack_items', stackId: stack.instanceId, items: itemsCopy })
    }

    // Спавним вытянутые карты с небольшим веерным сдвигом и сразу запускаем ghostMove
    let maxZ = session.chips.reduce((max, c) => Math.max(max, c.zIndex), -1)
    const spawnedIds: string[] = []

    drawnItems.forEach((item, idx) => {
      maxZ += 1
      const chip: PlacedChip = {
        instanceId: crypto.randomUUID(),
        packInstanceId: stack.packInstanceId,
        entityType: stack.entityType,
        name: item.name,
        kind: stack.kind,
        config: item.config,
        backConfig: item.backConfig,
        flippable: item.flippable,
        canTakeToHand: item.canTakeToHand,
        isFlipped: stack.isFlipped, // наследуем ориентацию колоды
        gmOnly: item.gmOnly,
        worldPos: {
          x: stack.worldPos.x + idx * 0.1,
          y: stack.worldPos.y + idx * 0.05,
        },
        rotation: stack.rotation,
        zIndex: maxZ,
        teamId: item.teamId,
        label: item.label,
      }
      session.chips.push(chip)
      spawnedIds.push(chip.instanceId)
    })

    this.state.stackPopup.visible = false
    this.state.selectedIds = spawnedIds
    this.startGhostMove(screenX, screenY)
  }

  // Подмешивание текущих выделенных сущностей в целевую стопку
  mergeSelectedIntoStack = (targetStackId: string, mode: 'top' | 'bottom' | 'random') => {
    const session = this.state.session
    if (!session)
      return
    const target = session.stacks.find(s => s.instanceId === targetStackId)
    if (!target)
      return

    const incomingItems: ChipStackItem[] = []
    const removedChipIds: string[] = []
    const removedStackIds: string[] = []

    for (const id of this.state.selectedIds) {
      if (id === targetStackId)
        continue
      const chip = session.chips.find(c => c.instanceId === id)
      if (chip && chip.kind === target.kind) {
        removedChipIds.push(chip.instanceId)
        incomingItems.push({
          name: chip.name,
          config: chip.config,
          entityType: chip.entityType,
          backConfig: chip.backConfig,
          flippable: chip.flippable,
          canTakeToHand: chip.canTakeToHand,
          gmOnly: chip.gmOnly,
          teamId: chip.teamId,
          label: chip.label,
        })
        continue
      }
      const st = session.stacks.find(s => s.instanceId === id)
      if (st && st.kind === target.kind) {
        removedStackIds.push(st.instanceId)
        // Если подмешиваемая стопка лежала другой стороной — разворачиваем порядок её карт
        const itemsToAdd = st.isFlipped !== target.isFlipped
          ? [...st.items].reverse()
          : [...st.items]
        incomingItems.push(...itemsToAdd)
      }
    }

    if (incomingItems.length === 0)
      return

    const merged = [...target.items]
    if (mode === 'top') {
      merged.push(...incomingItems)
    }
    else if (mode === 'bottom') {
      merged.unshift(...incomingItems)
    }
    else {
      for (const item of incomingItems) {
        const randIdx = Math.floor(Math.random() * (merged.length + 1))
        merged.splice(randIdx, 0, item)
      }
    }

    this.dispatch({
      type: 'merge_into_stack',
      targetStackId,
      removedChipIds,
      removedStackIds,
      newItems: merged,
    })

    this.cancelGhostMove()
    this.state.selectedIds = []
    this.state.stackPopup.visible = false
  }

  splitStackInHalf = (stackId: string) => {
    const session = this.state.session
    if (!session)
      return
    const stack = session.stacks.find(s => s.instanceId === stackId)
    if (!stack || stack.items.length < 2)
      return

    const mid = Math.floor(stack.items.length / 2)
    const bottomHalf = stack.items.slice(0, mid)
    const topHalf = stack.items.slice(mid)

    this.dispatch({ type: 'update_stack_items', stackId, items: bottomHalf })

    const newStack: PlacedStack = {
      ...JSON.parse(JSON.stringify(stack)),
      instanceId: crypto.randomUUID(),
      worldPos: {
        x: stack.worldPos.x + stack.aspectW * stack.scale + 0.5,
        y: stack.worldPos.y,
      },
      items: topHalf,
    }
    session.stacks.push(newStack)
    this.state.contextMenu.visible = false
  }

  shuffleStackById = (stackId: string) => {
    const stack = this.state.session?.stacks.find(s => s.instanceId === stackId)
    if (!stack)
      return
    const copy = [...stack.items]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
    }
    this.dispatch({ type: 'update_stack_items', stackId, items: copy })
    this.state.contextMenu.visible = false
  }

  canMergeSelectedWithChip(targetChip: PlacedChip): boolean {
    const session = this.state.session
    if (!session || !targetChip.kind || this.state.selectedIds.length === 0)
      return false

    for (const id of this.state.selectedIds) {
      if (id === targetChip.instanceId)
        continue
      const c = session.chips.find(item => item.instanceId === id)
      if (c && c.kind === targetChip.kind)
        return true
      const s = session.stacks.find(item => item.instanceId === id)
      if (s && s.kind === targetChip.kind)
        return true
    }
    return false
  }

  mergeSelectedWithChip = (targetChip: PlacedChip) => {
    const session = this.state.session
    if (!session || !targetChip.kind)
      return

    // Сначала кладем целевую фишку (она оказывается снизу), затем все несомые сверху
    const items: ChipStackItem[] = [
      {
        name: targetChip.name,
        entityType: targetChip.entityType,
        config: JSON.parse(JSON.stringify(targetChip.config)),
        backConfig: targetChip.backConfig
          ? JSON.parse(JSON.stringify(targetChip.backConfig))
          : undefined,
        flippable: targetChip.flippable,
        canTakeToHand: targetChip.canTakeToHand,
        gmOnly: targetChip.gmOnly,
        teamId: targetChip.teamId,
        label: targetChip.label,
      },
    ]

    const removedChipIds: string[] = [targetChip.instanceId]
    const removedStackIds: string[] = []

    for (const id of this.state.selectedIds) {
      if (id === targetChip.instanceId)
        continue

      const chip = session.chips.find(c => c.instanceId === id)
      if (chip && chip.kind === targetChip.kind) {
        removedChipIds.push(chip.instanceId)
        items.push({
          name: chip.name,
          entityType: chip.entityType,
          config: JSON.parse(JSON.stringify(chip.config)),
          backConfig: chip.backConfig
            ? JSON.parse(JSON.stringify(chip.backConfig))
            : undefined,
          flippable: chip.flippable,
          canTakeToHand: chip.canTakeToHand,
          gmOnly: chip.gmOnly,
          teamId: chip.teamId,
          label: chip.label,
        })
        continue
      }

      const st = session.stacks.find(s => s.instanceId === id)
      if (st && st.kind === targetChip.kind) {
        removedStackIds.push(st.instanceId)
        items.push(...JSON.parse(JSON.stringify(st.items)))
      }
    }

    if (items.length < 2)
      return

    const hasBack = targetChip.flippable && Boolean(targetChip.backConfig)
    const maxZ = session.stacks.reduce((max, s) => Math.max(max, s.zIndex), -1)

    const newStack: PlacedStack = {
      instanceId: crypto.randomUUID(),
      entityType: targetChip.entityType,
      name: `Стопка ${targetChip.kind}`,
      packInstanceId: targetChip.packInstanceId,
      kind: targetChip.kind,
      worldPos: { ...targetChip.worldPos },
      aspectW: targetChip.config.aspectW,
      aspectH: targetChip.config.aspectH,
      scale: targetChip.config.scale,
      rotation: targetChip.rotation,
      zIndex: maxZ + 1,
      isFlipped: hasBack,
      locked: false,
      gmOnly: targetChip.gmOnly,
      teamId: targetChip.teamId,
      items,
    }

    // Если среди несомых были стопки, удаляем их; для одиночных фишек сработает undo
    if (removedStackIds.length > 0) {
      session.stacks = session.stacks.filter(s => !removedStackIds.includes(s.instanceId))
    }

    this.dispatch({
      type: 'group_into_stack',
      removedChipIds,
      stack: newStack,
    })

    this.cancelGhostMove()
    this.state.selectedIds = []
  }

  canMergeSelectedIntoStack(target: PlacedStack): boolean {
    const session = this.state.session
    if (!session || !target.kind || this.state.selectedIds.length === 0)
      return false

    for (const id of this.state.selectedIds) {
      if (id === target.instanceId)
        continue

      const chip = session.chips.find(c => c.instanceId === id)
      if (chip && chip.kind === target.kind)
        return true

      const stack = session.stacks.find(s => s.instanceId === id)
      if (stack && stack.kind === target.kind)
        return true
    }

    return false
  }

  flipStackById = (stackId: string) => {
    const stack = this.state.session?.stacks.find(s => s.instanceId === stackId)
    if (!stack)
      return
    const reversed = [...stack.items].reverse()
    this.dispatch({
      type: 'update_stack_items',
      stackId,
      items: reversed,
      isFlipped: !stack.isFlipped,
    })
    this.state.contextMenu.visible = false
  }

  private onPointerDown = (e: PointerEvent) => {
    if (!this.canvas || !this.state.session)
      return
    if (this.state.contextMenu.visible) {
      this.state.contextMenu.visible = false
    }
    if (this.state.stackPopup.visible) {
      this.state.stackPopup.visible = false
    }

    const rect = this.canvas.getBoundingClientRect()
    const screenX = e.clientX - rect.left
    const screenY = e.clientY - rect.top
    const world = this.camera.screenToWorld(screenX, screenY, rect.width, rect.height)

    // 0. Линейка
    if (e.button === 0 && this.state.activeTool === 'ruler') {
      this.state.ruler.active = true
      this.state.ruler.startWorld = { ...world }
      this.state.ruler.endWorld = { ...world }
      this.state.ruler.screenX = screenX
      this.state.ruler.screenY = screenY
      this.state.ruler.path = computeRulerArea(
        this.state.ruler.shape,
        world,
        world,
        this.state.session.grid,
      )
      this.canvas.setPointerCapture(e.pointerId)
      return
    }

    // 1. Если уже летим в режиме призрака
    if (this.state.ghostMove.active) {
      if (e.button === 0 && this.state.isHoveringHandZone) {
        this.takeCarriedChipsToHand()
        return
      }
      if (e.button === 2) {
        this.cancelGhostMove()
        return
      }
      if (e.button === 0) {
        const carryingIds = new Set(this.state.selectedIds)
        const hit = hitTestTopEntity(this.state.session, world, {
          ignoreLockedFields: true,
          excludeIds: carryingIds,
        })

        this.pointerDownScreen = { x: screenX, y: screenY }
        if (this.holdTimer !== null) {
          clearTimeout(this.holdTimer)
          this.holdTimer = null
        }

        // Вариант А: бросили несомое на существующую стопку с тем же kind -> подмешиваем (merge)
        if (hit && hit.kind === 'stack' && !carryingIds.has(hit.id) && this.canMergeSelectedIntoStack(hit.item)) {
          this.stackHoldAction = {
            type: 'merge',
            stackId: hit.id,
            maxCount: 1,
            screenX,
            screenY,
          }
          this.holdTimer = window.setTimeout(() => {
            this.holdTimer = null
            if (!this.stackHoldAction)
              return
            const act = this.stackHoldAction
            this.stackHoldAction = null
            this.state.stackPopup = {
              visible: true,
              mode: 'merge',
              targetStackId: act.stackId,
              screenX: act.screenX,
              screenY: act.screenY,
              count: 1,
              maxCount: 1,
            }
          }, 250)
          return
        }

        // Вариант Б: бросили карту на карту с тем же kind -> создаем новую стопку
        if (hit && hit.kind === 'chip' && !carryingIds.has(hit.id) && this.canMergeSelectedWithChip(hit.item)) {
          this.mergeSelectedWithChip(hit.item)
          return
        }

        // Вариант В: клик в пустое место -> ставим призраков на стол
        this.commitGhostMove()
      }
      return
    }

    // 2. Обработка ПКМ
    if (e.button === 2) {
      if (this.state.activeTool !== 'hand') {
        this.state.contextMenu = {
          visible: true,
          screenX,
          screenY,
          worldPos: world,
          mode: 'tool',
          inspectedTarget: null,
        }
        return
      }

      const hit = hitTestTopEntity(this.state.session, world, { ignoreLockedFields: false })

      if (hit) {
        if (this.state.selectedIds.length > 1 && this.state.selectedIds.includes(hit.id)) {
          this.state.contextMenu = {
            visible: true,
            screenX,
            screenY,
            worldPos: world,
            mode: 'selection',
            inspectedTarget: null,
          }
        }
        else {
          this.state.selectedIds = [hit.id]
          this.state.contextMenu = {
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
        this.state.selectedIds = []
        this.state.contextMenu = {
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

    // 4. ЛКМ в режиме "Рука"
    if (e.button === 0 && this.state.activeTool === 'hand') {
      const hit = hitTestTopEntity(this.state.session, world, { ignoreLockedFields: true })

      if (hit) {
        const allowed = hit.kind === 'field'
          ? isGameMaster(this.state.session, this.state.localPeerId)
          : canInteractWithChip(this.state.session, this.state.localPeerId, hit.item)

        if (allowed) {
          this.pointerDownScreen = { x: screenX, y: screenY }
          if (this.holdTimer !== null) {
            clearTimeout(this.holdTimer)
            this.holdTimer = null
          }

          if (e.shiftKey) {
            const idx = this.state.selectedIds.indexOf(hit.id)
            if (idx >= 0)
              this.state.selectedIds.splice(idx, 1)
            else this.state.selectedIds.push(hit.id)
            return
          }

          // Клик по одиночной стопке -> режим вытягивания карт (короткий = 1 шт., удержание = попап с колесиком)
          if (hit.kind === 'stack' && this.state.selectedIds.length <= 1) {
            this.state.selectedIds = []
            this.stackHoldAction = {
              type: 'draw',
              stackId: hit.id,
              maxCount: hit.item.items.length,
              screenX,
              screenY,
            }

            this.holdTimer = window.setTimeout(() => {
              this.holdTimer = null
              if (!this.stackHoldAction)
                return
              const act = this.stackHoldAction
              this.stackHoldAction = null
              this.state.stackPopup = {
                visible: true,
                mode: 'draw',
                targetStackId: act.stackId,
                screenX: act.screenX,
                screenY: act.screenY,
                count: 1,
                maxCount: act.maxCount,
              }
            }, 250)
            return
          }

          // Фишка / поле / группа -> короткий клик = ghostMove, удержание = вращение
          if (!this.state.selectedIds.includes(hit.id)) {
            this.state.selectedIds = [hit.id]
          }

          const center = hit.kind === 'field'
            ? { x: hit.item.worldPos.x + hit.item.size.x * 0.5, y: hit.item.worldPos.y + hit.item.size.y * 0.5 }
            : { x: hit.item.worldPos.x, y: hit.item.worldPos.y }

          this.holdTimer = window.setTimeout(() => {
            this.holdTimer = null
            this.rotatingTarget = {
              editingChipId: '',
              id: hit.id,
              kind: hit.kind,
              center,
              initialRotation: hit.item.rotation,
              currentRotation: hit.item.rotation,
            }
          }, 250)
          return
        }
      }

      // Клик по пустому месту — рисуем рамку выделения
      if (!e.shiftKey)
        this.state.selectedIds = []
      this.selectionBox = {
        start: { ...world },
        end: { ...world },
      }
      this.canvas.setPointerCapture(e.pointerId)
    }
  }

  private onPointerMove = (e: PointerEvent) => {
    if (!this.canvas)
      return

    if (this.holdTimer !== null && this.canvas) {
      const rect = this.canvas.getBoundingClientRect()
      const sx = e.clientX - rect.left
      const sy = e.clientY - rect.top
      const dist = Math.hypot(sx - this.pointerDownScreen.x, sy - this.pointerDownScreen.y)

      if (dist > 6) {
        clearTimeout(this.holdTimer)
        this.holdTimer = null

        if (this.stackHoldAction) {
          const act = this.stackHoldAction
          this.stackHoldAction = null
          if (act.type === 'draw') {
            this.drawFromStackToGhost(act.stackId, 1, 'top', sx, sy)
          }
          else {
            this.mergeSelectedIntoStack(act.stackId, 'top')
          }
        }
        else {
          this.startGhostMove(sx, sy)
        }
      }
      return
    }

    if (this.state.ruler.active && this.state.session && this.canvas) {
      const rect = this.canvas.getBoundingClientRect()
      const screenX = e.clientX - rect.left
      const screenY = e.clientY - rect.top
      const world = this.camera.screenToWorld(screenX, screenY, rect.width, rect.height)

      this.state.ruler.endWorld = world
      this.state.ruler.screenX = screenX
      this.state.ruler.screenY = screenY
      this.state.ruler.path = computeRulerArea(
        this.state.ruler.shape,
        this.state.ruler.startWorld,
        world,
        this.state.session.grid,
      )
      return
    }

    if (this.state.ghostMove.active && this.state.session) {
      const rect = this.canvas.getBoundingClientRect()
      const screenX = e.clientX - rect.left
      const screenY = e.clientY - rect.top
      const world = this.camera.screenToWorld(screenX, screenY, rect.width, rect.height)

      this.state.ghostMove.screenX = screenX
      this.state.ghostMove.screenY = screenY
      this.state.ghostMove.currentWorld = world

      if (this.state.session.grid.enabled) {
        this.state.ghostMove.path = computeGhostPath(
          this.state.ghostMove.anchorWorld,
          world,
          this.state.session.grid,
        )
      }
      else {
        this.state.ghostMove.path = null
      }
      return
    }

    if (this.rotatingTarget && this.canvas && this.state.session) {
      const rect = this.canvas.getBoundingClientRect()
      const world = this.camera.screenToWorld(
        e.clientX - rect.left,
        e.clientY - rect.top,
        rect.width,
        rect.height,
      )
      const angleRad = Math.atan2(
        world.y - this.rotatingTarget.center.y,
        world.x - this.rotatingTarget.center.x,
      )
      // +90°, чтобы верх фишки смотрел прямо на курсор, шаг 15° (с Shift — плавно 1°)
      const rawDeg = (angleRad * 180) / Math.PI + 90
      const step = e.shiftKey ? 1 : 15
      const snappedDeg = (Math.round(rawDeg / step) * step + 360) % 360

      this.rotatingTarget.currentRotation = snappedDeg

      // Обновляем локально для плавного визуала (в историю и сеть уйдет на pointerup)
      if (this.rotatingTarget.kind === 'chip') {
        const c = this.state.session.chips.find(item => item.instanceId === this.rotatingTarget!.id)
        if (c)
          c.rotation = snappedDeg
      }
      else if (this.rotatingTarget.kind === 'field') {
        const f = this.state.session.fields.find(item => item.instanceId === this.rotatingTarget!.id)
        if (f)
          f.rotation = snappedDeg
      }
      return
    }

    if (this.isPanning) {
      const dx = e.clientX - this.lastPointer.x
      const dy = e.clientY - this.lastPointer.y
      this.lastPointer = { x: e.clientX, y: e.clientY }
      this.camera.panByScreenDelta(dx, dy)
      return
    }

    if (this.selectionBox) {
      const rect = this.canvas.getBoundingClientRect()
      this.selectionBox.end = this.camera.screenToWorld(
        e.clientX - rect.left,
        e.clientY - rect.top,
        rect.width,
        rect.height,
      )
    }
  }

  private onPointerUp = (e: PointerEvent) => {
    if (this.stackHoldAction) {
      if (this.holdTimer !== null) {
        clearTimeout(this.holdTimer)
        this.holdTimer = null
      }
      const act = this.stackHoldAction
      this.stackHoldAction = null
      this.canvas?.releasePointerCapture(e.pointerId)

      if (act.type === 'draw') {
        this.drawFromStackToGhost(act.stackId, 1, 'top', act.screenX, act.screenY)
      }
      else {
        this.mergeSelectedIntoStack(act.stackId, 'top')
      }
      return
    }

    if (this.state.ruler.active) {
      this.state.ruler.active = false
      this.state.ruler.path = null
      this.canvas?.releasePointerCapture(e.pointerId)
      return
    }

    if (this.isPanning) {
      this.isPanning = false
      this.canvas?.releasePointerCapture(e.pointerId)
    }

    if (this.holdTimer !== null) {
      clearTimeout(this.holdTimer)
      this.holdTimer = null
      this.canvas?.releasePointerCapture(e.pointerId)
      if (this.canvas) {
        const rect = this.canvas.getBoundingClientRect()
        this.startGhostMove(e.clientX - rect.left, e.clientY - rect.top)
      }
      return
    }

    // Если вращали сущность — фиксируем результат в dispatch (для P2P и стека Undo)
    if (this.rotatingTarget && this.state.session) {
      const { id, kind, initialRotation, currentRotation } = this.rotatingTarget
      this.rotatingTarget = null
      this.canvas?.releasePointerCapture(e.pointerId)

      if (initialRotation !== currentRotation) {
        // Возвращаем исходный угол на долю мс, чтобы buildInverseCommand записал правильный откат
        if (kind === 'chip') {
          const c = this.state.session.chips.find(item => item.instanceId === id)
          if (c)
            c.rotation = initialRotation
        }
        else if (kind === 'field') {
          const f = this.state.session.fields.find(item => item.instanceId === id)
          if (f)
            f.rotation = initialRotation
        }
        this.dispatch({
          type: 'rotate_entities',
          updates: [
            { id, kind, rotation: currentRotation },
          ],
        })
      }
      return
    }

    if (this.selectionBox && this.state.session) {
      const hits = hitTestBox(this.state.session, this.selectionBox.start, this.selectionBox.end)
      const allowedIds = hits
        .filter((h) => {
          if (h.kind === 'field')
            return isGameMaster(this.state.session!, this.state.localPeerId)
          const item = h.kind === 'chip'
            ? this.state.session!.chips.find(c => c.instanceId === h.id)
            : this.state.session!.stacks.find(s => s.instanceId === h.id)
          return item
            ? canInteractWithChip(this.state.session!, this.state.localPeerId, item)
            : false
        })
        .map(h => h.id)

      if (e.shiftKey) {
        const merged = new Set([
          ...this.state.selectedIds,
          ...allowedIds,
        ])
        const arrayFromMerged = Array.from(merged)
        this.state.selectedIds = arrayFromMerged.length > 1
          ? arrayFromMerged
          : []
      }
      else {
        this.state.selectedIds = allowedIds.length > 1
          ? allowedIds
          : []
      }

      this.selectionBox = null
      this.canvas?.releasePointerCapture(e.pointerId)
    }
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault()
    if (!this.canvas)
      return

    if (this.state.stackPopup.visible) {
      e.preventDefault()
      const delta = e.deltaY < 0
        ? 1
        : -1
      const next = this.state.stackPopup.count + delta
      this.state.stackPopup.count = Math.max(1, Math.min(this.state.stackPopup.maxCount, next))
      return
    }
    const rect = this.canvas.getBoundingClientRect()
    const zoomFactor = e.deltaY < 0
      ? 1.15
      : 1 / 1.15
    this.camera.zoomAtScreenPoint(
      zoomFactor,
      e.clientX - rect.left,
      e.clientY - rect.top,
      rect.width,
      rect.height,
    )
  }

  private bindEvents(canvas: HTMLCanvasElement) {
    canvas.addEventListener('contextmenu', this.onContextMenu)
    canvas.addEventListener('pointerdown', this.onPointerDown)
    canvas.addEventListener('pointermove', this.onPointerMove)
    canvas.addEventListener('pointerup', this.onPointerUp)
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    canvas.addEventListener('wheel', this.onWheel, { passive: false })
  }

  private unbindEvents(canvas: HTMLCanvasElement) {
    canvas.removeEventListener('contextmenu', this.onContextMenu)
    canvas.removeEventListener('pointerdown', this.onPointerDown)
    canvas.removeEventListener('pointermove', this.onPointerMove)
    canvas.removeEventListener('pointerup', this.onPointerUp)
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    canvas.removeEventListener('wheel', this.onWheel)
  }

  addFieldToTable(assetKey: string, name: string) {
    if (!this.state.session)
      return
    const { worldSize } = this.state.session
    this.state.session.fields.push({
      instanceId: crypto.randomUUID(),
      packInstanceId: '',
      name,
      fieldAssetKey: assetKey,
      patternType: 'stretch',
      worldPos: { x: 0, y: 0 },
      size: { x: worldSize.x, y: worldSize.y },
      tileScale: { x: 4, y: 4 },
      rotation: 0,
      zIndex: this.state.session.fields.length,
      locked: false,
    })
  }

  spawnPack(pack: TabletopGamepack) {
    if (!this.state.session)
      return
    const session = this.state.session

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

    // Если пак не пустой — нормализуем смещение и проверяем границы стола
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

    // Если стол меньше пака — растягиваем стол под размер пака
    if (packW > session.worldSize.x)
      session.worldSize.x = Math.ceil(packW)
    if (packH > session.worldSize.y)
      session.worldSize.y = Math.ceil(packH)

    // Ставим центр пака в центр камеры, но зажимаем внутри [0 .. worldSize - packSize]
    const rawAnchorX = Math.round(this.camera.x - packW * 0.5)
    const rawAnchorY = Math.round(this.camera.y - packH * 0.5)
    const anchorX = Math.max(0, Math.min(session.worldSize.x - packW, rawAnchorX)) + offsetX
    const anchorY = Math.max(0, Math.min(session.worldSize.y - packH, rawAnchorY)) + offsetY

    const packInstanceId = crypto.randomUUID()

    // 2. Создаем команды пака
    const teamIdMap = new Map<string, string>()
    for (const pTeam of pack.teams ?? []) {
      let existing = session.teams.find(
        t => t.name.toLowerCase() === pTeam.name.toLowerCase(),
      )
      if (!existing) {
        existing = {
          id: crypto.randomUUID(),
          name: pTeam.name,
          color: pTeam.color,
          participants: [],
          canDraw: pTeam.canDraw,
        }
        session.teams.push(existing)
      }
      teamIdMap.set(pTeam.id, existing.id)
    }

    for (const pDice of pack.dicePresets ?? []) {
      session.dicePresets.push(pDice)
    }

    // 3. Выкладываем игровые поля с привязкой к packInstanceId
    let maxFieldZ = session.fields.reduce((max, f) => Math.max(max, f.zIndex), -1)
    for (const pf of pack.sceneFields ?? []) {
      const tpl = pack.fieldTemplates.find(f => f.id === pf.templateId)
      if (!tpl)
        continue
      maxFieldZ += 1

      session.fields.push({
        instanceId: crypto.randomUUID(),
        packInstanceId,
        name: tpl.name,
        fieldAssetKey: tpl.fieldAssetKey,
        patternType: tpl.patternType,
        worldPos: {
          x: anchorX + pf.worldPos.x,
          y: anchorY + pf.worldPos.y,
        },
        size: { ...pf.size },
        tileScale: tpl.tileScale
          ? { ...tpl.tileScale }
          : { x: 4, y: 4 },
        rotation: pf.rotation,
        zIndex: maxFieldZ + pf.zIndex,
        locked: false,
      })
    }

    // 4. Группируем одинаковые kind в одной точке в стопки, одиночные кладем как PlacedChip
    const spawnedChips: PlacedChip[] = []
    const spawnedStacks: PlacedStack[] = []
    const spawnedFields: PlacedField[] = []
    const createdTeams: TabletopTeam[] = []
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
      const mappedTeamId = pc.teamId
        ? (teamIdMap.get(pc.teamId) ?? null)
        : null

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
        isFlipped: pc.isFlipped ?? false,
        gmOnly: pc.gmOnly ?? false,
        worldPos: {
          x: anchorX + pc.worldPos.x,
          y: anchorY + pc.worldPos.y,
        },
        rotation: pc.rotation,
        zIndex: maxChipZ,
        teamId: mappedTeamId,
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
          name: `Стопка ${first.kind}`,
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
            name: c.name,
            entityType: c.entityType,
            config: c.config,
            backConfig: c.backConfig,
            flippable: c.flippable,
            canTakeToHand: c.canTakeToHand,
            gmOnly: c.gmOnly,
            teamId: c.teamId,
            label: c.label,
          })),
        })
      }
    }

    this.dispatch({
      type: 'spawn_pack_entities',
      teams: createdTeams,
      fields: spawnedFields,
      chips: spawnedChips,
      stacks: spawnedStacks,
      worldSize: { x: session.worldSize.x, y: session.worldSize.y },
    })
  }

  removeField(instanceId: string) {
    if (!this.state.session)
      return
    const target = this.state.session.fields.find(f => f.instanceId === instanceId)
    if (!target)
      return

    if (target.packInstanceId) {
      this.removePackInstance(target.packInstanceId)
    }
    else {
      this.state.session.fields = this.state.session.fields.filter(f => f.instanceId !== instanceId)
    }
  }

  removePackInstance(packInstanceId: string) {
    if (!this.state.session)
      return
    this.state.session.fields = this.state.session.fields.filter(f => f.packInstanceId !== packInstanceId)
    this.state.session.chips = this.state.session.chips.filter(c => c.packInstanceId !== packInstanceId)
    this.state.session.stacks = this.state.session.stacks.filter(s => s.packInstanceId !== packInstanceId)
  }

  startGhostMove = (screenX?: number, screenY?: number) => {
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
    }

    if (count === 0)
      return
    const anchor = { x: sumX / count, y: sumY / count }

    this.state.contextMenu.visible = false
    this.state.ghostMove = {
      active: true,
      anchorWorld: anchor,
      currentWorld: { ...anchor },
      screenX: screenX ?? this.state.contextMenu.screenX,
      screenY: screenY ?? this.state.contextMenu.screenY,
      path: null,
    }
  }

  commitGhostMove = () => {
    const session = this.state.session
    const gm = this.state.ghostMove
    if (!session || !gm.active)
      return

    const dx = gm.currentWorld.x - gm.anchorWorld.x
    const dy = gm.currentWorld.y - gm.anchorWorld.y

    // Находим текущие максимальные zIndex по каждому слою
    let maxChipZ = session.chips.reduce((m, c) => Math.max(m, c.zIndex), -1)
    let maxStackZ = session.stacks.reduce((m, s) => Math.max(m, s.zIndex), -1)
    let maxFieldZ = session.fields.reduce((m, f) => Math.max(m, f.zIndex), -1)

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

    const updates: Array<{ id: string, kind: 'field' | 'chip' | 'stack', x: number, y: number, zIndex?: number }> = []

    for (const c of selectedChips) {
      maxChipZ += 1
      updates.push({
        id: c.instanceId,
        kind: 'chip',
        x: c.worldPos.x + dx,
        y: c.worldPos.y + dy,
        zIndex: maxChipZ,
      })
    }

    for (const s of selectedStacks) {
      maxStackZ += 1
      updates.push({
        id: s.instanceId,
        kind: 'stack',
        x: s.worldPos.x + dx,
        y: s.worldPos.y + dy,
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

    if (updates.length > 0) {
      this.dispatch({ type: 'move_entities', updates })
    }
    this.cancelGhostMove()
    if (this.state.selectedIds.length === 1) {
      this.state.selectedIds = []
    }
  }

  cancelGhostMove = () => {
    this.state.isHoveringHandZone = false
    this.state.ghostMove.active = false
    this.state.ghostMove.path = null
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
      this.dispatch({ type: 'flip_chips', updates })
    }
    this.state.contextMenu.visible = false
  }

  rotateSelected = (deltaDeg: number) => {
    const session = this.state.session
    if (!session)
      return
    const updates: Array<{ id: string, kind: 'field' | 'chip' | 'stack', rotation: number }> = []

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
    }

    if (updates.length > 0) {
      this.dispatch({ type: 'rotate_entities', updates })
    }
  }
}

export const TtApp = new TabletopApplication()
