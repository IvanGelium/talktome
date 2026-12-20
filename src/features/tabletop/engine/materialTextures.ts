/**
 * Небольшая бесшовная процедурная текстура детализации материалов.
 * Каналы: R — древесные волокна, G — бумажные волокна,
 * B — микрозерно (пластик/глянец), A — металлические царапины.
 * Генерируется один раз в JS и грузится в WebGL как RGBA8.
 */

export const MATERIAL_DETAIL_SIZE = 256

export interface MaterialDetailTextureData {
  width: number
  height: number
  pixels: Uint8Array
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

function wrap(value: number, period: number): number {
  return ((value % period) + period) % period
}

function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967295
}

function valueNoise(x: number, y: number, periodX: number, periodY: number, seed: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const tx = x - xi
  const ty = y - yi
  const sx = tx * tx * (3 - 2 * tx)
  const sy = ty * ty * (3 - 2 * ty)
  const x0 = wrap(xi, periodX)
  const x1 = wrap(xi + 1, periodX)
  const y0 = wrap(yi, periodY)
  const y1 = wrap(yi + 1, periodY)
  const a = hash2(x0, y0, seed)
  const b = hash2(x1, y0, seed)
  const c = hash2(x0, y1, seed)
  const d = hash2(x1, y1, seed)
  const top = a + (b - a) * sx
  const bottom = c + (d - c) * sx
  return top + (bottom - top) * sy
}

function fbm(u: number, v: number, period: number, seed: number, octaves: number): number {
  let value = 0
  let total = 0
  let amplitude = 0.5
  let frequency = period
  for (let i = 0; i < octaves; i++) {
    value += amplitude * valueNoise(u * frequency, v * frequency, frequency, frequency, seed + i * 17)
    total += amplitude
    amplitude *= 0.5
    frequency *= 2
  }
  return value / total
}

export function createMaterialDetailTexture(size = MATERIAL_DETAIL_SIZE): MaterialDetailTextureData {
  const pixels = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size
      const v = y / size

      // Дерево: мелкое вытянутое зерно без крупных колец и полос.
      const grainLow = valueNoise(u * 16, v * 4, 16, 4, 101)
      const grainMid = valueNoise(u * 48, v * 12, 48, 12, 103)
      const grainFine = valueNoise(u * 128, v * 32, 128, 32, 107)
      const wood = clamp01(
        0.5
        + (grainLow - 0.5) * 0.35
        + (grainMid - 0.5) * 0.45
        + (grainFine - 0.5) * 0.3,
      )

      // Бумага: мелкое волокно.
      const paper = clamp01(
        0.5
        + (fbm(u, v, 16, 201, 3) - 0.5) * 0.9
        + (valueNoise(u * 64, v * 8, 64, 8, 207) - 0.5) * 0.35,
      )

      // Микрозерно для пластика и глянцевой бумаги.
      const micro = clamp01(
        0.5
        + (valueNoise(u * 64, v * 64, 64, 64, 301) - 0.5) * 0.6
        + (valueNoise(u * 128, v * 128, 128, 128, 307) - 0.5) * 0.4,
      )

      // Металл: тонкие царапины, вытянутые вдоль Y.
      const metal = clamp01(0.5 + (valueNoise(u * 8, v * 96, 8, 96, 401) - 0.5) * 0.8)

      const index = (y * size + x) * 4
      pixels[index] = Math.round(wood * 255)
      pixels[index + 1] = Math.round(paper * 255)
      pixels[index + 2] = Math.round(micro * 255)
      pixels[index + 3] = Math.round(metal * 255)
    }
  }
  return { width: size, height: size, pixels }
}
