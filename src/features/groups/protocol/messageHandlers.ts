import type { DecodedPacket } from '@/core/codec'
import type { StoredMessageRecord } from '@/services/db/callDb'
import type { ChatMessage } from '@/types/chat'
import { PacketCodec, PacketType, TlvTag } from '@/core/codec'
import { decodeChatMessage } from '@/features/chat/messagePackets'

export interface MessagePacketContext {
  getGroupId: () => string | null
  getCurrentUserId: () => string | null
  getActiveTextChannelId: () => string | null
  getChannelMessages: () => ChatMessage[]
  saveMessagePacket: (record: StoredMessageRecord) => Promise<void>
  playMessageSound: () => void
  getCacheSettings: () => { cacheChatImages?: boolean, maxCachedImages?: number } | undefined
  saveCachedImage: (messageId: string, blob: Blob, limit: number) => Promise<void>
  createObjectUrl: (blob: Blob) => string
  getCachedImage: (messageId: string) => Promise<Blob | undefined>
  sendChatImage: (messageId: string, blob: Blob, targetPeerId: string) => Promise<void>
}

export async function handleMessagePacket(
  packet: DecodedPacket,
  authorHex: string,
  rawBytes: Uint8Array<ArrayBuffer>,
  context: MessagePacketContext,
): Promise<boolean> {
  switch (packet.type) {
    case PacketType.MSG: {
      const channelIdHex = PacketCodec.toHex(packet.channelId)
      const msg = decodeChatMessage(packet)
      if (!msg)
        break

      const groupId = context.getGroupId()
      if (!groupId)
        break

      await context.saveMessagePacket({
        packetIdHex: PacketCodec.toHex(packet.packetId),
        groupId,
        channelIdHex,
        timestamp: PacketCodec.extractTimestamp(packet.packetId),
        rawPacket: rawBytes,
      })
      if (context.getActiveTextChannelId() === channelIdHex) {
        context.getChannelMessages().push(msg)
      }

      if (authorHex !== context.getCurrentUserId())
        context.playMessageSound()
      break
    }

    case PacketType.CHAT_IMAGE: {
      const messageId = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
      const mime = PacketCodec.decodeText(packet.fields.get(TlvTag.MIME_TYPE)) || 'image/webp'
      const imageBytes = packet.fields.get(TlvTag.RAW_BYTES)
      if (!messageId || !imageBytes)
        break

      const blob = new Blob([imageBytes], { type: mime })
      const cacheSettings = context.getCacheSettings()
      if (cacheSettings?.cacheChatImages !== false) {
        await context.saveCachedImage(messageId, blob, cacheSettings?.maxCachedImages ?? 100)
      }

      const targetMessage = context.getChannelMessages().find(message => message.id === messageId)
      if (targetMessage) {
        if (targetMessage.imageUrl)
          URL.revokeObjectURL(targetMessage.imageUrl)
        targetMessage.imageUrl = context.createObjectUrl(blob)
      }
      break
    }

    case PacketType.CHAT_IMAGE_REQ: {
      const messageId = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
      if (!messageId)
        break
      const blob = await context.getCachedImage(messageId)
      if (blob)
        await context.sendChatImage(messageId, blob, authorHex)
      break
    }

    default:
      return false
  }

  return true
}
