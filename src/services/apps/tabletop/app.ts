import type { TabletopCommand, TabletopNetworkAdapter, UndoEntry } from '@/services/apps/tabletop/commands'
import type { GhostPathPreview } from '@/services/apps/tabletop/ghostMove'
import type { HitTarget } from '@/services/apps/tabletop/hitTest'
import type { KeybindingMap, TabletopActionId } from '@/services/apps/tabletop/hotkeys'
import type { RulerState } from '@/services/apps/tabletop/model/ruler'
import type { DiceGroup } from '@/types/apps/tabletop/dice'
import type { TabletopGamepack } from '@/types/apps/tabletop/gamepack'
import type { PlacedChip, PlacedField, PlacedStack, TabletopSession, TabletopTeam } from '@/types/apps/tabletop/session'
import { reactive } from 'vue'
import { Camera2D } from '@/services/apps/tabletop/camera2d'
import { applyCommandToSession, buildInverseCommand } from '@/services/apps/tabletop/commands'
import { executeDiceRoll } from '@/services/apps/tabletop/diceRoller'
import { computeGhostPath } from '@/services/apps/tabletop/ghostMove'
import { hitTestBox, hitTestTopEntity } from '@/services/apps/tabletop/hitTest'
import { DEFAULT_KEYBINDINGS, isTypingTarget, serializeKeyEvent } from '@/services/apps/tabletop/hotkeys'
import { createDefaultSession } from '@/services/apps/tabletop/model/defaultSession'
import { createDicePreset, withoutDicePreset } from '@/services/apps/tabletop/model/diceActions'
import { createPlacedChipFromHand, getCarriedChipIds, getHandItem } from '@/services/apps/tabletop/model/handActions'
import { computeRulerArea } from '@/services/apps/tabletop/model/ruler'
import {
  canGroupSelectedIntoStack,
  canMergeSelectedIntoStack,
  canMergeSelectedWithChip,
  canTakeAnySelectedToHand,
} from '@/services/apps/tabletop/model/selectors'
import {
  createDrawnChips,
  planDrawFromStack,
  planFlipStack,
  planGroupSelectedIntoStack,
  planMergeSelectedIntoStack,
  planMergeSelectedWithChip,
  planShuffleStack,
  planSplitStack,
} from '@/services/apps/tabletop/model/stackActions'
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
    return canTakeAnySelectedToHand(this.state.session, this.state.selectedIds)
  }

  takeCarriedChipsToHand = () => {
    const session = this.state.session
    if (!session)
      return

    const validChipIds = getCarriedChipIds(session, this.state.selectedIds)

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
    const item = getHandItem(session, this.state.localPeerId, handIndex)
    if (!item)
      return

    const rect = this.canvas.getBoundingClientRect()
    const screenX = clientX !== undefined
      ? clientX - rect.left
      : rect.width * 0.5
    const screenY = clientY !== undefined
      ? clientY - rect.top
      : rect.height * 0.5
    const spawnWorld = this.camera.screenToWorld(screenX, screenY, rect.width, rect.height)
    const spawnedChip = createPlacedChipFromHand(session, item, spawnWorld, faceDown)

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
    this.state.session.dicePresets.push(createDicePreset(name, groups, modifier))
  }

  removeDicePreset = (presetId: string) => {
    if (!this.state.session)
      return
    this.state.session.dicePresets = withoutDicePreset(this.state.session.dicePresets, presetId)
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
    return canGroupSelectedIntoStack(this.state.session, this.state.selectedIds)
  }

  groupSelectedIntoStack = () => {
    const session = this.state.session
    if (!session)
      return

    const command = planGroupSelectedIntoStack(session, this.state.selectedIds)
    if (!command)
      return

    this.dispatch(command)

    this.state.selectedIds = []
    this.state.contextMenu.visible = false
  }

  drawFromStackToGhost = (stackId: string, count: number, from: 'top' | 'bottom' | 'random', screenX?: number, screenY?: number) => {
    const session = this.state.session
    if (!session)
      return
    const plan = planDrawFromStack(session, stackId, count, from)
    if (!plan)
      return

    this.dispatch(plan.command)

    // Спавним вытянутые карты с небольшим веерным сдвигом и сразу запускаем ghostMove
    const maxZ = session.chips.reduce((max, c) => Math.max(max, c.zIndex), -1)
    const spawnedChips = createDrawnChips(plan.stack, plan.drawnItems, maxZ)
    session.chips.push(...spawnedChips)

    this.state.stackPopup.visible = false
    this.state.selectedIds = spawnedChips.map(chip => chip.instanceId)
    this.startGhostMove(screenX, screenY)
  }

  // Подмешивание текущих выделенных сущностей в целевую стопку
  mergeSelectedIntoStack = (targetStackId: string, mode: 'top' | 'bottom' | 'random') => {
    const session = this.state.session
    if (!session)
      return
    const command = planMergeSelectedIntoStack(
      session,
      this.state.selectedIds,
      targetStackId,
      mode,
    )
    if (!command)
      return

    this.dispatch(command)

    this.cancelGhostMove()
    this.state.selectedIds = []
    this.state.stackPopup.visible = false
  }

  splitStackInHalf = (stackId: string) => {
    const session = this.state.session
    if (!session)
      return
    const plan = planSplitStack(session, stackId)
    if (!plan)
      return

    this.dispatch(plan.command)
    session.stacks.push(plan.newStack)
    this.state.contextMenu.visible = false
  }

  shuffleStackById = (stackId: string) => {
    const session = this.state.session
    if (!session)
      return
    const command = planShuffleStack(session, stackId)
    if (!command)
      return

    this.dispatch(command)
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

    // Если среди несомых были стопки, удаляем их; для одиночных фишек сработает undo
    if (plan.removedStackIds.length > 0) {
      session.stacks = session.stacks.filter(s => !plan.removedStackIds.includes(s.instanceId))
    }

    this.dispatch(plan.command)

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
