import type { PlacedChip, TabletopChipKit, TabletopChipKitChip, TabletopSession } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'

export const CHIP_KIT_NAME_MAX = 60
export const CHIP_KIT_MAX_CHIPS = 64
export const CHIP_KIT_MAX_COUNT = 50

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function toChipKitChip(chip: PlacedChip): TabletopChipKitChip {
  const template = cloneJson(chip) as PlacedChip & { sourceChipId?: string }
  const { instanceId, worldPos, zIndex, ...rest } = template
  void instanceId
  void worldPos
  void zIndex
  return { ...rest, sourceChipId: chip.instanceId }
}

export function createChipKitFromSession(
  session: TabletopSession,
  id: string,
  name: string,
  chipIds: string[],
): TabletopChipKit | null {
  const seen = new Set<string>()
  const chips: TabletopChipKitChip[] = []
  for (const chipId of chipIds) {
    if (seen.has(chipId))
      continue
    seen.add(chipId)
    const chip = session.chips.find(item => item.instanceId === chipId)
    if (chip)
      chips.push(toChipKitChip(chip))
    if (chips.length > CHIP_KIT_MAX_CHIPS)
      return null
  }
  if (chips.length === 0 || chips.length > CHIP_KIT_MAX_CHIPS)
    return null
  const trimmed = name.trim().slice(0, CHIP_KIT_NAME_MAX)
  if (!trimmed)
    return null
  return {
    id,
    name: trimmed,
    chips,
    createdAt: Date.now(),
  }
}

/** Создаёт новые экземпляры фишек комплекта вокруг center; ссылки внутри комплекта ремапятся. */
export function createChipKitSpawnChips(
  kit: TabletopChipKit,
  worldSize: Vec2,
  center: Vec2,
  startZ: number,
): PlacedChip[] {
  const count = kit.chips.length
  if (count === 0)
    return []
  const columns = Math.ceil(Math.sqrt(count))
  const rows = Math.ceil(count / columns)
  const spacing = 2.4
  const newIds = kit.chips.map(() => crypto.randomUUID())
  const idMap = new Map<string, string>()
  kit.chips.forEach((chip, index) => idMap.set(chip.sourceChipId, newIds[index]!))

  return kit.chips.map((template, index) => {
    const { sourceChipId, ...rest } = template
    void sourceChipId
    const col = index % columns
    const row = Math.floor(index / columns)
    const x = center.x + (col - (columns - 1) / 2) * spacing
    const y = center.y + (row - (rows - 1) / 2) * spacing
    const chip = cloneJson(rest) as Omit<PlacedChip, 'instanceId' | 'worldPos' | 'zIndex'>
    const heroFamiliarChipIds = chip.heroFamiliarChipIds?.map(id => idMap.get(id) ?? id)
    const masterId = chip.masterId
      ? idMap.get(chip.masterId) ?? chip.masterId
      : chip.masterId
    return {
      ...chip,
      heroFamiliarChipIds,
      masterId,
      instanceId: newIds[index]!,
      worldPos: {
        x: Math.min(Math.max(x, 1), Math.max(1, worldSize.x - 1)),
        y: Math.min(Math.max(y, 1), Math.max(1, worldSize.y - 1)),
      },
      zIndex: startZ + index,
    }
  })
}
