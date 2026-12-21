import type { TabletopLightingConfig, TabletopLightSettings } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { computed } from 'vue'
import { t } from '@/i18n'

export const TABLETOP_MAX_LIGHTS = 3
export const LIGHT_HEIGHT_MIN = 4
export const LIGHT_HEIGHT_MAX = 100
export const LIGHT_POWER_MIN = 0
export const LIGHT_POWER_MAX = 100
export const LIGHT_FLICKER_SPEED_MAX = 4
export const SHADOW_SAMPLES_MIN = 48
export const SHADOW_SAMPLES_MAX = 160
export const DEFAULT_SHADOW_SAMPLES = 48
export const SHADOW_WORLD_RESOLUTION_MAX = 2048
export const LIGHT_FLICKER_FPS = 30
export const LIGHT_FLICKER_REFRESH_MS = 1000 / LIGHT_FLICKER_FPS
/** Максимальная длина тени относительно расстояния от кастера до источника. */
export const SHADOW_LENGTH_SCALE = 0.7
/** Насколько расширяется силуэт на дальнем конце тени. */
export const SHADOW_EXPANSION_SCALE = 0.22
/** Какую долю длины тени стирает ambient, когда он равен 100%. */
export const SHADOW_AMBIENT_TRIM = 0.45
/** Какую часть обрезанного хвоста занимает плавное затухание. */
export const SHADOW_AMBIENT_FADE_FRACTION = 0.5
/** Множитель длины тени при нулевой и максимальной мощности лампы. */
export const SHADOW_POWER_SCALE_MIN = 0.4
export const SHADOW_POWER_SCALE_MAX = 1.15
/** Экспозиция мягкого сжатия яркости в проходе освещения. */
export const LIGHTING_EXPOSURE = 2

export const LIGHT_FLICKER_OPTIONS = computed<Array<{ label: string, value: TabletopLightSettings['flicker'] }>>(() => [
  {
    label: t('tabletop.steady'),
    value: 'steady',
  },
  {
    label: t('tabletop.candle'),
    value: 'candle',
  },
  {
    label: t('tabletop.torch'),
    value: 'torch',
  },
  {
    label: t('tabletop.old_lamp'),
    value: 'lamp',
  },
])

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function makeLight(
  id: string,
  x: number,
  y: number,
  height: number,
  power: number,
  color: string,
  flicker: TabletopLightSettings['flicker'],
  flickerSpeed = 1,
): TabletopLightSettings {
  return {
    id,
    enabled: true,
    x,
    y,
    height,
    power,
    color,
    flicker,
    flickerSpeed,
  }
}

export function createDefaultLighting(worldSize: Vec2): TabletopLightingConfig {
  const cx = worldSize.x * 0.5
  const cy = worldSize.y * 0.5
  const lights = [
    // Для дефолтного стола 50×30 это x = 4 и 40, y = 15.
    makeLight('light-left', worldSize.x * 0.08, cy, 30, 80, '#ffb36b', 'candle', 0.2),
    makeLight('light-right', worldSize.x * 0.8, cy, 30, 80, '#ffb36b', 'candle', 0.2),
    makeLight('light-overhead', cx, cy, 80, 30, '#fff1d6', 'steady', 1),
  ]
  for (let i = 2; i < lights.length; i++)
    lights[i]!.enabled = false
  return {
    enabled: true,
    ambient: 10,
    ambientColor: '#ffffff',
    shadowSamples: DEFAULT_SHADOW_SAMPLES,
    lights,
  }
}

