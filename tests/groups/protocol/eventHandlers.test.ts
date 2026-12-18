import type { DecodedPacket, PacketTypeValue } from '@/core/codec'
import type { Bytes } from '@/core/crypto'
import type { MemberPacketContext } from '@/features/groups/protocol/memberHandlers'
import type { MessagePacketContext } from '@/features/groups/protocol/messageHandlers'
import type { RoomPacketContext } from '@/features/groups/protocol/roomHandlers'
import type { ChatMessage } from '@/types/chat'
import { describe, expect, it, vi } from 'vitest'
import { PacketCodec, PacketType, TlvTag } from '@/core/codec'
import { createChatMessageFields } from '@/features/chat/messagePackets'
import { handleMemberPacket } from '@/features/groups/protocol/memberHandlers'
import { handleMessagePacket } from '@/features/groups/protocol/messageHandlers'
import { handleRoomPacket } from '@/features/groups/protocol/roomHandlers'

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

function makeMemberContext(overrides: Partial<MemberPacketContext> = {}): MemberPacketContext {
  return {
    onlineMembers: new Map(),
    getCurrentUserId: () => 'me',
    getGroupId: () => 'group-1',
    leaveGroup: vi.fn(),
    removeGroup: vi.fn(async () => {}),
    removeMemberFromGroup: vi.fn(async () => {}),
    upsertPeer: vi.fn(async () => {}),
    getPeerCustomVolume: () => 80,
    ensureAssetSynced: vi.fn(),
    ...overrides,
  }
}

function makeRoomContext(overrides: Partial<RoomPacketContext> = {}): RoomPacketContext {
  return {
    getGroupId: () => 'group-1',
    getGroupCoverKey: () => 'old-cover',
    applyRemoteGroupMeta: vi.fn(async () => {}),
    ensureAssetSynced: vi.fn(),
    ...overrides,
  }
}

function makeMessageContext(overrides: Partial<MessagePacketContext> = {}): MessagePacketContext {
  return {
    getGroupId: () => 'group-1',
    getCurrentUserId: () => 'me',
    getActiveTextChannelId: () => 'channel-1',
    getChannelMessages: () => [],
    saveMessagePacket: vi.fn(async () => {}),
    playMessageSound: vi.fn(),
    getCacheSettings: () => undefined,
    saveCachedImage: vi.fn(async () => {}),
    createObjectUrl: () => 'blob:test',
    getCachedImage: vi.fn(async () => undefined),
    sendChatImage: vi.fn(async () => {}),
    ...overrides,
  }
}

describe('group member and presence packet handlers', () => {
  it('leaves and removes the group when the current user is kicked', async () => {
    const context = makeMemberContext()
    const packet = makePacket(PacketType.MEMBER_REMOVE, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText('me'),
      ],
    ])

    await expect(handleMemberPacket(packet, 'moderator', context)).resolves.toBe(true)

    expect(context.leaveGroup).toHaveBeenCalledOnce()
    expect(context.removeGroup).toHaveBeenCalledWith('group-1')
    expect(context.removeMemberFromGroup).not.toHaveBeenCalled()
  })

  it('removes another member from the group and the online list', async () => {
    const onlineMembers = new Map()
    const context = makeMemberContext({ onlineMembers })
    const packet = makePacket(PacketType.MEMBER_REMOVE, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText('other'),
      ],
    ])

    await handleMemberPacket(packet, 'moderator', context)

    expect(context.removeMemberFromGroup).toHaveBeenCalledWith('group-1', 'other')
    expect(onlineMembers.has('other')).toBe(false)
  })

  it('updates presence, the peer address book, and syncs a changed avatar', async () => {
    const context = makeMemberContext()
    const presence = {
      peerId: 'ignored',
      nickname: 'Alice',
      avatarId: 'cat',
      activeVoiceChannelId: 'voice-1',
      lastSeen: 1,
    }
    const packet = makePacket(PacketType.PEER_STATE, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText(JSON.stringify(presence)),
      ],
    ])

    await handleMemberPacket(packet, 'author', context)

    expect(context.onlineMembers.get('author')).toMatchObject({
      peerId: 'author',
      nickname: 'Alice',
      activeVoiceChannelId: 'voice-1',
    })
    expect(context.upsertPeer).toHaveBeenCalledWith(expect.objectContaining({
      id: 'author',
      nickname: 'Alice',
      avatarId: 'cat',
      customVolume: 80,
    }))
    expect(context.ensureAssetSynced).toHaveBeenCalledWith('cat', 'author')
  })
})

