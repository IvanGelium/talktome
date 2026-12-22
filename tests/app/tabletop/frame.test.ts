import type { PlacedChip, PlacedField, TabletopFrame } from '@/features/tabletop/types/session'
import { describe, expect, it } from 'vitest'
import { validateTabletopCommand } from '@/features/tabletop/engine/authority'
import { applyCommandToSession, buildInverseCommand } from '@/features/tabletop/engine/commands'
import { hitTestTopEntity } from '@/features/tabletop/engine/hitTest'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'
import { createEmptyFrameSide, DEFAULT_FRAME_TEXT_STYLE, fitFrameToImage, frameTextTint, getFrameTextCanvasSize, isFrameSize, normalizeFrame, wrapFrameTextLines } from '@/features/tabletop/model/frame'

function makeFrame(id = 'frame-1', patch: Partial<TabletopFrame> = {}): TabletopFrame {
  return {
    instanceId: id,
    entityType: 'frame',
    name: 'Фрейм',
    worldPos: { x: 0, y: 0 },
    size: { x: 8, y: 11 },
    rotation: 0,
    zIndex: 0,
    color: '#f2ead8',
    front: {
      contentType: 'text',
      text: '',
      textStyle: { ...DEFAULT_FRAME_TEXT_STYLE },
    },
    back: createEmptyFrameSide(),
    isFlipped: false,
    playersCanControl: false,
    playersCanEdit: false,
    ...patch,
  }
}

function sessionWithGuest() {
  const session = createDefaultSession('host')
  session.playerSlots[1]!.peerId = 'guest'
  return session
}

describe('frame model', () => {
  it('fits images to integer sizes with a maximum side of 10 units', () => {
    expect(fitFrameToImage(300, 150)).toEqual({ x: 10, y: 5 })
    expect(fitFrameToImage(100, 300)).toEqual({ x: 3, y: 10 })
    expect(fitFrameToImage(10000, 1)).toEqual({ x: 10, y: 1 })
    expect(Object.values(fitFrameToImage(733, 971)).every(Number.isInteger)).toBe(true)
    expect(isFrameSize({ x: 8, y: 11 })).toBe(true)
    expect(isFrameSize({ x: 8.5, y: 11 })).toBe(false)
  })

  it('wraps text by words, preserves paragraphs, and breaks overly long words', () => {
    expect(wrapFrameTextLines('one two three', value => value.length, 8)).toEqual(['one two', 'three'])
    expect(wrapFrameTextLines('a\n\nb', value => value.length, 8)).toEqual(['a', '', 'b'])
    expect(wrapFrameTextLines('abcdefghij', value => value.length, 4)).toEqual(['abcd', 'efgh', 'ij'])
  })

  it('bakes text for the frame aspect instead of stretching the default texture', () => {
    expect(getFrameTextCanvasSize({ x: 8, y: 11 })).toEqual({ x: 512, y: 704 })
    // Фрейм 8×1: canvas 512×64, текст вписывается в него, а не сжимается в полоску.
    expect(getFrameTextCanvasSize({ x: 8, y: 1 })).toEqual({ x: 512, y: 64 })
    expect(getFrameTextCanvasSize({ x: 14, y: 12 })).toEqual({ x: 896, y: 768 })
    // Пропорции canvas совпадают с пропорциями фрейма.
    expect(512 / 64).toBe(8 / 1)
    expect(896 / 768).toBe(14 / 12)
    // Огромный фрейм ограничен по максимальной стороне, но не искажён.
    const huge = getFrameTextCanvasSize({ x: 200, y: 100 })
    expect(Math.max(huge.x, huge.y)).toBe(2048)
    expect(huge.x / huge.y).toBe(2)
  })

  it('chooses a contrasting text tint for frame colors', () => {
    expect(frameTextTint('#f2ead8')[0]).toBeLessThan(0.5)
    expect(frameTextTint('#24334d')[0]).toBeGreaterThan(0.5)
  })

  it('migrates legacy one-sided frame fields into front/back sides', () => {
    const legacy = {
      instanceId: 'legacy',
      entityType: 'frame',
      name: 'Legacy',
      worldPos: { x: 0, y: 0 },
      size: { x: 8, y: 11 },
      rotation: 0,
      zIndex: 0,
      color: '#f2ead8',
      contentType: 'text',
      text: 'old note',
      imageAssetKey: 'old-asset',
    } as unknown as TabletopFrame
    const normalized = normalizeFrame(legacy)
    expect(normalized.front).toMatchObject({ contentType: 'text', text: 'old note', imageAssetKey: 'old-asset' })
    expect(normalized.back.contentType).toBe('empty')
    expect(normalized.isFlipped).toBe(false)
  })
})

