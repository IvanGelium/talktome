import { afterEach, describe, expect, it, vi } from 'vitest'
import { ARTIST_KEYBINDINGS, DEFAULT_KEYBINDINGS, isTypingTarget, serializeKeyEvent } from '@/features/tabletop/engine/hotkeys'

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

  it('maps Delete/Backspace to delete_selected in game and artist modes', () => {
    for (const bindings of [DEFAULT_KEYBINDINGS, ARTIST_KEYBINDINGS]) {
      expect(bindings.Delete).toBe('delete_selected')
      expect(bindings.Backspace).toBe('delete_selected')
    }
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('hotkey focus guard', () => {
  it('does not treat range/checkbox/select as text entry, but still blocks text and number inputs', () => {
    class FakeHTMLElement {
      tagName: string
      type: string
      isContentEditable = false
      constructor(tagName: string, type = 'text') {
        this.tagName = tagName
        this.type = type
      }
    }
    vi.stubGlobal('HTMLElement', FakeHTMLElement)
    const make = (tagName: string, type?: string) => new FakeHTMLElement(tagName, type) as unknown as HTMLElement
    expect(isTypingTarget(make('INPUT', 'range'))).toBe(false)
    expect(isTypingTarget(make('INPUT', 'checkbox'))).toBe(false)
    expect(isTypingTarget(make('SELECT'))).toBe(false)
    expect(isTypingTarget(make('INPUT', 'number'))).toBe(true)
    expect(isTypingTarget(make('INPUT', 'text'))).toBe(true)
    expect(isTypingTarget(make('TEXTAREA'))).toBe(true)
  })
})
