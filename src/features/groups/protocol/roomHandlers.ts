import type { DecodedPacket } from '@/core/codec'
import type { GroupChannel } from '@/types/user'
import { PacketCodec, PacketType, TlvTag } from '@/core/codec'

export interface GroupMetaPayload {
  name: string
  coverKey?: string
  channels: GroupChannel[]
  updatedAt: number
}

export interface RoomPacketContext {
  getGroupId: () => string | null
  getGroupCoverKey: () => string | undefined
  applyRemoteGroupMeta: (groupId: string, meta: GroupMetaPayload) => Promise<void>
  ensureAssetSynced: (assetKey?: string, targetPeerId?: string) => void
}

export async function handleRoomPacket(
  packet: DecodedPacket,
  authorHex: string,
  context: RoomPacketContext,
): Promise<boolean> {
  if (packet.type !== PacketType.ROOM_EVENT)
    return false

  const json = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
  const groupId = context.getGroupId()
  if (!json || !groupId)
    return true

  const meta = JSON.parse(json) as GroupMetaPayload
  await context.applyRemoteGroupMeta(groupId, meta)

  const targetCover = meta.coverKey || context.getGroupCoverKey()
  if (targetCover) {
    context.ensureAssetSynced(targetCover, authorHex)
  }
  return true
}
