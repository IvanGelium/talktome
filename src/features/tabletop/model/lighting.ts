import type { TabletopLightingConfig, TabletopLightSettings } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { computed } from 'vue'
import { t } from '@/i18n'

export const TABLETOP_MAX_LIGHTS = 5
export const LIGHT_HEIGHT_MIN = 4
export const LIGHT_HEIGHT_MAX = 100
export const LIGHT_POWER_MIN = 0
export const LIGHT_POWER_MAX = 100
export const LIGHT_FLICKER_SPEED_MAX = 4
export const SHADOW_SAMPLES_MIN = 8
export const SHADOW_SAMPLES_MAX = 160
export const DEFAULT_SHADOW_SAMPLES = 64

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
    makeLight('light-left', 16.5, 5.5, 66, 70, '#ffb36b', 'candle', 0.8),
    makeLight('light-right', worldSize.x + 5, cy, 26, 45, '#76a8ff', 'torch', 1.3),
    makeLight('light-top', cx, -5, 26, 50, '#ffe3a8', 'lamp', 1),
    makeLight('light-bottom', cx, worldSize.y + 5, 26, 45, '#ff9f68', 'torch', 0.8),
    makeLight('light-overhead', cx, cy, 80, 30, '#fff1d6', 'steady', 1),
  ]
  for (let i = 1; i < lights.length; i++)
    lights[i]!.enabled = false
  return {
    enabled: true,
    ambient: 44,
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

  const lights: TabletopLightSettings[] = []
  for (let i = 0; i < TABLETOP_MAX_LIGHTS; i++) {
    const fallback = defaults.lights[i]!
    const source = config.lights[i]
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

export function getEntityHeight(entityType: string | undefined): number {
  if (entityType === 'field')
    return 0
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
