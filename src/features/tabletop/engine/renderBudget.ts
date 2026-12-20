/**
 * Ограничение внутреннего разрешения WebGL-канвы.
 * 2K (2560×1440) — потолок для 4K/2K-экранов; обычные 1080p-мониторы
 * (CSS 1920×1080 при DPR 1) остаются в полном FullHD.
 */
export const RENDER_DPR_CAP = 1.5
export const MAX_RENDER_PIXELS = 2560 * 1440

export function getEffectiveRenderDpr(
  cssWidth: number,
  cssHeight: number,
  devicePixelRatio: number,
): number {
  const width = Math.max(1, cssWidth)
  const height = Math.max(1, cssHeight)
  const dpr = Number.isFinite(devicePixelRatio)
    ? Math.max(0.25, devicePixelRatio)
    : 1
  const pixelCapDpr = Math.sqrt(MAX_RENDER_PIXELS / (width * height))
  return Math.max(0.25, Math.min(dpr, RENDER_DPR_CAP, pixelCapDpr))
}
