import type { KeybindingMap } from '@/features/tabletop/engine/hotkeys'
import type { TabletopInputHost } from '@/features/tabletop/engine/inputController'
import type { TabletopAppState } from '@/features/tabletop/model/appState'
import type { ChipStackItem } from '@/features/tabletop/types/session'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Camera2D } from '@/features/tabletop/engine/camera2d'
import { TabletopInputController } from '@/features/tabletop/engine/inputController'
import { createBattle } from '@/features/tabletop/model/battle'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'
import { createEmptyFrameSide } from '@/features/tabletop/model/frame'
import { makeChip, makeStack } from './fixtures'

function makeState(): TabletopAppState {
  return {
    session: createDefaultSession('host'),
    localPeerId: 'host',
    activeTool: 'hand',
    tabletopMode: 'party',
    frameCreateMode: false,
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
    hoveredId: null,
    hoveredHandItemId: null,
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
      dragStartWorld: { x: 0, y: 0 },
      currentWorld: { x: 0, y: 0 },
      screenX: 0,
      screenY: 0,
      path: null,
      line: null,
    },
    stackPopup: {
      visible: false,
      mode: 'draw',
      targetStackId: '',
      screenX: 0,
      screenY: 0,
      count: 1,
      maxCount: 1,
      direction: 'top',
      recommendedHandSize: 6,
      recommendedRadius: 0,
      fullRadius: 0,
    },
    isHoveringHandZone: false,
    editingChipId: null,
    editingHeroChipId: null,
    battleHoveredChipId: null,
    battleHoveredStageChipId: null,
    battleDrawerOpen: false,
    editingFrameId: null,
    editingFrameContent: null,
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
      revealedItemIds: [],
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
    setTimeout: (handler: (...args: any[]) => void, timeout?: number) => globalThis.setTimeout(handler, timeout),
    clearTimeout: (id: number | ReturnType<typeof setTimeout>) => globalThis.clearTimeout(id as never),
    setInterval: (handler: (...args: any[]) => void, timeout?: number) => globalThis.setInterval(handler, timeout),
    clearInterval: (id: number | ReturnType<typeof setInterval>) => globalThis.clearInterval(id as never),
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
    pointerWorld: { x: 0, y: 0 },
    pointerScreen: { x: 0, y: 0 },
    camera: new Camera2D(),
    keybindings: {} as KeybindingMap,
    dispatch: vi.fn(),
    handleKeyboardAction: vi.fn(),
    invalidateRender: vi.fn(),
    pingAt: vi.fn(),
    beginDrawingStroke: vi.fn(),
    continueDrawingStroke: vi.fn(),
    endDrawingStroke: vi.fn(),
    canMergeSelectedIntoStack: vi.fn(() => false),
    canMergeSelectedWithChip: vi.fn(() => false),
    takeCarriedChipsToHand: vi.fn(),
    cancelGhostMove: vi.fn(),
    commitGhostMove: vi.fn(),
    commitGhostLineLayout: vi.fn(),
    mergeSelectedWithChip: vi.fn(),
    drawFromStackToGhost: vi.fn(),
    shuffleStackById: vi.fn(),
    splitStackInHalf: vi.fn(),
    takeChipToHand: vi.fn(),
    drawStackTopToHand: vi.fn(),
    mergeSelectedIntoStack: vi.fn(),
    startGhostMove: vi.fn(),
    flipHandItem: vi.fn(),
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
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('tabletop input controller', () => {
  it('pings on Alt+click on an empty table point but not on a chip or with another tool', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    host.camera.x = 25
    host.camera.y = 15
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)

    canvas.dispatch('pointerdown', {
      ...createPointerEvent(0, 50, 50),
      altKey: true,
    })
    expect(host.pingAt).toHaveBeenCalledWith({ x: 25, y: 15 })

    host.state.session!.chips.push(makeChip('chip-1', {
      worldPos: { x: 25, y: 15 },
    }))
    ;(host.pingAt as ReturnType<typeof vi.fn>).mockClear()
    canvas.dispatch('pointerdown', {
      ...createPointerEvent(0, 50, 50),
      altKey: true,
    })
    expect(host.pingAt).not.toHaveBeenCalled()

    host.state.session!.chips = []
    host.state.activeTool = 'ruler'
    canvas.dispatch('pointerdown', {
      ...createPointerEvent(0, 50, 50),
      altKey: true,
    })
    expect(host.pingAt).not.toHaveBeenCalled()
    controller.unbind()
  })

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

    expect(host.handleKeyboardAction).toHaveBeenCalledWith('flip_selected', expect.objectContaining({ shift: false }))

    controller.unbind()
    windowTarget.dispatch('keydown', createKeyboardEvent('KeyF'))
    expect(host.handleKeyboardAction).toHaveBeenCalledTimes(1)
  })

  it('flips a hovered hand item with F instead of the selected tabletop entity', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost({
      keybindings: { KeyF: 'flip_selected' },
    })
    host.state.hoveredHandItemId = 'hand-item'
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)

    windowTarget.dispatch('keydown', createKeyboardEvent('KeyF'))

    expect(host.flipHandItem).toHaveBeenCalledWith('hand-item')
    expect(host.handleKeyboardAction).not.toHaveBeenCalled()
    controller.unbind()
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

  it('creates a frame from a dragged rectangle in frame-create mode and turns the mode off', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const createFrameFromWorldRect = vi.fn(() => true)
    const setFrameCreateMode = vi.fn()
    const host = makeHost({ createFrameFromWorldRect, setFrameCreateMode })
    host.state.frameCreateMode = true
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
    expect(createFrameFromWorldRect).toHaveBeenCalledWith(
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    )
    expect(setFrameCreateMode).toHaveBeenCalledWith(false)
    expect(controller.selectionBox).toBeNull()
    controller.unbind()
  })

  it('tracks a carried card while the pointer is over the hand drop-zone overlay', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    host.state.ghostMove.active = true
    host.state.ghostMove.anchorWorld = { x: 0, y: 0 }
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)

    // HandTray перекрывает canvas: pointermove приходит в window, а не в canvas.
    windowTarget.dispatch('pointermove', {
      ...createPointerEvent(0, 60, 20),
      target: {},
    })

    expect(host.state.ghostMove.screenX).toBe(60)
    expect(host.state.ghostMove.screenY).toBe(20)
    expect(host.state.ghostMove.currentWorld).toEqual(
      host.camera.screenToWorld(60, 20, 100, 100),
    )
    controller.unbind()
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
  it('uses neutral pressure when a pen reports zero pressure on contact', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    host.state.activeTool = 'paint'
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)

    canvas.dispatch('pointerdown', {
      ...createPointerEvent(0, 20, 30),
      pointerType: 'pen',
      pressure: 0,
    })
    canvas.dispatch('pointermove', {
      ...createPointerEvent(0, 30, 40),
      pointerType: 'pen',
      pressure: 0,
      timeStamp: 112,
    })
    expect(host.beginDrawingStroke).toHaveBeenCalledWith(expect.anything(), 0.5, 100)
    expect(host.continueDrawingStroke).toHaveBeenCalledWith(expect.anything(), 0.5, 112)
    controller.unbind()
  })
  it('keeps Ctrl+Z working while a range input is focused', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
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
    const host = makeHost({
      keybindings: { 'Ctrl+KeyZ': 'undo' },
    })
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)
    windowTarget.dispatch('keydown', {
      ...createKeyboardEvent('KeyZ'),
      ctrlKey: true,
      target: new FakeHTMLElement('INPUT', 'range'),
    })
    expect(host.handleKeyboardAction).toHaveBeenCalledWith('undo', expect.anything())
    controller.unbind()
  })

  it('lets Space and Ctrl+Z through a focused number input without stealing digit typing', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    class FakeHTMLElement {
      tagName: string
      type: string
      isContentEditable = false
      blurred = false
      constructor(tagName: string, type = 'text') {
        this.tagName = tagName
        this.type = type
      }

      blur() { this.blurred = true }
    }
    vi.stubGlobal('HTMLElement', FakeHTMLElement)
    const handleKeyboardAction = vi.fn()
    const host = makeHost({
      keybindings: { 'Ctrl+KeyZ': 'undo', 'Digit2': 'tool_paint' },
      handleKeyboardAction,
    })
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)
    const number = new FakeHTMLElement('INPUT', 'number')
    windowTarget.dispatch('keydown', {
      ...createKeyboardEvent('KeyZ'),
      ctrlKey: true,
      target: number,
    })
    expect(handleKeyboardAction).toHaveBeenCalledWith('undo', expect.anything())
    windowTarget.dispatch('keydown', {
      ...createKeyboardEvent('Space'),
      target: number,
    })
    expect(number.blurred).toBe(true)

    handleKeyboardAction.mockClear()
    const number2 = new FakeHTMLElement('INPUT', 'number')
    windowTarget.dispatch('keydown', {
      ...createKeyboardEvent('Digit2'),
      target: number2,
    })
    expect(handleKeyboardAction).not.toHaveBeenCalled()
    controller.unbind()
  })

  it('tracks battle hover for a non-owned hero chip without granting control', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    host.state.session = createDefaultSession('gm')
    host.state.localPeerId = 'guest'
    const slot = host.state.session.playerSlots.find(item => item.peerId === null)!
    slot.peerId = 'guest'
    host.state.session.chips.push(makeChip('hero', { isHeroChip: true }))
    host.state.session.battle = createBattle(['hero'])
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)
    canvas.dispatch('pointermove', createPointerEvent(0, 50, 50))
    expect(host.state.hoveredId).toBeNull()
    expect(host.state.battleHoveredStageChipId).toBe('hero')
    canvas.dispatch('pointermove', createPointerEvent(0, 1, 1))
    expect(host.state.battleHoveredStageChipId).toBeNull()
    controller.unbind()
  })

  it('uses hovered entity for hover hotkeys and passes modifiers to the action', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost({
      keybindings: { KeyF: 'flip_selected', KeyE: 'rotate_cw' },
    })
    host.state.session!.chips.push(makeChip('hovered'))
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)
    canvas.dispatch('pointermove', createPointerEvent(0, 50, 50))
    expect(host.state.hoveredId).toBe('hovered')
    windowTarget.dispatch('keydown', createKeyboardEvent('KeyF'))
    expect(host.state.selectedIds).toEqual(['hovered'])
    expect(host.handleKeyboardAction).toHaveBeenCalledWith('flip_selected', expect.objectContaining({ shift: false }))

    windowTarget.dispatch('keydown', {
      ...createKeyboardEvent('KeyE'),
      shiftKey: true,
    })
    expect(host.handleKeyboardAction).toHaveBeenLastCalledWith('rotate_cw', expect.objectContaining({ shift: true }))
    controller.unbind()
  })

  it('opens the radial wheel and increases card count by slow pointer travel', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    const items: ChipStackItem[] = Array.from({ length: 8 }, (_, index) => ({
      name: `card-${index}`,
      entityType: 'card',
      config: { aspectW: 1, aspectH: 1, scale: 1 } as ChipStackItem['config'],
      flippable: true,
      canTakeToHand: true,
      gmOnly: false,
      teamId: null,
    }))
    host.state.session!.stacks.push(makeStack('deck', { items }))
    vi.useFakeTimers()
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)
    canvas.dispatch('pointerdown', createPointerEvent(0, 50, 50))
    expect(host.state.stackPopup.visible).toBe(false)
    vi.advanceTimersByTime(250)
    expect(host.state.stackPopup.visible).toBe(true)
    expect(host.state.stackPopup.count).toBe(1)
    for (let i = 1; i <= 10; i++) {
      vi.advanceTimersByTime(50)
      canvas.dispatch('pointermove', createPointerEvent(0, 50, 50 - i * 3))
    }
    expect(host.state.stackPopup.count).toBeGreaterThan(1)
    canvas.dispatch('pointermove', createPointerEvent(0, 50, 50))
    expect(host.state.stackPopup.count).toBe(1)
    canvas.dispatch('pointerup', createPointerEvent(0, 50, 50))
    expect(host.drawFromStackToGhost).toHaveBeenCalledWith('deck', 1, 'top', 50, 50)
    controller.unbind()
  })

  it('starts moving a deck on a plain click instead of drawing its top card', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    const items: ChipStackItem[] = Array.from({ length: 3 }, (_, index) => ({
      name: `card-${index}`,
      entityType: 'card',
      config: { aspectW: 1, aspectH: 1, scale: 1 } as ChipStackItem['config'],
      flippable: true,
      canTakeToHand: true,
      gmOnly: false,
      teamId: null,
    }))
    host.state.session!.stacks.push(makeStack('deck', { items }))
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)

    canvas.dispatch('pointerdown', createPointerEvent(0, 50, 50))
    canvas.dispatch('pointerup', createPointerEvent(0, 50, 50))

    expect(host.state.selectedIds).toEqual(['deck'])
    expect(host.startGhostMove).toHaveBeenCalledWith(50, 50)
    expect(host.drawFromStackToGhost).not.toHaveBeenCalled()
    controller.unbind()
  })

  it('takes the whole stack on a fast upward flick', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    const items: ChipStackItem[] = Array.from({ length: 8 }, (_, index) => ({
      name: `card-${index}`,
      entityType: 'card',
      config: { aspectW: 1, aspectH: 1, scale: 1 } as ChipStackItem['config'],
      flippable: true,
      canTakeToHand: true,
      gmOnly: false,
      teamId: null,
    }))
    host.state.session!.stacks.push(makeStack('deck', { items }))
    vi.useFakeTimers()
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)
    canvas.dispatch('pointerdown', createPointerEvent(0, 50, 50))
    vi.advanceTimersByTime(250)
    vi.advanceTimersByTime(16)
    canvas.dispatch('pointermove', createPointerEvent(0, 50, 0))
    expect(host.state.stackPopup.count).toBe(8)
    expect(host.state.stackPopup.direction).toBe('top')
    canvas.dispatch('pointerup', createPointerEvent(0, 50, 0))
    expect(host.drawFromStackToGhost).toHaveBeenCalledWith('deck', 8, 'top', 50, 0)
    controller.unbind()
  })

  it('draws a card to hand on Alt+click over a deck and shuffles it on Ctrl/Cmd+click', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    host.state.session!.stacks.push(makeStack('deck', {
      items: [
        {
          name: 'card',
          entityType: 'card',
          config: { aspectW: 1, aspectH: 1, scale: 1 } as ChipStackItem['config'],
          flippable: true,
          canTakeToHand: true,
          gmOnly: false,
          teamId: null,
        },
      ],
    }))
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)
    canvas.dispatch('pointerdown', {
      ...createPointerEvent(0, 50, 50),
      altKey: true,
    })
    expect(host.drawStackTopToHand).toHaveBeenCalledWith('deck')
    expect(host.state.stackPopup.visible).toBe(false)
    canvas.dispatch('pointerdown', {
      ...createPointerEvent(0, 50, 50),
      ctrlKey: true,
    })
    expect(host.shuffleStackById).toHaveBeenCalledWith('deck')
    canvas.dispatch('pointerdown', {
      ...createPointerEvent(0, 50, 50),
      metaKey: true,
    })
    expect(host.shuffleStackById).toHaveBeenCalledTimes(2)
    expect(host.splitStackInHalf).not.toHaveBeenCalled()
    controller.unbind()
  })

  it('takes a chip to hand open on Alt+click and closed on Ctrl/Cmd+click', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    host.state.session!.chips.push(makeChip('chip-1', {
      worldPos: { x: 0, y: 0 },
    }))
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)

    canvas.dispatch('pointerdown', {
      ...createPointerEvent(0, 50, 50),
      altKey: true,
    })
    expect(host.takeChipToHand).toHaveBeenCalledWith('chip-1', false)
    canvas.dispatch('pointerdown', {
      ...createPointerEvent(0, 50, 50),
      ctrlKey: true,
    })
    expect(host.takeChipToHand).toHaveBeenCalledWith('chip-1', true)
    canvas.dispatch('pointerdown', {
      ...createPointerEvent(0, 50, 50),
      metaKey: true,
    })
    expect(host.takeChipToHand).toHaveBeenCalledTimes(3)
    controller.unbind()
  })

  it('starts drawing from a deck even when unrelated cards are still selected', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    const items: ChipStackItem[] = Array.from({ length: 3 }, (_, index) => ({
      name: `card-${index}`,
      entityType: 'card',
      config: { aspectW: 1, aspectH: 1, scale: 1 } as ChipStackItem['config'],
      flippable: true,
      canTakeToHand: true,
      recommendedHandSize: 3,
      gmOnly: false,
      teamId: null,
    }))
    host.state.session!.stacks.push(makeStack('deck', { items }))
    host.state.selectedIds = ['old-a', 'old-b']
    vi.useFakeTimers()
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)
    canvas.dispatch('pointerdown', createPointerEvent(0, 50, 50))
    expect(host.state.selectedIds).toEqual([])
    vi.advanceTimersByTime(250)
    expect(host.state.stackPopup.visible).toBe(true)
    expect(host.state.stackPopup.recommendedHandSize).toBe(3)
    controller.unbind()
  })

  it('cancels a stack hold by pulling down', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    host.state.session!.stacks.push(makeStack('deck', {
      items: [
        {
          name: 'card',
          entityType: 'card',
          config: { aspectW: 1, aspectH: 1, scale: 1 } as ChipStackItem['config'],
          flippable: true,
          canTakeToHand: true,
          gmOnly: false,
          teamId: null,
        },
      ],
    }))
    vi.useFakeTimers()
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)
    canvas.dispatch('pointerdown', createPointerEvent(0, 50, 50))
    vi.advanceTimersByTime(250)
    canvas.dispatch('pointermove', createPointerEvent(0, 50, 90))
    expect(host.state.stackPopup.direction).toBe('cancel')
    canvas.dispatch('pointerup', createPointerEvent(0, 50, 90))
    expect(host.drawFromStackToGhost).not.toHaveBeenCalled()
    expect(host.state.stackPopup.visible).toBe(false)
    controller.unbind()
  })

  it('places a single carried chip on a plain click without merging into another chip', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    host.state.session!.chips.push(
      makeChip('carry', {
        worldPos: { x: 5, y: 5 },
      }),
      makeChip('target', {
        worldPos: { x: 0, y: 0 },
      }),
    )
    host.state.selectedIds = ['carry']
    host.state.ghostMove.active = true
    host.canMergeSelectedWithChip = vi.fn(() => true)
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)

    canvas.dispatch('pointerdown', createPointerEvent(0, 50, 50))
    canvas.dispatch('pointerup', createPointerEvent(0, 50, 50))

    expect(host.canMergeSelectedWithChip).not.toHaveBeenCalled()
    expect(host.mergeSelectedWithChip).not.toHaveBeenCalled()
    expect(host.commitGhostMove).toHaveBeenCalled()
    controller.unbind()
  })

  it('merges a carried chip into another chip only on Alt+click', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    host.state.session!.chips.push(
      makeChip('carry', {
        worldPos: { x: 5, y: 5 },
      }),
      makeChip('target', {
        worldPos: { x: 0, y: 0 },
      }),
    )
    host.state.selectedIds = ['carry']
    host.state.ghostMove.active = true
    host.canMergeSelectedWithChip = vi.fn(() => true)
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)

    canvas.dispatch('pointerdown', {
      ...createPointerEvent(0, 50, 50),
      altKey: true,
    })

    expect(host.mergeSelectedWithChip).toHaveBeenCalledTimes(1)
    expect(host.commitGhostMove).not.toHaveBeenCalled()
    controller.unbind()
  })

  it('commits a held single chip and rotates it with the pointer', async () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    host.state.session!.chips.push(makeChip('carry', {
      worldPos: { x: 0, y: 0 },
    }))
    host.state.selectedIds = ['carry']
    host.state.ghostMove.active = true
    host.commitGhostMove = vi.fn(() => {
      host.state.ghostMove.active = false
      host.state.selectedIds = []
      return Promise.resolve({
        id: 'carry',
        center: { x: 0, y: 0 },
        rotation: 0,
      })
    })
    vi.useFakeTimers()
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)

    canvas.dispatch('pointerdown', createPointerEvent(0, 50, 50))
    // Небольшое движение во время ожидания не должно сбрасывать начало переноса.
    canvas.dispatch('pointermove', createPointerEvent(0, 70, 50))
    expect(host.startGhostMove).not.toHaveBeenCalled()
    expect(host.state.ghostMove.currentWorld.x).toBe(1)
    await vi.advanceTimersByTimeAsync(250)
    expect(host.commitGhostMove).toHaveBeenCalledWith({ forRotation: true })
    canvas.dispatch('pointermove', createPointerEvent(0, 60, 50))
    expect(host.state.session!.chips[0]!.rotation).toBe(90)
    canvas.dispatch('pointerup', createPointerEvent(0, 60, 50))

    expect(host.dispatch).toHaveBeenCalledWith({
      type: 'rotate_entities',
      updates: [
        { id: 'carry', kind: 'chip', rotation: 90 },
      ],
    })
    controller.unbind()
  })

  it('previews and commits a line layout after holding on a ghost destination', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    host.state.session!.chips.push(makeChip('a'), makeChip('b', {
      zIndex: 1,
      worldPos: { x: 0, y: 0 },
    }))
    host.state.selectedIds = ['a', 'b']
    host.state.ghostMove.active = true
    host.state.ghostMove.anchorWorld = { x: 0, y: 0 }
    host.state.ghostMove.currentWorld = { x: 0, y: 0 }
    vi.useFakeTimers()
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)
    canvas.dispatch('pointerdown', createPointerEvent(0, 50, 50))
    vi.advanceTimersByTime(250)
    expect(host.state.ghostMove.line?.active).toBe(true)
    canvas.dispatch('pointermove', createPointerEvent(0, 70, 50))
    expect(host.state.ghostMove.line?.angleDeg).toBe(0)
    expect(host.state.ghostMove.line?.step).toBe(1)
    canvas.dispatch('pointerup', createPointerEvent(0, 70, 50))
    expect(host.commitGhostLineLayout).toHaveBeenCalledTimes(1)
    expect(host.commitGhostLineLayout).toHaveBeenCalledWith(expect.objectContaining({
      placements: [
        { id: 'a', x: 0, y: 0, rotation: 0 },
        { id: 'b', x: 1, y: 0, rotation: 0 },
      ],
    }))
    controller.unbind()
  })

  it('previews and spreads a held deck into a line layout', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    const items: ChipStackItem[] = Array.from({ length: 2 }, (_, index) => ({
      name: `card-${index}`,
      entityType: 'card',
      config: { aspectW: 1, aspectH: 1, scale: 1 } as ChipStackItem['config'],
      flippable: true,
      canTakeToHand: true,
      gmOnly: false,
      teamId: null,
    }))
    host.state.session!.stacks.push(makeStack('deck', { items }))
    host.state.selectedIds = ['deck']
    host.state.ghostMove.active = true
    vi.useFakeTimers()
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)

    canvas.dispatch('pointerdown', createPointerEvent(0, 50, 50))
    canvas.dispatch('pointermove', createPointerEvent(0, 70, 50))
    expect(host.startGhostMove).not.toHaveBeenCalled()
    vi.advanceTimersByTime(250)
    expect(host.state.ghostMove.line?.active).toBe(true)
    expect(host.state.ghostMove.line?.spreadStackId).toBe('deck')
    expect(host.state.ghostMove.line?.placements.map(placement => placement.id)).toEqual(['deck:0', 'deck:1'])
    canvas.dispatch('pointerup', createPointerEvent(0, 70, 50))

    expect(host.commitGhostLineLayout).toHaveBeenCalledWith(expect.objectContaining({
      spreadStackId: 'deck',
      placements: [
        {
          id: 'deck:0',
          x: 0,
          y: 0,
          rotation: 0,
        },
        {
          id: 'deck:1',
          x: 1,
          y: 0,
          rotation: 0,
        },
      ],
    }))
    controller.unbind()
  })

  it('drags a player avatar individually without selecting it', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)
    const slot = host.state.session!.playerSlots[0]!
    const start = { ...slot.worldPos! }
    host.state.selectedIds = ['keep-me']

    canvas.dispatch('pointerdown', createPointerEvent(0, 550, 810))
    expect(host.state.selectedIds).toEqual([])
    canvas.dispatch('pointermove', createPointerEvent(0, 570, 810))
    expect(slot.worldPos).toEqual({ x: start.x + 1, y: start.y })
    canvas.dispatch('pointerup', createPointerEvent(0, 570, 810))

    expect(host.dispatch).toHaveBeenCalledWith({
      type: 'move_entities',
      updates: [
        {
          id: slot.slotId,
          kind: 'player',
          x: start.x + 1,
          y: start.y,
        },
      ],
    })
    expect(slot.worldPos).toEqual(start)
    controller.unbind()
  })

  it('opens the hand of a clicked player avatar', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const handlePlayerAvatarClick = vi.fn()
    const host = makeHost({ handlePlayerAvatarClick })
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)

    canvas.dispatch('pointerdown', createPointerEvent(0, 550, 810))
    canvas.dispatch('pointerup', createPointerEvent(0, 550, 810))

    expect(handlePlayerAvatarClick).toHaveBeenCalledWith('slot-0')
    controller.unbind()
  })

  it('rotates a player avatar on hold and dispatches rotate_entities', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    vi.useFakeTimers()
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)
    const slot = host.state.session!.playerSlots[0]!

    canvas.dispatch('pointerdown', createPointerEvent(0, 550, 810))
    vi.advanceTimersByTime(250)
    canvas.dispatch('pointermove', createPointerEvent(0, 600, 810))
    expect(slot.rotation).toBe(90)
    canvas.dispatch('pointerup', createPointerEvent(0, 600, 810))

    expect(host.dispatch).toHaveBeenCalledWith({
      type: 'rotate_entities',
      updates: [
        { id: 'slot-0', kind: 'player', rotation: 90 },
      ],
    })
    expect(slot.rotation).toBe(0)
    controller.unbind()
  })

  it('does not let an avatar drag onto the tabletop', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)
    const slot = host.state.session!.playerSlots[0]!
    const start = { ...slot.worldPos! }

    canvas.dispatch('pointerdown', createPointerEvent(0, 550, 810))
    canvas.dispatch('pointermove', createPointerEvent(0, 50, 50))
    expect(slot.worldPos).toEqual(start)
    canvas.dispatch('pointerup', createPointerEvent(0, 50, 50))
    expect(host.dispatch).not.toHaveBeenCalled()
    controller.unbind()
  })

  it('opens the quick frame text editor on Alt+click', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const openFrameContentEditor = vi.fn()
    const host = makeHost({ openFrameContentEditor })
    host.state.session!.frames.push({
      instanceId: 'frame-1',
      entityType: 'frame',
      name: 'Frame',
      worldPos: { x: 1, y: 1 },
      size: { x: 4, y: 4 },
      rotation: 0,
      zIndex: 0,
      color: '#f2ead8',
      front: createEmptyFrameSide(),
      back: createEmptyFrameSide(),
      isFlipped: false,
      playersCanControl: false,
      playersCanEdit: false,
    })
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)

    canvas.dispatch('pointerdown', {
      ...createPointerEvent(0, 110, 110),
      altKey: true,
    })
    expect(openFrameContentEditor).toHaveBeenCalledWith('frame-1')
    controller.unbind()
  })

  it('chains line ruler segments on Shift+click and keeps the line active after release', () => {
    const windowTarget = createEventTarget()
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('HTMLElement', class {})
    const host = makeHost()
    host.camera.zoom = 1
    host.state.activeTool = 'ruler'
    host.state.ruler.shape = 'line'
    const controller = new TabletopInputController(host)
    const canvas = createCanvas()
    controller.bind(canvas as unknown as HTMLCanvasElement)

    canvas.dispatch('pointerdown', createPointerEvent(0, 60, 50))
    canvas.dispatch('pointermove', createPointerEvent(0, 70, 50))
    expect(host.state.ruler.path?.stepCells).toBe(10)
    canvas.dispatch('pointerup', createPointerEvent(0, 70, 50))
    expect(host.state.ruler.active).toBe(true)

    canvas.dispatch('pointerdown', {
      ...createPointerEvent(0, 80, 50),
      shiftKey: true,
    })
    expect(host.state.ruler.lineSegments).toHaveLength(1)
    expect(host.state.ruler.lineSegments![0]!.path.stepCells).toBe(20)
    expect(host.state.ruler.startWorld.x).toBe(30)
    expect(host.state.ruler.path?.stepCells).toBe(0)
    canvas.dispatch('pointermove', createPointerEvent(0, 90, 50))
    expect(host.state.ruler.path?.stepCells).toBe(10)
    canvas.dispatch('pointerup', createPointerEvent(0, 90, 50))
    expect(host.state.ruler.active).toBe(true)

    canvas.dispatch('pointerdown', createPointerEvent(0, 60, 50))
    expect(host.state.ruler.lineSegments).toEqual([])
    expect(host.state.ruler.path?.stepCells).toBe(0)
    controller.unbind()
  })
})
