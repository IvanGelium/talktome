import type { TabletopDrawingDocument, TabletopDrawingMove, TabletopSession } from '@/features/tabletop/types/session'
import { describe, expect, it } from 'vitest'
import { getDrawingUndoCandidate, normalizeDrawingDocument } from '@/features/drawing/model/drawing'
import { pointInPolygon } from '@/features/drawing/model/lasso'
import { validateTabletopCommand } from '@/features/tabletop/engine/authority'
import { applyCommandToSession } from '@/features/tabletop/engine/commands'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'

function makeMove(overrides: Partial<TabletopDrawingMove> = {}): TabletopDrawingMove {
  return {
    id: 'move-1',
    kind: 'lasso_move',
    layerId: 'base',
    authorPeerId: 'guest',
    points: [
      { x: 0.1, y: 0.1 },
      { x: 0.3, y: 0.1 },
      { x: 0.3, y: 0.3 },
      { x: 0.1, y: 0.3 },
    ],
    dx: 0.2,
    dy: -0.1,
    ...overrides,
  }
}

function guestSession() {
  const session = createDefaultSession('host')
  const guest = session.playerSlots[1]!
  guest.peerId = 'guest'
  return session
}

describe('drawing lasso move', () => {
  it('finds points inside and outside an even-odd polygon', () => {
    const polygon = [
      { x: 0.1, y: 0.1 },
      { x: 0.5, y: 0.1 },
      { x: 0.5, y: 0.5 },
      { x: 0.1, y: 0.5 },
    ]
    expect(pointInPolygon({ x: 0.2, y: 0.2 }, polygon)).toBe(true)
    expect(pointInPolygon({ x: 0.7, y: 0.7 }, polygon)).toBe(false)
  })

  it('accepts only a valid lasso move from its author and stores it in the log', () => {
    const session = guestSession()
    const move = makeMove()
    expect(validateTabletopCommand(session, 'guest', { type: 'move_drawing_selection', operation: move })).toBeNull()
    expect(validateTabletopCommand(session, 'host', { type: 'move_drawing_selection', operation: move }))
      .toContain('другому игроку')

    applyCommandToSession(session, { type: 'move_drawing_selection', operation: move })
    expect(session.drawing.operations).toHaveLength(1)
    expect(session.drawing.operations[0]).toBe(move)
    expect(validateTabletopCommand(session, 'guest', {
      type: 'move_drawing_selection',
      operation: makeMove({
        points: [
          { x: 0.1, y: 0.1 },
          { x: 0.2, y: 0.2 },
        ],
      }),
    })).toContain('замкнутым')
    expect(validateTabletopCommand(session, 'guest', {
      type: 'move_drawing_selection',
      operation: makeMove({ id: 'move-2', dx: 2 }),
    })).toContain('смещение')
  })

  it('undoes lasso moves through the same per-author undo pipeline', () => {
    const session = guestSession()
    const move = makeMove()
    session.drawing.operations.push(move)
    expect(getDrawingUndoCandidate(session.drawing.operations, 'guest')?.id).toBe(move.id)
    expect(validateTabletopCommand(session, 'guest', {
      type: 'undo_drawing_operation',
      operationId: move.id,
    })).toBeNull()
    applyCommandToSession(session, { type: 'undo_drawing_operation', operationId: move.id })
    expect(move.undone).toBe(true)
    expect(getDrawingUndoCandidate(session.drawing.operations, 'guest')).toBeNull()
  })

  it('migrates a drawing document saved before lasso operations', () => {
    const legacy = {
      strokes: [
        {
          id: 'old-stroke',
          tool: 'pencil',
          seed: 1,
          points: [
            { x: 0.5, y: 0.5, p: 1, dt: 0 },
          ],
        },
      ],
    } as unknown as TabletopDrawingDocument
    const normalized = normalizeDrawingDocument(legacy)
    expect(normalized.operations).toHaveLength(1)
    expect(normalized.operations[0]!.kind).toBe('stroke')
    expect(normalized.operations[0]!.id).toBe('old-stroke')
  })

  it('keeps lasso operations through JSON session save/load data', () => {
    const session = guestSession()
    const move = makeMove()
    session.drawing.operations.push(move)
    const saved = JSON.parse(JSON.stringify(session)) as TabletopSession
    expect(saved.drawing.operations).toEqual([move])
    expect(normalizeDrawingDocument(saved.drawing).operations).toEqual([move])
  })
})
