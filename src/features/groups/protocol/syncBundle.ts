import type { Bytes } from '@/core/crypto'

// Формат бандла перед сжатием: [Length: u32][PacketBytes]...

export async function compressPacketsBundle(packets: Bytes[]): Promise<Bytes> {
  let totalSize = 0
  for (const packet of packets) {
    totalSize += 4 + packet.length
  }

  const rawBundle = new Uint8Array(totalSize)
  const view = new DataView(rawBundle.buffer)
  let offset = 0
  for (const packet of packets) {
    view.setUint32(offset, packet.length, false)
    offset += 4
    rawBundle.set(packet, offset)
    offset += packet.length
  }

  const stream = new CompressionStream('gzip')
  const writer = stream.writable.getWriter()
  void writer.write(rawBundle)
  void writer.close()

  const compressedBuffer = await new Response(stream.readable).arrayBuffer()
  return new Uint8Array(compressedBuffer)
}

export async function decompressPacketsBundle(compressed: Bytes): Promise<Bytes[]> {
  const stream = new DecompressionStream('gzip')
  const writer = stream.writable.getWriter()
  void writer.write(compressed)
  void writer.close()

  const decompressedBuffer = await new Response(stream.readable).arrayBuffer()
  const rawBundle = new Uint8Array(decompressedBuffer)
  const view = new DataView(rawBundle.buffer)

  const packets: Bytes[] = []
  let offset = 0
  while (offset + 4 <= rawBundle.length) {
    const length = view.getUint32(offset, false)
    offset += 4
    if (offset + length > rawBundle.length)
      break
    packets.push(rawBundle.slice(offset, offset + length))
    offset += length
  }
  return packets
}