export function clampLight(
  light: TabletopLightSettings,
  worldSize: Vec2,
): TabletopLightSettings {
  const marginX = worldSize.x * 0.5
  const marginY = worldSize.y * 0.5
  const color = /^#[0-9a-f]{6}$/i.test(light.color)
    ? light.color
    : '#ffffff'
  return {
    ...light,
    x: Number.isFinite(light.x)
      ? clamp(light.x, -marginX, worldSize.x + marginX)
      : worldSize.x * 0.5,
    y: Number.isFinite(light.y)
      ? clamp(light.y, -marginY, worldSize.y + marginY)
      : worldSize.y * 0.5,
    height: Number.isFinite(light.height)
      ? clamp(light.height, LIGHT_HEIGHT_MIN, LIGHT_HEIGHT_MAX)
      : 26,
    power: Number.isFinite(light.power)
      ? clamp(light.power, LIGHT_POWER_MIN, LIGHT_POWER_MAX)
      : 50,
    flickerSpeed: Number.isFinite(light.flickerSpeed)
      ? clamp(light.flickerSpeed, 0, LIGHT_FLICKER_SPEED_MAX)
      : 1,
    color,
  }
}

export function normalizeLightingConfig(
  config: TabletopLightingConfig | undefined,
  worldSize: Vec2,
): TabletopLightingConfig {
  const defaults = createDefaultLighting(worldSize)
  if (!config || !Array.isArray(config.lights))
    return defaults

  // В старых сессиях могло быть до пяти ламп. Оставляем максимум
  // TABLETOP_MAX_LIGHTS, но включённые источники имеет приоритет над
  // выключенными, чтобы миграция не гасила настроенный пользователем свет.
  const sources = config.lights.filter(Boolean)
  const reordered = (sources.length > TABLETOP_MAX_LIGHTS
    ? [
        ...sources.filter(light => light.enabled),
        ...sources.filter(light => !light.enabled),
      ]
    : sources).slice(0, TABLETOP_MAX_LIGHTS)

  const lights: TabletopLightSettings[] = []
  for (let i = 0; i < TABLETOP_MAX_LIGHTS; i++) {
    const fallback = defaults.lights[i]!
    const source = reordered[i]
    lights.push(clampLight({
      ...fallback,
      ...source,
      id: source?.id || fallback.id,
    }, worldSize))
  }
  return {
    enabled: Boolean(config.enabled),
    ambient: Number.isFinite(config.ambient)
      ? clamp(config.ambient, 0, 100)
      : defaults.ambient,
    ambientColor: typeof config.ambientColor === 'string' && /^#[0-9a-f]{6}$/i.test(config.ambientColor)
      ? config.ambientColor
      : defaults.ambientColor,
    shadowSamples: Number.isFinite(config.shadowSamples)
      ? Math.round(clamp(config.shadowSamples, SHADOW_SAMPLES_MIN, SHADOW_SAMPLES_MAX))
      : defaults.shadowSamples,
    lights,
  }
}

export function hasAnimatedLighting(lighting: TabletopLightingConfig | undefined): boolean {
  if (!lighting?.enabled)
    return false
  return lighting.lights.some(light =>
    light.enabled
    && light.power > 0
    && light.flicker !== 'steady'
    && light.flickerSpeed > 0,
  )
}

function lightPhase(id: string): number {
  let hash = 2166136261
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return ((hash >>> 0) / 0xFFFFFFFF) * Math.PI * 2
}

export function getLightFlickerMultiplier(
  light: TabletopLightSettings,
  timeSeconds: number,
): number {
  if (light.flicker === 'steady' || light.flickerSpeed <= 0)
    return 1

  const phase = lightPhase(light.id)
  const t = timeSeconds * light.flickerSpeed
  let value = 1
  if (light.flicker === 'candle') {
    value = 0.86
      + 0.09 * Math.sin(t * 3.1 + phase)
      + 0.05 * Math.sin(t * 7.3 + phase * 2.2)
  }
  else if (light.flicker === 'torch') {
    value = 0.76
      + 0.13 * Math.sin(t * 8.2 + phase)
      + 0.09 * Math.sin(t * 17.4 + phase * 1.7)
      + 0.05 * Math.sin(t * 29.3 + phase * 0.7)
  }
  else if (light.flicker === 'lamp') {
    value = 0.84
      + 0.09 * Math.sin(t * 6.5 + phase)
      + 0.07 * Math.sin(t * 15.2 + phase * 3.1)
      + 0.04 * Math.sin(t * 3.7 + phase * 0.8)
  }
  return clamp(value, 0.35, 1.1)
}

