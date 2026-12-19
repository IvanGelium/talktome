import type { TabletopDrawingStroke } from '@/features/tabletop/types/session'
import { describe, expect, it } from 'vitest'
import {
  canRedoDrawingOperation,
  canUndoDrawingOperation,
  DRAWING_UNDO_DEPTH,
  DRAWING_UNDO_WINDOW,
  getDrawingUndoCandidate,
} from '@/features/drawing/model/drawing'
import { validateTabletopCommand } from '@/features/tabletop/engine/authority'
import { applyCommandToSession } from '@/features/tabletop/engine/commands'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'

function makeStroke(id: string, authorPeerId: string): TabletopDrawingStroke {
  return {
    id,
    kind: 'stroke',
    authorPeerId,
    tool: 'pencil',
    seed: 1,
    points: [
      { x: 0.5, y: 0.5, p: 1, dt: 0 },
    ],
  }
}

describe('per-author drawing undo', () => {
  it('undoes the latest active stroke of the author only', () => {
    const strokes = [
      makeStroke('a1', 'alice'),
      makeStroke('b1', 'bob'),
      makeStroke('a2', 'alice'),
    ]
    expect(getDrawingUndoCandidate(strokes, 'alice')?.id).toBe('a2')
    expect(getDrawingUndoCandidate(strokes, 'bob')?.id).toBe('b1')
    strokes[2]!.undone = true
    expect(getDrawingUndoCandidate(strokes, 'alice')?.id).toBe('a1')
  })

  it('limits own undo depth to the latest N authored strokes', () => {
    const strokes: TabletopDrawingStroke[] = []
    for (let i = 0; i < DRAWING_UNDO_DEPTH + 1; i++)
      strokes.push(makeStroke(`a${i}`, 'alice'))
    for (const stroke of strokes.slice(-DRAWING_UNDO_DEPTH))
      stroke.undone = true
    expect(getDrawingUndoCandidate(strokes, 'alice')).toBeNull()
  })

  it('expires a stroke after too many later active strokes', () => {
    const strokes = [
      makeStroke('a1', 'alice'),
    ]
    for (let i = 0; i < DRAWING_UNDO_WINDOW; i++)
      strokes.push(makeStroke(`b${i}`, 'bob'))
    expect(getDrawingUndoCandidate(strokes, 'alice')?.id).toBe('a1')
    strokes.push(makeStroke('b-extra', 'bob'))
    expect(getDrawingUndoCandidate(strokes, 'alice')).toBeNull()
  })

  it('rejects undo of another player stroke or an expired stroke', () => {
    const session = createDefaultSession('host')
    const guest = session.playerSlots[1]!
    guest.peerId = 'guest'
    const stroke = makeStroke('a1', 'guest')
    session.drawing.operations.push(stroke)

    expect(validateTabletopCommand(session, 'guest', {
      type: 'undo_drawing_operation',
      operationId: stroke.id,
    })).toBeNull()
    expect(validateTabletopCommand(session, 'host', {
      type: 'undo_drawing_operation',
      operationId: stroke.id,
    })).toContain('нельзя отменить')

    expect(canUndoDrawingOperation(session.drawing.operations, 'guest', stroke.id)).toBe(true)
    applyCommandToSession(session, { type: 'undo_drawing_operation', operationId: stroke.id })
    expect(stroke.undone).toBe(true)
    expect(canUndoDrawingOperation(session.drawing.operations, 'guest', stroke.id)).toBe(false)
  })

  it('redoes the last undone operation and clears redo history after a new action', () => {
    const session = createDefaultSession('host')
    const guest = session.playerSlots[1]!
    guest.peerId = 'guest'
    const first = makeStroke('a1', 'guest')
    const second = makeStroke('a2', 'guest')
    session.drawing.operations.push(first, second)

    applyCommandToSession(session, { type: 'undo_drawing_operation', operationId: second.id })
    expect(canRedoDrawingOperation(session.drawing.operations, session.drawing.redoStacks, 'guest', second.id)).toBe(true)
    expect(canRedoDrawingOperation(session.drawing.operations, session.drawing.redoStacks, 'guest', first.id)).toBe(false)
    applyCommandToSession(session, { type: 'redo_drawing_operation', operationId: second.id })
    expect(second.undone).not.toBe(true)
    expect(session.drawing.redoStacks.guest).toEqual([])

    applyCommandToSession(session, { type: 'undo_drawing_operation', operationId: second.id })
    expect(session.drawing.redoStacks.guest).toEqual(['a2'])
    applyCommandToSession(session, {
      type: 'draw_stroke',
      stroke: makeStroke('a3', 'guest'),
    })
    expect(session.drawing.redoStacks.guest).toEqual([])
  })
})
