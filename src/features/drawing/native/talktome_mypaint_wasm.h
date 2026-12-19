#ifndef TALKTOME_MYPAINT_WASM_H
#define TALKTOME_MYPAINT_WASM_H

/*
 * Small C bridge exposed from libmypaint's WASM build.
 *
 * The public libmypaint API uses opaque pointers and 16-bit premultiplied
 * RGBA tiles.  These functions keep that complexity on the C side and expose
 * flat 8-bit RGBA reads/writes for the TypeScript drawing engine.
 */

int ttmp_abi_version(void);

void *ttmp_alloc(unsigned int bytes);
void ttmp_free(void *ptr);

void *ttmp_brush_create(void);
void ttmp_brush_destroy(void *brush);
int ttmp_brush_load_json(void *brush, const char *json);
void ttmp_brush_from_defaults(void *brush);
void ttmp_brush_reset(void *brush);
void ttmp_brush_new_stroke(void *brush);
void ttmp_brush_set_rng_seed(void *brush, unsigned int seed);

int ttmp_brush_set_setting(void *brush, const char *cname, float value);
float ttmp_brush_get_setting(void *brush, const char *cname);

int ttmp_brush_set_mapping_n(
  void *brush,
  const char *setting_cname,
  const char *input_cname,
  int count
);
int ttmp_brush_set_mapping_point(
  void *brush,
  const char *setting_cname,
  const char *input_cname,
  int index,
  float x,
  float y
);

int ttmp_brush_setting_count(void);
const char *ttmp_brush_setting_name(int id);
float ttmp_brush_setting_default(int id);
float ttmp_brush_setting_min(int id);
float ttmp_brush_setting_max(int id);
int ttmp_brush_input_count(void);
const char *ttmp_brush_input_name(int id);

void *ttmp_surface_create(int width, int height);
void ttmp_surface_destroy(void *surface);
int ttmp_surface_width(void *surface);
int ttmp_surface_height(void *surface);
void ttmp_surface_clear(void *surface);

/*
 * Copy a rectangle to/from straight-alpha RGBA8.
 * The caller owns both buffers.  Return value is 1 on success.
 */
int ttmp_surface_read_rgba8(
  void *surface,
  int x,
  int y,
  int width,
  int height,
  unsigned char *out
);
int ttmp_surface_write_rgba8(
  void *surface,
  int x,
  int y,
  int width,
  int height,
  const unsigned char *data
);

/*
 * Returns 1 when a non-empty dirty rectangle was produced since the previous
 * call and writes x, y, width, height (four int32 values) to out.
 */
int ttmp_surface_take_dirty_rect(void *surface, int *out);

/*
 * Sets a full-surface binary clip mask (row-major, width*height bytes) that
 * multiplies every subsequent dab.  Pass NULL to clear clipping.
 */
int ttmp_surface_set_clip_mask(
  void *surface,
  const unsigned char *mask,
  int width,
  int height
);

int ttmp_brush_stroke_to(
  void *brush,
  void *surface,
  float x,
  float y,
  float pressure,
  float xtilt,
  float ytilt,
  double dtime
);

#endif
