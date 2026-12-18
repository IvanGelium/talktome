import type { PacketTypeValue } from '@/core/codec'
import type { Bytes, UserIdentity } from '@/core/crypto'
import type { ChatMessage } from '@/types/chat'
import type { GroupChannel, GroupRecord, UserProfile } from '@/types/user'
import { reactive, readonly } from 'vue'
import { PacketCodec, PacketType, TlvTag } from '@/core/codec'
import { CryptoEngine } from '@/core/crypto'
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
// Таймеры для выбора одного донора при раздаче истории (Delta Sync)
const pendingSyncClaims = new Map<string, number>()

// Вспомогательная упаковка потока пакетов в один gzip-блоб для быстрой передачи дельты
async function compressPacketsBundle(packets: Bytes[]): Promise<Bytes> {
  // Формат бандла перед сжатием: [Length: u32][PacketBytes]...
  let totalSize = 0
  for (const pkt of packets) {
    totalSize += 4 + pkt.length
  }
  const rawBundle = new Uint8Array(totalSize)
  const view = new DataView(rawBundle.buffer)
  let offset = 0
  for (const pkt of packets) {
    view.setUint32(offset, pkt.length, false)
    offset += 4
    rawBundle.set(pkt, offset)
    offset += pkt.length
  }

  const cs = new CompressionStream('gzip')
  const writer = cs.writable.getWriter()
  void writer.write(rawBundle)
  void writer.close()

  const compressedBuf = await new Response(cs.readable).arrayBuffer()
  return new Uint8Array(compressedBuf)
}

