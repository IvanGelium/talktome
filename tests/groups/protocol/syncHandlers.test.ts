import type { DecodedPacket, PacketTypeValue } from '@/core/codec'
import type { Bytes, UserIdentity } from '@/core/crypto'
import type { GroupSyncContext } from '@/features/groups/protocol/syncHandlers'
import type { ChatMessage } from '@/types/chat'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { PacketCodec, PacketType, TlvTag } from '@/core/codec'
import { CryptoEngine } from '@/core/crypto'
import { packChatMessage } from '@/features/chat/messagePackets'
import {
  compressPacketsBundle,
  decompressPacketsBundle,
} from '@/features/groups/protocol/syncBundle'
import { createGroupSyncController } from '@/features/groups/protocol/syncHandlers'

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

function makeContext(overrides: Partial<GroupSyncContext> = {}): GroupSyncContext {
  return {
    getGroupId: () => 'group-1',
    getGroupKey: () => null,
    getActiveTextChannelId: () => null,
    getMessagesSince: vi.fn(async () => []),
    saveMessage: vi.fn(async () => {}),
    sendEncryptedPacket: vi.fn(async () => true),
    loadChannelHistory: vi.fn(async () => {}),
    scheduleTimeout: vi.fn(() => 1),
    cancelTimeout: vi.fn(),
    ...overrides,
  }
}

