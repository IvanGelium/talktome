#include "talktome_mypaint_wasm.h"

#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

#include "mypaint-brush.h"
#include "mypaint-brush-settings.h"
#include "mypaint-fixed-tiled-surface.h"
#include "mypaint-tiled-surface.h"

#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#define TTMP_EXPORT EMSCRIPTEN_KEEPALIVE
#else
#define TTMP_EXPORT
#endif

#define TTMP_ABI_VERSION 1
#define TTMP_TILE_PIXELS 64
#define TTMP_TILE_BYTES ((size_t)TTMP_TILE_PIXELS * TTMP_TILE_PIXELS * 4 * sizeof(uint16_t))

typedef struct TtmpSurface {
  MyPaintFixedTiledSurface *impl;
  int width;
  int height;
  int dirty_x;
  int dirty_y;
  int dirty_w;
  int dirty_h;
} TtmpSurface;

static MyPaintTiledSurface *ttmp_tiled(TtmpSurface *surface) {
  /* MyPaintSurface is the first member of MyPaintTiledSurface, which is the
   * first member of MyPaintFixedTiledSurface. */
  return (MyPaintTiledSurface *)mypaint_fixed_tiled_surface_interface(surface->impl);
}

static void ttmp_mark_dirty(TtmpSurface *surface, int x, int y, int w, int h) {
  if (w <= 0 || h <= 0)
    return;

  int x0 = x < 0 ? 0 : x;
  int y0 = y < 0 ? 0 : y;
  int x1 = x + w > surface->width ? surface->width : x + w;
  int y1 = y + h > surface->height ? surface->height : y + h;
  if (x1 <= x0 || y1 <= y0)
    return;

  if (surface->dirty_w <= 0 || surface->dirty_h <= 0) {
    surface->dirty_x = x0;
    surface->dirty_y = y0;
    surface->dirty_w = x1 - x0;
    surface->dirty_h = y1 - y0;
    return;
  }

  int right = surface->dirty_x + surface->dirty_w;
  int bottom = surface->dirty_y + surface->dirty_h;
  if (x0 < surface->dirty_x)
    surface->dirty_x = x0;
  if (y0 < surface->dirty_y)
    surface->dirty_y = y0;
  if (x1 > right)
    right = x1;
  if (y1 > bottom)
    bottom = y1;
  surface->dirty_w = right - surface->dirty_x;
  surface->dirty_h = bottom - surface->dirty_y;
}

static int ttmp_tile_request(
  TtmpSurface *surface,
  int tx,
  int ty,
  int readonly,
  MyPaintTileRequest *request
) {
  MyPaintTiledSurface *tiled = ttmp_tiled(surface);
  mypaint_tile_request_init(request, 0, tx, ty, readonly ? TRUE : FALSE);
  mypaint_tiled_surface_tile_request_start(tiled, request);
  return request->buffer != NULL;
}

static void ttmp_tile_request_end(TtmpSurface *surface, MyPaintTileRequest *request) {
  mypaint_tiled_surface_tile_request_end(ttmp_tiled(surface), request);
}

TTMP_EXPORT int ttmp_abi_version(void) {
  return TTMP_ABI_VERSION;
}

TTMP_EXPORT void *ttmp_alloc(unsigned int bytes) {
  return malloc((size_t)bytes);
}

TTMP_EXPORT void ttmp_free(void *ptr) {
  free(ptr);
}

TTMP_EXPORT void *ttmp_brush_create(void) {
  return mypaint_brush_new();
}

TTMP_EXPORT void ttmp_brush_destroy(void *brush_ptr) {
  if (brush_ptr)
    mypaint_brush_unref((MyPaintBrush *)brush_ptr);
}

TTMP_EXPORT int ttmp_brush_load_json(void *brush_ptr, const char *json) {
  if (!brush_ptr || !json)
    return 0;
  return mypaint_brush_from_string((MyPaintBrush *)brush_ptr, json) ? 1 : 0;
}

