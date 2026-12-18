import type { Bytes } from '@/core/crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PacketCodec } from '@/core/codec'
import { FILE_CHUNK_SIZE, useFileShare } from '@/services/fileShare'

const transferDb = vi.hoisted(() => ({
  getStoredFileTransfer: vi.fn(),
  saveStoredFileTransfer: vi.fn(async () => {}),
  deleteStoredFileTransfer: vi.fn(async () => {}),
}))

vi.mock('@/services/db/fileTransferDb', () => transferDb)

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  transferDb.getStoredFileTransfer.mockReset()
  transferDb.saveStoredFileTransfer.mockClear()
  transferDb.deleteStoredFileTransfer.mockClear()
})

describe('resumable file downloads', () => {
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
})
