import type { LassoTransform } from '@/features/drawing/model/lasso'
import type { Vec2 } from '@/types/basic'
import { DRAWING_SURFACE_HEIGHT, DRAWING_SURFACE_WIDTH } from '@/features/drawing/model/drawing'
import {
  getLassoCenter,
  getTransformedLassoPoints,
  inverseTransformLassoPoint,
  rasterizeSelection,
} from '@/features/drawing/model/lasso'

export interface PixelRect {
  x: number
  y: number
  width: number
  height: number
}

export interface LassoRasterResult {
  pixels: Uint8Array
  /** Область, которую нужно перезаписать после трансформации. */
  rect: PixelRect | null
}

function unionRect(a: PixelRect, b: PixelRect): PixelRect {
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  return {
    x,
    y,
    width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y,
  }
}

export function unionPixelRects(a: PixelRect | null, b: PixelRect | null): PixelRect | null {
  if (!a)
    return b
  if (!b)
    return a
  return unionRect(a, b)
}

export function extractRgbaRegion(pixels: Uint8Array, rect: PixelRect): Uint8Array {
  const result = new Uint8Array(rect.width * rect.height * 4)
  for (let y = 0; y < rect.height; y++) {
    const srcStart = ((rect.y + y) * DRAWING_SURFACE_WIDTH + rect.x) * 4
    result.set(
      pixels.subarray(srcStart, srcStart + rect.width * 4),
      y * rect.width * 4,
    )
  }
  return result
}

function pixelBounds(points: readonly Vec2[]): PixelRect | null {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const point of points) {
    const x = point.x * DRAWING_SURFACE_WIDTH
    const y = point.y * DRAWING_SURFACE_HEIGHT
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
  }
  const x = Math.max(0, Math.floor(minX))
  const y = Math.max(0, Math.floor(minY))
  const right = Math.min(DRAWING_SURFACE_WIDTH, Math.ceil(maxX))
  const bottom = Math.min(DRAWING_SURFACE_HEIGHT, Math.ceil(maxY))
  if (right <= x || bottom <= y)
    return null
  return {
    x,
    y,
    width: right - x,
    height: bottom - y,
  }
}

export function getLassoTransformRect(points: readonly Vec2[], transform: LassoTransform): PixelRect | null {
  const source = rasterizeSelection(points, DRAWING_SURFACE_WIDTH, DRAWING_SURFACE_HEIGHT)
  if (!source)
    return null
  const transformed = getTransformedLassoPoints(points, transform)
  const destination = pixelBounds(transformed)
  if (!destination)
    return source.bounds
  return unionRect(source.bounds, destination)
}

function compositeStraightPixel(dest: Uint8Array, di: number, r: number, g: number, b: number, a: number): void {
  if (a <= 0)
    return
  const da = dest[di + 3]!
  if (a >= 1 || da === 0) {
    dest[di] = Math.round(r)
    dest[di + 1] = Math.round(g)
    dest[di + 2] = Math.round(b)
    dest[di + 3] = Math.round(a * 255)
    return
  }
  const srcA = a
  const dstA = da / 255
  const outA = srcA + dstA * (1 - srcA)
  dest[di] = Math.round((r * srcA + dest[di]! * dstA * (1 - srcA)) / outA)
  dest[di + 1] = Math.round((g * srcA + dest[di + 1]! * dstA * (1 - srcA)) / outA)
  dest[di + 2] = Math.round((b * srcA + dest[di + 2]! * dstA * (1 - srcA)) / outA)
  dest[di + 3] = Math.round(outA * 255)
}

/**
 * Детерминированный "cut & transform": очищает исходный контур и рисует
 * билинейно интерполированные пиксели из исходного снимка в новое место.
 * Результат — полный RGBA8-буфер, а rect — минимальная изменившаяся область.
 */
export function renderLassoTransform(
  base: Uint8Array,
  points: readonly Vec2[],
  transform: LassoTransform,
): LassoRasterResult {
  const raster = rasterizeSelection(points, DRAWING_SURFACE_WIDTH, DRAWING_SURFACE_HEIGHT)
  if (!raster)
    return { pixels: base, rect: null }

  const result = new Uint8Array(base)
  const sx = raster.bounds.x
  const sy = raster.bounds.y
  const sw = raster.bounds.width
  const sh = raster.bounds.height
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (!raster.mask[y * sw + x])
        continue
      const i = ((sy + y) * DRAWING_SURFACE_WIDTH + sx + x) * 4
      result[i] = 0
      result[i + 1] = 0
      result[i + 2] = 0
      result[i + 3] = 0
    }
  }

  const transformed = getTransformedLassoPoints(points, transform)
  const destination = pixelBounds(transformed)
  if (!destination)
    return { pixels: result, rect: raster.bounds }

  const center = getLassoCenter(points)
  for (let dy = 0; dy < destination.height; dy++) {
    for (let dx = 0; dx < destination.width; dx++) {
      const px = destination.x + dx
      const py = destination.y + dy
      const inverse = inverseTransformLassoPoint(
        { x: (px + 0.5) / DRAWING_SURFACE_WIDTH, y: (py + 0.5) / DRAWING_SURFACE_HEIGHT },
        center,
        transform,
      )
      const srcX = inverse.x * DRAWING_SURFACE_WIDTH - 0.5
      const srcY = inverse.y * DRAWING_SURFACE_HEIGHT - 0.5
      const x0 = Math.floor(srcX)
      const y0 = Math.floor(srcY)
      const wx = srcX - x0
      const wy = srcY - y0
      let alphaSum = 0
      let redSum = 0
      let greenSum = 0
      let blueSum = 0
      for (let oy = 0; oy <= 1; oy++) {
        for (let ox = 0; ox <= 1; ox++) {
          const weight = (ox === 0
            ? 1 - wx
            : wx) * (oy === 0
            ? 1 - wy
            : wy)
          if (weight <= 0)
            continue
          const sampleX = x0 + ox
          const sampleY = y0 + oy
          const mx = sampleX - sx
          const my = sampleY - sy
          if (mx < 0 || my < 0 || mx >= sw || my >= sh || !raster.mask[my * sw + mx])
            continue
          const si = (sampleY * DRAWING_SURFACE_WIDTH + sampleX) * 4
          const a = base[si + 3]! / 255 * weight
          alphaSum += a
          redSum += base[si]! * a
          greenSum += base[si + 1]! * a
          blueSum += base[si + 2]! * a
        }
      }
      if (alphaSum <= 0)
        continue
      const di = (py * DRAWING_SURFACE_WIDTH + px) * 4
      compositeStraightPixel(result, di, redSum / alphaSum, greenSum / alphaSum, blueSum / alphaSum, alphaSum)
    }
  }

  const destinationRect = pixelBounds(transformed)!
  return {
    pixels: result,
    rect: unionRect(raster.bounds, destinationRect),
  }
}