TTMP_EXPORT void ttmp_brush_from_defaults(void *brush_ptr) {
  if (brush_ptr)
    mypaint_brush_from_defaults((MyPaintBrush *)brush_ptr);
}

TTMP_EXPORT void ttmp_brush_reset(void *brush_ptr) {
  if (brush_ptr)
    mypaint_brush_reset((MyPaintBrush *)brush_ptr);
}

TTMP_EXPORT void ttmp_brush_new_stroke(void *brush_ptr) {
  if (brush_ptr)
    mypaint_brush_new_stroke((MyPaintBrush *)brush_ptr);
}

TTMP_EXPORT void ttmp_brush_set_rng_seed(void *brush_ptr, unsigned int seed) {
  if (brush_ptr)
    mypaint_brush_set_rng_seed((MyPaintBrush *)brush_ptr, (long)seed);
}

TTMP_EXPORT int ttmp_brush_set_setting(void *brush_ptr, const char *cname, float value) {
  if (!brush_ptr || !cname)
    return 0;
  MyPaintBrushSetting setting = mypaint_brush_setting_from_cname(cname);
  if ((int)setting < 0 || setting >= MYPAINT_BRUSH_SETTINGS_COUNT)
    return 0;
  mypaint_brush_set_base_value((MyPaintBrush *)brush_ptr, setting, value);
  return 1;
}

TTMP_EXPORT float ttmp_brush_get_setting(void *brush_ptr, const char *cname) {
  if (!brush_ptr || !cname)
    return NAN;
  MyPaintBrushSetting setting = mypaint_brush_setting_from_cname(cname);
  if ((int)setting < 0 || setting >= MYPAINT_BRUSH_SETTINGS_COUNT)
    return NAN;
  return mypaint_brush_get_base_value((MyPaintBrush *)brush_ptr, setting);
}

TTMP_EXPORT int ttmp_brush_set_mapping_n(
  void *brush_ptr,
  const char *setting_cname,
  const char *input_cname,
  int count
) {
  if (!brush_ptr || !setting_cname || !input_cname || count < 0)
    return 0;
  MyPaintBrushSetting setting = mypaint_brush_setting_from_cname(setting_cname);
  MyPaintBrushInput input = mypaint_brush_input_from_cname(input_cname);
  if ((int)setting < 0 || setting >= MYPAINT_BRUSH_SETTINGS_COUNT)
    return 0;
  if ((int)input < 0 || input >= MYPAINT_BRUSH_INPUTS_COUNT)
    return 0;
  mypaint_brush_set_mapping_n((MyPaintBrush *)brush_ptr, setting, input, count);
  return 1;
}

TTMP_EXPORT int ttmp_brush_set_mapping_point(
  void *brush_ptr,
  const char *setting_cname,
  const char *input_cname,
  int index,
  float x,
  float y
) {
  if (!brush_ptr || !setting_cname || !input_cname || index < 0)
    return 0;
  MyPaintBrushSetting setting = mypaint_brush_setting_from_cname(setting_cname);
  MyPaintBrushInput input = mypaint_brush_input_from_cname(input_cname);
  if ((int)setting < 0 || setting >= MYPAINT_BRUSH_SETTINGS_COUNT)
    return 0;
  if ((int)input < 0 || input >= MYPAINT_BRUSH_INPUTS_COUNT)
    return 0;
  mypaint_brush_set_mapping_point((MyPaintBrush *)brush_ptr, setting, input, index, x, y);
  return 1;
}

TTMP_EXPORT int ttmp_brush_setting_count(void) {
  return MYPAINT_BRUSH_SETTINGS_COUNT;
}

TTMP_EXPORT const char *ttmp_brush_setting_name(int id) {
  if (id < 0 || id >= MYPAINT_BRUSH_SETTINGS_COUNT)
    return NULL;
  return mypaint_brush_setting_info((MyPaintBrushSetting)id)->cname;
}

