import type {
  AnchorBoxConfig,
  AnchorSlot,
  ChipLayerStyle,
  ChipSideConfig,
} from '@/features/tabletop/types/chipEditor'
import type { Vec2 } from '@/types/basic'
import { t } from '@/i18n'
import { getShapeDef } from './shapesRegistry'

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// Вычисление координат слота на якорной рамке в пространстве viewBox (0..W, 0..H)
export function getAnchorSlotPosition(
  slot: AnchorSlot,
  box: AnchorBoxConfig,
  centerX: number,
  centerY: number,
): Vec2 {
  if (slot === 'center') {
    return { x: centerX, y: centerY }
  }

  const rx = box.w * 0.5
  const ry = box.lock
    ? rx
    : box.h * 0.5

  const slotAngles: Record<Exclude<AnchorSlot, 'center'>, number> = {
    'right': 0,
    'bottom-right': Math.PI * 0.25,
    'bottom': Math.PI * 0.5,
    'bottom-left': Math.PI * 0.75,
    'left': Math.PI,
    'top-left': -Math.PI * 0.75,
    'top': -Math.PI * 0.5,
    'top-right': -Math.PI * 0.25,
  }

  const slotQuadMultipliers: Record<Exclude<AnchorSlot, 'center'>, Vec2> = {
    'top-left': { x: -1, y: -1 },
    'top': { x: 0, y: -1 },
    'top-right': { x: 1, y: -1 },
    'right': { x: 1, y: 0 },
    'bottom-right': { x: 1, y: 1 },
    'bottom': { x: 0, y: 1 },
    'bottom-left': { x: -1, y: 1 },
    'left': { x: -1, y: 0 },
  }

  let localX = 0
  let localY = 0

  if (box.type === 'circle') {
    const angle = slotAngles[slot]
    localX = Math.cos(angle) * rx
    localY = Math.sin(angle) * ry
  }
  else {
    const mult = slotQuadMultipliers[slot]
    localX = mult.x * rx
    localY = mult.y * ry
  }

  // Поворачиваем точку на угол box.rot вокруг центра
  const rad = (box.rot * Math.PI) / 180
  const c = Math.cos(rad)
  const s = Math.sin(rad)

  return {
    x: centerX + (localX * c - localY * s),
    y: centerY + (localX * s + localY * c),
  }
}

function buildPatternDef(id: string, style: ChipLayerStyle): string {
  const c1 = style.primaryColor
  const c2 = style.secondaryColor

  switch (style.pattern) {
    case 'striped':
      return `<pattern id="${id}" width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" fill="${c1}" />
        <rect width="8" height="16" fill="${c2}" />
      </pattern>`
    case 'diagonal':
      return `<pattern id="${id}" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="16" height="16" fill="${c1}" />
        <rect width="8" height="16" fill="${c2}" />
      </pattern>`
    case 'checkered':
      return `<pattern id="${id}" width="20" height="20" patternUnits="userSpaceOnUse">
        <rect width="20" height="20" fill="${c1}" />
        <rect x="0" y="0" width="10" height="10" fill="${c2}" />
        <rect x="10" y="10" width="10" height="10" fill="${c2}" />
      </pattern>`
    case 'dots':
      return `<pattern id="${id}" width="18" height="18" patternUnits="userSpaceOnUse">
        <rect width="18" height="18" fill="${c1}" />
        <circle cx="9" cy="9" r="3.5" fill="${c2}" />
      </pattern>`
    default:
      return ''
  }
}

function resolveFillAttribute(style: ChipLayerStyle, patternId: string, defs: string[]): string {
  if (style.fillType === 'pattern' && style.pattern !== 'solid') {
    defs.push(buildPatternDef(patternId, style))
    return `url(#${patternId})`
  }
  return style.primaryColor
}

/**
 * Генерирует итоговый SVG для одной стороны фишки или карты
 */
