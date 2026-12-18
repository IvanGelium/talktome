import type { DecodedPacket, PacketTypeValue } from '@/core/codec'
import type { Bytes } from '@/core/crypto'
import type { useFileShare } from '@/services/fileShare'
import type { ChatMessage } from '@/types/chat'
import { PacketCodec, PacketType, TlvTag } from '@/core/codec'

type TransferFileShare = Pick<
  ReturnType<typeof useFileShare>,
  'handleChunkData' | 'handleChunkRequest' | 'markRemoteFileStopped'
>

export interface TransferPacketContext {
  fileShare: TransferFileShare
  channelMessages: ChatMessage[]
  requestedAssets: Set<string>
  isMeshReady: () => boolean
  sendEncryptedPacket: (params: {
    type: PacketTypeValue
    fields: Map<number, Bytes>
    toPeerId?: string
  }) => Promise<void>
  getAssetBlob: (assetKey: string) => Promise<Blob | undefined>
  saveSyncedAsset: (assetKey: string, blob: Blob) => Promise<void>
}

/**
 * Обрабатывает пакеты передачи файлов и ассетов.
 * Возвращает false для типов, которые этому обработчику не принадлежат.
 */
export async function handleTransferPacket(
  packet: DecodedPacket,
  authorHex: string,
  context: TransferPacketContext,
): Promise<boolean> {
  switch (packet.type) {
    case PacketType.FILE_CHUNK_REQ: {
      const reqJson = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
      if (!reqJson || !context.isMeshReady())
        break

      await context.fileShare.handleChunkRequest(
        authorHex,
        reqJson,
        (replyFields, targetPeerId) => context.sendEncryptedPacket({
          type: PacketType.FILE_CHUNK_DATA,
          fields: replyFields,
          toPeerId: targetPeerId,
        }),
      )
      break
    }

    case PacketType.FILE_CHUNK_DATA: {
      const metaJson = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
      const chunkBytes = packet.fields.get(TlvTag.RAW_BYTES)
      if (metaJson) {
        await context.fileShare.handleChunkData(metaJson, chunkBytes)
      }
      break
    }

    case PacketType.FILE_STOP: {
      const fileId = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
      if (fileId) {
        context.fileShare.markRemoteFileStopped(fileId)
        const targetMsg = context.channelMessages.find(m => m.fileOffer?.fileId === fileId)
        if (targetMsg?.fileOffer) {
          targetMsg.fileOffer.isStopped = true
        }
      }
      break
    }

    case PacketType.ASSET_REQ: {
      const assetKey = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
      if (!assetKey || !context.isMeshReady())
        break

      const blob = await context.getAssetBlob(assetKey)
      if (!blob)
        break

      const rawBytes = new Uint8Array(await blob.arrayBuffer())
      await context.sendEncryptedPacket({
        type: PacketType.ASSET_DATA,
        fields: new Map<number, Bytes>([
          [
            TlvTag.TEXT,
            PacketCodec.encodeText(assetKey),
          ],
          [
            TlvTag.MIME_TYPE,
            PacketCodec.encodeText(blob.type || 'image/webp'),
          ],
          [TlvTag.RAW_BYTES, rawBytes],
        ]),
        toPeerId: authorHex,
      })
      break
    }

    case PacketType.ASSET_DATA: {
      const assetKey = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
      const mime = PacketCodec.decodeText(packet.fields.get(TlvTag.MIME_TYPE)) || 'image/webp'
      const assetBytes = packet.fields.get(TlvTag.RAW_BYTES)
      if (!assetKey || !assetBytes)
        break

      const blob = new Blob([assetBytes], { type: mime })
      await context.saveSyncedAsset(assetKey, blob)
      context.requestedAssets.delete(assetKey)
      break
    }

    default:
      return false
  }

  return true
}
