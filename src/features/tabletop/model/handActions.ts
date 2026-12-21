import type { HandItem, PlacedChip, TabletopSession } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { pickHeroChipFields } from '@/features/tabletop/model/heroChips'

export function getCarriedChipIds(
  session: TabletopSession,
  selectedIds: readonly string[],
): string[] {
  return session.chips
    .filter(chip => selectedIds.includes(chip.instanceId) && chip.canTakeToHand)
    .map(chip => chip.instanceId)
}

export function getHandItem(
  session: TabletopSession,
  peerId: string,
  handIndex: number,
): HandItem | null {
  return session.hands[peerId]?.[handIndex] ?? null
}

export function createPlacedChipFromHand(
  session: TabletopSession,
  item: HandItem,
  worldPos: Vec2,
  faceDown?: boolean,
): PlacedChip {
  const maxZ = session.chips.reduce((max, chip) => Math.max(max, chip.zIndex), -1)

  return {
    instanceId: crypto.randomUUID(),
    packInstanceId: item.packInstanceId ?? '',
    name: item.name,
    entityType: item.entityType ?? 'chip',
    kind: item.kind,
    config: JSON.parse(JSON.stringify(item.config)),
    backConfig: item.backConfig
      ? JSON.parse(JSON.stringify(item.backConfig))
      : undefined,
    flippable: item.flippable,
    canTakeToHand: item.canTakeToHand,
    recommendedHandSize: item.recommendedHandSize,
    isFlipped: (faceDown ?? item.isFlipped === true) && item.flippable,
    gmOnly: item.gmOnly,
    worldPos: { ...worldPos },
    rotation: 0,
    zIndex: maxZ + 1,
    teamId: item.teamId,
    label: item.label,
    ...pickHeroChipFields(item),
  }
}
