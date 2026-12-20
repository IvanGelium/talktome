import { describe, expect, it, vi } from 'vitest'
import { GraphicsContext } from '@/features/tabletop/engine/renderer'

vi.mock('@/services/db/mediaDb', () => ({ mediaDbService: {} }))

function makeHarness() {
  const gl = {
    TEXTURE_2D: 0x0DE1,
    TEXTURE_MIN_FILTER: 0x2801,
    LINEAR: 0x2601,
    LINEAR_MIPMAP_LINEAR: 0x2703,
    RGBA: 0x1908,
    UNSIGNED_BYTE: 0x1401,
    UNPACK_ALIGNMENT: 0x0CF5,
    bindTexture: vi.fn(),
    pixelStorei: vi.fn(),
    texSubImage2D: vi.fn(),
    texParameteri: vi.fn(),
    generateMipmap: vi.fn(),
    deleteTexture: vi.fn(),
  }
  const raw = Object.create(GraphicsContext.prototype) as unknown as {
    gl: typeof gl
    drawingTextures: Map<string, { texture: object, width: number, height: number }>
    drawingMipmapStale: Set<string>
    updateDrawingRegion: (layerId: string, x: number, y: number, width: number, height: number, pixels: Uint8Array, deferMipmaps?: boolean) => void
    refreshDrawingMipmaps: (layerId: string) => void
  }
  raw.gl = gl
  raw.drawingTextures = new Map([
    [
      'base',
      { texture: {}, width: 1280, height: 960 },
    ],
  ])
  raw.drawingMipmapStale = new Set()
  return { raw, gl }
}

describe('drawing mipmap policy', () => {
  it('skips mipmap regeneration for deferred stroke updates and restores it once', () => {
    const { raw, gl } = makeHarness()
    raw.updateDrawingRegion('base', 0, 0, 2, 2, new Uint8Array(16), true)
    expect(gl.texSubImage2D).toHaveBeenCalledTimes(1)
    expect(gl.generateMipmap).not.toHaveBeenCalled()
    expect(raw.drawingMipmapStale.has('base')).toBe(true)
    expect(gl.texParameteri).toHaveBeenLastCalledWith(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)

    raw.refreshDrawingMipmaps('base')
    expect(gl.generateMipmap).toHaveBeenCalledTimes(1)
    expect(raw.drawingMipmapStale.has('base')).toBe(false)
    expect(gl.texParameteri).toHaveBeenLastCalledWith(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)

    raw.refreshDrawingMipmaps('base')
    expect(gl.generateMipmap).toHaveBeenCalledTimes(1)
  })

  it('still regenerates mipmaps for ordinary updates', () => {
    const { raw, gl } = makeHarness()
    raw.updateDrawingRegion('base', 0, 0, 2, 2, new Uint8Array(16))
    expect(gl.generateMipmap).toHaveBeenCalledTimes(1)
    expect(raw.drawingMipmapStale.has('base')).toBe(false)
  })
})
