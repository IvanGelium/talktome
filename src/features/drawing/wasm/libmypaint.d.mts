export interface MyPaintWasmModule {
  HEAPU8: Uint8Array
  HEAP32: Int32Array
  lengthBytesUTF8: (text: string) => number
  stringToUTF8: (text: string, ptr: number, maxBytes: number) => void
  _ttmp_abi_version: () => number
  _ttmp_alloc: (bytes: number) => number
  _ttmp_free: (ptr: number) => void
  _ttmp_brush_create: () => number
  _ttmp_brush_destroy: (brush: number) => void
  _ttmp_brush_from_defaults: (brush: number) => void
  _ttmp_brush_new_stroke: (brush: number) => void
  _ttmp_brush_set_rng_seed: (brush: number, seed: number) => void
  _ttmp_brush_set_setting: (brush: number, name: number, value: number) => number
  _ttmp_brush_set_mapping_n: (brush: number, setting: number, input: number, count: number) => number
  _ttmp_brush_stroke_to: (
    brush: number,
    surface: number,
    x: number,
    y: number,
    pressure: number,
    xtilt: number,
    ytilt: number,
    dtime: number,
  ) => number
  _ttmp_surface_create: (width: number, height: number) => number
  _ttmp_surface_destroy: (surface: number) => void
  _ttmp_surface_width: (surface: number) => number
  _ttmp_surface_height: (surface: number) => number
  _ttmp_surface_clear: (surface: number) => void
  _ttmp_surface_read_rgba8: (
    surface: number,
    x: number,
    y: number,
    width: number,
    height: number,
    out: number,
  ) => number
  _ttmp_surface_write_rgba8: (
    surface: number,
    x: number,
    y: number,
    width: number,
    height: number,
    data: number,
  ) => number
  _ttmp_surface_take_dirty_rect: (surface: number, out: number) => number
  _ttmp_surface_set_clip_mask: (surface: number, mask: number, width: number, height: number) => number
}

declare const createLibMyPaintModule: (moduleArg?: Record<string, unknown>) => Promise<MyPaintWasmModule>
export default createLibMyPaintModule
