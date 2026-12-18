import type { PlacedChip, PlacedStack, TabletopSession } from '@/types/apps/tabletop/session'
import { createDefaultSession } from '@/services/apps/tabletop/model/defaultSession'

export function makeSession(): TabletopSession {
  return createDefaultSession('host')
}

export function makeChip(id: string, overrides: Partial<PlacedChip> = {}): PlacedChip {
  return {
    packInstanceId: 'pack',
    instanceId: id,
    name: id,
    entityType: 'chip',
    kind: 'coin',
    config: { aspectW: 1, aspectH: 1, scale: 1 } as PlacedChip['config'],
    flippable: true,
    isFlipped: false,
    worldPos: { x: 0, y: 0 },
    rotation: 0,
    zIndex: 0,
    gmOnly: false,
    canTakeToHand: true,
    teamId: null,
    ...overrides,
  }
}

export function makeStack(id: string, overrides: Partial<PlacedStack> = {}): PlacedStack {
  return {
    packInstanceId: 'pack',
    instanceId: id,
    name: id,
    entityType: 'card',
    kind: 'card',
    worldPos: { x: 0, y: 0 },
    aspectW: 1,
    aspectH: 1,
    scale: 1,
    rotation: 0,
    zIndex: 0,
    isFlipped: false,
    locked: false,
    gmOnly: false,
    teamId: null,
    items: [],
    ...overrides,
  }
}
