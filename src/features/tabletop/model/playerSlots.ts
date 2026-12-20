import type { PlayerSlot, TabletopSession } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { TABLETOP_MAX_PLAYERS } from '@/features/tabletop/types/session'

export const PLAYER_TOKEN_SIZE = 8
export const PLAYER_TOKEN_HALF_SIZE = PLAYER_TOKEN_SIZE / 2
/** Зазор от края стола до края аватара по умолчанию. */
export const PLAYER_TOKEN_DEFAULT_GAP = 4
/** Насколько далеко центр аватара можно увести от края стола. */
export const PLAYER_TOKEN_MAX_GAP = 12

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
  worldSize: Vec2 = { x: 50, y: 30 },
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
    worldPos: getDefaultPlayerTokenPosition(seatIndex, TABLETOP_MAX_PLAYERS, worldSize),
    rotation: 0,
  }))
}

/**
 * Расставляет места по периметру расширенного прямоугольника стола:
 * место 0 — снизу по центру, дальше по часовой стрелке. Центр аватара
 * держится снаружи стола, чтобы весь кружок 8×8 не залезал на столешницу.
 */
export function getDefaultPlayerTokenPosition(
  seatIndex: number,
  seatCount: number,
  worldSize: Vec2,
): Vec2 {
  const count = Math.max(1, seatCount)
  const angle = Math.PI / 2 - (seatIndex / count) * Math.PI * 2
  const dx = Math.cos(angle)
  const dy = Math.sin(angle)
  const halfW = worldSize.x / 2 + PLAYER_TOKEN_HALF_SIZE + PLAYER_TOKEN_DEFAULT_GAP
  const halfH = worldSize.y / 2 + PLAYER_TOKEN_HALF_SIZE + PLAYER_TOKEN_DEFAULT_GAP
  const tx = Math.abs(dx) > 1e-6
    ? halfW / Math.abs(dx)
    : Number.POSITIVE_INFINITY
  const ty = Math.abs(dy) > 1e-6
    ? halfH / Math.abs(dy)
    : Number.POSITIVE_INFINITY
  const distance = Math.min(tx, ty)
  return {
    x: worldSize.x / 2 + dx * distance,
    y: worldSize.y / 2 + dy * distance,
  }
}

/**
 * Разрешённая для центра аватара зона: снаружи стола (квадрат 8×8 не
 * перекрывает столешницу), но не дальше PLAYER_TOKEN_MAX_GAP от его края.
 */
export function isPlayerTokenPositionValid(worldSize: Vec2, position: Vec2): boolean {
  if (!Number.isFinite(position.x) || !Number.isFinite(position.y))
    return false
  const outer = PLAYER_TOKEN_HALF_SIZE + PLAYER_TOKEN_MAX_GAP
  if (
    position.x < -outer || position.x > worldSize.x + outer
    || position.y < -outer || position.y > worldSize.y + outer
  ) {
    return false
  }
  return position.x <= -PLAYER_TOKEN_HALF_SIZE
    || position.x >= worldSize.x + PLAYER_TOKEN_HALF_SIZE
    || position.y <= -PLAYER_TOKEN_HALF_SIZE
    || position.y >= worldSize.y + PLAYER_TOKEN_HALF_SIZE
}

/**
 * Ограничивает кандидата на перетаскивание: обрезает по дальнему периметру.
 * Если точка всё ещё попадает на стол — возвращает null (движение не применяем).
 */
export function constrainPlayerTokenPosition(worldSize: Vec2, position: Vec2): Vec2 | null {
  if (!Number.isFinite(position.x) || !Number.isFinite(position.y))
    return null
  const outer = PLAYER_TOKEN_HALF_SIZE + PLAYER_TOKEN_MAX_GAP
  const candidate = {
    x: Math.max(-outer, Math.min(worldSize.x + outer, position.x)),
    y: Math.max(-outer, Math.min(worldSize.y + outer, position.y)),
  }
  return isPlayerTokenPositionValid(worldSize, candidate)
    ? candidate
    : null
}

/** Восстанавливает отсутствующие/невалидные позиции старых сохранений. */
export function normalizePlayerTokenLayout(
  session: Pick<TabletopSession, 'worldSize' | 'playerSlots'>,
): void {
  const seatCount = session.playerSlots.length
  for (const slot of session.playerSlots) {
    if (!slot.worldPos || !isPlayerTokenPositionValid(session.worldSize, slot.worldPos))
      slot.worldPos = getDefaultPlayerTokenPosition(slot.seatIndex, seatCount, session.worldSize)
    if (!Number.isFinite(slot.rotation))
      slot.rotation = 0
    if (slot.peerId && !slot.avatarId)
      slot.avatarId = 'dog'
  }
}

/** Ближайший заполненный слот-аватар под мировой точкой (для ввода). */
export function hitTestPlayerToken(
  session: TabletopSession,
  world: Vec2,
): PlayerSlot | null {
  let best: PlayerSlot | null = null
  let bestDistance = Number.POSITIVE_INFINITY
  for (const slot of session.playerSlots) {
    if (!slot.peerId || !slot.worldPos)
      continue
    const distance = Math.hypot(world.x - slot.worldPos.x, world.y - slot.worldPos.y)
    if (distance <= PLAYER_TOKEN_HALF_SIZE && distance < bestDistance) {
      best = slot
      bestDistance = distance
    }
  }
  return best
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