TTMP_EXPORT float ttmp_brush_setting_default(int id) {
  if (id < 0 || id >= MYPAINT_BRUSH_SETTINGS_COUNT)
    return NAN;
  return mypaint_brush_setting_info((MyPaintBrushSetting)id)->def;
}

TTMP_EXPORT float ttmp_brush_setting_min(int id) {
  if (id < 0 || id >= MYPAINT_BRUSH_SETTINGS_COUNT)
    return NAN;
  return mypaint_brush_setting_info((MyPaintBrushSetting)id)->min;
}

TTMP_EXPORT float ttmp_brush_setting_max(int id) {
  if (id < 0 || id >= MYPAINT_BRUSH_SETTINGS_COUNT)
    return NAN;
  return mypaint_brush_setting_info((MyPaintBrushSetting)id)->max;
}

TTMP_EXPORT int ttmp_brush_input_count(void) {
  return MYPAINT_BRUSH_INPUTS_COUNT;
}

TTMP_EXPORT const char *ttmp_brush_input_name(int id) {
  if (id < 0 || id >= MYPAINT_BRUSH_INPUTS_COUNT)
    return NULL;
  return mypaint_brush_input_info((MyPaintBrushInput)id)->cname;
}

TTMP_EXPORT void *ttmp_surface_create(int width, int height) {
  if (width <= 0 || height <= 0)
    return NULL;
  TtmpSurface *surface = (TtmpSurface *)calloc(1, sizeof(TtmpSurface));
  if (!surface)
    return NULL;
  surface->impl = mypaint_fixed_tiled_surface_new(width, height);
  if (!surface->impl) {
    free(surface);
    return NULL;
  }
  surface->width = mypaint_fixed_tiled_surface_get_width(surface->impl);
  surface->height = mypaint_fixed_tiled_surface_get_height(surface->impl);
  ttmp_surface_clear(surface);
  return surface;
}

TTMP_EXPORT void ttmp_surface_destroy(void *surface_ptr) {
  if (!surface_ptr)
    return;
  TtmpSurface *surface = (TtmpSurface *)surface_ptr;
  mypaint_surface_unref(mypaint_fixed_tiled_surface_interface(surface->impl));
  free(surface);
}

TTMP_EXPORT int ttmp_surface_width(void *surface_ptr) {
  return surface_ptr ? ((TtmpSurface *)surface_ptr)->width : 0;
}

TTMP_EXPORT int ttmp_surface_height(void *surface_ptr) {
  return surface_ptr ? ((TtmpSurface *)surface_ptr)->height : 0;
}

TTMP_EXPORT void ttmp_surface_clear(void *surface_ptr) {
  if (!surface_ptr)
    return;
  TtmpSurface *surface = (TtmpSurface *)surface_ptr;
  const int tiles_x = (surface->width + TTMP_TILE_PIXELS - 1) / TTMP_TILE_PIXELS;
  const int tiles_y = (surface->height + TTMP_TILE_PIXELS - 1) / TTMP_TILE_PIXELS;
  MyPaintTileRequest request;
  for (int ty = 0; ty < tiles_y; ty++) {
    for (int tx = 0; tx < tiles_x; tx++) {
      if (!ttmp_tile_request(surface, tx, ty, 0, &request))
        continue;
      memset(request.buffer, 0, TTMP_TILE_BYTES);
      ttmp_tile_request_end(surface, &request);
    }
  }
  ttmp_mark_dirty(surface, 0, 0, surface->width, surface->height);
}

