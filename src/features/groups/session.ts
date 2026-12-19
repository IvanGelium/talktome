import type { PacketTypeValue } from '@/core/codec'
import type { Bytes, UserIdentity } from '@/core/crypto'
import type { OnlineMemberState } from '@/features/groups/protocol/memberHandlers'
import type { MessageHistoryCursor, StoredMessageRecord } from '@/services/db/callDb'
import type { ChatMessage } from '@/types/chat'
import type { GroupChannel, GroupRecord, UserProfile } from '@/types/user'
import { reactive, readonly } from 'vue'
import { PacketCodec, PacketType, TlvTag } from '@/core/codec'
import { CryptoEngine } from '@/core/crypto'
import { decodeChatMessage, packChatMessage, unpackChatMessage } from '@/features/chat/messagePackets'
import { groupTextUnreadKey, markChatUnread } from '@/features/chat/unread'
import { handleMemberPacket } from '@/features/groups/protocol/memberHandlers'
import { handleMessagePacket } from '@/features/groups/protocol/messageHandlers'
import { handleRoomPacket } from '@/features/groups/protocol/roomHandlers'
import { createGroupSyncController } from '@/features/groups/protocol/syncHandlers'
import { handleTransferPacket } from '@/features/groups/protocol/transferHandlers'
import { t } from '@/i18n'
import { PeerMesh } from '@/network/peerMesh'
import { PublicTrackerSignaling } from '@/network/publicTrackerSignaling'
import { WsSignaling } from '@/network/wsSignaling'
import { playMessageSound } from '@/services/audio'
import { callDbService, MESSAGE_PAGE_SIZE } from '@/services/db/callDb'
import { mediaDbService } from '@/services/db/mediaDb'
import { useFileShare } from '@/services/fileShare'
import { useNavigationStore } from '@/store/useNavigationStore'
import { useUserStore } from '@/store/useUserStore'
import { isDefaultAvatar } from '@/utils/defaultUser'

export type { OnlineMemberState }

interface GroupSessionState {
  activeGroupId: string | null
  isConnected: boolean
  onlineMembers: Map<string, OnlineMemberState>
  /** Сообщения текущего открытого текстового канала */
  channelMessages: ChatMessage[]
  hasOlderMessages: boolean
  activeVoiceChannelId: string | null
}
const requestedAssets = new Set<string>()

const sessionState = reactive<GroupSessionState>({
  activeGroupId: null,
  isConnected: false,
  onlineMembers: new Map(),
  channelMessages: [],
  hasOlderMessages: false,
  activeVoiceChannelId: null,
})

let groupMesh: PeerMesh | null = null
let activeGroupKey: CryptoKey | null = null
let activeIdentity: UserIdentity | null = null
let activeGroup: GroupRecord | null = null
let groupHistoryCursor: MessageHistoryCursor | null = null

// Защита от дубликатов (на вырост для Gossip-режима)
const seenPackets = new Set<string>()
const groupSync = createGroupSyncController()
let deltaSyncCompleted = true
let deltaSyncRetryTimer: ReturnType<typeof setTimeout> | null = null

function revokeMessageImages(messages: ChatMessage[]): void {
  for (const message of messages) {
    if (message.imageUrl)
      URL.revokeObjectURL(message.imageUrl)
  }
}

