import type { Camera2D } from '@/features/tabletop/engine/camera2d'
import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type { KeybindingMap, TabletopActionId } from '@/features/tabletop/engine/hotkeys'
import type { TabletopAppState } from '@/features/tabletop/model/appState'
import type { PlacedChip, PlacedStack } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { computeGhostPath } from '@/features/tabletop/engine/ghostMove'
import { hitTestBox, hitTestTopEntity } from '@/features/tabletop/engine/hitTest'
import { isTypingTarget, serializeKeyEvent } from '@/features/tabletop/engine/hotkeys'
import { canInteractWithChip, isGameMaster } from '@/features/tabletop/engine/sessionActions'
import { computeRulerArea } from '@/features/tabletop/model/ruler'

interface SelectionBox {
  start: Vec2
  end: Vec2
}

interface RotatingTarget {
  id: string
  kind: 'chip' | 'field' | 'frame' | 'stack'
  center: Vec2
  initialRotation: number
  currentRotation: number
  editingChipId: string | null
}

interface StackHoldAction {
  type: 'draw' | 'merge'
  stackId: string
  maxCount: number
  screenX: number
  screenY: number
}

export interface TabletopInputHost {
  state: TabletopAppState
  camera: Camera2D
  keybindings: KeybindingMap
  dispatch: (command: TabletopCommand) => void
  handleKeyboardAction: (actionId: TabletopActionId) => void
  invalidateRender: () => void
  beginDrawingStroke: (world: { x: number, y: number }, pressure: number, eventTime: number) => void
  continueDrawingStroke: (world: { x: number, y: number }, pressure: number, eventTime: number) => void
  endDrawingStroke: () => void
  canMergeSelectedIntoStack: (target: PlacedStack) => boolean
  canMergeSelectedWithChip: (target: PlacedChip) => boolean
  takeCarriedChipsToHand: () => void
  cancelGhostMove: () => void
  commitGhostMove: () => void
  mergeSelectedWithChip: (target: PlacedChip) => void
  drawFromStackToGhost: (stackId: string, count: number, from: 'top' | 'bottom' | 'random', screenX?: number, screenY?: number) => void
  mergeSelectedIntoStack: (targetStackId: string, mode: 'top' | 'bottom' | 'random') => void
  startGhostMove: (screenX?: number, screenY?: number) => void
}

export class TabletopInputController {
  selectionBox: SelectionBox | null = null

  private isSpacePressed = false
  private holdTimer: number | null = null
  private rotatingTarget: RotatingTarget | null = null
  private isPanning = false
  private lastPointer = { x: 0, y: 0 }
  private stackHoldAction: StackHoldAction | null = null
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
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    canvas.removeEventListener('wheel', this.onWheel)
    this.canvas = null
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
    const actionId = this.host.keybindings[combo]
    if (!actionId)
      return

