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

  it('lets a player move only their own avatar and keeps it off the table', () => {
    const { session, guest } = sessionWithGuest()
    expect(validateTabletopCommand(session, 'guest', {
      type: 'move_entities',
      updates: [
        {
          id: guest.slotId,
          kind: 'player',
          x: 10,
          y: -8,
        },
      ],
    })).toBeNull()
    expect(validateTabletopCommand(session, 'guest', {
      type: 'move_entities',
      updates: [
        {
          id: session.playerSlots[0]!.slotId,
          kind: 'player',
          x: 10,
          y: -8,
        },
      ],
    })).toContain('он сам')
    expect(validateTabletopCommand(session, 'guest', {
      type: 'move_entities',
      updates: [
        {
          id: guest.slotId,
          kind: 'player',
          x: 25,
          y: 15,
        },
      ],
    })).toContain('у стола')
    expect(validateTabletopCommand(session, 'guest', {
      type: 'rotate_entities',
      updates: [
        { id: guest.slotId, kind: 'player', rotation: 30 },
      ],
    })).toBeNull()
  })

  it('lets any seated player add a valid drawing stroke', () => {
    const { session } = sessionWithGuest()
    const stroke = {
      id: 'stroke-1',
      kind: 'stroke' as const,
      tool: 'pencil' as const,
      seed: 7,
      points: [
        { x: 0.2, y: 0.3, p: 0.8, dt: 0 },
      ],
    }
    expect(validateTabletopCommand(session, 'guest', { type: 'draw_stroke', stroke })).toBeNull()
    session.drawing.operations.push(stroke)
    expect(validateTabletopCommand(session, 'guest', { type: 'draw_stroke', stroke }))
      .toContain('уже существует')
    expect(validateTabletopCommand(session, 'guest', {
      type: 'draw_stroke',
      stroke: {
        ...stroke,
        id: 'stroke-2',
        points: [
          { ...stroke.points[0]!, x: 2 },
        ],
      },
    })).toContain('Некорректная точка')
    expect(validateTabletopCommand(session, 'guest', {
      type: 'draw_stroke',
      stroke: {
        ...stroke,
        id: 'stroke-3',
        brush: {
          color: '#ff0000',
          size: 16,
          hardness: 0.8,
          opacity: 1,
        },
      },
    })).toBeNull()
    expect(validateTabletopCommand(session, 'guest', {
      type: 'draw_stroke',
      stroke: {
        ...stroke,
        id: 'stroke-4',
        brush: {
          color: '#ff0000',
          size: 1000,
          hardness: 0.8,
          opacity: 1,
        },
      },
    })).toContain('размер')

    expect(validateTabletopCommand(session, 'guest', {
      type: 'draw_stroke',
      stroke: {
        ...stroke,
        id: 'stroke-5',
        tool: 'smudge',
        brush: {
          color: '#ff0000',
          size: 200,
          hardness: 0.8,
          opacity: 1,
        },
      },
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

  it('only lets the GM delete tabletop entities', () => {
    const { session } = sessionWithGuest()
    session.chips.push(makeChip('chip-1'))

    expect(validateTabletopCommand(session, 'guest', {
      type: 'remove_entities',
      ids: ['chip-1'],
    })).toContain('мастер')
    expect(validateTabletopCommand(session, 'host', {
      type: 'remove_entities',
      ids: ['chip-1'],
    })).toBeNull()
    expect(validateTabletopCommand(session, 'host', {
      type: 'remove_entities',
      ids: ['missing'],
    })).toContain('не найдена')
  })
})
