import type { TabletopDrawingLayer } from '@/features/tabletop/types/session'
import { describe, expect, it } from 'vitest'
import {
  createDrawingDocument,
  DRAWING_BASE_LAYER_ID,
  getOperationLayerId,
  layerHasActiveOperations,
  normalizeDrawingDocument,
} from '@/features/drawing/model/drawing'
import { validateTabletopCommand } from '@/features/tabletop/engine/authority'
import { applyCommandToSession } from '@/features/tabletop/engine/commands'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'

function guestSession() {
  const session = createDefaultSession('host')
  session.playerSlots[1]!.peerId = 'guest'
  return session
}

function layer(id: string, name = id): TabletopDrawingLayer {
  return { id, name, visible: true, opacity: 1 }
}

describe('drawing layers', () => {
  it('starts with an immutable base layer and respects the default max', () => {
    const session = guestSession()
    expect(session.drawing.layers).toEqual([
      {
        id: DRAWING_BASE_LAYER_ID,
        name: 'Основной',
        visible: true,
        opacity: 1,
      },
    ])
    expect(session.drawing.maxLayers).toBe(4)
  })

  it('lets any player add, rename, hide, set opacity, and reorder layers', () => {
    const session = guestSession()
    const top = layer('top', 'Верхний')
    expect(validateTabletopCommand(session, 'guest', {
      type: 'add_drawing_layer',
      layer: top,
      afterId: DRAWING_BASE_LAYER_ID,
    })).toBeNull()
    applyCommandToSession(session, { type: 'add_drawing_layer', layer: top, afterId: DRAWING_BASE_LAYER_ID })
    expect(session.drawing.layers.map(item => item.id)).toEqual(['base', 'top'])

    expect(validateTabletopCommand(session, 'guest', {
      type: 'update_drawing_layer',
      id: 'top',
      patch: { name: 'Слой 1', visible: false, opacity: 0.5 },
    })).toBeNull()
    applyCommandToSession(session, {
      type: 'update_drawing_layer',
      id: 'top',
      patch: { name: 'Слой 1', visible: false, opacity: 0.5 },
    })
    expect(session.drawing.layers[1]).toMatchObject({ name: 'Слой 1', visible: false, opacity: 0.5 })

    applyCommandToSession(session, { type: 'move_drawing_layer', id: 'top', direction: 'down' })
    expect(session.drawing.layers.map(item => item.id)).toEqual(['top', 'base'])
    applyCommandToSession(session, { type: 'move_drawing_layer', id: 'top', direction: 'up' })
    expect(session.drawing.layers.map(item => item.id)).toEqual(['base', 'top'])
  })

  it('enforces max layers and allows changing the max only by the host', () => {
    const session = guestSession()
    for (let i = 0; i < 3; i++) {
      applyCommandToSession(session, {
        type: 'add_drawing_layer',
        layer: layer(`l${i}`),
        afterId: 'base',
      })
    }
    expect(session.drawing.layers).toHaveLength(4)
    expect(validateTabletopCommand(session, 'guest', {
      type: 'add_drawing_layer',
      layer: layer('overflow'),
      afterId: 'base',
    })).toContain('лимит')

    expect(validateTabletopCommand(session, 'guest', { type: 'update_drawing_max_layers', maxLayers: 6 }))
      .toContain('только мастер')
    expect(validateTabletopCommand(session, 'host', { type: 'update_drawing_max_layers', maxLayers: 1 }))
      .toContain('меньше')
    expect(validateTabletopCommand(session, 'host', { type: 'update_drawing_max_layers', maxLayers: 6 })).toBeNull()
    applyCommandToSession(session, { type: 'update_drawing_max_layers', maxLayers: 6 })
    expect(validateTabletopCommand(session, 'guest', {
      type: 'add_drawing_layer',
      layer: layer('extra'),
      afterId: 'base',
    })).toBeNull()
  })

  it('protects the base layer and lets non-base layers be removed only when empty', () => {
    const session = guestSession()
    const top = layer('top')
    applyCommandToSession(session, { type: 'add_drawing_layer', layer: top, afterId: 'base' })
    session.drawing.operations.push({
      id: 'stroke',
      kind: 'stroke',
      layerId: 'top',
      authorPeerId: 'guest',
      tool: 'pencil',
      seed: 1,
      points: [
        { x: 0.5, y: 0.5, p: 1, dt: 0 },
      ],
    })
    expect(layerHasActiveOperations(session.drawing.operations, 'top')).toBe(true)
    expect(validateTabletopCommand(session, 'guest', { type: 'remove_drawing_layer', id: DRAWING_BASE_LAYER_ID }))
      .toContain('Базовый')
    expect(validateTabletopCommand(session, 'guest', { type: 'remove_drawing_layer', id: 'top' }))
      .toContain('не пуст')
    session.drawing.operations[0]!.undone = true
    expect(validateTabletopCommand(session, 'guest', { type: 'remove_drawing_layer', id: 'top' })).toBeNull()
    applyCommandToSession(session, { type: 'remove_drawing_layer', id: 'top' })
    expect(session.drawing.layers.map(item => item.id)).toEqual(['base'])
    expect(session.drawing.operations).toEqual([])
  })

  it('migrates old unlayered operations into the base layer and validates clip polygons', () => {
    const doc = createDrawingDocument()
    doc.operations.push({
      id: 'old',
      kind: 'stroke',
      authorPeerId: 'host',
      tool: 'pencil',
      seed: 1,
      points: [
        { x: 0.5, y: 0.5, p: 1, dt: 0 },
      ],
    })
    const normalized = normalizeDrawingDocument(doc)
    expect(normalized.layers).toHaveLength(1)
    expect(getOperationLayerId(normalized.operations[0]!)).toBe('base')
    expect(normalized.operations[0]!.layerId).toBe('base')

    const session = guestSession()
    const stroke = normalized.operations[0]!
    if (stroke.kind !== 'stroke')
      throw new Error('Expected stroke migration')
    expect(validateTabletopCommand(session, 'host', {
      type: 'draw_stroke',
      stroke: {
        ...stroke,
        clip: [
          { x: 0.1, y: 0.1 },
          { x: 0.4, y: 0.1 },
          { x: 0.4, y: 0.4 },
        ],
      },
    })).toBeNull()
    expect(validateTabletopCommand(session, 'host', {
      type: 'draw_stroke',
      stroke: {
        ...stroke,
        clip: [
          { x: 0.1, y: 0.1 },
          { x: 2, y: 0.1 },
          { x: 0.4, y: 0.4 },
        ],
      },
    })).toContain('области')
  })
})
