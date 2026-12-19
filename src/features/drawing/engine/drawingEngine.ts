import type { MyPaintWasmModule } from '@/features/drawing/wasm/libmypaint.mjs'
import type { TabletopDrawingPoint, TabletopDrawingStroke, TabletopDrawingTool } from '@/features/tabletop/types/session'
import { DRAWING_SURFACE_HEIGHT, DRAWING_SURFACE_WIDTH } from '@/features/drawing/model/drawing'
import createLibMyPaintModule from '@/features/drawing/wasm/libmypaint.mjs'

export interface DrawingLayerUpdate {
  x: number
  y: number
  width: number
  height: number
  pixels: Uint8Array
}

interface ActiveLocalStroke {
  id: string
  brush: number
}

const PENCIL_SETTINGS: Array<[string, number]> = [
  ['radius_logarithmic', 2.1],
  ['hardness', 0.8],
  ['opaque', 1],
  ['opaque_multiply', 1],
  ['color_h', 0],
  ['color_s', 0],
  ['color_v', 0.12],
  ['eraser', 0],
  ['anti_aliasing', 1],
  ['dabs_per_actual_radius', 2.2],
  ['smudge', 0],
  ['colorize', 0],
]

const ERASER_SETTINGS: Array<[string, number]> = [
  ['radius_logarithmic', 2.6],
  ['hardness', 0.75],
  ['opaque', 1],
  ['opaque_multiply', 1],
  ['eraser', 1],
  ['anti_aliasing', 1],
  ['dabs_per_actual_radius', 2.2],
  ['smudge', 0],
  ['colorize', 0],
]

/**
 * Local libmypaint surface + deterministic replay of committed strokes.
 *
 * All async work is serialized through `queue`.  This is important because
 * WASM initialization is asynchronous while pointer events arrive in strict
 * order: a stroke may be started, extended and finished before the module is
 * ready, and it must still replay in the same order.
 */
export class TabletopDrawingEngine {
  onUpdate?: (update: DrawingLayerUpdate) => void

  private module: MyPaintWasmModule | null = null
  private surface = 0
  private readyPromise: Promise<void> | null = null
  private queue: Promise<void> = Promise.resolve()
  private appliedIds = new Set<string>()
  private activeLocal: ActiveLocalStroke | null = null

  isReady(): boolean {
    return Boolean(this.module && this.surface)
  }

  ensureReady(): Promise<void> {
    if (!this.readyPromise) {
      this.readyPromise = (async () => {
        const wasm = await createLibMyPaintModule()
        if (wasm._ttmp_abi_version() !== 1)
          throw new Error('Unsupported libmypaint WASM ABI')
        const surface = wasm._ttmp_surface_create(DRAWING_SURFACE_WIDTH, DRAWING_SURFACE_HEIGHT)
        if (!surface)
          throw new Error('Не удалось создать поверхность рисования')
        this.module = wasm
        this.surface = surface
      })()
    }
    return this.readyPromise
  }

  private run<T>(task: () => T | Promise<T>): Promise<T> {
    const result = this.queue.then(async () => {
      await this.ensureReady()
      return task()
    })
    this.queue = result.then(() => undefined, () => undefined)
    return result
  }

  private withCString<T>(text: string, fn: (ptr: number) => T): T {
    const module = this.module!
    const bytes = module.lengthBytesUTF8(text) + 1
    const ptr = module._ttmp_alloc(bytes)
    module.stringToUTF8(text, ptr, bytes)
    try {
      return fn(ptr)
    }
    finally {
      module._ttmp_free(ptr)
    }
  }

  private setBrushSetting(brush: number, name: string, value: number): void {
    this.withCString(name, ptr => this.module!._ttmp_brush_set_setting(brush, ptr, value))
  }

  private createBrush(tool: TabletopDrawingTool): number {
    const module = this.module!
    const brush = module._ttmp_brush_create()
    if (!brush)
      throw new Error('Не удалось создать кисть')
    module._ttmp_brush_from_defaults(brush)

    const settings = tool === 'eraser'
      ? ERASER_SETTINGS
      : PENCIL_SETTINGS
    for (const [name, value] of settings)
      this.setBrushSetting(brush, name, value)

    // from_defaults maps pressure to opaque_multiply; pen pressure therefore
    // affects stroke opacity automatically.  Mouse input uses pressure 1.
    return brush
  }

