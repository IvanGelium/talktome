import type { PacketTypeValue } from '@/core/codec'
import type { Bytes, UserIdentity } from '@/core/crypto'
import type { ChatMessage } from '@/types/chat'
import type { GroupChannel, GroupRecord, UserProfile } from '@/types/user'
import { reactive, readonly } from 'vue'
import { PacketCodec, PacketType, TlvTag } from '@/core/codec'
import { CryptoEngine } from '@/core/crypto'
import { decodeChatMessage, packChatMessage, unpackChatMessage } from '@/features/chat/messagePackets'
import { createGroupSyncController } from '@/features/groups/protocol/syncHandlers'
import { handleTransferPacket } from '@/features/groups/protocol/transferHandlers'
import { PeerMesh } from '@/network/peerMesh'
import { PublicTrackerSignaling } from '@/network/publicTrackerSignaling'
import { WsSignaling } from '@/network/wsSignaling'
import { playMessageSound } from '@/services/audio'
import { callDbService } from '@/services/db/callDb'
import { mediaDbService } from '@/services/db/mediaDb'
import { useFileShare } from '@/services/fileShare'
import { useUserStore } from '@/store/useUserStore'
import { isDefaultAvatar } from '@/utils/defaultUser'

export interface OnlineMemberState {
  peerId: string
  nickname: string
  avatarId: string
  activeVoiceChannelId: string | null
  lastSeen: number
}

interface GroupSessionState {
  activeGroupId: string | null
  isConnected: boolean
  onlineMembers: Map<string, OnlineMemberState>
  /** Сообщения текущего открытого текстового канала */
  channelMessages: ChatMessage[]
  activeVoiceChannelId: string | null
}
const requestedAssets = new Set<string>()

const sessionState = reactive<GroupSessionState>({
  activeGroupId: null,
  isConnected: false,
  onlineMembers: new Map(),
  channelMessages: [],
  activeVoiceChannelId: null,
})

let groupMesh: PeerMesh | null = null
let activeGroupKey: CryptoKey | null = null
let activeIdentity: UserIdentity | null = null
let activeGroup: GroupRecord | null = null

// Защита от дубликатов (на вырост для Gossip-режима)
const seenPackets = new Set<string>()
const groupSync = createGroupSyncController()