async function decompressPacketsBundle(compressed: Bytes): Promise<Bytes[]> {
  const ds = new DecompressionStream('gzip')
  const writer = ds.writable.getWriter()
  void writer.write(compressed)
  void writer.close()

  const decompressedBuf = await new Response(ds.readable).arrayBuffer()
  const rawBundle = new Uint8Array(decompressedBuf)
  const view = new DataView(rawBundle.buffer)

  const packets: Bytes[] = []
  let offset = 0
  while (offset + 4 <= rawBundle.length) {
    const len = view.getUint32(offset, false)
    offset += 4
    if (offset + len > rawBundle.length)
      break
    packets.push(rawBundle.slice(offset, offset + len))
    offset += len
  }
  return packets
}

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
    for (const timer of pendingSyncClaims.values()) {
      clearTimeout(timer)
    }
    pendingSyncClaims.clear()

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
        const packet = await PacketCodec.unpack(rec.rawPacket, activeGroupKey)
        const json = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
        if (json) {
          const msg = JSON.parse(json) as ChatMessage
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

    const packetId = PacketCodec.generateUuidV7(msg.timestamp)
    const packetIdHex = PacketCodec.toHex(packetId)
    const channelIdBytes = hexToBytes16(channelId)

    const networkMsg: ChatMessage = {
      ...msg,
      hasImage: Boolean(imageBlob),
      imageUrl: undefined,
    }

    const rawPacket = await PacketCodec.pack({
      type: PacketType.MSG,
      identity: activeIdentity,
      groupKey: activeGroupKey,
      channelId: channelIdBytes,
      packetId,
      fields: new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(JSON.stringify(networkMsg)),
        ],
      ]),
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

      switch (packet.type) {
        case PacketType.FILE_CHUNK_REQ: {
          const reqJson = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
          if (!reqJson || !groupMesh)
            break

          await fileShare.handleChunkRequest(authorHex, reqJson, async (replyFields, targetPeerId) => {
            if (!groupMesh || !activeIdentity || !activeGroupKey)
              return
            const replyPkt = await PacketCodec.pack({
              type: PacketType.FILE_CHUNK_DATA,
              identity: activeIdentity,
              groupKey: activeGroupKey,
              fields: replyFields,
            })
            groupMesh.sendPacket(replyPkt, { toPeerId: targetPeerId })
          })
          break
        }

        case PacketType.FILE_CHUNK_DATA: {
          const metaJson = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
          const chunkBytes = packet.fields.get(TlvTag.RAW_BYTES)
          if (metaJson) {
            await fileShare.handleChunkData(metaJson, chunkBytes)
          }
          break
        }

        case PacketType.FILE_STOP: {
          const fileId = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
          if (fileId) {
            fileShare.markRemoteFileStopped(fileId)
            const targetMsg = sessionState.channelMessages.find(m => m.fileOffer?.fileId === fileId)
            if (targetMsg?.fileOffer) {
              targetMsg.fileOffer.isStopped = true
            }
          }
          break
        }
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

        case PacketType.ASSET_REQ: {
          const assetKey = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
          if (!assetKey || !groupMesh)
            break

          const blob = await mediaDbService.getAssetBlob(assetKey)
          if (!blob)
            break

          const rawBytes = new Uint8Array(await blob.arrayBuffer())
          const dataPkt = await PacketCodec.pack({
            type: PacketType.ASSET_DATA,
            identity: activeIdentity,
            groupKey: activeGroupKey,
            fields: new Map<number, Bytes>([
              [
                TlvTag.TEXT,
                PacketCodec.encodeText(assetKey),
              ],
              [
                TlvTag.MIME_TYPE,
                PacketCodec.encodeText(blob.type || 'image/webp'),
              ],
              [TlvTag.RAW_BYTES, rawBytes],
            ]),
          })
          // Просто отправляем ответный пакет без всякого meta:
          groupMesh.sendPacket(dataPkt, { toPeerId: authorHex })
          break
        }

        case PacketType.ASSET_DATA: {
          const assetKey = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
          const mime = PacketCodec.decodeText(packet.fields.get(TlvTag.MIME_TYPE)) || 'image/webp'
          const assetBytes = packet.fields.get(TlvTag.RAW_BYTES)
          if (!assetKey || !assetBytes)
            break

          const blob = new Blob([assetBytes], { type: mime })
          await mediaDbService.saveAsset(assetKey, 'synced-asset', 'room-cover', blob)
          requestedAssets.delete(assetKey)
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
          const json = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
          if (!json)
            break
          const msg = JSON.parse(json) as ChatMessage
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
        case PacketType.SYNC_REQ: {
          const sinceStr = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
          const sinceTs = Number(sinceStr) || 0
          const delta = await callDbService.getMessagesSince(activeGroup.id, sinceTs)
          if (delta.length === 0)
            break

          const claimKey = `${authorHex}:${sinceTs}`
          if (pendingSyncClaims.has(claimKey))
            break
          const timer = window.setTimeout(() => {
            pendingSyncClaims.delete(claimKey)
            void sendSyncClaimAndData(authorHex, sinceTs, delta)
          }, 50 + Math.floor(Math.random() * 400))
          pendingSyncClaims.set(claimKey, timer)
          break
        }

        case PacketType.SYNC_CLAIM: {
          // Другой пир уже вызвался раздать историю — отменяем свой таймер
          const claimKey = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
          const timer = pendingSyncClaims.get(claimKey)
          if (timer !== undefined) {
            clearTimeout(timer)
            pendingSyncClaims.delete(claimKey)
          }
          break
        }

        case PacketType.SYNC_DATA: {
          // Пришла сжатая дельта пропущенных сообщений!
          const compressed = packet.fields.get(TlvTag.RAW_BYTES)
          if (!compressed || !activeGroupKey)
            break
          const restoredPackets = await decompressPacketsBundle(compressed)
          for (const pktBytes of restoredPackets) {
            try {
              const unpacked = await PacketCodec.unpack(pktBytes, activeGroupKey)
              if (unpacked.type !== PacketType.MSG)
                continue
              const idHex = PacketCodec.toHex(unpacked.packetId)
              const chHex = PacketCodec.toHex(unpacked.channelId)
              const ts = PacketCodec.extractTimestamp(unpacked.packetId)
              await callDbService.saveMessagePacket({
                packetIdHex: idHex,
                groupId: activeGroup.id,
                channelIdHex: chHex,
                timestamp: ts,
                rawPacket: pktBytes,
              })
            }
            catch {
              // Пропускаем битые пакеты из пачки
            }
          }
          // Обновляем текущий открытый чат после догрузки истории
          const activeCh = userStore.state.activeTextChannelId
          if (activeCh) {
            await loadChannelHistory(activeGroup.id, activeCh)
          }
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

  async function sendSyncClaimAndData(
    requesterPeerId: string,
    sinceTs: number,
    packets: Bytes[],
  ): Promise<void> {
    if (!groupMesh || !activeIdentity || !activeGroupKey)
      return
    // 1. Кричим всем в группе: "Я раздаю эту дельту, остальным не слать"
    const claimKey = `${requesterPeerId}:${sinceTs}`
    const claimPkt = await PacketCodec.pack({
      type: PacketType.SYNC_CLAIM,
      identity: activeIdentity,
      groupKey: activeGroupKey,
      fields: new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(claimKey),
        ],
      ]),
    })
    groupMesh.sendPacket(claimPkt)
    // 2. Сжимаем пакеты через gzip и отправляем адресно новичку
    const compressed = await compressPacketsBundle(packets)
    const dataPkt = await PacketCodec.pack({
      type: PacketType.SYNC_DATA,
      identity: activeIdentity,
      groupKey: activeGroupKey,
      fields: new Map([
        [TlvTag.RAW_BYTES, compressed],
      ]),
    })
    groupMesh.sendPacket(dataPkt, { toPeerId: requesterPeerId })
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
