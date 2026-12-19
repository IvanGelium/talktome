import type { Vec2 } from '@/types/basic'
import { DRAWING_SURFACE_HEIGHT, DRAWING_SURFACE_WIDTH } from '@/features/drawing/model/drawing'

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

export interface LassoTransform {
  dx: number
  dy: number
  rotation: number
  scale: number
}

export const IDENTITY_LASSO_TRANSFORM: LassoTransform = { dx: 0, dy: 0, rotation: 0, scale: 1 }

export const LASSO_ASPECT = DRAWING_SURFACE_WIDTH / DRAWING_SURFACE_HEIGHT

export interface LassoPolygonBounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export function getLassoBounds(points: readonly Vec2[]): LassoPolygonBounds {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const point of points) {
    if (point.x < minX)
      minX = point.x
    if (point.x > maxX)
      maxX = point.x
    if (point.y < minY)
      minY = point.y
    if (point.y > maxY)
      maxY = point.y
  }
  return { minX, minY, maxX, maxY }
}

export function getLassoCenter(points: readonly Vec2[]): Vec2 {
  const bounds = getLassoBounds(points)
  return { x: (bounds.minX + bounds.maxX) / 2, y: (bounds.minY + bounds.maxY) / 2 }
}

export function normalizeLassoRotation(angle: number): number {
  const tau = Math.PI * 2
  return ((angle + Math.PI) % tau + tau) % tau - Math.PI
}

export function isIdentityLassoTransform(transform: LassoTransform): boolean {
  return Math.abs(transform.dx) < 1e-8
    && Math.abs(transform.dy) < 1e-8
    && Math.abs(transform.rotation) < 1e-8
    && Math.abs(transform.scale - 1) < 1e-8
}

export function transformLassoPoint(
  point: Vec2,
  center: Vec2,
  transform: LassoTransform,
  aspect = LASSO_ASPECT,
): Vec2 {
  const cos = Math.cos(transform.rotation)
  const sin = Math.sin(transform.rotation)
  const localX = (point.x - center.x) * aspect
  const localY = point.y - center.y
  const x = center.x * aspect + transform.dx * aspect
    + (localX * cos - localY * sin) * transform.scale
  const y = center.y + transform.dy
    + (localX * sin + localY * cos) * transform.scale
  return { x: x / aspect, y }
}

export function inverseTransformLassoPoint(
  point: Vec2,
  center: Vec2,
  transform: LassoTransform,
  aspect = LASSO_ASPECT,
): Vec2 {
  const cos = Math.cos(transform.rotation)
  const sin = Math.sin(transform.rotation)
  const x = point.x * aspect - (center.x * aspect + transform.dx * aspect)
  const y = point.y - (center.y + transform.dy)
  return {
    x: center.x + (x * cos + y * sin) / transform.scale / aspect,
    y: center.y + (-x * sin + y * cos) / transform.scale,
  }
}

export function getTransformedLassoPoints(
  points: readonly Vec2[],
  transform: LassoTransform,
  aspect = LASSO_ASPECT,
): Vec2[] {
  const center = getLassoCenter(points)
  return points.map(point => transformLassoPoint(point, center, transform, aspect))
}

export function getLassoFramePoints(
  points: readonly Vec2[],
  transform: LassoTransform,
  aspect = LASSO_ASPECT,
): [Vec2, Vec2, Vec2, Vec2] {
  const bounds = getLassoBounds(points)
  const center = getLassoCenter(points)
  const corners: Vec2[] = [
    { x: bounds.minX, y: bounds.minY },
    { x: bounds.maxX, y: bounds.minY },
    { x: bounds.maxX, y: bounds.maxY },
    { x: bounds.minX, y: bounds.maxY },
  ]
  return corners.map(point => transformLassoPoint(point, center, transform, aspect)) as [Vec2, Vec2, Vec2, Vec2]
}
