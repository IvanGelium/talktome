import type { PlacedChip, PlacedField, PlacedStack, TabletopFrame, TabletopSession } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'

export type HitTarget
  = | { kind: 'chip', id: string, item: PlacedChip }
    | { kind: 'stack', id: string, item: PlacedStack }
    | { kind: 'field', id: string, item: PlacedField }
    | { kind: 'frame', id: string, item: TabletopFrame }

/**
 * Проверка попадания точки мира в повернутый вокруг центра прямоугольник
 */
export function isPointInRotatedRect(
  point: Vec2,
  center: Vec2,
  width: number,
  height: number,
  rotationDeg: number,
): boolean {
  const dx = point.x - center.x
  const dy = point.y - center.y
  const rad = (-rotationDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)

  const localX = dx * cos - dy * sin
  const localY = dx * sin + dy * cos

  return Math.abs(localX) <= width * 0.5 && Math.abs(localY) <= height * 0.5
}

/**
 * Поиск самой верхней сущности под курсором (с учетом слоев: стопки -> фишки -> поля)
 */
export function hitTestTopEntity(
  session: TabletopSession,
  worldPoint: Vec2,
  options?: { ignoreLockedFields?: boolean, excludeIds?: Set<string> },

): HitTarget | null {
  // 2. Проверяем одиночные фишки сверху вниз по zIndex
  const sortedStacks = [...session.stacks].sort((a, b) => b.zIndex - a.zIndex)
  for (const stack of sortedStacks) {
    if (options?.excludeIds?.has(stack.instanceId))
      continue
    const w = stack.aspectW * stack.scale
    const h = stack.aspectH * stack.scale
    if (isPointInRotatedRect(worldPoint, stack.worldPos, w, h, stack.rotation)) {
      return { kind: 'stack', id: stack.instanceId, item: stack }
    }
  }

  // 1. Проверяем стопки: они визуально лежат выше одиночных фишек
  const sortedChips = [...session.chips].sort((a, b) => b.zIndex - a.zIndex)
  for (const chip of sortedChips) {
    if (options?.excludeIds?.has(chip.instanceId))
      continue
    const w = chip.config.aspectW * chip.config.scale
    const h = chip.config.aspectH * chip.config.scale
    if (isPointInRotatedRect(worldPoint, chip.worldPos, w, h, chip.rotation)) {
      return { kind: 'chip', id: chip.instanceId, item: chip }
    }
  }

  // 3. Фреймы находятся над полями, сеткой и рисованием, но под фишками/стопками.
  const sortedFrames = [...session.frames].sort((a, b) => b.zIndex - a.zIndex)
  for (const frame of sortedFrames) {
    const center = {
      x: frame.worldPos.x + frame.size.x * 0.5,
      y: frame.worldPos.y + frame.size.y * 0.5,
    }
    if (isPointInRotatedRect(worldPoint, center, frame.size.x, frame.size.y, frame.rotation))
      return { kind: 'frame', id: frame.instanceId, item: frame }
  }

  // 4. Проверяем игровые поля сверху вниз по zIndex
  const sortedFields = [...session.fields].sort((a, b) => b.zIndex - a.zIndex)
  for (const field of sortedFields) {
    if (options?.ignoreLockedFields && field.locked)
      continue
    const center = {
      x: field.worldPos.x + field.size.x * 0.5,
      y: field.worldPos.y + field.size.y * 0.5,
    }
    if (isPointInRotatedRect(worldPoint, center, field.size.x, field.size.y, field.rotation)) {
      return { kind: 'field', id: field.instanceId, item: field }
    }
  }

  return null
}

/**
 * Поиск всех сущностей, попадающих в прямоугольную рамку выделения
 */
export function hitTestBox(
  session: TabletopSession,
  boxStart: Vec2,
  boxEnd: Vec2,
): Array<{ kind: 'chip' | 'stack' | 'field' | 'frame', id: string }> {
  const minX = Math.min(boxStart.x, boxEnd.x)
  const maxX = Math.max(boxStart.x, boxEnd.x)
  const minY = Math.min(boxStart.y, boxEnd.y)
  const maxY = Math.max(boxStart.y, boxEnd.y)

  const hits: Array<{ kind: 'chip' | 'stack' | 'field' | 'frame', id: string }> = []

  for (const chip of session.chips) {
    if (
      chip.worldPos.x >= minX
      && chip.worldPos.x <= maxX
      && chip.worldPos.y >= minY
      && chip.worldPos.y <= maxY
    ) {
      hits.push({ kind: 'chip', id: chip.instanceId })
    }
  }

  for (const stack of session.stacks) {
    if (
      stack.worldPos.x >= minX
      && stack.worldPos.x <= maxX
      && stack.worldPos.y >= minY
      && stack.worldPos.y <= maxY
    ) {
      hits.push({ kind: 'stack', id: stack.instanceId })
    }
  }

  for (const frame of session.frames) {
    const cx = frame.worldPos.x + frame.size.x * 0.5
    const cy = frame.worldPos.y + frame.size.y * 0.5
    if (cx >= minX && cx <= maxX && cy >= minY && cy <= maxY)
      hits.push({ kind: 'frame', id: frame.instanceId })
  }

  for (const field of session.fields) {
    if (field.locked)
      continue
    const cx = field.worldPos.x + field.size.x * 0.5
    const cy = field.worldPos.y + field.size.y * 0.5
    if (cx >= minX && cx <= maxX && cy >= minY && cy <= maxY) {
      hits.push({ kind: 'field', id: field.instanceId })
    }
  }

  return hits
}
