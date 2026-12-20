import { describe, expect, it } from 'vitest'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'

describe('createDefaultSession', () => {
  it('creates an empty table with ten slots and the host in the first seat', () => {
    const session = createDefaultSession('host-peer')

    expect(session.hostPeerId).toBe('host-peer')
    expect(session.playerSlots).toHaveLength(10)
    expect(session.playerSlots[0]).toMatchObject({
      slotId: 'slot-0',
      seatIndex: 0,
      peerId: 'host-peer',
    })
    expect(session.playerSlots.filter(slot => slot.peerId !== null)).toHaveLength(1)
    expect(session.worldSize).toEqual({ x: 50, y: 30 })
    expect(session.staging).toMatchObject({
      enabled: true,
      axis: 'x',
      cells: 10,
      borderWidth: 2,
      borderOpacity: 20,
    })
    expect(session.chips).toEqual([])
    expect(session.stacks).toEqual([])
    expect(session.hands).toEqual({})
    expect(session.grid).toMatchObject({
      enabled: true,
      gridType: 'quad',
      cellUnits: 1,
    })
  })

  it('creates a fresh id for every session', () => {
    expect(createDefaultSession('a').id).not.toBe(createDefaultSession('b').id)
  })
})
