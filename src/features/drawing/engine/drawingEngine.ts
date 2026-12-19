import type { MyPaintWasmModule } from '@/features/drawing/wasm/libmypaint.mjs'
import type { TabletopDrawingBrushSettings, TabletopDrawingMove, TabletopDrawingOperation, TabletopDrawingPoint, TabletopDrawingStroke, TabletopDrawingTool } from '@/features/tabletop/types/session'
import { DEFAULT_DRAWING_BRUSH, DRAWING_SURFACE_HEIGHT, DRAWING_SURFACE_WIDTH, hexToHsv } from '@/features/drawing/model/drawing'
import { rasterizeSelection } from '@/features/drawing/model/lasso'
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

const LEGACY_PENCIL_BRUSH: TabletopDrawingBrushSettings = {
  color: '#1f1f1f',
  size: Math.exp(2.1) * 2,
  hardness: 0.8,
  opacity: 1,
}

const LEGACY_ERASER_BRUSH: TabletopDrawingBrushSettings = {
  color: '#000000',
  size: Math.exp(2.6) * 2,
  hardness: 0.75,
  opacity: 1,
}

function getStrokeBrush(stroke: TabletopDrawingStroke): TabletopDrawingBrushSettings {
  if (stroke.brush) {
    return {
      ...DEFAULT_DRAWING_BRUSH,
      ...stroke.brush,
    }
  }
  return stroke.tool === 'eraser'
    ? LEGACY_ERASER_BRUSH
    : LEGACY_PENCIL_BRUSH
}

