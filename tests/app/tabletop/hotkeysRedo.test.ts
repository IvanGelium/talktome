import { describe, expect, it } from 'vitest'
import { ARTIST_KEYBINDINGS, DEFAULT_KEYBINDINGS, serializeKeyEvent } from '@/features/tabletop/engine/hotkeys'

function keyEvent(ctrlKey: boolean, metaKey: boolean): KeyboardEvent {
  return {
    ctrlKey,
    metaKey,
    altKey: false,
    shiftKey: true,
    code: 'KeyZ',
  } as KeyboardEvent
}

describe('redo hotkeys', () => {
  it('maps Ctrl/Cmd+Shift+Z to redo', () => {
    expect(serializeKeyEvent(keyEvent(true, false))).toBe('Ctrl+Shift+KeyZ')
    expect(serializeKeyEvent(keyEvent(false, true))).toBe('Meta+Shift+KeyZ')
    expect(DEFAULT_KEYBINDINGS['Ctrl+Shift+KeyZ']).toBe('redo')
    expect(DEFAULT_KEYBINDINGS['Meta+Shift+KeyZ']).toBe('redo')
  })

  it('exposes artist-mode tool and layer shortcuts', () => {
    expect(ARTIST_KEYBINDINGS.KeyB).toBe('tool_pencil')
    expect(ARTIST_KEYBINDINGS.KeyE).toBe('tool_eraser')
    expect(ARTIST_KEYBINDINGS.KeyS).toBe('tool_smudge')
    expect(ARTIST_KEYBINDINGS.KeyG).toBe('tool_fill')
    expect(ARTIST_KEYBINDINGS.KeyL).toBe('tool_lasso')
    expect(ARTIST_KEYBINDINGS.KeyI).toBe('tool_eyedropper')
    expect(ARTIST_KEYBINDINGS['Ctrl+KeyN']).toBe('new_layer')
    expect(ARTIST_KEYBINDINGS.BracketLeft).toBe('brush_size_down')
    expect(ARTIST_KEYBINDINGS.BracketRight).toBe('brush_size_up')
  })
})
