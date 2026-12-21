import { describe, expect, it } from 'vitest'
import { validateTabletopCommand } from '@/features/tabletop/engine/authority'
import { applyCommandToSession } from '@/features/tabletop/engine/commands'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'
import {
  normalizeTabletopPings,
  pruneTabletopPings,
  TABLETOP_PING_LIFETIME_MS,
} from '@/features/tabletop/model/tabletopPings'

function withGuest() {
  const session = createDefaultSession('host')
  const slot = session.playerSlots.find(item => item.peerId === null)
  if (!slot)
    throw new Error('No free guest slot')
  slot.peerId = 'guest'
  return session
}

describe('tabletop pings', () => {
  it('normalizes valid pings and drops malformed/duplicate entries', () => {
    const valid = {
      id: 'p1',
      x: 4,
      y: 6,
      at: 1_000,
      peerId: 'guest',
    }
    expect(normalizeTabletopPings(undefined)).toEqual([])
    expect(normalizeTabletopPings([
      valid,
      valid,
      { ...valid, id: '' },
      { ...valid, id: 'p2', x: Number.NaN },
    ])).toEqual([valid])
    expect(pruneTabletopPings([valid], 1_000 + TABLETOP_PING_LIFETIME_MS + 401)).toEqual([])
    expect(pruneTabletopPings([valid], 1_000 + TABLETOP_PING_LIFETIME_MS - 1)).toHaveLength(1)
  })

  it('lets any seated player ping inside the table and rejects invalid coordinates', () => {
    const session = withGuest()
    const ping = {
      type: 'ping_spot' as const,
      id: 'p1',
      x: 10,
      y: 10,
    }
    expect(validateTabletopCommand(session, 'guest', ping)).toBeNull()
    expect(validateTabletopCommand(session, 'guest', { ...ping, id: 'p2', x: -1 })).toBeTruthy()
    expect(validateTabletopCommand(session, 'guest', { ...ping, id: 'p3', x: 999 })).toBeTruthy()
    expect(validateTabletopCommand(session, 'guest', { ...ping, id: 'p4', x: Number.NaN })).toBeTruthy()
  })

  it('applies a ping with host timestamp and replaces stale pings on the next ping', () => {
    const session = withGuest()
    applyCommandToSession(session, {
      type: 'ping_spot',
      id: 'p1',
      x: 4,
      y: 8,
      at: 10_000,
      peerId: 'guest',
    })
    expect(session.pings).toEqual([
      {
        id: 'p1',
        x: 4,
        y: 8,
        at: 10_000,
        peerId: 'guest',
      },
    ])
    applyCommandToSession(session, {
      type: 'ping_spot',
      id: 'p2',
      x: 6,
      y: 9,
      at: 10_000 + TABLETOP_PING_LIFETIME_MS + 500,
      peerId: 'host',
    })
    expect(session.pings?.map(ping => ping.id)).toEqual(['p2'])
  })
})
