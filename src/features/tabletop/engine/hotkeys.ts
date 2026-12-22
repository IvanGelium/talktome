export type TabletopActionId
  = | 'tool_hand'
    | 'tool_paint'
    | 'tool_ruler'
    | 'flip_selected'
    | 'move_selected'
    | 'rotate_cw'
    | 'rotate_ccw'
    | 'take_to_hand'
    | 'group_stack'
    | 'select_all'
    | 'delete_selected'
    | 'undo'
    | 'redo'
    | 'tool_pencil'
    | 'tool_eraser'
    | 'tool_smudge'
    | 'tool_lasso'
    | 'tool_fill'
    | 'tool_eyedropper'
    | 'new_layer'
    | 'brush_size_down'
    | 'brush_size_up'
    | 'toggle_fullscreen'
    | 'cancel_action'

// Комбинация хранится в формате "Ctrl+KeyZ", "Shift+KeyF", "KeyE", "Escape"
export type KeybindingMap = Record<string, TabletopActionId>

export const DEFAULT_KEYBINDINGS: KeybindingMap = {
  'Digit1': 'tool_hand',
  'Digit2': 'tool_paint',
  'Digit3': 'tool_ruler',
  'KeyF': 'flip_selected',
  'KeyG': 'move_selected',
  'KeyE': 'rotate_cw',
  'KeyQ': 'rotate_ccw',
  'KeyH': 'take_to_hand',
  'KeyS': 'group_stack',
  'Ctrl+KeyA': 'select_all',
  'Meta+KeyA': 'select_all',
  'Delete': 'delete_selected',
  'Backspace': 'delete_selected',
  'Ctrl+KeyZ': 'undo',
  'Meta+KeyZ': 'undo', // Cmd+Z для macOS
  'Ctrl+Shift+KeyZ': 'redo',
  'Meta+Shift+KeyZ': 'redo',
  'F11': 'toggle_fullscreen',
  'Escape': 'cancel_action',
}

export function serializeKeyEvent(e: KeyboardEvent): string {
  const parts: string[] = []
  if (e.ctrlKey)
    parts.push('Ctrl')
  if (e.metaKey)
    parts.push('Meta')
  if (e.altKey)
    parts.push('Alt')
  if (e.shiftKey)
    parts.push('Shift')
  parts.push(e.code)
  return parts.join('+')
}

const NON_TEXT_INPUT_TYPES = new Set([
  'range',
  'checkbox',
  'radio',
  'color',
  'file',
  'button',
  'submit',
  'reset',
  'image',
])

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement))
    return false
  if (target.isContentEditable)
    return true
  const tag = target.tagName
  if (tag === 'TEXTAREA')
    return true
  if (tag === 'INPUT') {
    const type = (target as HTMLInputElement).type.toLowerCase()
    return !NON_TEXT_INPUT_TYPES.has(type)
  }
  if (tag === 'SELECT')
    return false
  return false
}

/** Горячие клавиши, активные только в художественном режиме. */
export const ARTIST_KEYBINDINGS: KeybindingMap = {
  'Digit1': 'tool_hand',
  'Digit2': 'tool_paint',
  'Digit3': 'tool_ruler',
  'KeyB': 'tool_pencil',
  'KeyE': 'tool_eraser',
  'KeyS': 'tool_smudge',
  'KeyG': 'tool_fill',
  'KeyL': 'tool_lasso',
  'KeyI': 'tool_eyedropper',
  'BracketLeft': 'brush_size_down',
  'BracketRight': 'brush_size_up',
  'Ctrl+KeyN': 'new_layer',
  'Meta+KeyN': 'new_layer',
  'Ctrl+Alt+KeyN': 'new_layer',
  'Meta+Alt+KeyN': 'new_layer',
  'Ctrl+KeyZ': 'undo',
  'Meta+KeyZ': 'undo',
  'Ctrl+Shift+KeyZ': 'redo',
  'Meta+Shift+KeyZ': 'redo',
  'Delete': 'delete_selected',
  'Backspace': 'delete_selected',
  'F11': 'toggle_fullscreen',
  'Escape': 'cancel_action',
}