export function buildChipSideSvg(
  side: ChipSideConfig,
  aspectW = 1,
  aspectH = 1,
  showAnchorGuide = false,
): string {
  // Базовый размер холста пропорционален aspectW : aspectH (минимум 200 по меньшей стороне)
  const minAspect = Math.max(1, Math.min(aspectW, aspectH))
  const vw = Math.round((aspectW / minAspect) * 200)
  const vh = Math.round((aspectH / minAspect) * 200)
  const cx = vw * 0.5
  const cy = vh * 0.5

  const defs: string[] = []
  const baseShape = getShapeDef(side.base.shapeId)
  const baseFill = resolveFillAttribute(side.base, 'pat_base', defs)

  // Растягиваем базовую форму 200x200 на актуальный viewBox (vw x vh)
  const scaleX = vw / 200
  const scaleY = vh / 200

  let layersSvg = ''

  // 1. Внешняя двойная обводка (если включена)
  if (side.doubleStroke.enabled && side.doubleStroke.width > 0) {
    const outerStrokeW = side.base.strokeWidth + side.doubleStroke.width * 2
    layersSvg += `<g transform="scale(${scaleX}, ${scaleY})" fill="none" stroke="${side.doubleStroke.color}" stroke-width="${outerStrokeW}" stroke-linejoin="round">
      ${baseShape.innerSvg}
    </g>`
  }

  // 2. Основная форма базы
  layersSvg += `<g transform="scale(${scaleX}, ${scaleY})" fill="${baseFill}" stroke="${side.base.strokeColor}" stroke-width="${side.base.strokeWidth}" stroke-linejoin="round">
    ${baseShape.innerSvg}
  </g>`

  // 3. Визуальная направляющая якорной рамки (только для превью в редакторе)
  if (showAnchorGuide) {
    const rx = side.anchorBox.w * 0.5
    const ry = side.anchorBox.lock
      ? rx
      : side.anchorBox.h * 0.5
    if (side.anchorBox.type === 'circle') {
      layersSvg += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${side.anchorBox.rot} ${cx} ${cy})" fill="none" stroke="#3b6ea5" stroke-width="1.5" stroke-dasharray="5 4" opacity="0.7" />`
    }
    else {
      layersSvg += `<rect x="${cx - rx}" y="${cy - ry}" width="${rx * 2}" height="${ry * 2}" transform="rotate(${side.anchorBox.rot} ${cx} ${cy})" fill="none" stroke="#3b6ea5" stroke-width="1.5" stroke-dasharray="5 4" opacity="0.7" />`
    }
  }

  // 4. Штампы на якорной рамке
  side.stamps.forEach((stamp, idx) => {
    const pos = getAnchorSlotPosition(stamp.slot, side.anchorBox, cx, cy)
    const stampFill = resolveFillAttribute(stamp, `pat_stamp_${idx}`, defs)

    layersSvg += `<g transform="translate(${pos.x}, ${pos.y}) rotate(${stamp.rotation}) scale(${stamp.scale})">`

    if (stamp.shapeId && stamp.shapeId !== 'none') {
      const stampShape = getShapeDef(stamp.shapeId)
      layersSvg += `<g transform="translate(-100, -100)" fill="${stampFill}" stroke="${stamp.strokeColor}" stroke-width="${stamp.strokeWidth}" stroke-linejoin="round">
        ${stampShape.innerSvg}
      </g>`
    }

    if (stamp.text) {
      const fSize = stamp.fontSize ?? 36
      const tColor = stamp.textColor ?? stamp.primaryColor
      layersSvg += `<text x="0" y="0" fill="${tColor}" font-family="sans-serif" font-weight="700" font-size="${fSize}" text-anchor="middle" dominant-baseline="central">${escapeXml(stamp.text)}</text>`
    }

    layersSvg += `</g>`
  })

  // 5. Текстовая разметка карточки (для ККИ-карт)
  if (side.cardLayout?.enabled) {
    const cl = side.cardLayout
    const bgAlpha = Math.max(0, Math.min(1, cl.boxOpacity / 100))
    const pad = 18

    if (cl.header) {
      layersSvg += `<rect x="${pad}" y="${pad}" width="${vw - pad * 2}" height="28" rx="6" fill="${cl.boxBgColor}" fill-opacity="${bgAlpha}" />`
      layersSvg += `<text x="${pad + 8}" y="${pad + 19}" fill="${cl.textColor}" font-family="sans-serif" font-weight="700" font-size="14">${escapeXml(cl.header)}</text>`
    }

    if (cl.tags) {
      const tagY = vh * 0.56
      layersSvg += `<text x="${pad}" y="${tagY}" fill="${cl.textColor}" font-family="sans-serif" font-weight="600" font-size="11" opacity="0.85">${escapeXml(cl.tags)}</text>`
    }

    if (cl.body) {
      const bodyY = vh * 0.6
      const bodyH = vh - bodyY - (cl.footer ? 36 : pad)
      layersSvg += `<rect x="${pad}" y="${bodyY}" width="${vw - pad * 2}" height="${Math.max(24, bodyH)}" rx="6" fill="${cl.boxBgColor}" fill-opacity="${bgAlpha}" />`
      layersSvg += `<foreignObject x="${pad + 6}" y="${bodyY + 4}" width="${vw - pad * 2 - 12}" height="${Math.max(20, bodyH - 8)}">
        <div xmlns="http://w3.org" style="font-family: sans-serif; font-size: 11px; line-height: 1.25; color: ${cl.textColor}; word-wrap: break-word; overflow: hidden;">
          ${escapeXml(cl.body)}
        </div>
      </foreignObject>`
    }

    if (cl.footer) {
      const footY = vh - pad - 20
      layersSvg += `<text x="${vw - pad}" y="${footY + 14}" fill="${cl.textColor}" font-family="monospace" font-weight="700" font-size="13" text-anchor="end">${escapeXml(cl.footer)}</text>`
    }
  }
  const svgNs = 'http://www.w3.org' + '/2000/svg'

  return `<svg xmlns="${svgNs}" width="${vw}" height="${vh}" viewBox="0 0 ${vw} ${vh}">
    <defs>${defs.join('')}</defs>
    ${layersSvg}
  </svg>`
}

