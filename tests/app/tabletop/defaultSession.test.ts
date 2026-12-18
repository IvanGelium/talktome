import { describe, expect, it } from 'vitest'
import { createDefaultSession } from '@/services/apps/tabletop/model/defaultSession'

describe('createDefaultSession', () => {
  it('creates an empty table with the host as game master', () => {
    const session = createDefaultSession('host-peer')

    expect(session.gmPeerIds).toEqual(['host-peer'])
    expect(session.worldSize).toEqual({ x: 40, y: 30 })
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
