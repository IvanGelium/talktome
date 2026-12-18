import type { DecodedPacket, PacketTypeValue } from '@/core/codec'
import type { Bytes } from '@/core/crypto'
import type { TransferPacketContext } from '@/features/groups/protocol/transferHandlers'
import type { ChatMessage } from '@/types/chat'
import { describe, expect, it, vi } from 'vitest'
import { PacketCodec, PacketType, TlvTag } from '@/core/codec'
import { handleTransferPacket } from '@/features/groups/protocol/transferHandlers'

function makePacket(type: PacketTypeValue, fields: Array<[number, Bytes]> = []): DecodedPacket {
  return {
    version: 1,
    type,
    packetId: new Uint8Array(16),
    authorPubKey: new Uint8Array(32),
    channelId: new Uint8Array(16),
    fields: new Map(fields),
  }
}

function makeContext(overrides: Partial<TransferPacketContext> = {}): TransferPacketContext {
  return {
    fileShare: {
      handleChunkRequest: vi.fn(),
      handleChunkData: vi.fn(),
      markRemoteFileStopped: vi.fn(),
    } as unknown as TransferPacketContext['fileShare'],
    channelMessages: [],
    requestedAssets: new Set<string>(),
    isMeshReady: () => true,
    sendEncryptedPacket: vi.fn(async () => {}),
    getAssetBlob: vi.fn(async () => undefined),
    saveSyncedAsset: vi.fn(async () => {}),
    ...overrides,
  }
}

describe('group transfer packet handlers', () => {
  it('routes a chunk request through fileShare and sends the reply as a file chunk', async () => {
    const replyFields = new Map([
      [
        TlvTag.RAW_BYTES,
        new Uint8Array([1, 2, 3]),
      ],
    ])
    const sendEncryptedPacket = vi.fn(async (
      _params: Parameters<TransferPacketContext['sendEncryptedPacket']>[0],
    ) => {})
    const handleChunkRequest = vi.fn(async (
      _author: string,
      _json: string,
      sendReply: (fields: Map<number, Uint8Array>, targetPeerId: string) => Promise<void>,
    ) => {
      await sendReply(replyFields, 'requester')
    })
    const context = makeContext({
      fileShare: { handleChunkRequest } as unknown as TransferPacketContext['fileShare'],
      sendEncryptedPacket,
    })
    const packet = makePacket(PacketType.FILE_CHUNK_REQ, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText('{"fileId":"file"}'),
      ],
    ])

    await expect(handleTransferPacket(packet, 'author', context)).resolves.toBe(true)

    expect(handleChunkRequest).toHaveBeenCalledWith('author', '{"fileId":"file"}', expect.any(Function))
    expect(sendEncryptedPacket).toHaveBeenCalledWith({
      type: PacketType.FILE_CHUNK_DATA,
      fields: replyFields,
      toPeerId: 'requester',
    })
  })

  it('marks a stopped file both in fileShare and in the current chat message', async () => {
    const fileShare = {
      markRemoteFileStopped: vi.fn(),
    } as unknown as TransferPacketContext['fileShare']
    const message: ChatMessage = {
      id: 'message',
      contextId: 'group',
      senderPeerId: 'peer',
      authorName: 'Alice',
      avatarId: 'dog',
      html: '',
      plainText: '',
      timestamp: 1,
      fileOffer: {
        fileId: 'file-1',
        fileName: 'file.txt',
        fileSize: 3,
        mimeType: 'text/plain',
      },
    }
    const context = makeContext({
      fileShare,
      channelMessages: [message],
    })
    const packet = makePacket(PacketType.FILE_STOP, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText('file-1'),
      ],
    ])

    await handleTransferPacket(packet, 'author', context)

    expect(fileShare.markRemoteFileStopped).toHaveBeenCalledWith('file-1')
    expect(message.fileOffer?.isStopped).toBe(true)
  })

  it('answers an asset request with the stored blob bytes', async () => {
    const blob = new Blob([
      new Uint8Array([4, 5, 6]),
    ], { type: 'image/png' })
    const sendEncryptedPacket = vi.fn(async (
      _params: Parameters<TransferPacketContext['sendEncryptedPacket']>[0],
    ) => {})
    const context = makeContext({
      getAssetBlob: vi.fn(async () => blob),
      sendEncryptedPacket,
    })
    const packet = makePacket(PacketType.ASSET_REQ, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText('cover-key'),
      ],
    ])

    await handleTransferPacket(packet, 'author', context)

    const reply = sendEncryptedPacket.mock.calls[0]?.[0]
    expect(reply?.type).toBe(PacketType.ASSET_DATA)
    expect(reply?.toPeerId).toBe('author')
    expect(PacketCodec.decodeText(reply?.fields.get(TlvTag.TEXT))).toBe('cover-key')
    expect(PacketCodec.decodeText(reply?.fields.get(TlvTag.MIME_TYPE))).toBe('image/png')
    expect(Array.from(reply?.fields.get(TlvTag.RAW_BYTES) ?? [])).toEqual([4, 5, 6])
  })

  it('saves a received asset and clears the pending request', async () => {
    const requestedAssets = new Set(['cover-key'])
    const saveSyncedAsset = vi.fn(async () => {})
    const context = makeContext({ requestedAssets, saveSyncedAsset })
    const packet = makePacket(PacketType.ASSET_DATA, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText('cover-key'),
      ],
      [
        TlvTag.MIME_TYPE,
        PacketCodec.encodeText('image/webp'),
      ],
      [
        TlvTag.RAW_BYTES,
        new Uint8Array([7, 8]),
      ],
    ])

    await handleTransferPacket(packet, 'author', context)

    expect(saveSyncedAsset).toHaveBeenCalledWith('cover-key', expect.any(Blob))
    expect(requestedAssets.has('cover-key')).toBe(false)
  })

  it('returns false for packet types owned by other handlers', async () => {
    const context = makeContext()

    await expect(handleTransferPacket(makePacket(PacketType.MSG), 'author', context))
      .resolves
      .toBe(false)
  })
})
