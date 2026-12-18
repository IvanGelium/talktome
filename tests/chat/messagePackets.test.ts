import type { UserIdentity } from '@/core/crypto'
import type { ChatMessage } from '@/types/chat'
import { beforeAll, describe, expect, it } from 'vitest'
import { PacketCodec, PacketType } from '@/core/codec'
import { CryptoEngine } from '@/core/crypto'
import {
  createChatMessageFields,
  decodeChatMessage,
  packChatMessage,
  unpackChatMessage,
} from '@/features/chat/messagePackets'

const message: ChatMessage = {
  id: 'message-1',
  contextId: 'context-1',
  senderPeerId: 'peer-1',
  authorName: 'Alice',
  avatarId: 'dog',
  html: '<strong>Hello</strong>',
  plainText: 'Hello',
  timestamp: 1_763_000_000_000,
  hasImage: false,
}

describe('chat message packets', () => {
  let identity: UserIdentity
  let groupKey: CryptoKey

  beforeAll(async () => {
    identity = await CryptoEngine.generateIdentity()
    groupKey = (await CryptoEngine.generateGroupKey()).key
  })

  it('round-trips a message through its TEXT field', () => {
    const packet = {
      fields: createChatMessageFields(message),
    }

    expect(decodeChatMessage(packet)).toEqual(message)
  })

  it('returns null when the message payload is missing', () => {
    expect(decodeChatMessage({
      fields: new Map(),
    })).toBeNull()
  })

  it('packs a message with an id derived from its timestamp and unpacks it back', async () => {
    const channelId = new Uint8Array(16).fill(7)
    const packed = await packChatMessage({
      identity,
      groupKey,
      message,
      channelId,
    })

    expect(PacketCodec.extractTimestamp(packed.packetId)).toBe(message.timestamp)
    expect(packed.packetIdHex).toBe(PacketCodec.toHex(packed.packetId))

    const decoded = await PacketCodec.unpack(packed.rawPacket, groupKey)
    expect(decoded.type).toBe(PacketType.MSG)
    expect(decoded.channelId).toEqual(channelId)
    expect(await unpackChatMessage(packed.rawPacket, groupKey)).toEqual(message)
  })
})
