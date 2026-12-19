import type { PixelRect } from '@/features/drawing/model/lassoRaster'
import type { MyPaintWasmModule } from '@/features/drawing/wasm/libmypaint.mjs'
import type { TabletopDrawingBrushSettings, TabletopDrawingMove, TabletopDrawingOperation, TabletopDrawingPoint, TabletopDrawingStroke, TabletopDrawingTool } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { DEFAULT_DRAWING_BRUSH, DRAWING_SURFACE_HEIGHT, DRAWING_SURFACE_WIDTH, hexToHsv } from '@/features/drawing/model/drawing'
import { extractRgbaRegion, renderLassoTransform, unionPixelRects } from '@/features/drawing/model/lassoRaster'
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

interface LassoPreviewState {
  base: Uint8Array
  selection: Vec2[]
  lastRect: PixelRect | null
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
  private lassoPreview: LassoPreviewState | null = null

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

  private readSurfacePixels(): Uint8Array {
    const module = this.module!
    const bytes = DRAWING_SURFACE_WIDTH * DRAWING_SURFACE_HEIGHT * 4
    const ptr = module._ttmp_alloc(bytes)
    if (!ptr)
      throw new Error('Не удалось выделить буфер снимка')
    try {
      if (!module._ttmp_surface_read_rgba8(this.surface, 0, 0, DRAWING_SURFACE_WIDTH, DRAWING_SURFACE_HEIGHT, ptr))
        throw new Error('Не удалось прочитать поверхность рисования')
      return Uint8Array.from(module.HEAPU8.subarray(ptr, ptr + bytes))
    }
    finally {
      module._ttmp_free(ptr)
    }
  }

  private uploadRgbaRect(pixels: Uint8Array, rect: PixelRect): void {
    const data = extractRgbaRegion(pixels, rect)
    this.onUpdate?.({
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
      pixels: data,
    })
  }

  private writeSurfaceRect(pixels: Uint8Array, rect: PixelRect): boolean {
    const module = this.module!
    const data = extractRgbaRegion(pixels, rect)
    const ptr = module._ttmp_alloc(data.length)
    if (!ptr)
      throw new Error('Не удалось выделить буфер для трансформации')
    try {
      module.HEAPU8.set(data, ptr)
      return Boolean(module._ttmp_surface_write_rgba8(
        this.surface,
        rect.x,
        rect.y,
        rect.width,
        rect.height,
        ptr,
      ))
    }
    finally {
      module._ttmp_free(ptr)
    }
  }

  private restoreLassoPreview(): void {
    const preview = this.lassoPreview
    if (!preview)
      return
    this.lassoPreview = null
    if (preview.lastRect)
      this.uploadRgbaRect(preview.base, preview.lastRect)
  }

  beginLassoPreview(selection: readonly Vec2[]): Promise<void> {
    const copy = selection.map(point => ({ ...point }))
    return this.run(() => {
      this.restoreLassoPreview()
      this.lassoPreview = {
        base: this.readSurfacePixels(),
        selection: copy,
        lastRect: null,
      }
    })
  }

  updateLassoPreview(transform: { dx: number, dy: number, rotation: number, scale: number }): Promise<void> {
    const copy = { ...transform }
    return this.run(() => {
      const preview = this.lassoPreview
      if (!preview)
        return
      const result = renderLassoTransform(preview.base, preview.selection, copy)
      if (!result.rect)
        return
      const uploadRect = unionPixelRects(preview.lastRect, result.rect)
      if (!uploadRect)
        return
      this.uploadRgbaRect(result.pixels, uploadRect)
      preview.lastRect = uploadRect
    })
  }

  cancelLassoPreview(): Promise<void> {
    return this.run(() => this.restoreLassoPreview())
  }

  commitLassoPreview(operation: TabletopDrawingMove): Promise<void> {
    return this.run(() => {
      this.restoreLassoPreview()
      if (!this.appliedIds.has(operation.id)) {
        this.applyOperationInternal(operation)
        this.emitUpdate()
      }
    })
  }

  private applyLassoMoveInternal(move: TabletopDrawingMove): void {
    const base = this.readSurfacePixels()
    const result = renderLassoTransform(base, move.points, {
      dx: move.dx,
      dy: move.dy,
      rotation: move.rotation ?? 0,
      scale: move.scale ?? 1,
    })
    if (!result.rect)
      return
    if (!this.writeSurfaceRect(result.pixels, result.rect))
      return
    this.appliedIds.add(move.id)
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
      this.lassoPreview = null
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

  pickColor(x: number, y: number): Promise<string | null> {
    return this.run(() => {
      if (!this.module || x < 0 || y < 0 || x >= 1 || y >= 1)
        return null
      const module = this.module
      const px = Math.min(DRAWING_SURFACE_WIDTH - 1, Math.floor(x * DRAWING_SURFACE_WIDTH))
      const py = Math.min(DRAWING_SURFACE_HEIGHT - 1, Math.floor(y * DRAWING_SURFACE_HEIGHT))
      const ptr = module._ttmp_alloc(4)
      if (!ptr)
        return null
      try {
        if (!module._ttmp_surface_read_rgba8(this.surface, px, py, 1, 1, ptr))
          return null
        const r = module.HEAPU8[ptr]!
        const g = module.HEAPU8[ptr + 1]!
        const b = module.HEAPU8[ptr + 2]!
        const a = module.HEAPU8[ptr + 3]!
        if (a === 0)
          return null
        return `#${[r, g, b].map(value => value.toString(16).padStart(2, '0')).join('')}`
      }
      finally {
        module._ttmp_free(ptr)
      }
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
