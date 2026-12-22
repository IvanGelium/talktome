import type { TabletopFrame, TabletopFrameSide, TabletopFrameTextStyle } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { t } from '@/i18n'

export const FRAME_TEXT_SIZE: Vec2 = { x: 8, y: 11 }
export const FRAME_IMAGE_MAX_SIDE = 10
export const FRAME_MIN_SIZE = 1
export const FRAME_MAX_SIZE = 200
export const FRAME_DEFAULT_COLOR = '#f2ead8'
export const FRAME_TEXT_MAX_LENGTH = 1000

const FRAME_TEXT_PX_PER_UNIT = 64
const FRAME_TEXT_MAX_CANVAS_SIDE = 2048
const FRAME_TEXT_MIN_FONT_SIZE = 4
const FRAME_TEXT_MAX_FONT_SIZE = 96

export const FRAME_FONT_FAMILIES = [
  { id: 'sans', family: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
  { id: 'serif', family: 'Georgia, "Times New Roman", serif' },
  { id: 'mono', family: 'ui-monospace, "SFMono-Regular", Consolas, monospace' },
  { id: 'hand', family: '"Marker Felt", "Bradley Hand", "Comic Sans MS", cursive' },
] as const

export const DEFAULT_FRAME_TEXT_STYLE: TabletopFrameTextStyle = {
  fontFamily: FRAME_FONT_FAMILIES[0].family,
  fontSize: 20,
  color: '#2b2418',
  align: 'left',
}

/**
 * Размер canvas, в который запекается текст для фрейма данного размера:
 * тот же aspect ratio, что и у фрейма, с ограничением по максимальной стороне,
 * чтобы огромные фреймы (до 200×200) не создавали гигантский canvas.
 */
export function getFrameTextCanvasSize(size: Vec2): Vec2 {
  const baseWidth = Math.max(1, size.x) * FRAME_TEXT_PX_PER_UNIT
  const baseHeight = Math.max(1, size.y) * FRAME_TEXT_PX_PER_UNIT
  const scale = Math.min(1, FRAME_TEXT_MAX_CANVAS_SIDE / Math.max(baseWidth, baseHeight))
  return {
    x: Math.max(1, Math.round(baseWidth * scale)),
    y: Math.max(1, Math.round(baseHeight * scale)),
  }
}

export function normalizeFrameTextStyle(
  style: Partial<TabletopFrameTextStyle> | null | undefined,
): TabletopFrameTextStyle {
  const fontSize = Number(style?.fontSize)
  const family = style?.fontFamily
  return {
    fontFamily: typeof family === 'string' && family.trim().length > 0 && family.length <= 200
      ? family
      : DEFAULT_FRAME_TEXT_STYLE.fontFamily,
    fontSize: Number.isFinite(fontSize)
      ? Math.max(FRAME_TEXT_MIN_FONT_SIZE, Math.min(FRAME_TEXT_MAX_FONT_SIZE, Math.round(fontSize)))
      : DEFAULT_FRAME_TEXT_STYLE.fontSize,
    color: typeof style?.color === 'string' && /^#[0-9a-f]{6}$/i.test(style.color)
      ? style.color
      : DEFAULT_FRAME_TEXT_STYLE.color,
    align: style?.align === 'center' || style?.align === 'right'
      ? style.align
      : 'left',
  }
}

export function createEmptyFrameSide(): TabletopFrameSide {
  return {
    contentType: 'empty',
    text: '',
    textStyle: { ...DEFAULT_FRAME_TEXT_STYLE },
  }
}

export function normalizeFrameSide(side: Partial<TabletopFrameSide> | null | undefined): TabletopFrameSide {
  const contentType = side?.contentType === 'text' || side?.contentType === 'image'
    ? side.contentType
    : 'empty'
  const bakedSize = side?.textAssetSize
  const textAssetSize = bakedSize
    && Number.isFinite(bakedSize.x) && Number.isFinite(bakedSize.y)
    && bakedSize.x > 0 && bakedSize.y > 0
    ? { x: bakedSize.x, y: bakedSize.y }
    : undefined
  return {
    contentType,
    text: typeof side?.text === 'string'
      ? side.text
      : '',
    imageAssetKey: typeof side?.imageAssetKey === 'string'
      ? side.imageAssetKey
      : undefined,
    textStyle: normalizeFrameTextStyle(side?.textStyle),
    ...(textAssetSize
      ? { textAssetSize }
      : {}),
  }
}

/** Мигрирует старые односторонние фреймы в формат с front/back. */
export function normalizeFrame(frame: TabletopFrame): TabletopFrame {
  const raw = frame as TabletopFrame & {
    contentType?: string
    text?: string
    imageAssetKey?: string
    textStyle?: Partial<TabletopFrameTextStyle>
  }
  const front = normalizeFrameSide(raw.front ?? {
    contentType: raw.contentType as TabletopFrameSide['contentType'],
    text: raw.text,
    imageAssetKey: raw.imageAssetKey,
    textStyle: raw.textStyle,
  })
  const back = normalizeFrameSide(raw.back)
  const next: TabletopFrame = {
    ...frame,
    front,
    back: raw.back
      ? back
      : createEmptyFrameSide(),
    isFlipped: raw.isFlipped === true,
    playersCanControl: raw.playersCanControl === true,
    playersCanEdit: raw.playersCanEdit === true,
  }
  const mutable = next as TabletopFrame & Record<string, unknown>
  delete mutable.contentType
  delete mutable.text
  delete mutable.imageAssetKey
  delete mutable.textStyle
  return next
}

export function getFrameSide(frame: TabletopFrame, flipped = frame.isFlipped): TabletopFrameSide {
  return flipped ? frame.back : frame.front
}

export function isValidFrameTextStyle(style: unknown): boolean {
  if (!style || typeof style !== 'object')
    return false
  const value = style as Partial<TabletopFrameTextStyle>
  return typeof value.fontFamily === 'string'
    && value.fontFamily.trim().length > 0
    && value.fontFamily.length <= 200
    && typeof value.fontSize === 'number'
    && Number.isFinite(value.fontSize)
    && value.fontSize >= FRAME_TEXT_MIN_FONT_SIZE
    && value.fontSize <= FRAME_TEXT_MAX_FONT_SIZE
    && typeof value.color === 'string'
    && /^#[0-9a-f]{6}$/i.test(value.color)
    && (value.align === 'left' || value.align === 'center' || value.align === 'right')
}

export function isValidFrameSide(side: unknown): boolean {
  if (!side || typeof side !== 'object')
    return false
  const value = side as Partial<TabletopFrameSide>
  return (value.contentType === 'empty' || value.contentType === 'text' || value.contentType === 'image')
    && typeof value.text === 'string'
    && value.text.length <= FRAME_TEXT_MAX_LENGTH
    && (value.imageAssetKey === undefined || (typeof value.imageAssetKey === 'string' && value.imageAssetKey.length <= 200))
    && isValidFrameTextStyle(value.textStyle)
}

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
export function renderFrameTextCanvas(
  text: string,
  style: TabletopFrameTextStyle = DEFAULT_FRAME_TEXT_STYLE,
  size: Vec2 = FRAME_TEXT_SIZE,
): FrameTextRenderResult {
  const canvasSize = getFrameTextCanvasSize(size)
  const width = canvasSize.x
  const height = canvasSize.y
  // Стиль (fontSize) задан в пикселях при 64 px/юнит. При уменьшении canvas
  // (большой фрейм) масштабируем и шрифт, чтобы сохранить мировой размер текста.
  const pixelScale = width / (Math.max(1, size.x) * FRAME_TEXT_PX_PER_UNIT)
  const minFontSize = Math.max(1, Math.round(FRAME_TEXT_MIN_FONT_SIZE * pixelScale))
  const measureCanvas = document.createElement('canvas')
  const measureCtx = measureCanvas.getContext('2d')
  if (!measureCtx)
    throw new Error(t('tabletop.canvas2d_is_not_available'))

  const textStyle = normalizeFrameTextStyle(style)
  let fontSize = Math.max(minFontSize, Math.round(textStyle.fontSize * pixelScale))
  let lines: string[] = []
  let lineHeight = 25
  let padding = 22
  let fitted = false
  for (let attempt = 0; attempt < 120; attempt++) {
    measureCtx.font = `500 ${fontSize}px ${textStyle.fontFamily}`
    lineHeight = Math.max(1, Math.ceil(fontSize * 1.3))
    padding = Math.max(4, Math.round(fontSize * 1.1))
    const maxWidth = width - padding * 2
    lines = wrapFrameTextLines(text, value => measureCtx.measureText(value).width, maxWidth)
    const requiredHeight = padding * 2 + lines.length * lineHeight
    if (requiredHeight <= height) {
      fitted = true
      break
    }
    if (fontSize <= minFontSize)
      break
    fontSize = Math.max(minFontSize, Math.floor(fontSize * 0.9))
  }
  if (!fitted)
    throw new Error(t('tabletop.the_text_is_too_long_for_one_frame'))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx)
    throw new Error(t('tabletop.canvas2d_is_not_available'))
  ctx.font = `500 ${fontSize}px ${textStyle.fontFamily}`
  ctx.fillStyle = '#ffffff'
  ctx.textBaseline = 'top'
  ctx.textAlign = textStyle.align
  const textX = textStyle.align === 'center'
    ? width / 2
    : textStyle.align === 'right'
      ? width - padding
      : padding
  lines.forEach((line, index) => {
    ctx.fillText(line, textX, padding + index * lineHeight)
  })
  return {
    canvas,
    size: { ...size },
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
