import { describe, expect, it } from 'vitest'
import {
  compressPacketsBundle,
  decompressPacketsBundle,
} from '@/features/groups/protocol/syncBundle'

describe('sync packet bundles', () => {
  it('round-trips packets through the compressed length-prefixed bundle', async () => {
    const packets = [
      new Uint8Array([1, 2, 3]),
      new Uint8Array([4, 5, 6, 7]),
    ]

    const compressed = await compressPacketsBundle(packets)
    const restored = await decompressPacketsBundle(compressed)

    expect(restored).toEqual(packets)
  })

  it('round-trips an empty bundle', async () => {
    const compressed = await compressPacketsBundle([])

    await expect(decompressPacketsBundle(compressed)).resolves.toEqual([])
  })
})