/**
 * Белая маска покрытия штампов (без базы, рамок и текста карточки).
 * Альфа запечённой маски говорит шейдеру, какие пиксели стороны считать металлом.
 */
export function buildChipStampMaskSvg(
  side: ChipSideConfig,
  aspectW = 1,
  aspectH = 1,
): string {
  const minAspect = Math.max(1, Math.min(aspectW, aspectH))
  const vw = Math.round((aspectW / minAspect) * 200)
  const vh = Math.round((aspectH / minAspect) * 200)
  const cx = vw * 0.5
  const cy = vh * 0.5

  let layersSvg = ''
  side.stamps.forEach((stamp) => {
    const pos = getAnchorSlotPosition(stamp.slot, side.anchorBox, cx, cy)
    layersSvg += `<g transform="translate(${pos.x}, ${pos.y}) rotate(${stamp.rotation}) scale(${stamp.scale})">`

    if (stamp.shapeId && stamp.shapeId !== 'none') {
      const stampShape = getShapeDef(stamp.shapeId)
      layersSvg += `<g transform="translate(-100, -100)" fill="#ffffff" stroke="#ffffff" stroke-width="${stamp.strokeWidth}" stroke-linejoin="round">
        ${stampShape.innerSvg}
      </g>`
    }

    if (stamp.text) {
      const fSize = stamp.fontSize ?? 36
      layersSvg += `<text x="0" y="0" fill="#ffffff" font-family="sans-serif" font-weight="700" font-size="${fSize}" text-anchor="middle" dominant-baseline="central">${escapeXml(stamp.text)}</text>`
    }

    layersSvg += '</g>'
  })

  const svgNs = 'http://www.w3.org' + '/2000/svg'
  return `<svg xmlns="${svgNs}" width="${vw}" height="${vh}" viewBox="0 0 ${vw} ${vh}">
    ${layersSvg}
  </svg>`
}

async function renderSvgToCanvas(svgString: string, resolutionMultiplier: number): Promise<OffscreenCanvas> {
  const cleanSvg = svgString.trim()

  // Проверяем валидность XML до передачи в Image
  const parser = new DOMParser()
  const doc = parser.parseFromString(cleanSvg, 'image/svg+xml')
  const parserError = doc.querySelector('parsererror')
  if (parserError) {
    throw new Error(t('tabletop.invalid_svg_xml', { error: (parserError.textContent) }))
  }

  const blob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  try {
    const img = new Image()
    img.src = url
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = e => reject(e)
    })

    const w = Math.max(64, (img.naturalWidth || 200) * resolutionMultiplier)
    const h = Math.max(64, (img.naturalHeight || 200) * resolutionMultiplier)

    const canvas = new OffscreenCanvas(w, h)
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0, w, h)
    return canvas
  }
  finally {
    URL.revokeObjectURL(url)
  }
}

/**
 * Запекает SVG-строку в ImageBitmap для передачи в WebGL2-текстуру
 */
export async function bakeSvgToBitmap(svgString: string, resolutionMultiplier = 2): Promise<ImageBitmap> {
  const canvas = await renderSvgToCanvas(svgString, resolutionMultiplier)
  return await createImageBitmap(canvas)
}

export interface BakedAlphaMask {
  width: number
  height: number
  pixels: Uint8Array
}

/**
 * Запекает SVG в одноканальную (по альфе) маску для шейдера поверхности.
 */
export async function bakeSvgToAlphaMask(svgString: string, resolutionMultiplier = 1): Promise<BakedAlphaMask> {
  const canvas = await renderSvgToCanvas(svgString, resolutionMultiplier)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const pixels = new Uint8Array(canvas.width * canvas.height)
  for (let i = 0; i < pixels.length; i++)
    pixels[i] = image.data[i * 4 + 3]!
  return { width: canvas.width, height: canvas.height, pixels }
}
