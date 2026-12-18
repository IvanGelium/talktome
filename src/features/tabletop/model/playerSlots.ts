import type { PlayerSlot, TabletopSession } from '@/features/tabletop/types/session'
import { TABLETOP_MAX_PLAYERS } from '@/features/tabletop/types/session'

const PLAYER_SLOT_COLORS = [
  '#e08a62',
  '#5ea7df',
  '#69b476',
  '#d47bb3',
  '#a18be0',
  '#d5ac53',
  '#53bdb7',
  '#df7e80',
  '#8fb950',
  '#bd8bd9',
]

export function createPlayerSlots(
  hostPeerId: string,
  hostNickname: string,
  hostAvatarId = 'dog',
): PlayerSlot[] {
  return Array.from({ length: TABLETOP_MAX_PLAYERS }, (_, seatIndex) => ({
    slotId: `slot-${seatIndex}`,
    seatIndex,
    peerId: seatIndex === 0
      ? hostPeerId
      : null,
    nickname: seatIndex === 0
      ? hostNickname
      : '',
    avatarId: seatIndex === 0
      ? hostAvatarId
      : '',
    teamId: null,
    color: PLAYER_SLOT_COLORS[seatIndex] ?? '#7aa8d0',
  }))
}

export function getPlayerSlot(session: TabletopSession, peerId: string): PlayerSlot | undefined {
  return session.playerSlots.find(slot => slot.peerId === peerId)
}

export function getPlayerSlotById(session: TabletopSession, slotId: string): PlayerSlot | undefined {
  return session.playerSlots.find(slot => slot.slotId === slotId)
}

export function getLocalSlotId(session: TabletopSession, peerId: string): string | null {
  return getPlayerSlot(session, peerId)?.slotId ?? null
}

export function getFreePlayerSlot(session: TabletopSession): PlayerSlot | undefined {
  return session.playerSlots.find(slot => slot.peerId === null)
}

export function getHandsForPeerView(session: TabletopSession, peerId: string): TabletopSession['hands'] {
  const slot = getPlayerSlot(session, peerId)
  return slot
    ? { [slot.slotId]: session.hands[slot.slotId] ?? [] }
    : {}
}

export function getSeatVector(seatIndex: number, seatCount = TABLETOP_MAX_PLAYERS): { x: number, y: number } {
  if (seatIndex === 0)
    return { x: 0, y: 1 }
  if (seatIndex === 1)
    return { x: 0, y: -1 }
  if (seatIndex === 2)
    return { x: -1, y: 0 }
  if (seatIndex === 3)
    return { x: 1, y: 0 }

  const angle = ((seatIndex / seatCount) * Math.PI * 2) + Math.PI / 2
  return {
    x: Math.cos(angle),
    y: Math.sin(angle),
  }
}