describe('group sync packet handlers', () => {
  let identity: UserIdentity
  let groupKey: CryptoKey

  beforeAll(async () => {
    identity = await CryptoEngine.generateIdentity()
    groupKey = (await CryptoEngine.generateGroupKey()).key
  })

  it('schedules one donor claim and sends the compressed history delta', async () => {
    const packets = [
      new Uint8Array([1, 2]),
      new Uint8Array([3, 4, 5]),
    ]
    let scheduled: (() => void) | undefined
    let scheduledDelay = 0
    const scheduleTimeout = vi.fn((callback: () => void, delay: number) => {
      scheduled = callback
      scheduledDelay = delay
      return 7
    })
    const sendEncryptedPacket = vi.fn(async (
      _params: Parameters<GroupSyncContext['sendEncryptedPacket']>[0],
    ): Promise<boolean> => true)
    const context = makeContext({
      getMessagesSince: vi.fn(async () => packets),
      scheduleTimeout,
      sendEncryptedPacket,
    })
    const controller = createGroupSyncController()
    const request = makePacket(PacketType.SYNC_REQ, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText('100'),
      ],
    ])

    await expect(controller.handle(request, 'requester', context)).resolves.toBe(true)

    expect(context.getMessagesSince).toHaveBeenCalledWith('group-1', 100, false)
    expect(scheduleTimeout).toHaveBeenCalledOnce()
    expect(scheduledDelay).toBeGreaterThanOrEqual(50)
    expect(scheduledDelay).toBeLessThan(450)

    scheduled?.()
    await vi.waitFor(() => expect(sendEncryptedPacket).toHaveBeenCalledTimes(2))

    const [claim, data] = sendEncryptedPacket.mock.calls.map(call => call[0])
    expect(claim?.type).toBe(PacketType.SYNC_CLAIM)
    expect(claim?.toPeerId).toBeUndefined()
    expect(data?.type).toBe(PacketType.SYNC_DATA)
    expect(data?.toPeerId).toBe('requester')
    const compressed = data?.fields.get(TlvTag.RAW_BYTES)
    if (!compressed)
      throw new Error('Expected a compressed sync bundle')
    expect(await decompressPacketsBundle(compressed)).toEqual(packets)
  })

  it('acknowledges an empty delta so the requester can stop retrying', async () => {
    const sendEncryptedPacket = vi.fn(async (
      _params: Parameters<GroupSyncContext['sendEncryptedPacket']>[0],
    ): Promise<boolean> => true)
    const scheduleTimeout = vi.fn(() => 1)
    const context = makeContext({
      sendEncryptedPacket,
      scheduleTimeout,
    })
    const controller = createGroupSyncController()
    const request = makePacket(PacketType.SYNC_REQ, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText('{"sinceTimestamp":100,"seenIds":["abc"]}'),
      ],
    ])

    await controller.handle(request, 'requester', context)

    expect(context.getMessagesSince).toHaveBeenCalledWith('group-1', 100, true)
    expect(scheduleTimeout).not.toHaveBeenCalled()
    expect(sendEncryptedPacket).toHaveBeenCalledOnce()
    const reply = sendEncryptedPacket.mock.calls[0]?.[0]
    expect(reply?.type).toBe(PacketType.SYNC_DATA)
    expect(reply?.toPeerId).toBe('requester')
    const compressed = reply?.fields.get(TlvTag.RAW_BYTES)
    if (!compressed)
      throw new Error('Expected an empty compressed sync bundle')
    expect(await decompressPacketsBundle(compressed)).toEqual([])
  })

  it('filters out messages already present at the boundary timestamp', async () => {
    let scheduled: (() => void) | undefined
    const sendEncryptedPacket = vi.fn(async (
      _params: Parameters<GroupSyncContext['sendEncryptedPacket']>[0],
    ): Promise<boolean> => true)
    const message: ChatMessage = {
      id: 'seen-message',
      contextId: 'group-1',
      senderPeerId: 'requester',
      authorName: 'Alice',
      avatarId: 'dog',
      html: 'one',
      plainText: 'one',
      timestamp: 1_763_000_000_000,
    }
    const seenPacket = await packChatMessage({ identity, groupKey, message })
    const missingPacket = await packChatMessage({
      identity,
      groupKey,
      message: { ...message, id: 'missing-message', timestamp: 1_763_000_000_001 },
    })
    const context = makeContext({
      getGroupKey: () => groupKey,
      getMessagesSince: vi.fn(async () => [seenPacket.rawPacket, missingPacket.rawPacket]),
      scheduleTimeout: vi.fn((callback: () => void) => {
        scheduled = callback
        return 1
      }),
      sendEncryptedPacket,
    })
    const controller = createGroupSyncController()
    const request = makePacket(PacketType.SYNC_REQ, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText(JSON.stringify({
          sinceTimestamp: message.timestamp,
          seenIds: [seenPacket.packetIdHex],
        })),
      ],
    ])

    await controller.handle(request, 'requester', context)
    scheduled?.()
    await vi.waitFor(() => expect(sendEncryptedPacket).toHaveBeenCalledTimes(2))

    const data = sendEncryptedPacket.mock.calls[1]?.[0]
    const compressed = data?.fields.get(TlvTag.RAW_BYTES)
    if (!compressed)
      throw new Error('Expected a compressed sync bundle')
    expect(await decompressPacketsBundle(compressed)).toEqual([missingPacket.rawPacket])
  })

  it('cancels its scheduled timer when another donor claims the same request', async () => {
    const cancelTimeout = vi.fn()
    const context = makeContext({
      getMessagesSince: vi.fn(async () => [
        new Uint8Array([1]),
      ]),
      cancelTimeout,
    })
    const controller = createGroupSyncController()
    const request = makePacket(PacketType.SYNC_REQ, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText('100'),
      ],
    ])
    const claim = makePacket(PacketType.SYNC_CLAIM, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText('requester:100'),
      ],
    ])

    await controller.handle(request, 'requester', context)
    await controller.handle(claim, 'other-donor', context)

    expect(cancelTimeout).toHaveBeenCalledWith(1)
  })

  it('stores valid messages from a history bundle and reloads the open channel', async () => {
    const message: ChatMessage = {
      id: 'message-1',
      contextId: 'group-1',
      senderPeerId: 'requester',
      authorName: 'Alice',
      avatarId: 'dog',
      html: 'Hello',
      plainText: 'Hello',
      timestamp: 1_763_000_000_000,
    }
    const channelId = new Uint8Array(16).fill(2)
    const packed = await packChatMessage({
      identity,
      groupKey,
      message,
      channelId,
    })
    const compressed = await compressPacketsBundle([
      packed.rawPacket,
      new Uint8Array([1, 2, 3]),
    ])
    const saveMessage = vi.fn(async (
      _record: Parameters<GroupSyncContext['saveMessage']>[0],
    ) => {})
    const loadChannelHistory = vi.fn(async () => {})
    const context = makeContext({
      getGroupKey: () => groupKey,
      getActiveTextChannelId: () => 'channel-1',
      saveMessage,
      loadChannelHistory,
    })
    const controller = createGroupSyncController()
    const packet = makePacket(PacketType.SYNC_DATA, [
      [TlvTag.RAW_BYTES, compressed],
    ])

    await expect(controller.handle(packet, 'requester', context)).resolves.toBe(true)

    expect(saveMessage).toHaveBeenCalledOnce()
    expect(saveMessage).toHaveBeenCalledWith({
      packetIdHex: packed.packetIdHex,
      groupId: 'group-1',
      channelIdHex: PacketCodec.toHex(channelId),
      timestamp: message.timestamp,
      rawPacket: packed.rawPacket,
    })
    expect(loadChannelHistory).toHaveBeenCalledWith('group-1', 'channel-1')
  })

  it('cancels all pending timers on dispose', async () => {
    const cancelTimeout = vi.fn()
    const context = makeContext({
      getMessagesSince: vi.fn(async () => [
        new Uint8Array([1]),
      ]),
      cancelTimeout,
    })
    const controller = createGroupSyncController()
    const request = makePacket(PacketType.SYNC_REQ, [
      [
        TlvTag.TEXT,
        PacketCodec.encodeText('0'),
      ],
    ])

    await controller.handle(request, 'requester', context)
    controller.dispose()

    expect(cancelTimeout).toHaveBeenCalledWith(1)
  })
})