export function useGroupSession() {
  const fileShare = useFileShare()

  const userStore = useUserStore()
  const navigation = useNavigationStore()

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
    leaveGroupSession()
    deltaSyncCompleted = false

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
        if (!freshGroup.name.startsWith(t('groups.group'))) {
          void broadcastGroupMeta(freshGroup, peerId)
        }
        if (freshGroup.coverKey) {
          void ensureAssetSynced(freshGroup.coverKey, peerId)
        }
      }

      if (freshGroup) {
        deltaSyncCompleted = false
        void requestDeltaSync(freshGroup.id)
        scheduleDeltaSyncRetry(freshGroup.id)
      }
    }

    mesh.onPeerLeave = (peerId: string) => {
      sessionState.onlineMembers.delete(peerId)
      fileShare.abortDownloadsFromPeer(peerId)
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
    deltaSyncCompleted = true
    if (deltaSyncRetryTimer !== null) {
      clearTimeout(deltaSyncRetryTimer)
      deltaSyncRetryTimer = null
    }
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
    revokeMessageImages(sessionState.channelMessages)
    sessionState.channelMessages = []
    sessionState.hasOlderMessages = false
    groupHistoryCursor = null
  }

  /**
   * 3. Загрузить историю текстового канала из локальной IndexedDB
   */
  async function decodeGroupHistory(
    key: CryptoKey,
    records: StoredMessageRecord[],
  ): Promise<ChatMessage[]> {
    const decodedMessages: ChatMessage[] = []
    for (const rec of records) {
      try {
        const msg = await unpackChatMessage(rec.rawPacket, key)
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
    return decodedMessages.sort((a, b) => a.timestamp - b.timestamp)
  }

  async function loadChannelHistory(groupId: string, channelId: string): Promise<void> {
    if (!activeGroupKey)
      return
    const records = await callDbService.getMessagesPage(groupId, channelId, {
      limit: MESSAGE_PAGE_SIZE + 1,
    })
    const page = records.length > MESSAGE_PAGE_SIZE
      ? records.slice(-MESSAGE_PAGE_SIZE)
      : records
    const decodedMessages = await decodeGroupHistory(activeGroupKey, page)
    groupHistoryCursor = page[0]
      ? { timestamp: page[0].timestamp, packetIdHex: page[0].packetIdHex }
      : null
    sessionState.hasOlderMessages = records.length > MESSAGE_PAGE_SIZE
    revokeMessageImages(sessionState.channelMessages)
    sessionState.channelMessages = decodedMessages
  }

  async function loadOlderGroupMessages(): Promise<boolean> {
    if (!activeGroup || !activeGroupKey || !groupHistoryCursor)
      return false
    const channelId = userStore.state.activeTextChannelId
    if (!channelId)
      return false

    const records = await callDbService.getMessagesPage(activeGroup.id, channelId, {
      before: groupHistoryCursor,
      limit: MESSAGE_PAGE_SIZE + 1,
    })
    if (records.length === 0) {
      sessionState.hasOlderMessages = false
      return false
    }

    const page = records.length > MESSAGE_PAGE_SIZE
      ? records.slice(-MESSAGE_PAGE_SIZE)
      : records
    const decoded = await decodeGroupHistory(activeGroupKey, page)
    groupHistoryCursor = page[0]
      ? { timestamp: page[0].timestamp, packetIdHex: page[0].packetIdHex }
      : groupHistoryCursor
    sessionState.channelMessages = [
      ...decoded,
      ...sessionState.channelMessages,
    ]
    sessionState.hasOlderMessages = records.length > MESSAGE_PAGE_SIZE
    return decoded.length > 0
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
    const mesh = groupMesh
    const identity = activeIdentity
    const groupKey = activeGroupKey
    if (!mesh || !identity || !groupKey)
      return
    const existing = await callDbService.getGroupMessages(groupId)
    if (groupMesh !== mesh || activeGroupKey !== groupKey || activeGroup?.id !== groupId)
      return
    const lastTs = existing.reduce((max, item) => Math.max(max, item.timestamp), 0)
    const seenIds = existing
      .filter(item => item.timestamp === lastTs)
      .map(item => item.packetIdHex)
    const packet = await PacketCodec.pack({
      type: PacketType.SYNC_REQ,
      identity,
      groupKey,
      fields: new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(JSON.stringify({
            sinceTimestamp: lastTs,
            seenIds,
          })),
        ],
      ]),
    })
    if (groupMesh === mesh)
      mesh.sendPacket(packet)
  }

  function scheduleDeltaSyncRetry(groupId: string): void {
    if (deltaSyncRetryTimer !== null)
      return

    deltaSyncRetryTimer = setTimeout(() => {
      deltaSyncRetryTimer = null
      if (deltaSyncCompleted || activeGroup?.id !== groupId)
        return
      void requestDeltaSync(groupId)
      scheduleDeltaSyncRetry(groupId)
    }, 3000)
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

  async function sendGroupChatImage(messageId: string, blob: Blob, targetPeerId: string): Promise<void> {
    if (!groupMesh || !activeIdentity || !activeGroupKey)
      return
    const imageBytes = new Uint8Array(await blob.arrayBuffer())
    const packet = await PacketCodec.pack({
      type: PacketType.CHAT_IMAGE,
      identity: activeIdentity,
      groupKey: activeGroupKey,
      fields: new Map<number, Bytes>([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(messageId),
        ],
        [
          TlvTag.MIME_TYPE,
          PacketCodec.encodeText(blob.type || 'image/webp'),
        ],
        [TlvTag.RAW_BYTES, imageBytes],
      ]),
    })
    groupMesh.sendPacket(packet, { toPeerId: targetPeerId })
  }

  async function requestMessageImage(messageId: string): Promise<boolean> {
    if (!groupMesh || !activeIdentity || !activeGroupKey)
      return false
    const packet = await PacketCodec.pack({
      type: PacketType.CHAT_IMAGE_REQ,
      identity: activeIdentity,
      groupKey: activeGroupKey,
      fields: new Map<number, Bytes>([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(messageId),
        ],
      ]),
    })
    groupMesh.sendPacket(packet)
    return true
  }

  async function handleIncomingGroupPacket(fromPeerId: string, rawBytes: Bytes): Promise<void> {
    if (!activeGroup || !activeGroupKey || !activeIdentity)
      return
    const groupId = activeGroup.id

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
        getMessagesSince: (groupId, sinceTimestamp, includeSameTimestamp) =>
          callDbService.getMessagesSince(groupId, sinceTimestamp, includeSameTimestamp),
        saveMessage: record => callDbService.saveMessagePacket(record),
        sendEncryptedPacket: sendEncryptedGroupPacket,
        loadChannelHistory,
        scheduleTimeout: (callback, delay) => window.setTimeout(callback, delay),
        cancelTimeout: timer => window.clearTimeout(timer),
      })
      if (handledSync) {
        if (packet.type === PacketType.SYNC_DATA) {
          deltaSyncCompleted = true
          if (deltaSyncRetryTimer !== null) {
            clearTimeout(deltaSyncRetryTimer)
            deltaSyncRetryTimer = null
          }
        }
        return
      }

      const handledMember = await handleMemberPacket(packet, authorHex, {
        onlineMembers: sessionState.onlineMembers,
        getCurrentUserId: () => userStore.profile.value?.id ?? null,
        getGroupId: () => activeGroup?.id ?? null,
        leaveGroup: leaveGroupSession,
        removeGroup: groupId => userStore.removeGroup(groupId),
        removeMemberFromGroup: (groupId, peerId) => userStore.removeMemberFromGroup(groupId, peerId),
        upsertPeer: peer => userStore.upsertPeer(peer),
        getPeerCustomVolume: peerId =>
          userStore.peers.value.find(peer => peer.id === peerId)?.customVolume ?? 100,
        ensureAssetSynced: (assetKey, targetPeerId) => {
          void ensureAssetSynced(assetKey, targetPeerId)
        },
      })
      if (handledMember)
        return

      const handledRoom = await handleRoomPacket(packet, authorHex, {
        getGroupId: () => activeGroup?.id ?? null,
        getGroupCoverKey: () => activeGroup?.coverKey,
        applyRemoteGroupMeta: (groupId, meta) => userStore.applyRemoteGroupMeta(groupId, meta),
        ensureAssetSynced: (assetKey, targetPeerId) => {
          void ensureAssetSynced(assetKey, targetPeerId)
        },
      })
      if (handledRoom)
        return

      const handledMessage = await handleMessagePacket(packet, authorHex, rawBytes, {
        getGroupId: () => activeGroup?.id ?? null,
        getCurrentUserId: () => userStore.profile.value?.id ?? null,
        getActiveTextChannelId: () => userStore.state.activeTextChannelId,
        getChannelMessages: () => sessionState.channelMessages,
        saveMessagePacket: record => callDbService.saveMessagePacket(record),
        playMessageSound,
        getCacheSettings: () => userStore.profile.value?.cache,
        saveCachedImage: (messageId, blob, limit) => mediaDbService.saveMedia(messageId, blob, limit),
        createObjectUrl: blob => URL.createObjectURL(blob),
        getCachedImage: messageId => mediaDbService.getMediaBlob(messageId),
        sendChatImage: (messageId, blob, targetPeerId) =>
          sendGroupChatImage(messageId, blob, targetPeerId),
      })
      if (handledMessage && packet.type === PacketType.MSG) {
        const message = decodeChatMessage(packet)
        const channelId = PacketCodec.toHex(packet.channelId)
        const isChannelVisible = navigation.screen.value === 'chat'
          && userStore.state.activeTextChannelId === channelId
        if (message && authorHex !== userStore.profile.value?.id && !isChannelVisible) {
          markChatUnread(groupTextUnreadKey(groupId, channelId))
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
    await fileShare.stopSharingFile(fileId)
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
    loadOlderGroupMessages,
    sendChannelMessage,
    setActiveVoiceChannel,
    createGroupChannel,
    broadcastGroupMeta,
    removeGroupMember,
    broadcastPresence,
    stopSharingGroupFile,
    sendGroupFilePacket,
    requestMessageImage,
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
