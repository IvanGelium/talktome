import type { Clipper2Module } from '@/features/tabletop/wasm/clipper2.d.mts'
import type { Vec2 } from '@/types/basic'

/** Целочисленные тики Clipper2 на один мировой юнит. */
export const CLIPPER_SCALE = 1024

export interface ClipperPolygon {
  outer: Vec2[]
  holes: Vec2[][]
}

export type ClipperBooleanOp = 'intersection' | 'union' | 'difference' | 'xor'
export type ClipperJoin = 'square' | 'bevel' | 'round' | 'miter'

const CLIP_TYPES: Record<ClipperBooleanOp, number> = {
  intersection: 1,
  union: 2,
  difference: 3,
  xor: 4,
}
const FILL_EVEN_ODD = 0
const JOIN_TYPES: Record<ClipperJoin, number> = {
  square: 0,
  bevel: 1,
  round: 2,
  miter: 3,
}
const END_POLYGON = 0

let modulePromise: Promise<Clipper2Module> | null = null

async function loadModule(): Promise<Clipper2Module> {
  if (!modulePromise) {
    modulePromise = import('@/features/tabletop/wasm/clipper2.mjs')
      .then(mod => mod.default())
      .catch((error) => {
        modulePromise = null
        throw error
      })
  }
  return modulePromise
}

function toTicks(value: number): number {
  return Math.round(value * CLIPPER_SCALE)
}

function fromTicks(value: number): number {
  return value / CLIPPER_SCALE
}

/** Упаковка списка колец: [count, n0, x0, y0, ..., n1, ...]. */
function encodeRings(rings: readonly (readonly Vec2[])[]): Int32Array {
  let words = 1
  for (const ring of rings)
    words += 1 + ring.length * 2
  const data = new Int32Array(words)
  let offset = 0
  data[offset++] = rings.length
  for (const ring of rings) {
    data[offset++] = ring.length
    for (const point of ring) {
      data[offset++] = toTicks(point.x)
      data[offset++] = toTicks(point.y)
    }
  }
  return data
}

function ringsFromPolygons(polygons: readonly ClipperPolygon[]): Vec2[][] {
  const rings: Vec2[][] = []
  for (const polygon of polygons) {
    rings.push(polygon.outer)
    for (const hole of polygon.holes)
      rings.push(hole)
  }
  return rings
}

function decodeResult(module: Clipper2Module): ClipperPolygon[] {
  const size = module._tt_clip_result_size()
  if (size <= 0)
    return []
  const ptr = module._tt_clip_result_ptr()
  const words = module.HEAP32.slice(ptr >> 2, (ptr >> 2) + size)
  const polygons: ClipperPolygon[] = []
  let offset = 0
  const count = words[offset++] ?? 0
  for (let p = 0; p < count; p++) {
    const outerCount = words[offset++] ?? 0
    const holeCount = words[offset++] ?? 0
    const outer: Vec2[] = []
    for (let i = 0; i < outerCount; i++) {
      outer.push({
        x: fromTicks(words[offset++] ?? 0),
        y: fromTicks(words[offset++] ?? 0),
      })
    }
    const holes: Vec2[][] = []
    for (let h = 0; h < holeCount; h++) {
      const holePointCount = words[offset++] ?? 0
      const hole: Vec2[] = []
      for (let i = 0; i < holePointCount; i++) {
        hole.push({
          x: fromTicks(words[offset++] ?? 0),
          y: fromTicks(words[offset++] ?? 0),
        })
      }
      holes.push(hole)
    }
    if (outer.length >= 3)
      polygons.push({ outer, holes })
  }
  return polygons
}

function withEncodedBuffers<T>(
  module: Clipper2Module,
  buffers: Int32Array[],
  run: (pointers: number[], lengths: number[]) => T,
): T {
  const pointers: number[] = []
  try {
    for (const data of buffers) {
      const ptr = module._malloc(data.byteLength || 4)
      const view = new Int32Array(module.HEAP32.buffer, ptr, data.length)
      view.set(data)
      pointers.push(ptr)
    }
    return run(pointers, buffers.map(buffer => buffer.length))
  }
  finally {
    for (const ptr of pointers)
      module._free(ptr)
  }
}

function ringsOf(subject: readonly ClipperPolygon[] | readonly (readonly Vec2[])[]): Vec2[][] {
  return Array.isArray(subject[0])
    ? subject as Vec2[][]
    : ringsFromPolygons(subject as ClipperPolygon[])
}

/** Булева операция над наборами колец (EvenOdd, как в SVG/Canvas). */
export async function clipperBoolean(
  op: ClipperBooleanOp,
  subject: readonly ClipperPolygon[] | readonly (readonly Vec2[])[],
  clip: readonly ClipperPolygon[] | readonly (readonly Vec2[])[] = [],
): Promise<ClipperPolygon[]> {
  const module = await loadModule()
  const subjectData = encodeRings(ringsOf(subject))
  const clipData = encodeRings(ringsOf(clip))
  return withEncodedBuffers(module, [subjectData, clipData], ([subjectPtr, clipPtr], [subjectLen, clipLen]) => {
    const status = module._tt_clip_boolean(
      CLIP_TYPES[op],
      FILL_EVEN_ODD,
      subjectPtr!,
      subjectLen!,
      clipPtr!,
      clipLen!,
    )
    if (status < 0)
      throw new Error(`Clipper2 boolean failed: ${status}`)
    return decodeResult(module)
  })
}

/** Морфологический offset; delta в мировых юнитах (отрицательный — сжатие). */
export async function clipperInflate(
  subject: readonly ClipperPolygon[] | readonly (readonly Vec2[])[],
  delta: number,
  join: ClipperJoin = 'round',
): Promise<ClipperPolygon[]> {
  const module = await loadModule()
  const data = encodeRings(ringsOf(subject))
  return withEncodedBuffers(module, [data], ([ptr], [len]) => {
    const status = module._tt_clip_inflate(
      ptr!,
      len!,
      delta * CLIPPER_SCALE,
      JOIN_TYPES[join],
      END_POLYGON,
      2,
      0,
    )
    if (status < 0)
      throw new Error(`Clipper2 inflate failed: ${status}`)
    return decodeResult(module)
  })
}

/** Упрощение контуров (убирает почти коллинеарные точки); epsilon в юнитах. */
export async function clipperSimplify(
  subject: readonly ClipperPolygon[] | readonly (readonly Vec2[])[],
  epsilon: number,
): Promise<ClipperPolygon[]> {
  const module = await loadModule()
  const data = encodeRings(ringsOf(subject))
  return withEncodedBuffers(module, [data], ([ptr], [len]) => {
    const status = module._tt_clip_simplify(ptr!, len!, epsilon * CLIPPER_SCALE)
    if (status < 0)
      throw new Error(`Clipper2 simplify failed: ${status}`)
    return decodeResult(module)
  })
}

export function flattenPolygonsToRings(polygons: readonly ClipperPolygon[]): Vec2[][] {
  return ringsFromPolygons(polygons)
}
