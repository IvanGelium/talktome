import type { HandItem } from '@/features/tabletop/types/session'
import { describe, expect, it } from 'vitest'
import { applyCommandToSession } from '@/features/tabletop/engine/commands'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'
import { getFreePlayerSlot, getHandsForPeerView, getPlayerSlot } from '@/features/tabletop/model/playerSlots'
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
})
