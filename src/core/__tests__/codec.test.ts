import { describe, expect, it } from 'vitest'
import { PacketCodec, TlvTag } from '@/core/codec'

describe('packetCodec', () => {
  it('stores and extracts the timestamp of a UUIDv7', () => {
    const timestamp = 1_763_000_000_000
    const packetId = PacketCodec.generateUuidV7(timestamp)

    expect(PacketCodec.extractTimestamp(packetId)).toBe(timestamp)
    expect(packetId[6]! & 0xF0).toBe(0x70)
    expect(packetId[8]! & 0xC0).toBe(0x80)
  })

  it('round-trips text through UTF-8 bytes', () => {
    const bytes = PacketCodec.encodeText('Привет, стол')

    expect(PacketCodec.decodeText(bytes)).toBe('Привет, стол')
    expect(PacketCodec.decodeText(undefined)).toBe('')
  })

  it('round-trips TLV fields', () => {
    const encoded = PacketCodec.encodeTlv(new Map([
      [
        TlvTag.TEXT,
        PacketCodec.encodeText('message'),
      ],
      [
        TlvTag.RAW_BYTES,
        new Uint8Array([1, 2, 3]),
      ],
    ]))
    const decoded = PacketCodec.decodeTlv(encoded)

    expect(PacketCodec.decodeText(decoded.get(TlvTag.TEXT))).toBe('message')
    expect(Array.from(decoded.get(TlvTag.RAW_BYTES)!)).toEqual([1, 2, 3])
  })
})
