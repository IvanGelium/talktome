import type { TabletopSession } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'

export interface InputModifiers {
  shift: boolean
  alt: boolean
  ctrl: boolean
  meta: boolean
}

export type StackHoldDirection = 'top' | 'bottom' | 'random' | 'cancel'

export interface LineLayoutItem {
  id: string
  width: number
  height: number
  zIndex: number
}

export interface LinePlacement {
  id: string
  x: number
  y: number
  rotation: number
}

export interface LineLayout {
  origin: Vec2
  pointer: Vec2
  angleDeg: number
  step: number
  placements: LinePlacement[]
}

export const GESTURE_DRAG_THRESHOLD_PX = 6
export const STACK_HOLD_START_MS = 250
export const STACK_HOLD_RAMP_MS = 1800
export const STACK_HOLD_DIRECTION_THRESHOLD_PX = 24
export const LINE_ANGLE_SNAP_DEG = 15
export const LINE_POSITION_SNAP = 0.1
export const LINE_GAP = 0.1

export function readInputModifiers(e: Pick<MouseEvent, 'shiftKey' | 'altKey' | 'ctrlKey' | 'metaKey'>): InputModifiers {
  return {
    shift: e.shiftKey,
    alt: e.altKey,
    ctrl: e.ctrlKey,
    meta: e.metaKey,
  }
}

/** Нелинейная кривая: после начала удержания темп добора постепенно растёт. */
export function stackHoldCount(elapsedMs: number, maxCount: number): number {
  if (maxCount <= 1)
    return 1
  const progress = Math.max(0, Math.min(1, (elapsedMs - STACK_HOLD_START_MS) / STACK_HOLD_RAMP_MS))
  return Math.min(maxCount, 1 + Math.floor(progress ** 2.2 * (maxCount - 1)))
}

/**
 * Направление движения во время удержания стопки.
 * Влево — снизу, вправо — случайно, вниз — отмена, по центру/вверх — сверху.
 */
export function resolveStackHoldDirection(origin: Vec2, current: Vec2): StackHoldDirection {
  const dx = current.x - origin.x
  const dy = current.y - origin.y
  if (Math.hypot(dx, dy) < STACK_HOLD_DIRECTION_THRESHOLD_PX)
    return 'top'
  if (dy > STACK_HOLD_DIRECTION_THRESHOLD_PX)
    return 'cancel'
  if (dx < -STACK_HOLD_DIRECTION_THRESHOLD_PX)
    return 'bottom'
  if (dx > STACK_HOLD_DIRECTION_THRESHOLD_PX)
    return 'random'
  return 'top'
}

export function getLineLayoutItems(session: TabletopSession, selectedIds: readonly string[]): LineLayoutItem[] | null {
  if (selectedIds.length < 2)
    return null

  const items: LineLayoutItem[] = []
  for (const id of selectedIds) {
    const chip = session.chips.find(item => item.instanceId === id)
    if (chip) {
      items.push({
        id,
        width: chip.config.aspectW * chip.config.scale,
        height: chip.config.aspectH * chip.config.scale,
        zIndex: chip.zIndex,
      })
      continue
    }

    const stack = session.stacks.find(item => item.instanceId === id)
    if (stack) {
      items.push({
        id,
        width: stack.aspectW * stack.scale,
        height: stack.aspectH * stack.scale,
        zIndex: stack.zIndex,
      })
      continue
    }

    // Поля и фреймы в линейной выкладке не участвуют — используем обычное перемещение.
    return null
  }

  return items.sort((a, b) => a.zIndex - b.zIndex)
}

function snap(value: number, step: number): number {
  return Math.round(value / step) * step
}

function ceilSnap(value: number, step: number): number {
  return Math.ceil(value / step - 1e-9) * step
}

function roundTo(value: number, digits: number): number {
  return Number(value.toFixed(digits))
}

/**
 * Выкладка в линию вдоль короткой оси карточек/фишек.
 * Длина вектора pointer - origin задаёт шаг; шаг ограничен сверху shortSide + gap
 * и квантуется по 0.1, угол — по 15°.
 */
export function computeLineLayout(params: {
  origin: Vec2
  pointer: Vec2
  items: readonly LineLayoutItem[]
  gap?: number
  angleStepDeg?: number
  positionStep?: number
}): LineLayout | null {
  const { items } = params
  if (items.length < 2)
    return null

  const positionStep = params.positionStep ?? LINE_POSITION_SNAP
  const angleStepDeg = params.angleStepDeg ?? LINE_ANGLE_SNAP_DEG
  const gap = params.gap ?? LINE_GAP

  const origin = {
    x: roundTo(snap(params.origin.x, positionStep), 4),
    y: roundTo(snap(params.origin.y, positionStep), 4),
  }
  const dx = params.pointer.x - origin.x
  const dy = params.pointer.y - origin.y
  const distance = Math.hypot(dx, dy)
  const rawAngleDeg = distance > 1e-6
    ? Math.atan2(dy, dx) * 180 / Math.PI
    : 0
  let angleDeg = snap(rawAngleDeg, angleStepDeg)
  if (angleDeg >= 360 || angleDeg < 0)
    angleDeg = ((angleDeg % 360) + 360) % 360

  const shortSide = Math.max(...items.map(item => Math.min(item.width, item.height)))
  const maxStep = ceilSnap(shortSide + gap, positionStep)
  const rawStep = distance / (items.length - 1)
  const step = Math.max(positionStep, Math.min(maxStep, snap(rawStep, positionStep)))
  const radians = angleDeg * Math.PI / 180
  const ux = Math.cos(radians)
  const uy = Math.sin(radians)

  const placements: LinePlacement[] = items.map((item, index) => {
    // Длинная сторона перпендикулярна линии. Для портретной карты ось X уже
    // короткая; альбомную поворачиваем на 90°, чтобы длинные стороны встречались.
    const baseRotation = item.height >= item.width
      ? 0
      : -90
    const rotation = roundTo(((angleDeg + baseRotation) % 360 + 360) % 360, 4)
    return {
      id: item.id,
      x: roundTo(origin.x + ux * step * index, 4),
      y: roundTo(origin.y + uy * step * index, 4),
      rotation,
    }
  })

  return {
    origin,
    pointer: { ...params.pointer },
    angleDeg,
    step,
    placements,
  }
}
