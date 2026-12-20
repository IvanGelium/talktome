import type { PixelRect } from '@/features/drawing/model/lassoRaster'
import type { MyPaintWasmModule } from '@/features/drawing/wasm/libmypaint.mjs'
import type { TabletopDrawingBrushSettings, TabletopDrawingDocument, TabletopDrawingFill, TabletopDrawingMove, TabletopDrawingOperation, TabletopDrawingPoint, TabletopDrawingStroke, TabletopDrawingTool } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { DEFAULT_DRAWING_BRUSH, DRAWING_BASE_LAYER_ID, DRAWING_SURFACE_HEIGHT, DRAWING_SURFACE_WIDTH, getOperationLayerId, hexToHsv, MAX_DRAWING_BRUSH_SIZE } from '@/features/drawing/model/drawing'
import { renderFill } from '@/features/drawing/model/fill'
import { rasterizeSelection } from '@/features/drawing/model/lasso'
import { extractRgbaRegion, renderLassoTransform, unionPixelRects } from '@/features/drawing/model/lassoRaster'
import createLibMyPaintModule from '@/features/drawing/wasm/libmypaint.mjs'
import { t } from '@/i18n'

export interface DrawingLayerUpdate {
  layerId: string
  x: number
  y: number
  width: number
  height: number
  /** Временный view на память WASM: читать только синхронно внутри onUpdate. */
  pixels: Uint8Array
  /** Промежуточное обновление активного локального штриха: mipmap можно отложить. */
  deferMipmaps?: boolean
}

interface ActiveLocalStroke {
  id: string
  brush: number
  layerId: string
  surface: number
  clipPtr: number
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
  layerId: string
  base: Uint8Array
  selection: Vec2[]
  lastRect: PixelRect | null
}

/**
 * Local libmypaint surfaces + deterministic replay of the committed drawing log.
 * Every layer has its own surface.  All async work is serialized through `queue`:
 * pointer events can outrun WASM initialization, and order must be preserved.
 */
export class TabletopDrawingEngine {
  /** Вызывается синхронно; pixels валиден только на время вызова. */
  onUpdate?: (update: DrawingLayerUpdate) => void

  private module: MyPaintWasmModule | null = null
  private surfaces = new Map<string, number>()
  private readyPromise: Promise<void> | null = null
  private queue: Promise<void> = Promise.resolve()
  private appliedIds = new Set<string>()
  private activeLocal: ActiveLocalStroke | null = null
  private lassoPreview: LassoPreviewState | null = null

  isReady(): boolean {
    return Boolean(this.module && this.surfaces.size > 0)
  }