export interface ShadowProjection {
  /** Смещение тени как доля расстояния от источника до кастера. */
  stretch: number
  /** Относительное расширение силуэта на дальнем конце тени. */
  expansion: number
}

/**
 * Геометрия мягкой тени от точечного источника над столом.
 * `elevation` — высота кастера, `lightHeight` — высота источника.
 * Чем выше источник относительно кастера, тем короче тень; отношение
 * ограничено единицей, чтобы тень не улетала, когда кастер выше лампы.
 * Мощность лампы тоже влияет на длину: сильный источник даёт более длинную тень.
 */
export function getShadowProjection(
  elevation: number,
  lightHeight: number,
  powerPercent = 100,
): ShadowProjection {
  const height = Number.isFinite(lightHeight)
    ? Math.max(1, lightHeight)
    : 1
  const ratio = Number.isFinite(elevation)
    ? clamp(elevation / height, 0, 1)
    : 0
  const reach = 1 - Math.exp(-ratio * 1.35)
  const powerScale = getShadowPowerScale(powerPercent)
  return {
    stretch: reach * SHADOW_LENGTH_SCALE * powerScale,
    expansion: reach * SHADOW_EXPANSION_SCALE * powerScale,
  }
}

/**
 * Во сколько раз мощность лампы (0..100) удлиняет или укорачивает тень.
 */
export function getShadowPowerScale(powerPercent: number): number {
  const power = Number.isFinite(powerPercent)
    ? clamp(powerPercent / 100, 0, 1)
    : 1
  return SHADOW_POWER_SCALE_MIN
    + (SHADOW_POWER_SCALE_MAX - SHADOW_POWER_SCALE_MIN) * power ** 1.2
}

/**
 * Плавное затухание хвоста тени от глобального света (ambient, 0..100).
 * `t` — доля пути тени 0..1: начало тени (малые t) остаётся нетронутым,
 * а дальний конец при ярком ambient полностью стирается. При ambient = 0
 * возвращает 1 на всём пути.
 */
export function getShadowTailFade(t: number, ambientPercent: number): number {
  const ambient = Number.isFinite(ambientPercent)
    ? clamp(ambientPercent / 100, 0, 1)
    : 0
  const path = clamp(t, 0, 1)
  if (ambient <= 0)
    return 1
  const cut = 1 - ambient * SHADOW_AMBIENT_TRIM
  const fadeWidth = ambient * SHADOW_AMBIENT_TRIM * SHADOW_AMBIENT_FADE_FRACTION
  const start = cut - fadeWidth
  const progress = clamp((path - start) / Math.max(fadeWidth, 0.000001), 0, 1)
  const smooth = progress * progress * (3 - 2 * progress)
  return 1 - smooth
}

/**
 * Разрешение мировой shadow-маски: она покрывает весь прямоугольник мира,
 * поэтому панорама/зум камеры не требуют перестройки. Длинная сторона
 * фиксируется на 2048 px — это одинаково удобно и для мира 50×30, и для 200×200.
 */
export function getShadowWorldResolution(worldSize: Vec2): { width: number, height: number } {
  const worldW = Number.isFinite(worldSize.x)
    ? Math.max(1, worldSize.x)
    : 1
  const worldH = Number.isFinite(worldSize.y)
    ? Math.max(1, worldSize.y)
    : 1
  const scale = SHADOW_WORLD_RESOLUTION_MAX / Math.max(worldW, worldH)
  return {
    width: Math.max(1, Math.round(worldW * scale)),
    height: Math.max(1, Math.round(worldH * scale)),
  }
}

export function getEntityHeight(entityType: string | undefined): number {
  if (entityType === 'field')
    return 3
  if (entityType === 'card')
    return 1
  return 2
}

export function getStackHeight(items: Array<{ entityType: string }>): number {
  let height = 0
  for (const item of items)
    height += getEntityHeight(item.entityType)
  return height
}