static void ttmp_store_unpremultiplied_rgba8(uint16_t r, uint16_t g, uint16_t b, uint16_t a, unsigned char *dst) {
  uint32_t rr = r;
  uint32_t gg = g;
  uint32_t bb = b;
  if (a != 0) {
    rr = ((rr << 15) + a / 2) / a;
    gg = ((gg << 15) + a / 2) / a;
    bb = ((bb << 15) + a / 2) / a;
  } else {
    rr = gg = bb = 0;
  }
  const uint32_t rounding = (1u << 15) / 2;
  dst[0] = (unsigned char)((rr * 255u + rounding) / (1u << 15));
  dst[1] = (unsigned char)((gg * 255u + rounding) / (1u << 15));
  dst[2] = (unsigned char)((bb * 255u + rounding) / (1u << 15));
  dst[3] = (unsigned char)((a * 255u + rounding) / (1u << 15));
}

TTMP_EXPORT int ttmp_surface_read_rgba8(
  void *surface_ptr,
  int x,
  int y,
  int width,
  int height,
  unsigned char *out
) {
  if (!surface_ptr || !out || width <= 0 || height <= 0)
    return 0;
  TtmpSurface *surface = (TtmpSurface *)surface_ptr;
  if (x < 0 || y < 0 || x + width > surface->width || y + height > surface->height)
    return 0;

  const int tx0 = x / TTMP_TILE_PIXELS;
  const int ty0 = y / TTMP_TILE_PIXELS;
  const int tx1 = (x + width - 1) / TTMP_TILE_PIXELS;
  const int ty1 = (y + height - 1) / TTMP_TILE_PIXELS;
  MyPaintTileRequest request;
  for (int ty = ty0; ty <= ty1; ty++) {
    for (int tx = tx0; tx <= tx1; tx++) {
      if (!ttmp_tile_request(surface, tx, ty, 1, &request))
        return 0;
      const int left = tx * TTMP_TILE_PIXELS;
      const int top = ty * TTMP_TILE_PIXELS;
      const int rx0 = x > left ? x : left;
      const int ry0 = y > top ? y : top;
      const int rx1 = (x + width) < (left + TTMP_TILE_PIXELS) ? (x + width) : (left + TTMP_TILE_PIXELS);
      const int ry1 = (y + height) < (top + TTMP_TILE_PIXELS) ? (y + height) : (top + TTMP_TILE_PIXELS);
      for (int py = ry0; py < ry1; py++) {
        const uint16_t *src_row = request.buffer + ((py - top) * TTMP_TILE_PIXELS) * 4;
        unsigned char *dst_row = out + (((py - y) * width) + (rx0 - x)) * 4;
        for (int px = rx0; px < rx1; px++) {
          const uint16_t *src = src_row + (px - left) * 4;
          ttmp_store_unpremultiplied_rgba8(src[0], src[1], src[2], src[3], dst_row);
          dst_row += 4;
        }
      }
      ttmp_tile_request_end(surface, &request);
    }
  }
  return 1;
}