  ensureReady(): Promise<void> {
    if (!this.readyPromise) {
      this.readyPromise = (async () => {
        const wasm = await createLibMyPaintModule()
        if (wasm._ttmp_abi_version() !== 1)
          throw new Error('Unsupported libmypaint WASM ABI')
        this.module = wasm
        this.ensureSurface(DRAWING_BASE_LAYER_ID)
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

  private ensureSurface(layerId: string): number {
    const existing = this.surfaces.get(layerId)
    if (existing)
      return existing
    const module = this.module!
    const surface = module._ttmp_surface_create(DRAWING_SURFACE_WIDTH, DRAWING_SURFACE_HEIGHT)
    if (!surface)
      throw new Error(t('drawing.failed_to_create_drawing_surface'))
    this.surfaces.set(layerId, surface)
    return surface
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
      throw new Error(t('drawing.failed_to_create_brush'))
    module._ttmp_brush_from_defaults(brush)

    const size = Math.min(MAX_DRAWING_BRUSH_SIZE, Math.max(1, settings.size))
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
    if (tool === 'smudge') {
      this.setBrushSetting(brush, 'smudge', 1)
      this.setBrushSetting(brush, 'smudge_length', 0.85)
      this.setBrushSetting(brush, 'smudge_radius_log', 0)
      this.setBrushSetting(brush, 'smudge_transparency', 0)
    }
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

  private applyPoint(brush: number, point: TabletopDrawingPoint, surface: number): void {
    this.module!._ttmp_brush_stroke_to(
      brush,
      surface,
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

  /** Allocate a full-surface binary mask for the polygon.  NULL pointer means unclipped. */
  private createClipMask(clip?: readonly Vec2[]): number {
    if (!clip)
      return 0
    const module = this.module!
    const raster = rasterizeSelection(clip, DRAWING_SURFACE_WIDTH, DRAWING_SURFACE_HEIGHT)
    const full = new Uint8Array(DRAWING_SURFACE_WIDTH * DRAWING_SURFACE_HEIGHT)
    if (raster) {
      for (let y = 0; y < raster.bounds.height; y++) {
        full.set(
          raster.mask.subarray(y * raster.bounds.width, (y + 1) * raster.bounds.width),
          (raster.bounds.y + y) * DRAWING_SURFACE_WIDTH + raster.bounds.x,
        )
      }
    }
    const ptr = module._ttmp_alloc(full.length)
    if (!ptr)
      throw new Error(t('drawing.failed_to_highlight_selection_mask'))
    module.HEAPU8.set(full, ptr)
    return ptr
  }

  private clearClipMask(surface: number, ptr: number): void {
    if (!this.module)
      return
    this.module._ttmp_surface_set_clip_mask(surface, 0, 0, 0)
    if (ptr)
      this.module._ttmp_free(ptr)
  }

  private restoreActiveClipMask(surface: number): void {
    const active = this.activeLocal
    if (active && active.clipPtr && active.surface === surface) {
      this.module!._ttmp_surface_set_clip_mask(
        surface,
        active.clipPtr,
        DRAWING_SURFACE_WIDTH,
        DRAWING_SURFACE_HEIGHT,
      )
    }
  }

  private applyStrokeInternal(stroke: TabletopDrawingStroke, surface: number): void {
    const module = this.module!
    const brush = this.beginBrushForStroke(stroke)
    const clipPtr = this.createClipMask(stroke.clip)
    if (clipPtr)
      module._ttmp_surface_set_clip_mask(surface, clipPtr, DRAWING_SURFACE_WIDTH, DRAWING_SURFACE_HEIGHT)
    try {
      for (const point of stroke.points)
        this.applyPoint(brush, point, surface)
    }
    finally {
      this.clearClipMask(surface, clipPtr)
      this.restoreActiveClipMask(surface)
      module._ttmp_brush_destroy(brush)
    }
  }

  private readSurfacePixels(surface: number): Uint8Array {
    const module = this.module!
    const bytes = DRAWING_SURFACE_WIDTH * DRAWING_SURFACE_HEIGHT * 4
    const ptr = module._ttmp_alloc(bytes)
    if (!ptr)
      throw new Error(t('drawing.failed_to_allocate_snapshot_buffer'))
    try {
      if (!module._ttmp_surface_read_rgba8(surface, 0, 0, DRAWING_SURFACE_WIDTH, DRAWING_SURFACE_HEIGHT, ptr))
        throw new Error(t('drawing.failed_to_read_drawing_surface'))
      return Uint8Array.from(module.HEAPU8.subarray(ptr, ptr + bytes))
    }
    finally {
      module._ttmp_free(ptr)
    }
  }

  private uploadRgbaRect(layerId: string, pixels: Uint8Array, rect: PixelRect): void {
    const data = extractRgbaRegion(pixels, rect)
    this.onUpdate?.({
      layerId,
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
      pixels: data,
      deferMipmaps: this.activeLocal !== null,
    })
  }

  private writeSurfaceRect(surface: number, pixels: Uint8Array, rect: PixelRect): boolean {
    const module = this.module!
    const data = extractRgbaRegion(pixels, rect)
    const ptr = module._ttmp_alloc(data.length)
    if (!ptr)
      throw new Error(t('drawing.failed_to_allocate_buffer_for_transformation'))
    try {
      module.HEAPU8.set(data, ptr)
      return Boolean(module._ttmp_surface_write_rgba8(
        surface,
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
      this.uploadRgbaRect(preview.layerId, preview.base, preview.lastRect)
  }

  beginLassoPreview(selection: readonly Vec2[], layerId = DRAWING_BASE_LAYER_ID): Promise<void> {
    const copy = selection.map(point => ({ ...point }))
    return this.run(() => {
      this.restoreLassoPreview()
      const surface = this.ensureSurface(layerId)
      this.lassoPreview = {
        layerId,
        base: this.readSurfacePixels(surface),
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
      this.uploadRgbaRect(preview.layerId, result.pixels, uploadRect)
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
        this.emitUpdate(getOperationLayerId(operation))
      }
    })
  }

  private applyLassoMoveInternal(move: TabletopDrawingMove, surface: number): void {
    const base = this.readSurfacePixels(surface)
    const result = renderLassoTransform(base, move.points, {
      dx: move.dx,
      dy: move.dy,
      rotation: move.rotation ?? 0,
      scale: move.scale ?? 1,
    })
    if (!result.rect)
      return
    if (!this.writeSurfaceRect(surface, result.pixels, result.rect))
      return
    this.appliedIds.add(move.id)
  }

  private applyFillInternal(fill: TabletopDrawingFill, surface: number): void {
    const base = this.readSurfacePixels(surface)
    const result = renderFill(base, {
      x: fill.x,
      y: fill.y,
      color: fill.color,
      opacity: fill.opacity,
      tolerance: fill.tolerance,
      clip: fill.clip,
    })
    if (!result.rect)
      return
    if (!this.writeSurfaceRect(surface, result.pixels, result.rect))
      return
    this.appliedIds.add(fill.id)
  }

  private applyOperationInternal(operation: TabletopDrawingOperation): void {
    const layerId = getOperationLayerId(operation)
    const surface = this.ensureSurface(layerId)
    if (operation.kind === 'stroke')
      this.applyStrokeInternal(operation, surface)
    else if (operation.kind === 'lasso_move')
      this.applyLassoMoveInternal(operation, surface)
    else
      this.applyFillInternal(operation, surface)
    this.appliedIds.add(operation.id)
  }

  private disposeActiveLocal(): void {
    const active = this.activeLocal
    if (!active)
      return
    this.clearClipMask(active.surface, active.clipPtr)
    this.module!._ttmp_brush_destroy(active.brush)
    this.activeLocal = null
  }

  private emitUpdate(layerId: string): void {
    const module = this.module
    const surface = this.surfaces.get(layerId)
    if (!module || !surface)
      return

    const rectPtr = module._ttmp_alloc(16)
    const hasDirty = module._ttmp_surface_take_dirty_rect(surface, rectPtr)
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
      if (!module._ttmp_surface_read_rgba8(surface, x, y, width, height, ptr))
        return
      this.onUpdate?.({
        layerId,
        x,
        y,
        width,
        height,
        // Копирование не нужно: onUpdate синхронно загружает view в WebGL.
        pixels: module.HEAPU8.subarray(ptr, ptr + bytes),
        deferMipmaps: this.activeLocal !== null,
      })
    }
    finally {
      module._ttmp_free(ptr)
    }
  }

  /** Replace all local surfaces with the authoritative layered document and replay it. */
  setDocument(document: TabletopDrawingDocument): Promise<void> {
    // Snapshot now: the reactive session may change while this task waits.
    const copy = JSON.parse(JSON.stringify(document)) as TabletopDrawingDocument
    return this.run(() => {
      const module = this.module!
      this.disposeActiveLocal()
      this.appliedIds.clear()
      this.lassoPreview = null

      const layerIds = new Set(copy.layers.map(layer => layer.id))
      for (const [layerId, surface] of this.surfaces) {
        if (!layerIds.has(layerId)) {
          module._ttmp_surface_destroy(surface)
          this.surfaces.delete(layerId)
        }
      }
      for (const layerId of layerIds) {
        const surface = this.ensureSurface(layerId)
        module._ttmp_surface_clear(surface)
      }

      for (const operation of copy.operations) {
        if (!operation.undone)
          this.applyOperationInternal(operation)
      }
      for (const layerId of layerIds)
        this.emitUpdate(layerId)
    })
  }

  /** Apply one operation received from the authoritative session. */
  applyCommittedOperation(operation: TabletopDrawingOperation): Promise<void> {
    return this.run(() => {
      if (this.appliedIds.has(operation.id))
        return
      this.applyOperationInternal(operation)
      this.emitUpdate(getOperationLayerId(operation))
    })
  }

  pickColor(x: number, y: number, layerId = DRAWING_BASE_LAYER_ID): Promise<string | null> {
    return this.run(() => {
      if (!this.module || x < 0 || y < 0 || x >= 1 || y >= 1)
        return null
      const module = this.module
      const surface = this.surfaces.get(layerId)
      if (!surface)
        return null
      const px = Math.min(DRAWING_SURFACE_WIDTH - 1, Math.floor(x * DRAWING_SURFACE_WIDTH))
      const py = Math.min(DRAWING_SURFACE_HEIGHT - 1, Math.floor(y * DRAWING_SURFACE_HEIGHT))
      const ptr = module._ttmp_alloc(4)
      if (!ptr)
        return null
      try {
        if (!module._ttmp_surface_read_rgba8(surface, px, py, 1, 1, ptr))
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
    layerId = DRAWING_BASE_LAYER_ID,
    clip?: readonly Vec2[],
  ): Promise<void> {
    const copy = { ...point }
    return this.run(() => {
      const module = this.module!
      this.disposeActiveLocal()
      const surface = this.ensureSurface(layerId)
      const brush = this.createBrush(tool, settings)
      module._ttmp_brush_new_stroke(brush)
      module._ttmp_brush_set_rng_seed(brush, seed)
      const clipPtr = this.createClipMask(clip)
      if (clipPtr)
        module._ttmp_surface_set_clip_mask(surface, clipPtr, DRAWING_SURFACE_WIDTH, DRAWING_SURFACE_HEIGHT)
      this.activeLocal = { id, brush, layerId, surface, clipPtr }
      this.applyPoint(brush, copy, surface)
      this.emitUpdate(layerId)
    })
  }

  addLocalPoint(point: TabletopDrawingPoint): Promise<void> {
    const copy = { ...point }
    return this.run(() => {
      const active = this.activeLocal
      if (!active)
        return
      this.applyPoint(active.brush, copy, active.surface)
      this.emitUpdate(active.layerId)
    })
  }

  endLocalStroke(): Promise<void> {
    return this.run(() => {
      const active = this.activeLocal
      if (!active)
        return
      this.module!._ttmp_brush_destroy(active.brush)
      this.clearClipMask(active.surface, active.clipPtr)
      this.appliedIds.add(active.id)
      this.activeLocal = null
      this.emitUpdate(active.layerId)
    })
  }
}
