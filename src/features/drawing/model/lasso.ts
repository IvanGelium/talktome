import type { Vec2 } from '@/types/basic'

export interface DrawingBounds {
  x: number
  y: number
  width: number
  height: number
}

function pointOnSegment(point: Vec2, a: Vec2, b: Vec2): boolean {
  const cross = (point.x - a.x) * (b.y - a.y) - (point.y - a.y) * (b.x - a.x)
  if (Math.abs(cross) > 1e-10)
    return false
  return point.x >= Math.min(a.x, b.x) - 1e-10
    && point.x <= Math.max(a.x, b.x) + 1e-10
    && point.y >= Math.min(a.y, b.y) - 1e-10
    && point.y <= Math.max(a.y, b.y) + 1e-10
}

export function pointInPolygon(point: Vec2, polygon: readonly Vec2[]): boolean {
  if (polygon.length < 3)
    return false
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]!
    const b = polygon[j]!
    if (pointOnSegment(point, a, b))
      return true
    const crosses = (a.y > point.y) !== (b.y > point.y)
    if (crosses) {
      const x = (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x
      if (point.x < x)
        inside = !inside
    }
  }
  return inside
}

/**
 * Маска растеризации контура. Пиксель выбирается по его центру.
 * Возвращает прямоугольник и булев массив (0/1) для него.
 */
export function rasterizeSelection(
  polygon: readonly Vec2[],
  width: number,
  height: number,
): { bounds: DrawingBounds, mask: Uint8Array } | null {
  if (polygon.length < 3)
    return null
  const xs = polygon.map(point => point.x * width)
  const ys = polygon.map(point => point.y * height)
  const minX = Math.max(0, Math.floor(Math.min(...xs)))
  const maxX = Math.min(width, Math.ceil(Math.max(...xs)))
  const minY = Math.max(0, Math.floor(Math.min(...ys)))
  const maxY = Math.min(height, Math.ceil(Math.max(...ys)))
  if (maxX <= minX || maxY <= minY)
    return null

  const bw = maxX - minX
  const bh = maxY - minY
  const mask = new Uint8Array(bw * bh)
  const pxPolygon = polygon.map(point => ({ x: point.x * width, y: point.y * height }))
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      if (pointInPolygon({ x: minX + x + 0.5, y: minY + y + 0.5 }, pxPolygon))
        mask[y * bw + x] = 1
    }
  }
  return {
    bounds: {
      x: minX,
      y: minY,
      width: bw,
      height: bh,
    },
    mask,
  }
}