TTMP_EXPORT int ttmp_surface_write_rgba8(
  void *surface_ptr,
  int x,
  int y,
  int width,
  int height,
  const unsigned char *data
) {
  if (!surface_ptr || !data || width <= 0 || height <= 0)
    return 0;
  TtmpSurface *surface = (TtmpSurface *)surface_ptr;
  if (x < 0 || y < 0 || x + width > surface->width || y + height > surface->height)
    return 0;

  const int tx0 = x / TTMP_TILE_PIXELS;
  const int ty0 = y / TTMP_TILE_PIXELS;
  const int tx1 = (x + width - 1) / TTMP_TILE_PIXELS;
  const int ty1 = (y + height - 1) / TTMP_TILE_PIXELS;
  MyPaintTileRequest request;
  for (int ty = ty0; ty <= ty1; ty++) {
    for (int tx = tx0; tx <= tx1; tx++) {
      if (!ttmp_tile_request(surface, tx, ty, 0, &request))
        return 0;
      const int left = tx * TTMP_TILE_PIXELS;
      const int top = ty * TTMP_TILE_PIXELS;
      const int rx0 = x > left ? x : left;
      const int ry0 = y > top ? y : top;
      const int rx1 = (x + width) < (left + TTMP_TILE_PIXELS) ? (x + width) : (left + TTMP_TILE_PIXELS);
      const int ry1 = (y + height) < (top + TTMP_TILE_PIXELS) ? (y + height) : (top + TTMP_TILE_PIXELS);
      for (int py = ry0; py < ry1; py++) {
        uint16_t *dst_row = request.buffer + ((py - top) * TTMP_TILE_PIXELS) * 4;
        const unsigned char *src_row = data + (((py - y) * width) + (rx0 - x)) * 4;
        for (int px = rx0; px < rx1; px++) {
          uint16_t *dst = dst_row + (px - left) * 4;
          // libmypaint keeps premultiplied RGBA in 15-bit range (0..32768).
          const uint32_t a = ((uint32_t)src_row[3] * 32768u + 127u) / 255u;
          const uint32_t r = ((uint32_t)src_row[0] * 32768u + 127u) / 255u;
          const uint32_t g = ((uint32_t)src_row[1] * 32768u + 127u) / 255u;
          const uint32_t b = ((uint32_t)src_row[2] * 32768u + 127u) / 255u;
          dst[0] = (uint16_t)(a == 0 ? 0 : (r * a + 16384u) / 32768u);
          dst[1] = (uint16_t)(a == 0 ? 0 : (g * a + 16384u) / 32768u);
          dst[2] = (uint16_t)(a == 0 ? 0 : (b * a + 16384u) / 32768u);
          dst[3] = (uint16_t)a;
          src_row += 4;
        }
      }
      ttmp_tile_request_end(surface, &request);
    }
  }
  ttmp_mark_dirty(surface, x, y, width, height);
  return 1;
}

TTMP_EXPORT int ttmp_surface_set_clip_mask(
  void *surface_ptr,
  const unsigned char *mask,
  int width,
  int height
) {
  if (!surface_ptr)
    return 0;
  TtmpSurface *surface = (TtmpSurface *)surface_ptr;
  if (mask && (width != surface->width || height != surface->height))
    return 0;
  mypaint_tiled_surface_set_clip_mask(ttmp_tiled(surface), mask, width, height);
  return 1;
}

TTMP_EXPORT int ttmp_surface_take_dirty_rect(void *surface_ptr, int *out) {
  if (!surface_ptr || !out)
    return 0;
  TtmpSurface *surface = (TtmpSurface *)surface_ptr;
  const int has_dirty = surface->dirty_w > 0 && surface->dirty_h > 0;
  out[0] = surface->dirty_x;
  out[1] = surface->dirty_y;
  out[2] = surface->dirty_w;
  out[3] = surface->dirty_h;
  surface->dirty_x = 0;
  surface->dirty_y = 0;
  surface->dirty_w = 0;
  surface->dirty_h = 0;
  return has_dirty;
}

TTMP_EXPORT int ttmp_brush_stroke_to(
  void *brush_ptr,
  void *surface_ptr,
  float x,
  float y,
  float pressure,
  float xtilt,
  float ytilt,
  double dtime
) {
  if (!brush_ptr || !surface_ptr)
    return 0;
  TtmpSurface *surface = (TtmpSurface *)surface_ptr;
  MyPaintSurface *iface = mypaint_fixed_tiled_surface_interface(surface->impl);
  // libmypaint queues dabs by tile and renders them when the atomic scope ends.
  mypaint_surface_begin_atomic(iface);
  const int painted = mypaint_brush_stroke_to(
    (MyPaintBrush *)brush_ptr,
    iface,
    x,
    y,
    pressure,
    xtilt,
    ytilt,
    dtime
  );
  MyPaintRectangle roi;
  mypaint_surface_end_atomic(iface, &roi);
  if (roi.width > 0 && roi.height > 0)
    ttmp_mark_dirty(surface, roi.x, roi.y, roi.width, roi.height);
  return painted;
}
