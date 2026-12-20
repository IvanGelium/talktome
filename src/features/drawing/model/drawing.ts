import type { TabletopDrawingBrushSettings, TabletopDrawingDocument, TabletopDrawingLayer, TabletopDrawingOperation, TabletopDrawingStroke } from '@/features/tabletop/types/session'
import { t } from '@/i18n'

export const DRAWING_SURFACE_WIDTH = 1280
export const DRAWING_SURFACE_HEIGHT = 960
export const MAX_DRAWING_STROKE_POINTS = 4096
export const MAX_DRAWING_LASSO_POINTS = 512
export const MIN_DRAWING_BRUSH_SIZE = 1
export const MAX_DRAWING_BRUSH_SIZE = 200
export const DRAWING_BASE_LAYER_ID = 'base'
export const DEFAULT_MAX_DRAWING_LAYERS = 4
export const DRAWING_MAX_LAYERS_LIMIT = 8
export const DEFAULT_DRAWING_BRUSH: TabletopDrawingBrushSettings = {
  color: '#1f2937',
  size: 16,
  hardness: 0.8,
  opacity: 1,
  stabilization: 0.2,
  pressure: 1,
}

/** Смешивает сырое давление пера с заданной чувствительностью. */
export function applyPressureSensitivity(pressure: number, sensitivity: number): number {
  const raw = Math.min(1, Math.max(0, Number.isFinite(pressure)
    ? pressure
    : 0))
  const amount = Math.min(1, Math.max(0, Number.isFinite(sensitivity)
    ? sensitivity
    : 1))
  return 1 - amount + raw * amount
}

/** Максимум последних собственных действий, которые вообще доступны для undo. */
export const DRAWING_UNDO_DEPTH = 30
/** Сколько активных чужих/любых штрихов может быть после действия, чтобы undo оставался доступным. */
export const DRAWING_UNDO_WINDOW = 100

export function createBaseDrawingLayer(): TabletopDrawingLayer {
  return {
    id: DRAWING_BASE_LAYER_ID,
    name: t('drawing.main'),
    visible: true,
    opacity: 1,
  }
}

export function createDrawingLayer(name: string): TabletopDrawingLayer {
  return {
    id: crypto.randomUUID(),
    name,
    visible: true,
    opacity: 1,
  }
}

export function createDrawingDocument(): TabletopDrawingDocument {
  return {
    operations: [],
    redoStacks: {},
    layers: [
      createBaseDrawingLayer(),
    ],
    maxLayers: DEFAULT_MAX_DRAWING_LAYERS,
  }
}

export function normalizeDrawingDocument(
  document: TabletopDrawingDocument | undefined,
): TabletopDrawingDocument {
  if (!document)
    return createDrawingDocument()
  if (Array.isArray(document.operations)) {
    if (!document.redoStacks || typeof document.redoStacks !== 'object')
      document.redoStacks = {}
    if (!Array.isArray(document.layers) || document.layers.length === 0) {
      document.layers = [
        createBaseDrawingLayer(),
      ]
    }
    else if (!document.layers.some(layer => layer.id === DRAWING_BASE_LAYER_ID)) {
      document.layers = [
        createBaseDrawingLayer(),
        ...document.layers,
      ]
    }
    if (!Number.isFinite(document.maxLayers))
      document.maxLayers = DEFAULT_MAX_DRAWING_LAYERS
    document.maxLayers = Math.min(DRAWING_MAX_LAYERS_LIMIT, Math.max(1, Math.round(document.maxLayers)))
    if (!document.layers.some(layer => layer.id === DRAWING_BASE_LAYER_ID)) {
      document.layers = [
        createBaseDrawingLayer(),
        ...document.layers,
      ]
    }
    if (document.layers.length > document.maxLayers)
      document.maxLayers = document.layers.length
    let changed = false
    document.operations = document.operations.map((operation) => {
      if (operation.layerId && document.layers.some(layer => layer.id === operation.layerId))
        return operation
      changed = true
      return { ...operation, layerId: DRAWING_BASE_LAYER_ID }
    })
    if (changed)
      document.operations = [...document.operations]
    return document
  }
  // Совместимость с сессиями, сохранёнными до появления lasso-операций.
  const legacy = document as unknown as { strokes?: Array<TabletopDrawingStroke & { kind?: 'stroke' }> }
  if (Array.isArray(legacy.strokes)) {
    return {
      operations: legacy.strokes.map(stroke => ({
        ...stroke,
        kind: 'stroke' as const,
        layerId: DRAWING_BASE_LAYER_ID,
      })),
      redoStacks: {},
      layers: [
        createBaseDrawingLayer(),
      ],
      maxLayers: DEFAULT_MAX_DRAWING_LAYERS,
    }
  }
  return createDrawingDocument()
}

