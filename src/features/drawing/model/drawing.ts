import type { TabletopDrawingDocument } from '@/features/tabletop/types/session'

export const DRAWING_SURFACE_WIDTH = 1280
export const DRAWING_SURFACE_HEIGHT = 960
export const MAX_DRAWING_STROKE_POINTS = 4096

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
