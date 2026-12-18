import type { DecodedPacket } from '@/core/codec'
import type { PeerRecord } from '@/types/user'
import { PacketCodec, PacketType, TlvTag } from '@/core/codec'

export interface OnlineMemberState {
  peerId: string
  nickname: string
  avatarId: string
  activeVoiceChannelId: string | null
  lastSeen: number
}

export interface MemberPacketContext {
  onlineMembers: Map<string, OnlineMemberState>
  getCurrentUserId: () => string | null
  getGroupId: () => string | null
  leaveGroup: () => void
  removeGroup: (groupId: string) => Promise<void>
  removeMemberFromGroup: (groupId: string, peerId: string) => Promise<void>
  upsertPeer: (peer: PeerRecord) => Promise<void>
  getPeerCustomVolume: (peerId: string) => number
  ensureAssetSynced: (assetKey?: string, targetPeerId?: string) => void
}

export async function handleMemberPacket(
  packet: DecodedPacket,
  authorHex: string,
  context: MemberPacketContext,
): Promise<boolean> {
  switch (packet.type) {
    case PacketType.MEMBER_REMOVE: {
      const targetId = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
      const groupId = context.getGroupId()
      if (!targetId || !groupId)
        break

      // Если исключили нас самих — выходим из группы и удаляем её локально
      if (targetId === context.getCurrentUserId()) {
        context.leaveGroup()
        await context.removeGroup(groupId)
        break
      }

      // Иначе удаляем указанного пира из локального списка участников группы
      await context.removeMemberFromGroup(groupId, targetId)
      context.onlineMembers.delete(targetId)
      break
    }

    case PacketType.PEER_STATE: {
      const json = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
      if (!json)
        break
      const info = JSON.parse(json) as OnlineMemberState
      context.onlineMembers.set(authorHex, {
        ...info,
        peerId: authorHex,
        lastSeen: Date.now(),
      })

      await context.upsertPeer({
        id: authorHex,
        nickname: info.nickname,
        avatarId: info.avatarId,
        lastSeen: Date.now(),
        customVolume: context.getPeerCustomVolume(authorHex),
      })

      context.ensureAssetSynced(info.avatarId, authorHex)
      break
    }

    default:
      return false
  }

  return true
}
