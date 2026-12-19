import type { TabletopDrawingDocument, TabletopDrawingStroke } from '@/features/tabletop/types/session'

export const DRAWING_SURFACE_WIDTH = 1280
export const DRAWING_SURFACE_HEIGHT = 960
export const MAX_DRAWING_STROKE_POINTS = 4096

/** Максимум последних собственных штрихов, которые вообще доступны для undo. */
export const DRAWING_UNDO_DEPTH = 30
/** Сколько активных чужих штрихов может быть после штриха, чтобы undo оставался доступным. */
export const DRAWING_UNDO_WINDOW = 100

export function createDrawingDocument(): TabletopDrawingDocument {
  return { strokes: [] }
}

export function normalizeDrawingDocument(
  document: TabletopDrawingDocument | undefined,
): TabletopDrawingDocument {
  if (!document || !Array.isArray(document.strokes))
    return createDrawingDocument()
  return document
}

export function createDrawingStrokeSeed(): number {
  const values = new Uint32Array(1)
  crypto.getRandomValues(values)
  return values[0]!
}

export function getDrawingUndoCandidate(
  strokes: readonly TabletopDrawingStroke[],
  peerId: string,
): TabletopDrawingStroke | null {
  const own = strokes.filter(stroke => stroke.authorPeerId === peerId)
  const recentOwn = own.slice(-DRAWING_UNDO_DEPTH)
  let candidate: TabletopDrawingStroke | null = null
  for (let i = recentOwn.length - 1; i >= 0; i--) {
    if (!recentOwn[i]!.undone) {
      candidate = recentOwn[i]!
      break
    }
  }
  if (!candidate)
    return null

  const candidateIndex = strokes.findIndex(stroke => stroke.id === candidate!.id)
  if (candidateIndex < 0)
    return null
  let laterActiveStrokes = 0
  for (let i = candidateIndex + 1; i < strokes.length; i++) {
    if (!strokes[i]!.undone)
      laterActiveStrokes++
  }
  return laterActiveStrokes <= DRAWING_UNDO_WINDOW
    ? candidate
    : null
}

export function canUndoDrawingStroke(
  strokes: readonly TabletopDrawingStroke[],
  peerId: string,
  strokeId: string,
): boolean {
  return getDrawingUndoCandidate(strokes, peerId)?.id === strokeId
}