    e.preventDefault()
    this.host.handleKeyboardAction(actionId)
  }

  private onKeyUp = (e: KeyboardEvent) => {
    if (e.code === 'Space') {
      this.isSpacePressed = false
    }
  }

  private onPointerDown = (e: PointerEvent) => {
    if (!this.canvas || !this.host.state.session)
      return
    if (this.host.state.contextMenu.visible) {
      this.host.state.contextMenu.visible = false
    }
    if (this.host.state.stackPopup.visible) {
      this.host.state.stackPopup.visible = false
    }

    const rect = this.canvas.getBoundingClientRect()
    const screenX = e.clientX - rect.left
    const screenY = e.clientY - rect.top
    const world = this.host.camera.screenToWorld(screenX, screenY, rect.width, rect.height)

    // 0. Линейка
    if (e.button === 0 && this.host.state.activeTool === 'ruler') {
      this.host.state.ruler.active = true
      this.host.state.ruler.startWorld = { ...world }
      this.host.state.ruler.endWorld = { ...world }
      this.host.state.ruler.screenX = screenX
      this.host.state.ruler.screenY = screenY
      this.host.state.ruler.path = computeRulerArea(
        this.host.state.ruler.shape,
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
        const hit = hitTestTopEntity(this.host.state.session, world, {
          ignoreLockedFields: true,
          excludeIds: carryingIds,
        })

        this.pointerDownScreen = { x: screenX, y: screenY }
        if (this.holdTimer !== null) {
          clearTimeout(this.holdTimer)
          this.holdTimer = null
        }

        // Вариант А: бросили несомое на существующую стопку с тем же kind -> подмешиваем (merge)
        if (hit && hit.kind === 'stack' && !carryingIds.has(hit.id) && this.host.canMergeSelectedIntoStack(hit.item)) {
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
            this.host.state.stackPopup = {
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
        if (hit && hit.kind === 'chip' && !carryingIds.has(hit.id) && this.host.canMergeSelectedWithChip(hit.item)) {
          this.host.mergeSelectedWithChip(hit.item)
          return
        }

        // Вариант В: клик в пустое место -> ставим призраков на стол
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

      const hit = hitTestTopEntity(this.host.state.session, world, { ignoreLockedFields: false })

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
      const pressure = e.pointerType === 'mouse'
        ? 0.5
        : Math.max(0.05, e.pressure)
      this.paintPointerId = e.pointerId
      this.host.beginDrawingStroke(world, pressure, e.timeStamp)
      this.canvas.setPointerCapture(e.pointerId)
      e.preventDefault()
      return
    }

    // 5. ЛКМ в режиме "Рука"
    if (e.button === 0 && this.host.state.activeTool === 'hand') {
      const hit = hitTestTopEntity(this.host.state.session, world, { ignoreLockedFields: true })

      if (hit) {
        const allowed = hit.kind === 'field' || hit.kind === 'frame'
          ? isGameMaster(this.host.state.session, this.host.state.localPeerId)
          : canInteractWithChip(this.host.state.session, this.host.state.localPeerId, hit.item)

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

          // Клик по одиночной стопке -> режим вытягивания карт (короткий = 1 шт., удержание = попап с колесиком)
          if (hit.kind === 'stack' && this.host.state.selectedIds.length <= 1) {
            this.host.state.selectedIds = []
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
              this.host.state.stackPopup = {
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
          if (!this.host.state.selectedIds.includes(hit.id)) {
            this.host.state.selectedIds = [hit.id]
          }

          const center = hit.kind === 'field' || hit.kind === 'frame'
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

    if (this.paintPointerId === e.pointerId && this.host.state.activeTool === 'paint' && this.host.state.session) {
      const rect = this.canvas.getBoundingClientRect()
      const world = this.host.camera.screenToWorld(
        e.clientX - rect.left,
        e.clientY - rect.top,
        rect.width,
        rect.height,
      )
      const pressure = e.pointerType === 'mouse'
        ? 0.5
        : Math.max(0.05, e.pressure)
      this.host.continueDrawingStroke(world, pressure, e.timeStamp)
      return
    }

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
      const rect = this.canvas.getBoundingClientRect()
      const screenX = e.clientX - rect.left
      const screenY = e.clientY - rect.top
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
        const c = this.host.state.session.chips.find(item => item.instanceId === this.rotatingTarget!.id)
        if (c)
          c.rotation = snappedDeg
      }
      else if (this.rotatingTarget.kind === 'field') {
        const f = this.host.state.session.fields.find(item => item.instanceId === this.rotatingTarget!.id)
        if (f)
          f.rotation = snappedDeg
      }
      else if (this.rotatingTarget.kind === 'frame') {
        const f = this.host.state.session.frames.find(item => item.instanceId === this.rotatingTarget!.id)
        if (f)
          f.rotation = snappedDeg
      }
      return
    }

    if (this.isPanning) {
      const dx = e.clientX - this.lastPointer.x
      const dy = e.clientY - this.lastPointer.y
      this.lastPointer = { x: e.clientX, y: e.clientY }
      this.host.camera.panByScreenDelta(dx, dy)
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
  }

  private onPointerUp = (e: PointerEvent) => {
    if (this.paintPointerId === e.pointerId) {
      this.paintPointerId = null
      this.host.endDrawingStroke()
      this.canvas?.releasePointerCapture(e.pointerId)
      return
    }

    if (this.stackHoldAction) {
      if (this.holdTimer !== null) {
        clearTimeout(this.holdTimer)
        this.holdTimer = null
      }
      const act = this.stackHoldAction
      this.stackHoldAction = null
      this.canvas?.releasePointerCapture(e.pointerId)

      if (act.type === 'draw') {
        this.host.drawFromStackToGhost(act.stackId, 1, 'top', act.screenX, act.screenY)
      }
      else {
        this.host.mergeSelectedIntoStack(act.stackId, 'top')
      }
      return
    }

    if (this.host.state.ruler.active) {
      this.host.state.ruler.active = false
      this.host.state.ruler.path = null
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
        this.host.dispatch({
          type: 'rotate_entities',
          updates: [
            { id, kind, rotation: currentRotation },
          ],
        })
      }
      return
    }

    if (this.selectionBox && this.host.state.session) {
      const hits = hitTestBox(this.host.state.session, this.selectionBox.start, this.selectionBox.end)
      const allowedIds = hits
        .filter((h) => {
          if (h.kind === 'field' || h.kind === 'frame')
            return isGameMaster(this.host.state.session!, this.host.state.localPeerId)
          const item = h.kind === 'chip'
            ? this.host.state.session!.chips.find(c => c.instanceId === h.id)
            : this.host.state.session!.stacks.find(s => s.instanceId === h.id)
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
    if (this.paintPointerId !== e.pointerId)
      return
    this.paintPointerId = null
    this.host.endDrawingStroke()
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault()
    if (!this.canvas)
      return

    if (this.host.state.stackPopup.visible) {
      e.preventDefault()
      const delta = e.deltaY < 0
        ? 1
        : -1
      const next = this.host.state.stackPopup.count + delta
      this.host.state.stackPopup.count = Math.max(1, Math.min(this.host.state.stackPopup.maxCount, next))
      return
    }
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
