import type { PixelRect } from '@/features/drawing/model/lassoRaster'
import type { Vec2 } from '@/types/basic'
import { DRAWING_SURFACE_HEIGHT, DRAWING_SURFACE_WIDTH } from '@/features/drawing/model/drawing'
import { rasterizeSelection } from '@/features/drawing/model/lasso'

export interface FillRasterResult {
  pixels: Uint8Array
  rect: PixelRect | null
}

function parseHex(hex: string): [number, number, number] {
  const value = /^#([0-9a-f]{6})$/i.exec(hex)?.[1] ?? '000000'
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ]
}

function similar(base: Uint8Array, offset: number, target: [number, number, number, number], tolerance: number): boolean {
  return Math.max(
    Math.abs(base[offset]! - target[0]),
    Math.abs(base[offset + 1]! - target[1]),
    Math.abs(base[offset + 2]! - target[2]),
    Math.abs(base[offset + 3]! - target[3]),
  ) <= tolerance
}

/**
 * Детерминированная flood fill заливка RGBA8-снимка активного слоя.
 * Контур выделения работает как дополнительная маска непроходимых пикселей.
 */
export function renderFill(
  base: Uint8Array,
  options: { x: number, y: number, color: string, opacity: number, tolerance: number, clip?: readonly Vec2[] },
): FillRasterResult {
  const width = DRAWING_SURFACE_WIDTH
  const height = DRAWING_SURFACE_HEIGHT
  const pixels = new Uint8Array(base)
  const sx = Math.min(width - 1, Math.max(0, Math.floor(options.x * width)))
  const sy = Math.min(height - 1, Math.max(0, Math.floor(options.y * height)))

  let clip: ReturnType<typeof rasterizeSelection> = null
  if (options.clip) {
    clip = rasterizeSelection(options.clip, width, height)
    if (!clip)
      return { pixels, rect: null }
    const cx = sx - clip.bounds.x
    const cy = sy - clip.bounds.y
    if (cx < 0 || cy < 0 || cx >= clip.bounds.width || cy >= clip.bounds.height
      || !clip.mask[cy * clip.bounds.width + cx]) {
      return { pixels, rect: null }
    }
  }

  const seedIndex = sy * width + sx
  const seedOffset = seedIndex * 4
  const target: [number, number, number, number] = [
    base[seedOffset]!,
    base[seedOffset + 1]!,
    base[seedOffset + 2]!,
    base[seedOffset + 3]!,
  ]
  const [fr, fg, fb] = parseHex(options.color)
  const fillAlpha = Math.min(1, Math.max(0, options.opacity))
  const tolerance = Math.min(1, Math.max(0, options.tolerance)) * 255
  if (fillAlpha <= 0)
    return { pixels, rect: null }

  const insideClip = (index: number): boolean => {
    if (!clip)
      return true
    const x = index % width
    const y = Math.floor(index / width)
    const cx = x - clip.bounds.x
    const cy = y - clip.bounds.y
    return cx >= 0 && cy >= 0 && cx < clip.bounds.width && cy < clip.bounds.height
      && clip.mask[cy * clip.bounds.width + cx] !== 0
  }

  const visited = new Uint8Array(width * height)
  const stack: number[] = [seedIndex]
  visited[seedIndex] = 1
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1

  while (stack.length > 0) {
    const index = stack.pop()!
    const offset = index * 4
    if (!similar(base, offset, target, tolerance) || !insideClip(index))
      continue

    const da = pixels[offset + 3]! / 255
    const sa = fillAlpha
    if (sa >= 1 || da === 0) {
      pixels[offset] = fr
      pixels[offset + 1] = fg
      pixels[offset + 2] = fb
      pixels[offset + 3] = Math.round(sa * 255)
    }
    else {
      const outA = sa + da * (1 - sa)
      pixels[offset] = Math.round((fr * sa + pixels[offset]! * da * (1 - sa)) / outA)
      pixels[offset + 1] = Math.round((fg * sa + pixels[offset + 1]! * da * (1 - sa)) / outA)
      pixels[offset + 2] = Math.round((fb * sa + pixels[offset + 2]! * da * (1 - sa)) / outA)
      pixels[offset + 3] = Math.round(outA * 255)
    }

    const x = index % width
    const y = Math.floor(index / width)
    if (x < minX)
      minX = x
    if (x > maxX)
      maxX = x
    if (y < minY)
      minY = y
    if (y > maxY)
      maxY = y

    const tryPush = (neighbor: number): void => {
      if (visited[neighbor])
        return
      visited[neighbor] = 1
      if (!insideClip(neighbor))
        return
      if (similar(base, neighbor * 4, target, tolerance))
        stack.push(neighbor)
    }
    if (x > 0)
      tryPush(index - 1)
    if (x < width - 1)
      tryPush(index + 1)
    if (y > 0)
      tryPush(index - width)
    if (y < height - 1)
      tryPush(index + width)
  }

  if (maxX < 0)
    return { pixels, rect: null }
  return {
    pixels,
    rect: {
      x: minX,
      y: minY,
      width: maxX - minX + 1,
      height: maxY - minY + 1,
    },
  }
}
