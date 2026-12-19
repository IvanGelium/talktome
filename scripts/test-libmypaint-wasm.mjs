#!/usr/bin/env node
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import createLibMyPaintModule from '../src/features/drawing/wasm/libmypaint.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const charcoalBrush = fs.readFileSync(
  `${root}vendor/libmypaint-1.6.1/tests/brushes/charcoal.myb`,
  'utf8',
)

const module = await createLibMyPaintModule()

function withCString(text, fn) {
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

function setSetting(brush, name, value) {
  const ok = withCString(name, ptr => module._ttmp_brush_set_setting(brush, ptr, value))
  assert.equal(ok, 1, `unknown brush setting: ${name}`)
}

function readSurface(surface, width, height) {
  const ptr = module._ttmp_alloc(width * height * 4)
  try {
    assert.equal(module._ttmp_surface_read_rgba8(surface, 0, 0, width, height, ptr), 1)
    return Uint8Array.from(module.HEAPU8.subarray(ptr, ptr + width * height * 4))
  }
  finally {
    module._ttmp_free(ptr)
  }
}

function renderStroke(seed) {
  const width = 256
  const height = 256
  const brush = module._ttmp_brush_create()
  const surface = module._ttmp_surface_create(width, height)
  try {
    const loaded = withCString(charcoalBrush, ptr => module._ttmp_brush_load_json(brush, ptr))
    assert.equal(loaded, 1)
    for (const [name, value] of [
      ['color_h', 0],
      ['color_s', 1],
      ['color_v', 1],
      ['opaque', 0.7],
      ['eraser', 0],
      ['radius_logarithmic', 2.7],
      ['hardness', 0.6],
    ]) {
      setSetting(brush, name, value)
    }

    // Consume the full-surface dirty rectangle produced by create().
    const dirtyPtr = module._ttmp_alloc(16)
    module._ttmp_surface_take_dirty_rect(surface, dirtyPtr)
    module._ttmp_free(dirtyPtr)

    module._ttmp_brush_new_stroke(brush)
    module._ttmp_brush_set_rng_seed(brush, seed)
    for (let i = 0; i < 80; i++) {
      const t = i / 79
      module._ttmp_brush_stroke_to(
        brush,
        surface,
        25 + t * 250,
        100 + Math.sin(t * 7) * 45,
        0.35 + 0.55 * t,
        0,
        0,
        i === 0
          ? 0
          : 0.005,
      )
    }

    const dirtyPtr2 = module._ttmp_alloc(16)
    const hasDirty = module._ttmp_surface_take_dirty_rect(surface, dirtyPtr2)
    const rect = Array.from(new Int32Array(module.HEAP32.buffer, dirtyPtr2, 4))
    module._ttmp_free(dirtyPtr2)
    assert.equal(hasDirty, 1)
    assert.ok(rect[2] > 0 && rect[3] > 0)

    return readSurface(surface, width, height)
  }
  finally {
    module._ttmp_surface_destroy(surface)
    module._ttmp_brush_destroy(brush)
  }
}

assert.equal(module._ttmp_abi_version(), 1)
assert.equal(module._ttmp_brush_setting_count(), 64)
assert.equal(module._ttmp_brush_input_count(), 18)

const a = renderStroke(1234)
let painted = 0
for (let i = 3; i < a.length; i += 4) {
  if (a[i])
    painted++
}
assert.ok(painted > 1000, 'the charcoal test stroke should leave visible pixels')

const b = renderStroke(1234)
assert.deepEqual(a, b, 'same seed + same inputs must produce bit-identical RGBA')

const c = renderStroke(4321)
assert.notDeepEqual(a, c, 'different seeds should change random brush dynamics')

// RGBA8 -> premultiplied 15-bit -> RGBA8 roundtrip, including an unusual alpha.
{
  const surface = module._ttmp_surface_create(130, 80)
  const source = module._ttmp_alloc(4)
  module.HEAPU8.set([255, 128, 0, 200], source)
  assert.equal(module._ttmp_surface_write_rgba8(surface, 65, 65, 1, 1, source), 1)
  module._ttmp_free(source)
  const out = module._ttmp_alloc(4)
  assert.equal(module._ttmp_surface_read_rgba8(surface, 65, 65, 1, 1, out), 1)
  assert.deepEqual(Array.from(module.HEAPU8.subarray(out, out + 4)), [255, 128, 0, 200])
  module._ttmp_free(out)
  module._ttmp_surface_destroy(surface)
}

console.log('libmypaint WASM smoke test passed:', {
  paintedPixels: painted,
  deterministicPixels: a.length / 4,
  settings: module._ttmp_brush_setting_count(),
})
