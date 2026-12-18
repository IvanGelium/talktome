import type { DecodedPacket } from '@/core/codec'
import type { Bytes, UserIdentity } from '@/core/crypto'
import type { ChatMessage } from '@/types/chat'
import { PacketCodec, PacketType, TlvTag } from '@/core/codec'

export interface ChatMessagePacket {
  rawPacket: Bytes
  packetId: Bytes
  packetIdHex: string
}

export function encodeChatMessage(message: ChatMessage): Bytes {
  return PacketCodec.encodeText(JSON.stringify(message))
}

export function createChatMessageFields(message: ChatMessage): Map<number, Bytes> {
  return new Map([
    [
      TlvTag.TEXT,
      encodeChatMessage(message),
    ],
  ])
}

export function decodeChatMessage(packet: Pick<DecodedPacket, 'fields'>): ChatMessage | null {
  const json = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
  return json
    ? JSON.parse(json) as ChatMessage
    : null
}

export async function packChatMessage(params: {
  identity: UserIdentity
  groupKey: CryptoKey
  message: ChatMessage
  channelId?: Bytes
}): Promise<ChatMessagePacket> {
  const packetId = PacketCodec.generateUuidV7(params.message.timestamp)
  const rawPacket = await PacketCodec.pack({
    type: PacketType.MSG,
    identity: params.identity,
    groupKey: params.groupKey,
    channelId: params.channelId,
    packetId,
    fields: createChatMessageFields(params.message),
  })

  return {
    rawPacket,
    packetId,
    packetIdHex: PacketCodec.toHex(packetId),
  }
}

export async function unpackChatMessage(
  rawPacket: Bytes,
  groupKey: CryptoKey,
): Promise<ChatMessage | null> {
  return decodeChatMessage(await PacketCodec.unpack(rawPacket, groupKey))
}