describe('group room metadata packet handler', () => {
  it('applies updated metadata and syncs its cover', async () => {
    const context = makeRoomContext()
    const meta = {
      name: 'Renamed',
      coverKey: 'new-cover',
      channels: [],
      updatedAt: 10,
    }
    const packet = makePacket(PacketType.ROOM_EVENT, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText(JSON.stringify(meta)),
      ],
    ])

    await expect(handleRoomPacket(packet, 'author', context)).resolves.toBe(true)

    expect(context.applyRemoteGroupMeta).toHaveBeenCalledWith('group-1', meta)
    expect(context.ensureAssetSynced).toHaveBeenCalledWith('new-cover', 'author')
  })

  it('returns false for packets owned by other handlers', async () => {
    await expect(handleRoomPacket(makePacket(PacketType.MSG), 'author', makeRoomContext()))
      .resolves
      .toBe(false)
  })
})

describe('group message packet handlers', () => {
  const message: ChatMessage = {
    id: 'message-1',
    contextId: 'group-1',
    senderPeerId: 'author',
    authorName: 'Alice',
    avatarId: 'dog',
    html: 'Hello',
    plainText: 'Hello',
    timestamp: 1_763_000_000_000,
  }

  it('stores a new message, appends it to the open channel, and plays a sound', async () => {
    const channelId = new Uint8Array(16).fill(2)
    const packet: DecodedPacket = {
      ...makePacket(PacketType.MSG, []),
      packetId: PacketCodec.generateUuidV7(message.timestamp),
      channelId,
      fields: createChatMessageFields(message),
    }
    const messages: ChatMessage[] = []
    const context = makeMessageContext({
      getActiveTextChannelId: () => PacketCodec.toHex(channelId),
      getChannelMessages: () => messages,
    })
    const rawBytes = new Uint8Array([9])

    await handleMessagePacket(packet, 'author', rawBytes, context)

    expect(context.saveMessagePacket).toHaveBeenCalledWith({
      packetIdHex: PacketCodec.toHex(packet.packetId),
      groupId: 'group-1',
      channelIdHex: PacketCodec.toHex(channelId),
      timestamp: message.timestamp,
      rawPacket: rawBytes,
    })
    expect(messages).toEqual([message])
    expect(context.playMessageSound).toHaveBeenCalledOnce()
  })

  it('caches an incoming chat image and assigns its object URL to the message', async () => {
    const messages: ChatMessage[] = [
      { ...message, hasImage: true },
    ]
    const context = makeMessageContext({
      getChannelMessages: () => messages,
      getCacheSettings: () => ({ cacheChatImages: true, maxCachedImages: 25 }),
      createObjectUrl: () => 'blob:image',
    })
    const packet = makePacket(PacketType.CHAT_IMAGE, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText('message-1'),
      ],
      [
        TlvTag.MIME_TYPE,
        PacketCodec.encodeText('image/webp'),
      ],
      [
        TlvTag.RAW_BYTES,
        new Uint8Array([1, 2, 3]),
      ],
    ])

    await handleMessagePacket(packet, 'author', new Uint8Array(), context)

    expect(context.saveCachedImage).toHaveBeenCalledWith('message-1', expect.any(Blob), 25)
    expect(messages[0]?.imageUrl).toBe('blob:image')
  })

  it('answers a missing-image request with the cached blob', async () => {
    const blob = new Blob([
      new Uint8Array([7, 8, 9]),
    ], { type: 'image/png' })
    const sendChatImage = vi.fn(async () => {})
    const context = makeMessageContext({
      getCachedImage: vi.fn(async () => blob),
      sendChatImage,
    })
    const packet = makePacket(PacketType.CHAT_IMAGE_REQ, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText('message-1'),
      ],
    ])

    await handleMessagePacket(packet, 'requester', new Uint8Array(), context)

    expect(context.getCachedImage).toHaveBeenCalledWith('message-1')
    expect(sendChatImage).toHaveBeenCalledWith('message-1', blob, 'requester')
  })
})
