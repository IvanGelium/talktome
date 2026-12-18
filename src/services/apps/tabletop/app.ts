import type { TabletopCommand, TabletopNetworkAdapter, UndoEntry } from '@/services/apps/tabletop/commands'
import type { KeybindingMap, TabletopActionId } from '@/services/apps/tabletop/hotkeys'
import type { TabletopAppState } from '@/services/apps/tabletop/model/appState'
import type { DiceGroup } from '@/types/apps/tabletop/dice'
import type { TabletopGamepack } from '@/types/apps/tabletop/gamepack'
import type { PlacedChip, PlacedField, PlacedStack, TabletopTeam } from '@/types/apps/tabletop/session'
import { reactive } from 'vue'
import { Camera2D } from '@/services/apps/tabletop/camera2d'
import { applyCommandToSession, buildInverseCommand } from '@/services/apps/tabletop/commands'
import { executeDiceRoll } from '@/services/apps/tabletop/diceRoller'
import { DEFAULT_KEYBINDINGS } from '@/services/apps/tabletop/hotkeys'
import { TabletopInputController } from '@/services/apps/tabletop/inputController'
import { createDefaultSession } from '@/services/apps/tabletop/model/defaultSession'
import { createDicePreset, withoutDicePreset } from '@/services/apps/tabletop/model/diceActions'
import { createPlacedChipFromHand, getCarriedChipIds, getHandItem } from '@/services/apps/tabletop/model/handActions'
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
import { GraphicsContext } from './renderer'

class TabletopApplication {
  gfx: GraphicsContext | null = null

  camera = new Camera2D()

  state = reactive<TabletopAppState>({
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
    },
    ruler: {
      active: false,
      shape: 'line',
      startWorld: { x: 0, y: 0 },
      endWorld: { x: 0, y: 0 },
      screenX: 0,
      screenY: 0,
      path: null,
    },
  })

  private canvas: HTMLCanvasElement | null = null
  private rafId: number | null = null

  private lastTime = 0

  private network: TabletopNetworkAdapter | null = null
  private undoStack: UndoEntry[] = []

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

  private input = new TabletopInputController(this)

  setViewportElement(el: HTMLElement | null) {
    this.viewportEl = el
  }

  setNetworkAdapter(adapter: TabletopNetworkAdapter | null) {
    this.network = adapter
  }

  handleKeyboardAction(actionId: TabletopActionId) {
    this.actionHandlers[actionId]?.()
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
    this.input.bind(canvas)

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
    this.input.unbind()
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
      selectionBox: this.input.selectionBox,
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
