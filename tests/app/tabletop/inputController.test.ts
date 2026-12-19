import type { KeybindingMap } from '@/features/tabletop/engine/hotkeys'
import type { TabletopInputHost } from '@/features/tabletop/engine/inputController'
import type { TabletopAppState } from '@/features/tabletop/model/appState'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Camera2D } from '@/features/tabletop/engine/camera2d'
import { TabletopInputController } from '@/features/tabletop/engine/inputController'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'

function makeState(): TabletopAppState {
  return {
    session: createDefaultSession('host'),
    localPeerId: 'host',
    activeTool: 'hand',
    drawingTool: 'pencil',
    drawingBrush: {
      color: '#1f2937',
      size: 16,
      hardness: 0.8,
      opacity: 1,
    },
    activeDrawingLayerId: 'base',
    drawingFillTolerance: 0.12,
    selectedIds: [],
    contextMenu: {
      visible: false,
      screenX: 0,
      screenY: 0,
      worldPos: { x: 0, y: 0 },
      mode: 'tool',
      inspectedTarget: null,
    },
    ghostMove: {
      active: false,
      anchorWorld: { x: 0, y: 0 },
      currentWorld: { x: 0, y: 0 },
      screenX: 0,
      screenY: 0,
      path: null,
    },
    stackPopup: {
      visible: false,
      mode: 'draw',
      targetStackId: '',
      screenX: 0,
      screenY: 0,
      count: 1,
      maxCount: 1,
    },
    isHoveringHandZone: false,
    editingChipId: null,
    ruler: {
      active: false,
      shape: 'line',
      startWorld: { x: 0, y: 0 },
      endWorld: { x: 0, y: 0 },
      screenX: 0,
      screenY: 0,
      path: null,
    },
    peek: {
      targetSlotId: null,
      hand: null,
      loading: false,
      active: [],
      mode: 'all',
      randomIndex: null,
    },
  }
}

function createEventTarget() {
  const listeners = new Map<string, Set<(event: any) => void>>()
  return {
    listeners,
    addEventListener(type: string, listener: (event: any) => void) {
      const handlers = listeners.get(type) ?? new Set()
      handlers.add(listener)
      listeners.set(type, handlers)
    },
    removeEventListener(type: string, listener: (event: any) => void) {
      listeners.get(type)?.delete(listener)
    },
    dispatch(type: string, event: any) {
      for (const listener of this.listeners.get(type) ?? [])
        listener(event)
    },
  }
}

function createCanvas() {
  return {
    ...createEventTarget(),
    getBoundingClientRect: () => ({
      left: 0,
      top: 0,
      width: 100,
      height: 100,
    }),
    setPointerCapture: vi.fn(),
    releasePointerCapture: vi.fn(),
  }
}

function makeHost(overrides: Partial<TabletopInputHost> = {}): TabletopInputHost {
  return {
    state: makeState(),
    camera: new Camera2D(),
    keybindings: {} as KeybindingMap,
    dispatch: vi.fn(),
    handleKeyboardAction: vi.fn(),
    invalidateRender: vi.fn(),
    beginDrawingStroke: vi.fn(),
    continueDrawingStroke: vi.fn(),
    endDrawingStroke: vi.fn(),
    canMergeSelectedIntoStack: vi.fn(() => false),
    canMergeSelectedWithChip: vi.fn(() => false),
    takeCarriedChipsToHand: vi.fn(),
    cancelGhostMove: vi.fn(),
    commitGhostMove: vi.fn(),
    mergeSelectedWithChip: vi.fn(),
    drawFromStackToGhost: vi.fn(),
    mergeSelectedIntoStack: vi.fn(),
    startGhostMove: vi.fn(),
    ...overrides,
  }
}

function createKeyboardEvent(code: string) {
  return {
    code,
    target: null,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    preventDefault: vi.fn(),
  }
}

function createPointerEvent(button: number, clientX: number, clientY: number) {
  return {
    button,
    clientX,
    clientY,
    pointerId: 1,
    shiftKey: false,
    pressure: 0.7,
    pointerType: 'pen',
    timeStamp: 100,
    preventDefault: vi.fn(),
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('tabletop input controller', () => {
  it('binds keyboard listeners and routes configured actions to the host', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost({
      keybindings: { KeyF: 'flip_selected' },
    })
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()

    controller.bind(canvas as unknown as HTMLCanvasElement)
    windowTarget.dispatch('keydown', createKeyboardEvent('KeyF'))

    expect(host.handleKeyboardAction).toHaveBeenCalledWith('flip_selected')

    controller.unbind()
    windowTarget.dispatch('keydown', createKeyboardEvent('KeyF'))
    expect(host.handleKeyboardAction).toHaveBeenCalledTimes(1)
  })

  it('pans with Space + primary pointer and stops panning on release', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()

    controller.bind(canvas as unknown as HTMLCanvasElement)
    windowTarget.dispatch('keydown', createKeyboardEvent('Space'))
    canvas.dispatch('pointerdown', createPointerEvent(0, 50, 50))
    canvas.dispatch('pointermove', createPointerEvent(0, 60, 50))

    expect(host.camera.targetX).toBeLessThan(0)
    expect(canvas.setPointerCapture).toHaveBeenCalledWith(1)

    const panX = host.camera.targetX
    canvas.dispatch('pointerup', createPointerEvent(0, 60, 50))
    canvas.dispatch('pointermove', createPointerEvent(0, 70, 50))
    expect(host.camera.targetX).toBe(panX)
  })

  it('creates a selection box on an empty primary click and clears it on release', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()

    controller.bind(canvas as unknown as HTMLCanvasElement)
    canvas.dispatch('pointerdown', createPointerEvent(0, 50, 50))
    expect(controller.selectionBox).toEqual({
      start: { x: 0, y: 0 },
      end: { x: 0, y: 0 },
    })

    canvas.dispatch('pointermove', createPointerEvent(0, 70, 70))
    expect(controller.selectionBox?.end).toEqual({ x: 1, y: 1 })

    canvas.dispatch('pointerup', createPointerEvent(0, 70, 70))
    expect(controller.selectionBox).toBeNull()
    expect(host.state.selectedIds).toEqual([])
  })

  it('zooms the camera with the wheel', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    const preventDefault = vi.fn()

    controller.bind(canvas as unknown as HTMLCanvasElement)
    canvas.dispatch('wheel', {
      deltaY: -100,
      clientX: 50,
      clientY: 50,
      preventDefault,
    })

    expect(preventDefault).toHaveBeenCalled()
    expect(host.camera.targetZoom).toBeGreaterThan(20)
  })
  it('routes pointer strokes to the drawing host when the paint tool is active', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    host.state.activeTool = 'paint'
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()

    controller.bind(canvas as unknown as HTMLCanvasElement)
    canvas.dispatch('pointerdown', createPointerEvent(0, 20, 30))
    canvas.dispatch('pointermove', {
      ...createPointerEvent(0, 30, 40),
      timeStamp: 112,
    })
    canvas.dispatch('pointerup', {
      ...createPointerEvent(0, 30, 40),
      timeStamp: 120,
    })

    expect(host.beginDrawingStroke).toHaveBeenCalledTimes(1)
    expect(host.continueDrawingStroke).toHaveBeenCalledTimes(1)
    expect(host.endDrawingStroke).toHaveBeenCalledTimes(1)
    expect(canvas.setPointerCapture).toHaveBeenCalledWith(1)
    expect(canvas.releasePointerCapture).toHaveBeenCalledWith(1)
  })
})
