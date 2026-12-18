import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import { describe, expect, it } from 'vitest'
import { applyCommandToSession, buildInverseCommand } from '@/features/tabletop/engine/commands'
import { makeChip, makeSession } from './fixtures'

describe('tabletop commands', () => {
  it('builds the inverse of a move before applying it', () => {
    const session = makeSession()
    session.chips.push(makeChip('chip-1', {
      worldPos: { x: 2, y: 3 },
      zIndex: 4,
    }))
    const command: TabletopCommand = {
      type: 'move_entities',
      updates: [
        {
          id: 'chip-1',
          kind: 'chip',
          x: 8,
          y: 9,
          zIndex: 7,
        },
      ],
    }

    const inverse = buildInverseCommand(session, command)

    expect(inverse).toEqual({
      type: 'move_entities',
      updates: [
        {
          id: 'chip-1',
          kind: 'chip',
          x: 2,
          y: 3,
          zIndex: 4,
        },
      ],
    })

    applyCommandToSession(session, command)
    expect(session.chips[0]?.worldPos).toEqual({ x: 8, y: 9 })
    expect(session.chips[0]?.zIndex).toBe(7)

    applyCommandToSession(session, inverse!)
    expect(session.chips[0]?.worldPos).toEqual({ x: 2, y: 3 })
    expect(session.chips[0]?.zIndex).toBe(4)
  })

  it('does not invent an inverse for unknown entities', () => {
    const session = makeSession()
    const command: TabletopCommand = {
      type: 'move_entities',
      updates: [
        {
          id: 'missing',
          kind: 'chip',
          x: 1,
          y: 2,
        },
      ],
    }

    expect(buildInverseCommand(session, command)).toBeNull()
  })
})