export function useGroupSession() {
  const fileShare = useFileShare()

  let hasRequestedDelta = false
  const userStore = useUserStore()

  async function ensureAssetSynced(assetKey?: string, targetPeerId?: string): Promise<void> {
    if (!assetKey || isDefaultAvatar(assetKey) || assetKey.includes('undefined'))
      return
    if (requestedAssets.has(assetKey))
      return

    const existing = await mediaDbService.getAssetBlob(assetKey)
    if (existing)
      return

    if (!groupMesh || !activeIdentity || !activeGroupKey)
      return

    requestedAssets.add(assetKey)

    const reqPacket = await PacketCodec.pack({
      type: PacketType.ASSET_REQ,
      identity: activeIdentity,
      groupKey: activeGroupKey,
      fields: new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(assetKey),
        ],
      ]),
    })
    groupMesh.sendPacket(reqPacket, { toPeerId: targetPeerId })
  }

  async function removeGroupMember(targetPeerId: string): Promise<void> {
    if (!activeGroup || !activeIdentity || !activeGroupKey)
      return

    // 1. Удаляем у себя из БД и из списка онлайн
    await userStore.removeMemberFromGroup(activeGroup.id, targetPeerId)
    sessionState.onlineMembers.delete(targetPeerId)

    // 2. Рассылаем пакет остальным пирам группы
    if (groupMesh) {
      const packet = await PacketCodec.pack({
        type: PacketType.MEMBER_REMOVE,
        identity: activeIdentity,
        groupKey: activeGroupKey,
        fields: new Map([
          [
            TlvTag.TEXT,
            PacketCodec.encodeText(targetPeerId),
          ],
        ]),
      })
      groupMesh.sendPacket(packet)
    }
  }

  /**
   * 1. Подключиться к P2P-лобби выбранной группы
   */
  async function joinGroupSession(group: GroupRecord): Promise<void> {
    hasRequestedDelta = false

    leaveGroupSession()

    const identity = userStore.identity.value
    const profile = userStore.profile.value
    if (!identity || !profile) {
      throw new Error('User identity is not initialized')
    }

    activeGroup = group
    activeIdentity = identity
    activeGroupKey = await CryptoEngine.importGroupKey(group.secretKeyBase64)

    sessionState.activeGroupId = group.id
    sessionState.onlineMembers.clear()
    seenPackets.clear()

    // Добавляем себя в список онлайн-участников
    sessionState.onlineMembers.set(profile.id, {
      peerId: profile.id,
      nickname: profile.nickname,
      avatarId: profile.avatarId,
      activeVoiceChannelId: sessionState.activeVoiceChannelId,
      lastSeen: Date.now(),
    })

    // Загружаем локальную историю для активного текстового канала
    const currentChannelId = userStore.state.activeTextChannelId
    if (currentChannelId) {
      await loadChannelHistory(group.id, currentChannelId)
    }

    // Выбираем транспорт сигналинга из конфига группы
    const topicHash = await CryptoEngine.hashTopic(`group-${group.id}`)
    const signaling = group.transport.mode === 'public'
      ? new PublicTrackerSignaling(activeGroupKey, group.transport.nostrRelays)
      : new WsSignaling(group.transport.signalingUrl || 'wss://natone.ru/talktome/ws')

    const mesh = new PeerMesh(signaling, topicHash, profile.id, {
      iceServers: group.transport.iceServers,
    })

    groupMesh = mesh

    mesh.onPeerJoin = (peerId: string) => {
      void broadcastPresence(profile, peerId)

      const freshGroup = userStore.groups.value.find(g => g.id === group.id) ?? activeGroup
      if (freshGroup) {
        if (!freshGroup.name.startsWith('Группа #')) {
          void broadcastGroupMeta(freshGroup, peerId)
        }
        if (freshGroup.coverKey) {
          void ensureAssetSynced(freshGroup.coverKey, peerId)
        }
      }

      if (!hasRequestedDelta && freshGroup) {
        hasRequestedDelta = true
        void requestDeltaSync(freshGroup.id)
      }
    }

    mesh.onPeerLeave = (peerId: string) => {
      sessionState.onlineMembers.delete(peerId)
    }

    mesh.onPacket = (peerId: string, rawBytes: Bytes) => {
      void handleIncomingGroupPacket(peerId, rawBytes)
    }

    await mesh.connect()
    sessionState.isConnected = true
  }

  /**
   * 2. Отключиться от текущей группы
   */
  function leaveGroupSession(): void {
    groupSync.dispose()

    if (groupMesh) {
      groupMesh.disconnect()
      groupMesh = null
    }

    activeGroup = null
    activeGroupKey = null
    activeIdentity = null
    sessionState.activeGroupId = null
    sessionState.isConnected = false
    sessionState.onlineMembers.clear()
    sessionState.channelMessages = []
  }

  /**
   * 3. Загрузить историю текстового канала из локальной IndexedDB
   */
  async function loadChannelHistory(groupId: string, channelId: string): Promise<void> {
    if (!activeGroupKey)
      return
    const records = await callDbService.getGroupMessages(groupId)
    const filtered = records.filter(r => r.channelIdHex === channelId)

    const decodedMessages: ChatMessage[] = []
    for (const rec of filtered) {
      try {
        const msg = await unpackChatMessage(rec.rawPacket, activeGroupKey)
        if (msg) {
          if (msg.hasImage) {
            const cachedBlob = await mediaDbService.getMediaBlob(msg.id)
            if (cachedBlob) {
              msg.imageUrl = URL.createObjectURL(cachedBlob)
            }
          }
          decodedMessages.push(msg)
        }
      }
      catch {}
    }

    sessionState.channelMessages = decodedMessages.sort((a, b) => a.timestamp - b.timestamp)
  }

  /**
   * 4. Отправить сообщение в текущий текстовый канал группы
   */
  async function sendChannelMessage(
    channelId: string,
    msg: ChatMessage,
    imageBlob?: Blob,
  ): Promise<void> {
    if (!groupMesh || !activeIdentity || !activeGroupKey || !activeGroup)
      return

    const channelIdBytes = hexToBytes16(channelId)

    const networkMsg: ChatMessage = {
      ...msg,
      hasImage: Boolean(imageBlob),
      imageUrl: undefined,
    }

    const { rawPacket, packetIdHex } = await packChatMessage({
      identity: activeIdentity,
      groupKey: activeGroupKey,
      channelId: channelIdBytes,
      message: networkMsg,
    })

    seenPackets.add(packetIdHex)

    await callDbService.saveMessagePacket({
      packetIdHex,
      groupId: activeGroup.id,
      channelIdHex: channelId,
      timestamp: msg.timestamp,
      rawPacket,
    })

    const uiMsg: ChatMessage = { ...networkMsg }
    if (imageBlob) {
      uiMsg.imageUrl = URL.createObjectURL(imageBlob)
      const cacheCfg = userStore.profile.value?.cache
      if (cacheCfg?.cacheChatImages !== false) {
        await mediaDbService.saveMedia(msg.id, imageBlob, cacheCfg?.maxCachedImages ?? 100)
      }
    }

    if (userStore.state.activeTextChannelId === channelId) {
      sessionState.channelMessages.push(uiMsg)
    }

    // Рассылаем всем онлайн-участникам группы по P2P
    groupMesh.sendPacket(rawPacket)

    if (imageBlob) {
      const imgBytes = new Uint8Array(await imageBlob.arrayBuffer())
      const imgPacket = await PacketCodec.pack({
        type: PacketType.CHAT_IMAGE,
        identity: activeIdentity,
        groupKey: activeGroupKey,
        channelId: channelIdBytes,
        fields: new Map<number, Bytes>([
          [
            TlvTag.TEXT,
            PacketCodec.encodeText(msg.id),
          ],
          [
            TlvTag.MIME_TYPE,
            PacketCodec.encodeText(imageBlob.type || 'image/webp'),
          ],
          [TlvTag.RAW_BYTES, imgBytes],
        ]),
      })
      groupMesh.sendPacket(imgPacket)
    }
  }

  /**
   * 5. Сообщить группе, в какую голосовую комнату мы зашли (или вышли = null)
   */
  async function setActiveVoiceChannel(voiceChannelId: string | null): Promise<void> {
    sessionState.activeVoiceChannelId = voiceChannelId
    const profile = userStore.profile.value
    if (profile) {
      const me = sessionState.onlineMembers.get(profile.id)
      if (me) {
        me.activeVoiceChannelId = voiceChannelId
      }
      await broadcastPresence(profile)
    }
  }

  /**
   * 6. Создать новый канал (текстовый или голосовой) и разослать группе
   */
  async function createGroupChannel(name: string, kind: 'text' | 'voice'): Promise<GroupChannel | null> {
    if (!activeGroup)
      return null
    const created = await userStore.addChannelToGroup(activeGroup.id, { name, kind })
    if (created) {
      await broadcastChannelsList(activeGroup)
    }
    return created
  }

  async function requestDeltaSync(groupId: string): Promise<void> {
    if (!groupMesh || !activeIdentity || !activeGroupKey)
      return
    const existing = await callDbService.getGroupMessages(groupId)
    const lastTs = existing.reduce((max, item) => Math.max(max, item.timestamp), 0)
    const packet = await PacketCodec.pack({
      type: PacketType.SYNC_REQ,
      identity: activeIdentity,
      groupKey: activeGroupKey,
      fields: new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(String(lastTs)),
        ],
      ]),
    })
    groupMesh.sendPacket(packet)
  }

  async function broadcastChannelsList(group: GroupRecord, targetPeerId?: string): Promise<void> {
    if (!groupMesh || !activeIdentity || !activeGroupKey)
      return
    const packet = await PacketCodec.pack({
      type: PacketType.ROOM_EVENT,
      identity: activeIdentity,
      groupKey: activeGroupKey,
      fields: new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(JSON.stringify(group.channels)),
        ],
      ]),
    })
    groupMesh.sendPacket(packet, { toPeerId: targetPeerId })
  }

  async function sendEncryptedGroupPacket(params: {
    type: PacketTypeValue
    fields: Map<number, Bytes>
    toPeerId?: string
  }): Promise<boolean> {
    if (!groupMesh || !activeIdentity || !activeGroupKey)
      return false

    const packet = await PacketCodec.pack({
      type: params.type,
      identity: activeIdentity,
      groupKey: activeGroupKey,
      fields: params.fields,
    })
    groupMesh.sendPacket(packet, { toPeerId: params.toPeerId })
    return true
  }

  async function handleIncomingGroupPacket(fromPeerId: string, rawBytes: Bytes): Promise<void> {
    if (!activeGroup || !activeGroupKey || !activeIdentity)
      return

    try {
      const packet = await PacketCodec.unpack(rawBytes, activeGroupKey)
      const packetIdHex = PacketCodec.toHex(packet.packetId)
      const authorHex = PacketCodec.toHex(packet.authorPubKey)

      // Отсекаем дубликаты
      if (seenPackets.has(packetIdHex))
        return
      seenPackets.add(packetIdHex)

      // Регистрируем автора в списке участников группы и глобальной адресной книге
      await userStore.addMemberToGroup(activeGroup.id, authorHex)

      // Если включен режим большого сообщества (Gossip) — ретранслируем пакет соседям
      if (activeGroup.scaleMode === 'community' && groupMesh) {
        groupMesh.sendPacket(rawBytes)
      }

      const handledTransfer = await handleTransferPacket(packet, authorHex, {
        fileShare,
        channelMessages: sessionState.channelMessages,
        requestedAssets,
        isMeshReady: () => groupMesh !== null,
        sendEncryptedPacket: async ({ type, fields, toPeerId }) => {
          await sendEncryptedGroupPacket({ type, fields, toPeerId })
        },
        getAssetBlob: assetKey => mediaDbService.getAssetBlob(assetKey),
        saveSyncedAsset: (assetKey, blob) =>
          mediaDbService.saveAsset(assetKey, 'synced-asset', 'room-cover', blob),
      })
      if (handledTransfer)
        return

      const handledSync = await groupSync.handle(packet, authorHex, {
        getGroupId: () => activeGroup?.id ?? null,
        getGroupKey: () => activeGroupKey,
        getActiveTextChannelId: () => userStore.state.activeTextChannelId,
        getMessagesSince: (groupId, sinceTimestamp) =>
          callDbService.getMessagesSince(groupId, sinceTimestamp),
        saveMessage: record => callDbService.saveMessagePacket(record),
        sendEncryptedPacket: sendEncryptedGroupPacket,
        loadChannelHistory,
        scheduleTimeout: (callback, delay) => window.setTimeout(callback, delay),
        cancelTimeout: timer => window.clearTimeout(timer),
      })
      if (handledSync)
        return

      switch (packet.type) {
        case PacketType.MEMBER_REMOVE: {
          const targetId = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
          if (!targetId)
            break

          // Если исключили нас самих — выходим из группы и удаляем её локально
          if (targetId === userStore.profile.value?.id) {
            const kickedGroupId = activeGroup.id
            leaveGroupSession()
            await userStore.removeGroup(kickedGroupId)
            break
          }

          // Иначе удаляем указанного пира из локального списка участников группы
          await userStore.removeMemberFromGroup(activeGroup.id, targetId)
          sessionState.onlineMembers.delete(targetId)
          break
        }

        case PacketType.CHAT_IMAGE: {
          const messageId = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
          const mime = PacketCodec.decodeText(packet.fields.get(TlvTag.MIME_TYPE)) || 'image/webp'
          const imgBytes = packet.fields.get(TlvTag.RAW_BYTES)
          if (!messageId || !imgBytes)
            break

          const blob = new Blob([imgBytes], { type: mime })
          const cacheCfg = userStore.profile.value?.cache
          if (cacheCfg?.cacheChatImages !== false) {
            await mediaDbService.saveMedia(messageId, blob, cacheCfg?.maxCachedImages ?? 100)
          }

          const targetMsg = sessionState.channelMessages.find(m => m.id === messageId)
          if (targetMsg) {
            targetMsg.imageUrl = URL.createObjectURL(blob)
          }
          break
        }

        case PacketType.PEER_STATE: {
          const json = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
          if (!json)
            break
          const info = JSON.parse(json) as OnlineMemberState
          sessionState.onlineMembers.set(authorHex, {
            ...info,
            peerId: authorHex,
            lastSeen: Date.now(),
          })

          await userStore.upsertPeer({
            id: authorHex,
            nickname: info.nickname,
            avatarId: info.avatarId,
            lastSeen: Date.now(),
            customVolume: userStore.peers.value.find(p => p.id === authorHex)?.customVolume ?? 100,
          })

          void ensureAssetSynced(info.avatarId, authorHex)
          break
        }

        case PacketType.ROOM_EVENT: {
          const json = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
          if (!json)
            break
          const meta = JSON.parse(json) as {
            name: string
            coverKey?: string
            channels: GroupChannel[]
            updatedAt: number
          }
          await userStore.applyRemoteGroupMeta(activeGroup.id, meta)

          const targetCover = meta.coverKey || activeGroup.coverKey
          if (targetCover) {
            void ensureAssetSynced(targetCover, authorHex)
          }
          break
        }

        case PacketType.MSG: {
          const channelIdHex = PacketCodec.toHex(packet.channelId)
          const timestamp = PacketCodec.extractTimestamp(packet.packetId)
          const msg = decodeChatMessage(packet)
          if (!msg)
            break
          await callDbService.saveMessagePacket({
            packetIdHex,
            groupId: activeGroup.id,
            channelIdHex,
            timestamp,
            rawPacket: rawBytes,
          })
          if (userStore.state.activeTextChannelId === channelIdHex) {
            sessionState.channelMessages.push(msg)
          }

          if (authorHex !== userStore.profile.value?.id)
            playMessageSound()
          break
        }
      }
    }
    catch (err) {
      console.warn(`[GroupSession] Ошибка обработки пакета от ${fromPeerId}:`, err)
    }
  }

  async function broadcastGroupMeta(group: GroupRecord, targetPeerId?: string): Promise<void> {
    if (!groupMesh || !activeIdentity || !activeGroupKey)
      return
    const payload = {
      name: group.name,
      coverKey: group.coverKey,
      channels: group.channels,
      updatedAt: group.updatedAt || Date.now(),
    }
    const packet = await PacketCodec.pack({
      type: PacketType.ROOM_EVENT,
      identity: activeIdentity,
      groupKey: activeGroupKey,
      fields: new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(JSON.stringify(payload)),
        ],
      ]),
    })
    groupMesh.sendPacket(packet, { toPeerId: targetPeerId })
  }

  async function broadcastPresence(profile: UserProfile, targetPeerId?: string): Promise<void> {
    if (!groupMesh || !activeIdentity || !activeGroupKey)
      return
    const payload: OnlineMemberState = {
      peerId: profile.id,
      nickname: profile.nickname,
      avatarId: profile.avatarId,
      activeVoiceChannelId: sessionState.activeVoiceChannelId,
      lastSeen: Date.now(),
    }
    const packet = await PacketCodec.pack({
      type: PacketType.PEER_STATE,
      identity: activeIdentity,
      groupKey: activeGroupKey,
      fields: new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(JSON.stringify(payload)),
        ],
      ]),
    })
    groupMesh.sendPacket(packet, { toPeerId: targetPeerId })
  }

  async function sendGroupFilePacket(
    type: PacketTypeValue,
    fields: Map<number, Bytes>,
    toPeerId?: string,
  ): Promise<void> {
    if (!groupMesh || !activeIdentity || !activeGroupKey)
      return
    const pkt = await PacketCodec.pack({
      type,
      identity: activeIdentity,
      groupKey: activeGroupKey,
      fields,
    })
    groupMesh.sendPacket(pkt, { toPeerId })
  }

  async function stopSharingGroupFile(fileId: string): Promise<void> {
    fileShare.stopSharingFile(fileId)
    const targetMsg = sessionState.channelMessages.find(m => m.fileOffer?.fileId === fileId)
    if (targetMsg?.fileOffer) {
      targetMsg.fileOffer.isStopped = true
    }
    await sendGroupFilePacket(
      PacketType.FILE_STOP,
      new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(fileId),
        ],
      ]),
    )
  }

  // --- Внутренняя обработка входящих бинарных пакетов ---
  return {
    state: readonly(sessionState),
    joinGroupSession,
    leaveGroupSession,
    loadChannelHistory,
    sendChannelMessage,
    setActiveVoiceChannel,
    createGroupChannel,
    broadcastGroupMeta,
    removeGroupMember,
    broadcastPresence,
    stopSharingGroupFile,
    sendGroupFilePacket,
  }
}
function hexToBytes16(hex: string): Bytes {
  const clean = hex.replace(/-/g, '').padEnd(32, '0').slice(0, 32)
  const out = new Uint8Array(16)
  for (let i = 0; i < 16; i++) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0
  }
  return out
}