  private applyPoint(brush: number, point: TabletopDrawingPoint): void {
    this.module!._ttmp_brush_stroke_to(
      brush,
      this.surface,
      point.x * DRAWING_SURFACE_WIDTH,
      point.y * DRAWING_SURFACE_HEIGHT,
      point.p,
      0,
      0,
      point.dt,
    )
  }

  private beginBrushForStroke(stroke: TabletopDrawingStroke): number {
    const module = this.module!
    const brush = this.createBrush(stroke.tool)
    module._ttmp_brush_new_stroke(brush)
    module._ttmp_brush_set_rng_seed(brush, stroke.seed)
    return brush
  }

  private applyStrokeInternal(stroke: TabletopDrawingStroke): void {
    const module = this.module!
    const brush = this.beginBrushForStroke(stroke)
    for (const point of stroke.points)
      this.applyPoint(brush, point)
    module._ttmp_brush_destroy(brush)
    this.appliedIds.add(stroke.id)
  }

  private emitUpdate(): void {
    const module = this.module
    if (!module || !this.surface)
      return

    const rectPtr = module._ttmp_alloc(16)
    const hasDirty = module._ttmp_surface_take_dirty_rect(this.surface, rectPtr)
    if (!hasDirty) {
      module._ttmp_free(rectPtr)
      return
    }
    const rect = new Int32Array(module.HEAP32.buffer, rectPtr, 4)
    const x = rect[0]!
    const y = rect[1]!
    const width = rect[2]!
    const height = rect[3]!
    module._ttmp_free(rectPtr)
    if (width <= 0 || height <= 0)
      return

    const bytes = width * height * 4
    const ptr = module._ttmp_alloc(bytes)
    try {
      if (!module._ttmp_surface_read_rgba8(this.surface, x, y, width, height, ptr))
        return
      this.onUpdate?.({
        x,
        y,
        width,
        height,
        pixels: Uint8Array.from(module.HEAPU8.subarray(ptr, ptr + bytes)),
      })
    }
    finally {
      module._ttmp_free(ptr)
    }
  }

  /** Replace the local surface with the authoritative stroke log and replay it. */
  setDocument(strokes: readonly TabletopDrawingStroke[]): Promise<void> {
    // Snapshot now: the reactive session may change while this task waits.
    const copy = strokes.map(stroke => ({
      ...stroke,
      points: stroke.points.map(point => ({ ...point })),
    }))
    return this.run(() => {
      const module = this.module!
      if (this.activeLocal) {
        module._ttmp_brush_destroy(this.activeLocal.brush)
        this.activeLocal = null
      }
      this.appliedIds.clear()
      module._ttmp_surface_clear(this.surface)
      for (const stroke of copy) {
        if (!stroke.undone)
          this.applyStrokeInternal(stroke)
      }
      this.emitUpdate()
    })
  }

  /** Apply one stroke received from the authoritative session. */
  applyCommittedStroke(stroke: TabletopDrawingStroke): Promise<void> {
    return this.run(() => {
      if (this.appliedIds.has(stroke.id))
        return
      this.applyStrokeInternal(stroke)
      this.emitUpdate()
    })
  }

  beginLocalStroke(
    id: string,
    tool: TabletopDrawingTool,
    seed: number,
    point: TabletopDrawingPoint,
  ): Promise<void> {
    const copy = { ...point }
    return this.run(() => {
      const module = this.module!
      if (this.activeLocal)
        module._ttmp_brush_destroy(this.activeLocal.brush)
      const brush = this.createBrush(tool)
      module._ttmp_brush_new_stroke(brush)
      module._ttmp_brush_set_rng_seed(brush, seed)
      this.activeLocal = { id, brush }
      this.applyPoint(brush, copy)
      this.emitUpdate()
    })
  }

  addLocalPoint(point: TabletopDrawingPoint): Promise<void> {
    const copy = { ...point }
    return this.run(() => {
      if (!this.activeLocal)
        return
      this.applyPoint(this.activeLocal.brush, copy)
      this.emitUpdate()
    })
  }

  endLocalStroke(): Promise<void> {
    return this.run(() => {
      if (!this.activeLocal)
        return
      this.module!._ttmp_brush_destroy(this.activeLocal.brush)
      this.appliedIds.add(this.activeLocal.id)
      this.activeLocal = null
      this.emitUpdate()
    })
  }
}
