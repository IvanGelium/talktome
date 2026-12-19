import type { Vec2 } from '@/types/basic'

export const FRAME_TEXT_SIZE: Vec2 = { x: 8, y: 11 }
export const FRAME_IMAGE_MAX_SIDE = 10
export const FRAME_MIN_SIZE = 1
export const FRAME_MAX_SIZE = 200
export const FRAME_DEFAULT_COLOR = '#f2ead8'
export const FRAME_TEXT_MAX_LENGTH = 20000
const FRAME_TEXT_MAX_HEIGHT_UNITS = 120

const FRAME_TEXT_PX_PER_UNIT = 64
const FRAME_TEXT_FONT_FAMILY = 'system-ui, -apple-system, "Segoe UI", sans-serif'
const FRAME_TEXT_BASE_FONT_SIZE = 32
const FRAME_TEXT_MIN_FONT_SIZE = 12

export function isFrameSize(value: Vec2): boolean {
  return Number.isInteger(value.x) && Number.isInteger(value.y)
    && value.x >= FRAME_MIN_SIZE && value.y >= FRAME_MIN_SIZE
    && value.x <= FRAME_MAX_SIZE && value.y <= FRAME_MAX_SIZE
}

/** Подгоняет целочисленный размер фрейма под aspect ratio изображения. */
export function fitFrameToImage(imageWidth: number, imageHeight: number): Vec2 {
  const width = Math.max(1, imageWidth || 1)
  const height = Math.max(1, imageHeight || 1)
  if (width >= height) {
    return {
      x: FRAME_IMAGE_MAX_SIDE,
      y: Math.max(FRAME_MIN_SIZE, Math.min(FRAME_IMAGE_MAX_SIDE, Math.round(FRAME_IMAGE_MAX_SIDE * height / width))),
    }
  }
  return {
    x: Math.max(FRAME_MIN_SIZE, Math.min(FRAME_IMAGE_MAX_SIDE, Math.round(FRAME_IMAGE_MAX_SIDE * width / height))),
    y: FRAME_IMAGE_MAX_SIDE,
  }
}

export function wrapFrameTextLines(
  text: string,
  measure: (value: string) => number,
  maxWidth: number,
): string[] {
  const lines: string[] = []
  const normalized = text.replace(/\r\n?/g, '\n')
  for (const paragraph of normalized.split('\n')) {
    if (paragraph.length === 0) {
      lines.push('')
      continue
    }
    const words = paragraph.split(/\s+/).filter(Boolean)
    if (words.length === 0) {
      lines.push('')
      continue
    }
    let line = ''
    for (const word of words) {
      const candidate = line
        ? `${line} ${word}`
        : word
      if (measure(candidate) <= maxWidth) {
        line = candidate
        continue
      }
      if (line) {
        lines.push(line)
        line = ''
      }
      if (measure(word) <= maxWidth) {
        line = word
        continue
      }
      for (const char of Array.from(word)) {
        if (!line || measure(line + char) <= maxWidth) {
          line += char
        }
        else {
          lines.push(line)
          line = char
        }
      }
    }
    if (line)
      lines.push(line)
  }
  return lines.length > 0
    ? lines
    : ['']
}

export interface FrameTextRenderResult {
  canvas: HTMLCanvasElement
  size: Vec2
}

/**
 * Растеризует текст один раз: белая маска на прозрачном фоне.
 * Цвет текста выбирается при отрисовке по контрасту с цветом фрейма.
 */
export function renderFrameTextCanvas(text: string): FrameTextRenderResult {
  const width = FRAME_TEXT_SIZE.x * FRAME_TEXT_PX_PER_UNIT
  const measureCanvas = document.createElement('canvas')
  const measureCtx = measureCanvas.getContext('2d')
  if (!measureCtx)
    throw new Error('Canvas2D недоступен')

  let fontSize = FRAME_TEXT_BASE_FONT_SIZE
  let lines: string[] = []
  let lineHeight = 42
  let padding = 32
  let heightUnits = FRAME_TEXT_SIZE.y
  let fitted = false
  for (let attempt = 0; attempt < 16; attempt++) {
    measureCtx.font = `500 ${fontSize}px ${FRAME_TEXT_FONT_FAMILY}`
    const maxWidth = width - padding * 2
    lines = wrapFrameTextLines(text, value => measureCtx.measureText(value).width, maxWidth)
    const requiredHeight = padding * 2 + lines.length * lineHeight
    heightUnits = Math.max(FRAME_TEXT_SIZE.y, Math.ceil(requiredHeight / FRAME_TEXT_PX_PER_UNIT))
    if (heightUnits <= FRAME_TEXT_MAX_HEIGHT_UNITS) {
      fitted = true
      break
    }
    if (fontSize <= FRAME_TEXT_MIN_FONT_SIZE)
      break
    fontSize = Math.max(FRAME_TEXT_MIN_FONT_SIZE, Math.floor(fontSize * 0.85))
    lineHeight = Math.round(fontSize * 1.3)
    padding = Math.max(16, Math.round(fontSize))
  }
  if (!fitted)
    throw new Error('Текст слишком длинный для одного фрейма')

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = heightUnits * FRAME_TEXT_PX_PER_UNIT
  const ctx = canvas.getContext('2d')
  if (!ctx)
    throw new Error('Canvas2D недоступен')
  ctx.font = `500 ${fontSize}px ${FRAME_TEXT_FONT_FAMILY}`
  ctx.fillStyle = '#ffffff'
  ctx.textBaseline = 'top'
  lines.forEach((line, index) => {
    ctx.fillText(line, padding, padding + index * lineHeight)
  })
  return {
    canvas,
    size: { x: FRAME_TEXT_SIZE.x, y: heightUnits },
  }
}

function parseHexColor(hex: string): [number, number, number] {
  const match = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!match)
    return [128, 128, 128]
  return [
    Number.parseInt(match[1]!.slice(0, 2), 16),
    Number.parseInt(match[1]!.slice(2, 4), 16),
    Number.parseInt(match[1]!.slice(4, 6), 16),
  ]
}

export function frameTextTint(background: string): [number, number, number, number] {
  const [r, g, b] = parseHexColor(background)
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  return luminance > 0.55
    ? [0.12, 0.12, 0.12, 1]
    : [0.98, 0.98, 0.96, 1]
}