describe('frame commands', () => {
  it('allows only the master to add, update, remove, move, and rotate frames', () => {
    const session = sessionWithGuest()
    const frame = makeFrame()
    expect(validateTabletopCommand(session, 'host', { type: 'add_frame', frame })).toBeNull()
    expect(validateTabletopCommand(session, 'guest', {
      type: 'add_frame',
      frame: makeFrame('frame-2'),
    }))
      .toContain('только мастер')
    applyCommandToSession(session, { type: 'add_frame', frame })
    expect(validateTabletopCommand(session, 'guest', {
      type: 'update_frame',
      id: frame.instanceId,
      patch: { color: '#000000' },
    })).toContain('только мастер')
    expect(validateTabletopCommand(session, 'host', {
      type: 'update_frame',
      id: frame.instanceId,
      patch: {
        size: { x: 8.5, y: 11 },
      },
    })).toContain('целым')
    expect(validateTabletopCommand(session, 'host', {
      type: 'update_frame',
      id: frame.instanceId,
      patch: {
        size: { x: 10, y: 5 },
        front: {
          contentType: 'text',
          text: 'привет',
          textStyle: { ...DEFAULT_FRAME_TEXT_STYLE },
        },
      },
    })).toBeNull()
    expect(validateTabletopCommand(session, 'guest', {
      type: 'move_entities',
      updates: [
        {
          id: frame.instanceId,
          kind: 'frame',
          x: 1,
          y: 2,
        },
      ],
    })).toContain('только мастер')
    expect(validateTabletopCommand(session, 'guest', {
      type: 'rotate_entities',
      updates: [
        { id: frame.instanceId, kind: 'frame', rotation: 45 },
      ],
    })).toContain('только мастер')
    expect(validateTabletopCommand(session, 'guest', { type: 'remove_frame', instanceId: frame.instanceId }))
      .toContain('только мастер')
  })

  it('grants player control and editing only through the matching flags', () => {
    const session = sessionWithGuest()
    const frame = makeFrame('frame-player')
    applyCommandToSession(session, { type: 'add_frame', frame })
    const stored = session.frames[0]!

    stored.playersCanControl = true
    expect(validateTabletopCommand(session, 'guest', {
      type: 'move_entities',
      updates: [
        {
          id: 'frame-player',
          kind: 'frame',
          x: 1,
          y: 2,
        },
      ],
    })).toBeNull()
    expect(validateTabletopCommand(session, 'guest', {
      type: 'rotate_entities',
      updates: [
        { id: 'frame-player', kind: 'frame', rotation: 45 },
      ],
    })).toBeNull()
    expect(validateTabletopCommand(session, 'guest', {
      type: 'update_frame',
      id: 'frame-player',
      patch: { isFlipped: true },
    })).toBeNull()
    expect(validateTabletopCommand(session, 'guest', {
      type: 'update_frame',
      id: 'frame-player',
      patch: {
        front: {
          contentType: 'text',
          text: 'edit',
          textStyle: { ...DEFAULT_FRAME_TEXT_STYLE },
        },
      },
    })).toContain('только мастер')
    expect(validateTabletopCommand(session, 'guest', {
      type: 'update_frame',
      id: 'frame-player',
      patch: { playersCanEdit: true },
    })).toContain('только мастер')

    stored.playersCanControl = false
    stored.playersCanEdit = true
    expect(validateTabletopCommand(session, 'guest', {
      type: 'update_frame',
      id: 'frame-player',
      patch: {
        front: {
          contentType: 'text',
          text: 'edited by player',
          textStyle: { ...DEFAULT_FRAME_TEXT_STYLE },
        },
      },
    })).toBeNull()
    expect(validateTabletopCommand(session, 'guest', {
      type: 'move_entities',
      updates: [
        {
          id: 'frame-player',
          kind: 'frame',
          x: 1,
          y: 2,
        },
      ],
    })).toContain('только мастер')
    expect(validateTabletopCommand(session, 'guest', {
      type: 'remove_frame',
      instanceId: 'frame-player',
    })).toContain('только мастер')
  })

  it('applies frame lifecycle, inverse undo, and transform commands', () => {
    const session = sessionWithGuest()
    const frame = makeFrame('frame-a')
    applyCommandToSession(session, { type: 'add_frame', frame })
    expect(session.frames).toHaveLength(1)
    expect(buildInverseCommand(session, {
      type: 'add_frame',
      frame: makeFrame('frame-b'),
    }))
      .toEqual({ type: 'remove_frame', instanceId: 'frame-b' })
    expect(buildInverseCommand(session, { type: 'remove_frame', instanceId: 'frame-a' }))
      .toMatchObject({
        type: 'add_frame',
        frame: { instanceId: 'frame-a' },
      })

    applyCommandToSession(session, {
      type: 'update_frame',
      id: 'frame-a',
      patch: {
        front: {
          contentType: 'text',
          text: 'hello',
          textStyle: { ...DEFAULT_FRAME_TEXT_STYLE },
        },
      },
    })
    expect(session.frames[0]).toMatchObject({
      front: { text: 'hello', contentType: 'text' },
    })
    applyCommandToSession(session, {
      type: 'move_entities',
      updates: [
        {
          id: 'frame-a',
          kind: 'frame',
          x: 5,
          y: 6,
        },
      ],
    })
    applyCommandToSession(session, {
      type: 'rotate_entities',
      updates: [
        { id: 'frame-a', kind: 'frame', rotation: 45 },
      ],
    })
    expect(session.frames[0]).toMatchObject({
      worldPos: { x: 5, y: 6 },
      rotation: 45,
    })

    applyCommandToSession(session, { type: 'remove_frame', instanceId: 'frame-a' })
    expect(session.frames).toEqual([])
  })

  it('hit-tests frames above fields and below chips', () => {
    const session = createDefaultSession('host')
    const field: PlacedField = {
      instanceId: 'field-1',
      packInstanceId: '',
      name: 'Поле',
      fieldAssetKey: 'asset',
      patternType: 'stretch',
      worldPos: { x: 0, y: 0 },
      size: { x: 12, y: 12 },
      rotation: 0,
      zIndex: 0,
      locked: false,
    }
    const frame = makeFrame('frame-1', {
      worldPos: { x: 0, y: 0 },
      size: { x: 8, y: 11 },
    })
    const chip = {
      instanceId: 'chip-1',
      entityType: 'chip',
      worldPos: { x: 4, y: 5 },
      rotation: 0,
      config: { aspectW: 2, aspectH: 2, scale: 1 },
      zIndex: 0,
    } as unknown as PlacedChip
    session.fields.push(field)
    session.frames.push(frame)
    session.chips.push(chip)
    expect(hitTestTopEntity(session, { x: 4, y: 5 }, { ignoreLockedFields: true })?.kind).toBe('chip')
    session.chips = []
    expect(hitTestTopEntity(session, { x: 4, y: 5 }, { ignoreLockedFields: true })?.kind).toBe('frame')
    session.frames = []
    expect(hitTestTopEntity(session, { x: 4, y: 5 }, { ignoreLockedFields: true })?.kind).toBe('field')
  })
})
