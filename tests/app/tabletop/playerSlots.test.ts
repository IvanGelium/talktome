import type { HandItem } from '@/features/tabletop/types/session'
import { describe, expect, it } from 'vitest'
import { applyCommandToSession, buildInverseCommand } from '@/features/tabletop/engine/commands'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'
import {
  constrainPlayerTokenPosition,
  getDefaultPlayerTokenPosition,
  getFreePlayerSlot,
  getHandsForPeerView,
  getPlayerSlot,
  hitTestPlayerToken,
  isPlayerTokenPositionValid,
  normalizePlayerTokenLayout,
  PLAYER_TOKEN_SIZE,
} from '@/features/tabletop/model/playerSlots'
import { makeChip } from './fixtures'

describe('tabletop player slots', () => {
  it('creates ten slots and places the host in the first seat', () => {
    const session = createDefaultSession('host', 'Мастер', 'session-id', 'cat')

    expect(session.playerSlots).toHaveLength(10)
    expect(getPlayerSlot(session, 'host')?.seatIndex).toBe(0)
    expect(getPlayerSlot(session, 'host')?.avatarId).toBe('cat')
    expect(getFreePlayerSlot(session)?.slotId).toBe('slot-1')
  })

  it('assigns a free slot to a joining peer without creating a duplicate seat', () => {
    const session = createDefaultSession('host')
    const slot = getFreePlayerSlot(session)!
    applyCommandToSession(session, {
      type: 'assign_slot',
      slotId: slot.slotId,
      peerId: 'guest',
      nickname: 'Гость',
      avatarId: 'fox',
    })

    expect(getPlayerSlot(session, 'guest')?.slotId).toBe('slot-1')
    expect(getPlayerSlot(session, 'guest')?.avatarId).toBe('fox')
  })

  it('builds a peer view with only that peer hand', () => {
    const session = createDefaultSession('host')
    session.hands['slot-0'] = [
      makeChip('host-card') as unknown as HandItem,
    ]
    session.hands['slot-1'] = [
      makeChip('other-card') as unknown as HandItem,
    ]

    expect(getHandsForPeerView(session, 'host')).toEqual({
      'slot-0': session.hands['slot-0'],
    })
  })

  it('lays out eight-unit player avatars around the table, not on it', () => {
    const session = createDefaultSession('host')
    expect(PLAYER_TOKEN_SIZE).toBe(8)
    expect(session.playerSlots[0]!.worldPos).toEqual(getDefaultPlayerTokenPosition(0, 10, session.worldSize))
    expect(session.playerSlots[0]!.worldPos).toEqual({ x: 25, y: 38 })
    for (const slot of session.playerSlots) {
      expect(slot.worldPos).toBeDefined()
      expect(isPlayerTokenPositionValid(session.worldSize, slot.worldPos!)).toBe(true)
      expect(slot.rotation).toBe(0)
    }
  })

  it('keeps avatars off the tabletop and within the allowed ring', () => {
    const session = createDefaultSession('host')
    expect(isPlayerTokenPositionValid(session.worldSize, { x: 25, y: 15 })).toBe(false)
    expect(isPlayerTokenPositionValid(session.worldSize, { x: 25, y: 33.5 })).toBe(false)
    expect(isPlayerTokenPositionValid(session.worldSize, { x: 25, y: 34 })).toBe(true)
    expect(constrainPlayerTokenPosition(session.worldSize, { x: 25, y: 20 })).toBeNull()
    expect(constrainPlayerTokenPosition(session.worldSize, { x: 25, y: 999 })).toEqual({ x: 25, y: 46 })
  })

  it('hit-tests only occupied avatar tokens', () => {
    const session = createDefaultSession('host')
    const host = session.playerSlots[0]!
    expect(hitTestPlayerToken(session, { ...host.worldPos! })?.slotId).toBe(host.slotId)
    expect(hitTestPlayerToken(session, { ...session.playerSlots[1]!.worldPos! })).toBeNull()
    expect(hitTestPlayerToken(session, { x: host.worldPos!.x, y: host.worldPos!.y + 5 })).toBeNull()
  })

  it('normalizes placement of legacy player slots', () => {
    const session = createDefaultSession('host')
    for (const slot of session.playerSlots) {
      delete slot.worldPos
      delete slot.rotation
    }
    normalizePlayerTokenLayout(session)
    for (const slot of session.playerSlots) {
      expect(isPlayerTokenPositionValid(session.worldSize, slot.worldPos!)).toBe(true)
      expect(slot.rotation).toBe(0)
    }
  })

  it('moves a player token through move_entities and builds an inverse', () => {
    const session = createDefaultSession('host')
    const slot = session.playerSlots[0]!
    const start = { ...slot.worldPos! }
    const command = {
      type: 'move_entities' as const,
      updates: [
        {
          id: slot.slotId,
          kind: 'player' as const,
          x: 10,
          y: -8,
        },
      ],
    }
    const inverse = buildInverseCommand(session, command)
    applyCommandToSession(session, command)
    expect(slot.worldPos).toEqual({ x: 10, y: -8 })
    expect(inverse).toEqual({
      type: 'move_entities',
      updates: [
        {
          id: slot.slotId,
          kind: 'player',
          x: start.x,
          y: start.y,
        },
      ],
    })
  })

  it('rotates a player token through rotate_entities', () => {
    const session = createDefaultSession('host')
    const slot = session.playerSlots[0]!
    const command = {
      type: 'rotate_entities' as const,
      updates: [
        { id: slot.slotId, kind: 'player' as const, rotation: 45 },
      ],
    }
    const inverse = buildInverseCommand(session, command)
    applyCommandToSession(session, command)
    expect(slot.rotation).toBe(45)
    expect(inverse).toEqual({
      type: 'rotate_entities',
      updates: [
        { id: slot.slotId, kind: 'player', rotation: 0 },
      ],
    })
  })
})
