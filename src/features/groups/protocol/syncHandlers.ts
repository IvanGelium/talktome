import type { DecodedPacket, PacketTypeValue } from '@/core/codec'
import type { Bytes } from '@/core/crypto'
import type { StoredMessageRecord } from '@/services/db/callDb'
import { PacketCodec, PacketType, TlvTag } from '@/core/codec'
import { decodeChatMessage } from '@/features/chat/messagePackets'
import { compressPacketsBundle, decompressPacketsBundle } from '@/features/groups/protocol/syncBundle'

export interface GroupSyncContext {
  getGroupId: () => string | null
  getGroupKey: () => CryptoKey | null
  getActiveTextChannelId: () => string | null
  getMessagesSince: (groupId: string, sinceTimestamp: number) => Promise<Bytes[]>
  saveMessage: (record: StoredMessageRecord) => Promise<void>
  sendEncryptedPacket: (params: {
    type: PacketTypeValue
    fields: Map<number, Bytes>
    toPeerId?: string
  }) => Promise<boolean>
  loadChannelHistory: (groupId: string, channelId: string) => Promise<void>
  scheduleTimeout: (callback: () => void, delay: number) => number
  cancelTimeout: (timer: number) => void
}

export interface GroupSyncController {
  handle: (packet: DecodedPacket, authorHex: string, context: GroupSyncContext) => Promise<boolean>
  dispose: () => void
}

interface PendingClaim {
  timer: number
  cancelTimeout: (timer: number) => void
}

export function createGroupSyncController(): GroupSyncController {
  const pendingClaims = new Map<string, PendingClaim>()

  async function sendClaimAndData(
    requesterPeerId: string,
    sinceTimestamp: number,
    packets: Bytes[],
    context: GroupSyncContext,
  ): Promise<void> {
    const claimKey = `${requesterPeerId}:${sinceTimestamp}`
    const claimed = await context.sendEncryptedPacket({
      type: PacketType.SYNC_CLAIM,
      fields: new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(claimKey),
        ],
      ]),
    })
    if (!claimed)
      return

    const compressed = await compressPacketsBundle(packets)
    await context.sendEncryptedPacket({
      type: PacketType.SYNC_DATA,
      fields: new Map([
        [TlvTag.RAW_BYTES, compressed],
      ]),
      toPeerId: requesterPeerId,
    })
  }

  async function handle(
    packet: DecodedPacket,
    authorHex: string,
    context: GroupSyncContext,
  ): Promise<boolean> {
    switch (packet.type) {
      case PacketType.SYNC_REQ: {
        const sinceString = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
        const sinceTimestamp = Number(sinceString) || 0
        const groupId = context.getGroupId()
        if (!groupId)
          break

        const delta = await context.getMessagesSince(groupId, sinceTimestamp)
        if (delta.length === 0)
          break

        const claimKey = `${authorHex}:${sinceTimestamp}`
        if (pendingClaims.has(claimKey))
          break

        const scheduled = {
          timer: 0,
          cancelTimeout: context.cancelTimeout,
        }
        scheduled.timer = context.scheduleTimeout(() => {
          pendingClaims.delete(claimKey)
          void sendClaimAndData(authorHex, sinceTimestamp, delta, context)
        }, 50 + Math.floor(Math.random() * 400))
        pendingClaims.set(claimKey, scheduled)
        break
      }

      case PacketType.SYNC_CLAIM: {
        // Другой пир уже вызвался раздать историю — отменяем свой таймер
        const claimKey = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
        const pending = pendingClaims.get(claimKey)
        if (pending) {
          pending.cancelTimeout(pending.timer)
          pendingClaims.delete(claimKey)
        }
        break
      }

      case PacketType.SYNC_DATA: {
        const compressed = packet.fields.get(TlvTag.RAW_BYTES)
        const groupId = context.getGroupId()
        const groupKey = context.getGroupKey()
        if (!compressed || !groupId || !groupKey)
          break

        const restoredPackets = await decompressPacketsBundle(compressed)
        for (const packetBytes of restoredPackets) {
          try {
            const unpacked = await PacketCodec.unpack(packetBytes, groupKey)
            if (unpacked.type !== PacketType.MSG)
              continue
            if (!decodeChatMessage(unpacked))
              continue

            await context.saveMessage({
              packetIdHex: PacketCodec.toHex(unpacked.packetId),
              groupId,
              channelIdHex: PacketCodec.toHex(unpacked.channelId),
              timestamp: PacketCodec.extractTimestamp(unpacked.packetId),
              rawPacket: packetBytes,
            })
          }
          catch {
            // Пропускаем битые пакеты из пачки
          }
        }

        const activeChannelId = context.getActiveTextChannelId()
        if (activeChannelId) {
          await context.loadChannelHistory(groupId, activeChannelId)
        }
        break
      }

      default:
        return false
    }

    return true
  }

  return {
    handle,
    dispose() {
      for (const pending of pendingClaims.values()) {
        pending.cancelTimeout(pending.timer)
      }
      pendingClaims.clear()
    },
  }
}
