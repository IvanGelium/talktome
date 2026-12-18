import type { Bytes } from '@/core/crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PacketCodec } from '@/core/codec'
import {
  FILE_CHUNK_SIZE,
  FILE_CHUNK_TIMEOUT_MS,
  useFileShare,
} from '@/services/fileShare'

interface ChunkRequest {
  fileId: string
  requestId: string
  offset: number
  length: number
}

function decodeRequest(fields: Map<number, Bytes>): ChunkRequest {
  return JSON.parse(PacketCodec.decodeText(fields.get(1))) as ChunkRequest
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('file share downloads', () => {
  it('caps a requested chunk to the protocol chunk size', async () => {
    const share = useFileShare()
    const file = new File([
      new Uint8Array(FILE_CHUNK_SIZE + 10),
    ], 'large.bin')
    const offer = await share.registerSharedFile(file)
    const replies: Array<Map<number, Bytes>> = []

    await share.handleChunkRequest(
      'peer',
      JSON.stringify({
        fileId: offer.fileId,
        requestId: 'request-1',
        offset: 0,
        length: FILE_CHUNK_SIZE * 10,
      }),
      async (fields) => {
        replies.push(fields)
      },
    )

    const reply = replies[0]
    if (!reply)
      throw new Error('Expected a chunk reply')
    const meta = JSON.parse(PacketCodec.decodeText(reply.get(1))) as {
      requestId: string
      offset: number
      stopped: boolean
    }
    expect(meta.requestId).toBe('request-1')
    expect(meta.stopped).toBe(false)
    expect(reply.get(4)?.byteLength).toBe(FILE_CHUNK_SIZE)
  })

  it('collects out-of-order chunks, ignores duplicates, and saves them in offset order', async () => {
    const share = useFileShare()
    vi.stubGlobal('window', {})
    const anchor = {
      href: '',
      download: '',
      click: vi.fn(),
    }
    vi.stubGlobal('document', {
      createElement: vi.fn(() => anchor),
    })
    let downloadedBlob: Blob | null = null
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      downloadedBlob = blob as Blob
      return 'blob:download'
    })
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})

    const fileId = `file-${crypto.randomUUID()}`
    const content = new Uint8Array(FILE_CHUNK_SIZE + 5)
    content.fill(7)
    content[FILE_CHUNK_SIZE] = 42

    const requests: ChunkRequest[] = []
    const sendPacketFn = vi.fn(async (_type: number, fields: Map<number, Bytes>) => {
      requests.push(decodeRequest(fields))
    })

    await share.startDownload({
      fileId,
      fileName: 'payload.bin',
      fileSize: content.length,
      mimeType: 'application/octet-stream',
    }, 'owner', sendPacketFn)

    expect(requests).toHaveLength(2)
    const first = requests.find(request => request.offset === 0)
    const second = requests.find(request => request.offset === FILE_CHUNK_SIZE)
    if (!first || !second)
      throw new Error('Expected requests for both chunks')

    const secondChunk = content.slice(second.offset, second.offset + second.length)
    const secondMeta = JSON.stringify({
      fileId,
      requestId: second.requestId,
      offset: second.offset,
      stopped: false,
    })
    await share.handleChunkData(secondMeta, secondChunk)
    expect(share.state.downloads[fileId]?.status).toBe('downloading')
    expect(share.state.downloads[fileId]?.bytesReceived).toBe(second.length)

    // A duplicate of the same response must not advance coverage or the byte count.
    await share.handleChunkData(secondMeta, secondChunk)
    expect(share.state.downloads[fileId]?.bytesReceived).toBe(second.length)

    const firstChunk = content.slice(first.offset, first.offset + first.length)
    await share.handleChunkData(JSON.stringify({
      fileId,
      requestId: first.requestId,
      offset: first.offset,
      stopped: false,
    }), firstChunk)

    expect(share.state.downloads[fileId]?.status).toBe('completed')
    expect(share.state.completedIds[fileId]).toBe(true)
    expect(anchor.click).toHaveBeenCalledOnce()
    expect(downloadedBlob).not.toBeNull()
    expect(new Uint8Array(await downloadedBlob!.arrayBuffer())).toEqual(content)
  })

  it('resends a lost chunk after a timeout and completes with the retried response', async () => {
    vi.useFakeTimers()
    const share = useFileShare()
    vi.stubGlobal('window', {})
    vi.stubGlobal('document', {
      createElement: vi.fn(() => ({
        click: vi.fn(),
      })),
    })
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => 'blob:download')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})

    const fileId = `retry-${crypto.randomUUID()}`
    const requests: ChunkRequest[] = []
    const sendPacketFn = vi.fn(async (_type: number, fields: Map<number, Bytes>) => {
      requests.push(decodeRequest(fields))
    })

    await share.startDownload({
      fileId,
      fileName: 'retry.bin',
      fileSize: 5,
      mimeType: 'application/octet-stream',
    }, 'owner', sendPacketFn)

    expect(requests).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(FILE_CHUNK_TIMEOUT_MS)
    expect(requests).toHaveLength(2)
    expect(requests[1]?.requestId).not.toBe(requests[0]?.requestId)

    const retry = requests[1]!
    await share.handleChunkData(JSON.stringify({
      fileId,
      requestId: retry.requestId,
      offset: retry.offset,
      stopped: false,
    }), new Uint8Array([1, 2, 3, 4, 5]))

    expect(share.state.downloads[fileId]?.status).toBe('completed')
  })

  it('marks an active download as failed when its owner goes offline', async () => {
    const share = useFileShare()
    vi.stubGlobal('window', {})
    const fileId = `offline-${crypto.randomUUID()}`

    await share.startDownload({
      fileId,
      fileName: 'offline.bin',
      fileSize: 5,
      mimeType: 'application/octet-stream',
    }, 'owner', vi.fn(async () => {}))

    share.abortDownloadsFromPeer('owner')

    expect(share.state.downloads[fileId]?.status).toBe('error')
    expect(share.state.downloads[fileId]?.errorText).toContain('вышел из сети')
  })
})
