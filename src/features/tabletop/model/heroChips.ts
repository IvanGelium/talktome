import type { TabletopHeroChipFields } from '@/features/tabletop/types/session'

export const HERO_CHIP_DEFAULTS = {
  speed: 6,
  visionBright: 12,
  visionDim: 8,
  visionDark: 4,
  flashlightBrightness: 50,
} as const

export const HERO_CHIP_DISTANCE_MAX = 999
export const HERO_CHIP_FLASHLIGHT_MAX = 100
export const HERO_CHIP_ID_MAX = 120
export const HERO_CHIP_MAX_FAMILIARS = 32

export type TabletopHeroChipPatch = Partial<Omit<TabletopHeroChipFields, 'heroPlayerSlotId' | 'masterId' | 'heroFamiliarChipId'>>

export interface HeroChipValues {
  name: string
  speed: number
  visionBright: number
  visionDim: number
  visionDark: number
  allSeeing: boolean
  blinded: boolean
  playerSlotId: string | null
  familiarChipIds: string[]
  battleTrackerId: string | null
  flashlightBrightness: number
  flashlightEnabled: boolean
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function finiteOr(value: number | undefined, fallback: number): number {
  return Number.isFinite(value)
    ? value!
    : fallback
}

export function getHeroChipValues(chip: TabletopHeroChipFields): HeroChipValues {
  const familiarIds = Array.isArray(chip.heroFamiliarChipIds)
    ? chip.heroFamiliarChipIds
    : chip.heroFamiliarChipId
      ? [chip.heroFamiliarChipId]
      : []
  return {
    name: (chip.heroName ?? '').trim().slice(0, 60),
    speed: clamp(finiteOr(chip.heroSpeed, HERO_CHIP_DEFAULTS.speed), 0, HERO_CHIP_DISTANCE_MAX),
    visionBright: clamp(finiteOr(chip.heroVisionBright, HERO_CHIP_DEFAULTS.visionBright), 0, HERO_CHIP_DISTANCE_MAX),
    visionDim: clamp(finiteOr(chip.heroVisionDim, HERO_CHIP_DEFAULTS.visionDim), 0, HERO_CHIP_DISTANCE_MAX),
    visionDark: clamp(finiteOr(chip.heroVisionDark, HERO_CHIP_DEFAULTS.visionDark), 0, HERO_CHIP_DISTANCE_MAX),
    allSeeing: chip.heroAllSeeing === true,
    blinded: chip.heroBlinded === true,
    playerSlotId: chip.heroPlayerSlotId ?? null,
    familiarChipIds: [
      ...new Set(familiarIds.filter(id => typeof id === 'string' && id)),
    ].slice(0, HERO_CHIP_MAX_FAMILIARS),
    battleTrackerId: chip.heroBattleTrackerId ?? null,
    flashlightBrightness: clamp(
      finiteOr(chip.heroFlashlightBrightness, HERO_CHIP_DEFAULTS.flashlightBrightness),
      0,
      HERO_CHIP_FLASHLIGHT_MAX,
    ),
    flashlightEnabled: chip.heroFlashlightEnabled === true,
  }
}

export function copyHeroStatsToFamiliar(
  hero: TabletopHeroChipFields,
  familiar: TabletopHeroChipFields,
): void {
  const stats = getHeroChipValues(hero)
  familiar.heroSpeed = stats.speed
  familiar.heroVisionBright = stats.visionBright
  familiar.heroVisionDim = stats.visionDim
  familiar.heroVisionDark = stats.visionDark
  familiar.heroAllSeeing = stats.allSeeing
  familiar.heroBlinded = stats.blinded
  familiar.heroFlashlightBrightness = stats.flashlightBrightness
  familiar.heroFlashlightEnabled = stats.flashlightEnabled
}

export function getHeroDisplayName(chip: { name: string, heroName?: string }): string {
  return chip.heroName?.trim() || chip.name
}

export function heroChipDefaultPatch(chip: TabletopHeroChipFields): TabletopHeroChipPatch {
  const values = getHeroChipValues(chip)
  return {
    isHeroChip: true,
    heroName: values.name || undefined,
    heroSpeed: values.speed,
    heroVisionBright: values.visionBright,
    heroVisionDim: values.visionDim,
    heroVisionDark: values.visionDark,
    heroAllSeeing: values.allSeeing,
    heroBlinded: values.blinded,
    heroFamiliarChipIds: [...values.familiarChipIds],
    heroBattleTrackerId: values.battleTrackerId,
    heroFlashlightBrightness: values.flashlightBrightness,
    heroFlashlightEnabled: values.flashlightEnabled,
  }
}

/** Копирует только hero-поля: используется при переходах chip ↔ stack item ↔ hand item. */
export function pickHeroChipFields(source: TabletopHeroChipFields): TabletopHeroChipFields {
  return {
    isHeroChip: source.isHeroChip,
    heroName: source.heroName,
    heroSpeed: source.heroSpeed,
    heroVisionBright: source.heroVisionBright,
    heroVisionDim: source.heroVisionDim,
    heroVisionDark: source.heroVisionDark,
    heroAllSeeing: source.heroAllSeeing,
    heroBlinded: source.heroBlinded,
    heroPlayerSlotId: source.heroPlayerSlotId,
    heroFamiliarChipIds: source.heroFamiliarChipIds
      ? [...source.heroFamiliarChipIds]
      : undefined,
    heroFamiliarChipId: source.heroFamiliarChipId,
    heroBattleTrackerId: source.heroBattleTrackerId,
    heroFlashlightBrightness: source.heroFlashlightBrightness,
    heroFlashlightEnabled: source.heroFlashlightEnabled,
    masterId: source.masterId,
  }
}

function isNullableId(value: unknown): boolean {
  return value === null || (typeof value === 'string' && value.length <= HERO_CHIP_ID_MAX)
}

export function isValidHeroChipPatch(value: unknown): value is TabletopHeroChipPatch {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return false
  const patch = value as Record<string, unknown>
  const allowed = new Set([
    'isHeroChip',
    'heroName',
    'heroSpeed',
    'heroVisionBright',
    'heroVisionDim',
    'heroVisionDark',
    'heroAllSeeing',
    'heroBlinded',
    'heroFamiliarChipIds',
    'heroBattleTrackerId',
    'heroFlashlightBrightness',
    'heroFlashlightEnabled',
  ])
  for (const key of Object.keys(patch)) {
    if (!allowed.has(key))
      return false
  }
  if (patch.heroName !== undefined && (typeof patch.heroName !== 'string' || patch.heroName.length > 60))
    return false
  for (const key of [
    'isHeroChip',
    'heroAllSeeing',
    'heroBlinded',
    'heroFlashlightEnabled',
  ]) {
    if (patch[key] !== undefined && typeof patch[key] !== 'boolean')
      return false
  }
  for (const key of [
    'heroSpeed',
    'heroVisionBright',
    'heroVisionDim',
    'heroVisionDark',
  ]) {
    if (patch[key] !== undefined) {
      const number = patch[key]
      if (typeof number !== 'number' || !Number.isFinite(number)
        || number < 0 || number > HERO_CHIP_DISTANCE_MAX) {
        return false
      }
    }
  }
  if (patch.heroFlashlightBrightness !== undefined) {
    const number = patch.heroFlashlightBrightness
    if (typeof number !== 'number' || !Number.isFinite(number)
      || number < 0 || number > HERO_CHIP_FLASHLIGHT_MAX) {
      return false
    }
  }
  if (patch.heroBattleTrackerId !== undefined && !isNullableId(patch.heroBattleTrackerId))
    return false
  if (patch.heroFamiliarChipIds !== undefined) {
    if (!Array.isArray(patch.heroFamiliarChipIds)
      || patch.heroFamiliarChipIds.length > HERO_CHIP_MAX_FAMILIARS
      || patch.heroFamiliarChipIds.some(id => typeof id !== 'string' || id.length > HERO_CHIP_ID_MAX)) {
      return false
    }
  }
  return true
}
