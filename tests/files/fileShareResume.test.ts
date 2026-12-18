import type { Bytes } from '@/core/crypto'
import type { StoredFileTransfer } from '@/services/db/fileTransferDb'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PacketCodec } from '@/core/codec'
import {
  FILE_CHECKPOINT_CHUNKS,
  FILE_CHUNK_SIZE,
  useFileShare,
} from '@/services/fileShare'

const transferDb = vi.hoisted(() => ({
  getStoredFileTransfer: vi.fn(),
  saveStoredFileTransfer: vi.fn(async (_record: StoredFileTransfer) => {}),
  deleteStoredFileTransfer: vi.fn(async () => {}),
  getAllStoredSharedFiles: vi.fn(async () => []),
  getStoredSharedFile: vi.fn(),
  saveStoredSharedFile: vi.fn(async () => {}),
  deleteStoredSharedFile: vi.fn(async () => {}),
}))

vi.mock('@/services/db/fileTransferDb', () => transferDb)

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  transferDb.getStoredFileTransfer.mockReset()
  transferDb.getStoredSharedFile.mockReset()
  transferDb.saveStoredFileTransfer.mockClear()
  transferDb.deleteStoredFileTransfer.mockClear()
  transferDb.getAllStoredSharedFiles.mockClear()
  transferDb.saveStoredSharedFile.mockClear()
  transferDb.deleteStoredSharedFile.mockClear()
})

describe('resumable file downloads', () => {
  it('serves chunks from IndexedDB after the sender reloads', async () => {
    const original = new Uint8Array([1, 2, 3, 4, 5])
    transferDb.getStoredSharedFile.mockResolvedValue({
      fileId: 'restored-share',
      fileName: 'restored.bin',
      fileSize: original.length,
      mimeType: 'application/octet-stream',
      blob: new Blob([original]),
      updatedAt: 1,
    })
    const replies: Array<Map<number, Bytes>> = []
    const share = useFileShare()

    await share.handleChunkRequest(
      'receiver',
      JSON.stringify({
        fileId: 'restored-share',
        offset: 0,
        length: original.length,
        requestId: 'restored-request',
      }),
      async (fields) => {
        replies.push(fields)
      },
    )

    expect(transferDb.getStoredSharedFile).toHaveBeenCalledWith('restored-share')
    expect(share.state.sharedIds['restored-share']).toBe(true)
    expect(Array.from(replies[0]?.get(4) ?? [])).toEqual([1, 2, 3, 4, 5])
  })

  it('reuses a stored file handle and only requests chunks missing from saved progress', async () => {
    const fileSize = FILE_CHUNK_SIZE + 2
    const writable = {
      write: vi.fn(async () => {}),
      close: vi.fn(async () => {}),
      abort: vi.fn(async () => {}),
    }
    const handle = {
      queryPermission: vi.fn(async () => 'granted'),
      requestPermission: vi.fn(async () => 'granted'),
      createWritable: vi.fn(async () => writable),
    }
    const showSaveFilePicker = vi.fn(async () => {
      throw new Error('The picker must not be opened when a stored handle can be reused')
    })
    vi.stubGlobal('window', { showSaveFilePicker })

    transferDb.getStoredFileTransfer.mockResolvedValue({
      fileId: 'resume-file',
      fileName: 'resume.bin',
      fileSize,
      mimeType: 'application/octet-stream',
      ownerPeerId: 'owner',
      receivedChunks: [0],
      handle,
      updatedAt: 1,
    })

    const requests: Array<{ requestId: string, offset: number, length: number }> = []
    const sendPacketFn = vi.fn(async (_type: number, fields: Map<number, Bytes>) => {
      const meta = JSON.parse(PacketCodec.decodeText(fields.get(1))) as {
        requestId: string
        offset: number
        length: number
      }
      requests.push(meta)
    })
    const share = useFileShare()

    await share.startDownload({
      fileId: 'resume-file',
      fileName: 'resume.bin',
      fileSize,
      mimeType: 'application/octet-stream',
    }, 'owner', sendPacketFn)

    expect(showSaveFilePicker).not.toHaveBeenCalled()
    expect(handle.createWritable).toHaveBeenCalledWith({ keepExistingData: true })
    expect(requests).toHaveLength(1)
    expect(requests[0]?.offset).toBe(FILE_CHUNK_SIZE)
    expect(requests[0]?.length).toBe(2)
    expect(share.state.downloads['resume-file']?.bytesReceived).toBe(FILE_CHUNK_SIZE)

    const request = requests[0]!
    await share.handleChunkData(JSON.stringify({
      fileId: 'resume-file',
      requestId: request.requestId,
      offset: request.offset,
      stopped: false,
    }), new Uint8Array([1, 2]))

    expect(writable.write).toHaveBeenCalledWith({
      type: 'write',
      position: FILE_CHUNK_SIZE,
      data: new Uint8Array([1, 2]),
    })
    expect(share.state.downloads['resume-file']?.status).toBe('completed')
    expect(transferDb.deleteStoredFileTransfer).toHaveBeenCalledWith('resume-file')
  })

  it('commits the output file before persisting progress at a checkpoint', async () => {
    const fileId = `checkpoint-${crypto.randomUUID()}`
    const writables: Array<{
      write: ReturnType<typeof vi.fn>
      close: ReturnType<typeof vi.fn>
      abort: ReturnType<typeof vi.fn>
    }> = []
    const handle = {
      createWritable: vi.fn(async () => {
        const writable = {
          write: vi.fn(async () => {}),
          close: vi.fn(async () => {}),
          abort: vi.fn(async () => {}),
        }
        writables.push(writable)
        return writable
      }),
    }
    vi.stubGlobal('window', {
      showSaveFilePicker: vi.fn(async () => handle),
    })
    transferDb.getStoredFileTransfer.mockResolvedValue(undefined)

    const requests: Array<{ requestId: string, offset: number, length: number }> = []
    const sendPacketFn = vi.fn(async (_type: number, fields: Map<number, Bytes>) => {
      requests.push(JSON.parse(PacketCodec.decodeText(fields.get(1))) as typeof requests[number])
    })
    const share = useFileShare()

    await share.startDownload({
      fileId,
      fileName: 'checkpoint.bin',
      fileSize: FILE_CHUNK_SIZE * FILE_CHECKPOINT_CHUNKS + 1,
      mimeType: 'application/octet-stream',
    }, 'owner', sendPacketFn)

    for (let index = 0; index <= FILE_CHECKPOINT_CHUNKS; index++) {
      const request = requests[index]
      if (!request)
        throw new Error(`Missing request ${index}`)
      await share.handleChunkData(JSON.stringify({
        fileId,
        requestId: request.requestId,
        offset: request.offset,
        stopped: false,
      }), new Uint8Array(request.length))
    }

    expect(handle.createWritable).toHaveBeenNthCalledWith(1)
    expect(handle.createWritable).toHaveBeenNthCalledWith(2, { keepExistingData: true })
    expect(writables[0]?.close).toHaveBeenCalled()
    const lastSaved = transferDb.saveStoredFileTransfer.mock.calls.at(-1)?.[0] as
      | { receivedChunks: number[] }
      | undefined
    expect(lastSaved?.receivedChunks).toHaveLength(256)
    expect(lastSaved?.receivedChunks.slice(0, 3)).toEqual([0, 1, 2])
    expect(transferDb.deleteStoredFileTransfer).toHaveBeenCalledWith(fileId)
  })
})