function compositeStraightPixel(dest: Uint8Array, di: number, src: Uint8Array, si: number): void {
  const sa = src[si + 3]!
  if (sa === 0)
    return
  const da = dest[di + 3]!
  if (sa === 255 || da === 0) {
    dest[di] = src[si]!
    dest[di + 1] = src[si + 1]!
    dest[di + 2] = src[si + 2]!
    dest[di + 3] = sa
    return
  }
  const dstWeight = da * (255 - sa) / 255
  const outA = sa + dstWeight
  for (let c = 0; c < 3; c++)
    dest[di + c] = Math.round((src[si + c]! * sa + dest[di + c]! * dstWeight) / outA)
  dest[di + 3] = Math.round(outA)
}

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

  private createBrush(tool: TabletopDrawingTool, settings: TabletopDrawingBrushSettings = DEFAULT_DRAWING_BRUSH): number {
    const module = this.module!
    const brush = module._ttmp_brush_create()
    if (!brush)
      throw new Error('Не удалось создать кисть')
    module._ttmp_brush_from_defaults(brush)

    const size = Math.min(80, Math.max(1, settings.size))
    this.setBrushSetting(brush, 'radius_logarithmic', Math.log(size / 2))
    this.setBrushSetting(brush, 'hardness', Math.min(1, Math.max(0, settings.hardness)))
    this.setBrushSetting(brush, 'opaque', Math.min(1, Math.max(0, settings.opacity)))
    this.setBrushSetting(brush, 'opaque_multiply', 1)
    this.setBrushSetting(brush, 'opaque_linearize', 2)
    this.setBrushSetting(brush, 'eraser', tool === 'eraser'
      ? 1
      : 0)
    this.setBrushSetting(brush, 'anti_aliasing', 1)
    this.setBrushSetting(brush, 'dabs_per_actual_radius', 2.2)
    this.setBrushSetting(brush, 'smudge', 0)
    this.setBrushSetting(brush, 'colorize', 0)
    if (tool !== 'eraser') {
      const hsv = hexToHsv(settings.color)
      this.setBrushSetting(brush, 'color_h', hsv.h)
      this.setBrushSetting(brush, 'color_s', hsv.s)
      this.setBrushSetting(brush, 'color_v', hsv.v)
    }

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
    const brush = this.createBrush(stroke.tool, getStrokeBrush(stroke))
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
  }

  private applyLassoMoveInternal(move: TabletopDrawingMove): void {
    const module = this.module!
    const width = DRAWING_SURFACE_WIDTH
    const height = DRAWING_SURFACE_HEIGHT
    const raster = rasterizeSelection(move.points, width, height)
    if (!raster)
      return

    const { x: sx, y: sy, width: sw, height: sh } = raster.bounds
    const dx = Math.round(move.dx * width)
    const dy = Math.round(move.dy * height)
    const ux0 = Math.max(0, Math.min(sx, sx + dx))
    const uy0 = Math.max(0, Math.min(sy, sy + dy))
    const ux1 = Math.min(width, Math.max(sx + sw, sx + sw + dx))
    const uy1 = Math.min(height, Math.max(sy + sh, sy + sh + dy))
    const uw = ux1 - ux0
    const uh = uy1 - uy0
    if (uw <= 0 || uh <= 0)
      return

    const bytes = uw * uh * 4
    const ptr = module._ttmp_alloc(bytes)
    if (!ptr)
      throw new Error('Не удалось выделить буфер для перемещения лассо')
    try {
      if (!module._ttmp_surface_read_rgba8(this.surface, ux0, uy0, uw, uh, ptr))
        return
      const original = Uint8Array.from(module.HEAPU8.subarray(ptr, ptr + bytes))
      const working = new Uint8Array(original)
      const selected = new Uint8Array(sw * sh * 4)

      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          if (!raster.mask[y * sw + x])
            continue
          const ui = ((sy + y - uy0) * uw + (sx + x - ux0)) * 4
          const si = (y * sw + x) * 4
          selected[si] = original[ui]!
          selected[si + 1] = original[ui + 1]!
          selected[si + 2] = original[ui + 2]!
          selected[si + 3] = original[ui + 3]!
          working[ui] = 0
          working[ui + 1] = 0
          working[ui + 2] = 0
          working[ui + 3] = 0
        }
      }

      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          if (!raster.mask[y * sw + x])
            continue
          const si = (y * sw + x) * 4
          if (selected[si + 3] === 0)
            continue
          const destX = sx + x + dx
          const destY = sy + y + dy
          if (destX < ux0 || destY < uy0 || destX >= ux1 || destY >= uy1)
            continue
          const di = ((destY - uy0) * uw + (destX - ux0)) * 4
          compositeStraightPixel(working, di, selected, si)
        }
      }

      module.HEAPU8.set(working, ptr)
      if (!module._ttmp_surface_write_rgba8(this.surface, ux0, uy0, uw, uh, ptr))
        return
      this.appliedIds.add(move.id)
    }
    finally {
      module._ttmp_free(ptr)
    }
  }

  private applyOperationInternal(operation: TabletopDrawingOperation): void {
    if (operation.kind === 'stroke')
      this.applyStrokeInternal(operation)
    else
      this.applyLassoMoveInternal(operation)
    this.appliedIds.add(operation.id)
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

  /** Replace the local surface with the authoritative operation log and replay it. */
  setDocument(operations: readonly TabletopDrawingOperation[]): Promise<void> {
    // Snapshot now: the reactive session may change while this task waits.
    const copy = JSON.parse(JSON.stringify(operations)) as TabletopDrawingOperation[]
    return this.run(() => {
      const module = this.module!
      if (this.activeLocal) {
        module._ttmp_brush_destroy(this.activeLocal.brush)
        this.activeLocal = null
      }
      this.appliedIds.clear()
      module._ttmp_surface_clear(this.surface)
      for (const operation of copy) {
        if (!operation.undone)
          this.applyOperationInternal(operation)
      }
      this.emitUpdate()
    })
  }

  /** Apply one operation received from the authoritative session. */
  applyCommittedOperation(operation: TabletopDrawingOperation): Promise<void> {
    return this.run(() => {
      if (this.appliedIds.has(operation.id))
        return
      this.applyOperationInternal(operation)
      this.emitUpdate()
    })
  }

  beginLocalStroke(
    id: string,
    tool: TabletopDrawingTool,
    seed: number,
    point: TabletopDrawingPoint,
    settings: TabletopDrawingBrushSettings = DEFAULT_DRAWING_BRUSH,
  ): Promise<void> {
    const copy = { ...point }
    return this.run(() => {
      const module = this.module!
      if (this.activeLocal)
        module._ttmp_brush_destroy(this.activeLocal.brush)
      const brush = this.createBrush(tool, settings)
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
