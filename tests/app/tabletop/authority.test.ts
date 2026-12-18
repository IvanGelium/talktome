import { describe, expect, it } from 'vitest'
import { validateTabletopCommand } from '@/features/tabletop/engine/authority'
import { canInteractWithChip, isGameMaster } from '@/features/tabletop/engine/sessionActions'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'
import { makeChip } from './fixtures'

function sessionWithGuest() {
  const session = createDefaultSession('host')
  const guest = session.playerSlots[1]!
  guest.peerId = 'guest'
  guest.nickname = 'Гость'
  return { session, guest }
}

describe('authoritative tabletop validation', () => {
  it('treats only the host as game master', () => {
    const { session } = sessionWithGuest()
    expect(isGameMaster(session, 'host')).toBe(true)
    expect(isGameMaster(session, 'guest')).toBe(false)
  })

  it('rejects environment changes from a non-host player', () => {
    const { session } = sessionWithGuest()
    expect(validateTabletopCommand(session, 'guest', {
      type: 'update_environment',
      patch: { baseColor: '#000000' },
    })).toContain('только мастеру')
  })

  it('does not let a player take chips into another player hand', () => {
    const { session, guest } = sessionWithGuest()
    session.chips.push(makeChip('c1'))
    expect(validateTabletopCommand(session, 'guest', {
      type: 'take_to_hand',
      slotId: session.playerSlots[0]!.slotId,
      chipIds: ['c1'],
    })).toContain('свою руку')
    expect(validateTabletopCommand(session, 'guest', {
      type: 'take_to_hand',
      slotId: guest.slotId,
      chipIds: ['c1'],
    })).toBeNull()
  })

  it('applies a pack interaction restriction only to outsiders', () => {
    const { session } = sessionWithGuest()
    const guest = session.playerSlots[1]!
    guest.teamId = 'blue'
    session.spawnedPacks.push({
      instanceId: 'pack-1',
      packId: 'game',
      name: 'Игра',
      restrictToTeams: true,
      teamIds: ['blue', 'red'],
    })
    const chip = makeChip('chip', { packInstanceId: 'pack-1', teamId: 'blue' })

    expect(canInteractWithChip(session, 'guest', chip)).toBe(true)

    const outsider = session.playerSlots[2]!
    outsider.peerId = 'outsider'
    outsider.teamId = null
    expect(canInteractWithChip(session, 'outsider', chip)).toBe(false)
  })
})
