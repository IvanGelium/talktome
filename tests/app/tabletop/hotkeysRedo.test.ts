import { describe, expect, it } from 'vitest'
import { DEFAULT_KEYBINDINGS, serializeKeyEvent } from '@/features/tabletop/engine/hotkeys'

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
})