export function getOperationLayerId(operation: TabletopDrawingOperation): string {
  return operation.layerId ?? DRAWING_BASE_LAYER_ID
}

export function layerHasActiveOperations(
  operations: readonly TabletopDrawingOperation[],
  layerId: string,
): boolean {
  return operations.some(operation => getOperationLayerId(operation) === layerId && !operation.undone)
}

export function createDrawingStrokeSeed(): number {
  const values = new Uint32Array(1)
  crypto.getRandomValues(values)
  return values[0]!
}

export function getDrawingUndoCandidate(
  operations: readonly TabletopDrawingOperation[],
  peerId: string,
): TabletopDrawingOperation | null {
  const own = operations.filter(operation => operation.authorPeerId === peerId)
  const recentOwn = own.slice(-DRAWING_UNDO_DEPTH)
  let candidate: TabletopDrawingOperation | null = null
  for (let i = recentOwn.length - 1; i >= 0; i--) {
    if (!recentOwn[i]!.undone) {
      candidate = recentOwn[i]!
      break
    }
  }
  if (!candidate)
    return null

  const candidateIndex = operations.findIndex(operation => operation.id === candidate!.id)
  if (candidateIndex < 0)
    return null
  let laterActiveOperations = 0
  for (let i = candidateIndex + 1; i < operations.length; i++) {
    if (!operations[i]!.undone)
      laterActiveOperations++
  }
  return laterActiveOperations <= DRAWING_UNDO_WINDOW
    ? candidate
    : null
}

export function canUndoDrawingOperation(
  operations: readonly TabletopDrawingOperation[],
  peerId: string,
  operationId: string,
): boolean {
  return getDrawingUndoCandidate(operations, peerId)?.id === operationId
}

export function hexToHsv(hex: string): { h: number, s: number, v: number } {
  const value = /^#([0-9a-f]{6})$/i.exec(hex)?.[1] ?? '1f2937'
  const r = Number.parseInt(value.slice(0, 2), 16) / 255
  const g = Number.parseInt(value.slice(2, 4), 16) / 255
  const b = Number.parseInt(value.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  let h = 0
  if (delta > 0) {
    if (max === r)
      h = ((g - b) / delta) % 6
    else if (max === g)
      h = (b - r) / delta + 2
    else
      h = (r - g) / delta + 4
    h *= 60
    if (h < 0)
      h += 360
  }
  return {
    h: h / 360,
    s: max === 0
      ? 0
      : delta / max,
    v: max,
  }
}

function countActiveOperationsAfter(operations: readonly TabletopDrawingOperation[], index: number): number {
  let count = 0
  for (let i = index + 1; i < operations.length; i++) {
    if (!operations[i]!.undone)
      count++
  }
  return count
}

export function getDrawingRedoCandidate(
  operations: readonly TabletopDrawingOperation[],
  redoStacks: Record<string, string[]> | undefined,
  peerId: string,
): TabletopDrawingOperation | null {
  const stack = redoStacks?.[peerId]
  const id = stack?.[stack.length - 1]
  if (!id)
    return null
  const index = operations.findIndex(operation => operation.id === id)
  if (index < 0)
    return null
  const operation = operations[index]!
  if (operation.authorPeerId !== peerId || !operation.undone)
    return null
  return countActiveOperationsAfter(operations, index) <= DRAWING_UNDO_WINDOW
    ? operation
    : null
}

export function canRedoDrawingOperation(
  operations: readonly TabletopDrawingOperation[],
  redoStacks: Record<string, string[]> | undefined,
  peerId: string,
  operationId: string,
): boolean {
  return getDrawingRedoCandidate(operations, redoStacks, peerId)?.id === operationId
}
