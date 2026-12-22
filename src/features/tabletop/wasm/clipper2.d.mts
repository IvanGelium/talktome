export interface Clipper2Module {
  HEAP32: Int32Array
  HEAPU8: Uint8Array
  _malloc: (bytes: number) => number
  _free: (ptr: number) => void
  _tt_clip_boolean: (
    clipType: number,
    fillRule: number,
    subjectData: number,
    subjectLen: number,
    clipData: number,
    clipLen: number,
  ) => number
  _tt_clip_inflate: (
    pathsData: number,
    pathsLen: number,
    delta: number,
    joinType: number,
    endType: number,
    miterLimit: number,
    arcTolerance: number,
  ) => number
  _tt_clip_simplify: (pathsData: number, pathsLen: number, epsilon: number) => number
  _tt_clip_result_ptr: () => number
  _tt_clip_result_size: () => number
}

declare function createClipper2Module(options?: Record<string, unknown>): Promise<Clipper2Module>

export default createClipper2Module
