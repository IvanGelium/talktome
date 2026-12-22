import type { PacketTypeValue } from '@/core/codec'
import type { Bytes, UserIdentity } from '@/core/crypto'
import type { MicrophoneLease } from '@/services/audio'
import type { MessageHistoryCursor, StoredMessageRecord } from '@/services/db/callDb'
import type { ChatMessage } from '@/types/chat'
import type { GroupTransportConfig } from '@/types/network'
import type { PeerRecord } from '@/types/user'
import { reactive, readonly } from 'vue'
import { PacketCodec, PacketType, TlvTag } from '@/core/codec'
import { CryptoEngine } from '@/core/crypto'
import { microphoneOptionsFromProfile } from '@/features/call/microphoneOptions'
import { decodeChatMessage, packChatMessage, unpackChatMessage } from '@/features/chat/messagePackets'
import { dmUnreadKey, markChatUnread } from '@/features/chat/unread'
import { isDirectChatBlockedByCall } from '@/features/direct/chatGuard'
import { t } from '@/i18n'
import { PeerMesh } from '@/network/peerMesh'
import { PublicTrackerSignaling } from '@/network/publicTrackerSignaling'
import { WsSignaling } from '@/network/wsSignaling'
import { acquireMicrophone, getAudioContext, playMessageSound } from '@/services/audio'
import { callDbService, MESSAGE_PAGE_SIZE } from '@/services/db/callDb'
import { mediaDbService } from '@/services/db/mediaDb'
import { useFileShare } from '@/services/fileShare'
import { useNavigationStore } from '@/store/useNavigationStore'
import { useUserStore } from '@/store/useUserStore'

export type DirectCallStatus = 'idle' | 'calling' | 'ringing' | 'in-call'

interface DirectSessionState {
  activeFriendId: string | null
  isFriendOnline: boolean
  messages: ChatMessage[]
  hasOlderMessages: boolean
  callStatus: DirectCallStatus
  incomingCallFrom: PeerRecord | null
  remoteScreenStream: MediaStream | null
  errorMsg: string | null
}

const dmState = reactive<DirectSessionState>({
  activeFriendId: null,
  isFriendOnline: false,
  messages: [],
  hasOlderMessages: false,
  callStatus: 'idle',
  incomingCallFrom: null,
  remoteScreenStream: null,
  errorMsg: null,
})

let dmMesh: PeerMesh | null = null
let inboxSignaling: WsSignaling | PublicTrackerSignaling | null = null
let activeDmKey: CryptoKey | null = null
let activeFriendId: string | null = null
let dmHistoryCursor: MessageHistoryCursor | null = null
let localAudioStream: MediaStream | null = null
let directMicrophoneLease: MicrophoneLease | null = null
let localScreenStream: MediaStream | null = null
let remoteAudioEl: HTMLAudioElement | null = null
let remoteGainNode: GainNode | null = null
let remoteAudioSource: MediaStreamAudioSourceNode | null = null
let remoteAudioSourceStream: MediaStream | null = null

const seenDmPackets = new Set<string>()

async function derivePairSecrets(peerA: string, peerB: string): Promise<{
  contextId: string
  topicHash: string
  pairKey: CryptoKey
}> {
  const sorted = [peerA, peerB].sort()
  const pairSeed = `talktome-dm-v1:${sorted[0]}:${sorted[1]}`
  const contextId = `dm:${sorted[0]}_${sorted[1]}`
  const topicHash = await CryptoEngine.hashTopic(pairSeed)

  const rawHash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pairSeed))
  const pairKey = await crypto.subtle.importKey(
    'raw',
    rawHash,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt'],
  )

  return { contextId, topicHash, pairKey }
}

function optimizeOpusSdp(sdp: string): string {
  const opusMatch = sdp.match(/a=rtpmap:(\d+) opus\/48000\/2/i)
  if (!opusMatch)
    return sdp
  const pt = opusMatch[1]
  return sdp.replace(new RegExp(`(a=fmtp:${pt} .*)`, 'g'), (match) => {
    let line = match
    if (!line.includes('maxaveragebitrate'))
      line += ';maxaveragebitrate=64000'
    if (!line.includes('useinbandfec'))
      line += ';useinbandfec=1'
    if (!line.includes('usedtx'))
      line += ';usedtx=0'
    return line
  })
}

export function useDirectSession() {
  const userStore = useUserStore()
  const fileShare = useFileShare()
  const navigation = useNavigationStore()

  async function startPersonalInbox(transport?: GroupTransportConfig): Promise<void> {
    stopPersonalInbox()
    const profile = userStore.profile.value
    if (!profile)
      return

    const inboxTopic = await CryptoEngine.hashTopic(`inbox:${profile.id}`)
    const inboxKey = await CryptoEngine.importGroupKey(
      CryptoEngine.toBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(profile.id)))),
    )

    const sig = transport?.mode === 'public'
      ? new PublicTrackerSignaling(inboxKey, transport.nostrRelays)
      : new WsSignaling(transport?.signalingUrl ?? 'wss://natone.ru/talktome/ws')

    inboxSignaling = sig

    sig.onMessage((msg) => {
      if (msg.kind === 'hello' && msg.from && msg.from !== profile.id) {
        if (activeFriendId !== msg.from && dmState.callStatus === 'idle') {
          void openDirectChat(msg.from, transport, true)
        }
      }
    })

    await sig.connect(inboxTopic, profile.id)
  }

  function stopPersonalInbox(): void {
    inboxSignaling?.disconnect()
    inboxSignaling = null
  }

  async function openDirectChat(
    friendId: string,
    transport?: GroupTransportConfig,
    isIncomingKnock = false,
  ): Promise<boolean> {
    if (activeFriendId === friendId && dmMesh) {
      dmState.errorMsg = null
      return true
    }
    if (isDirectChatBlockedByCall(dmState.callStatus, activeFriendId, friendId)) {
      dmState.errorMsg = t('direct.end_the_current_call_to_open_another_private_chat')
      return false
    }
    closeDirectChat()

    const identity = userStore.identity.value
    const profile = userStore.profile.value
    if (!identity || !profile)
      return false

    dmState.errorMsg = null
    activeFriendId = friendId
    dmState.activeFriendId = friendId
    dmState.isFriendOnline = false
    seenDmPackets.clear()

    const { contextId, topicHash, pairKey } = await derivePairSecrets(profile.id, friendId)
    activeDmKey = pairKey

    await loadDirectHistory(contextId, pairKey)

    const signaling = transport?.mode === 'public'
      ? new PublicTrackerSignaling(pairKey, transport.nostrRelays)
      : new WsSignaling(transport?.signalingUrl ?? 'wss://natone.ru/talktome/ws')

    const mesh = new PeerMesh(signaling, topicHash, profile.id, {
      iceServers: transport?.iceServers ?? [
        { urls: 'stun:natone.ru:3478' },
      ],
      sdpTransformer: optimizeOpusSdp,
    })

    dmMesh = mesh

    mesh.onPeerJoin = (peerId: string) => {
      if (peerId !== friendId)
        return
      dmState.isFriendOnline = true
      void requestDmDeltaSync(contextId, identity, pairKey)
    }

    mesh.onPeerLeave = (peerId: string) => {
      if (peerId !== friendId)
        return
      dmState.isFriendOnline = false
      fileShare.abortDownloadsFromPeer(peerId)
      endDirectCall(false)
    }

    mesh.onPacket = (peerId: string, rawBytes: Bytes) => {
      if (peerId !== friendId)
        return
      void handleDirectPacket(contextId, identity, pairKey, rawBytes)
    }

    mesh.onRemoteStream = (peerId: string, stream: MediaStream) => {
      if (peerId !== friendId)
        return
      handleRemoteMediaStream(friendId, stream)
    }

    await mesh.connect()

    if (!isIncomingKnock) {
      void knockFriendInbox(friendId, profile.id, transport)
    }
    return true
  }

  function closeDirectChat(): void {
    endDirectCall(true)
    if (dmMesh) {
      dmMesh.disconnect()
      dmMesh = null
    }
    for (const msg of dmState.messages) {
      if (msg.imageUrl) {
        URL.revokeObjectURL(msg.imageUrl)
      }
    }
    activeFriendId = null
    activeDmKey = null
    dmState.activeFriendId = null
    dmState.isFriendOnline = false
    dmState.messages = []
    dmState.hasOlderMessages = false
    dmHistoryCursor = null
    dmState.errorMsg = null
  }

  async function sendDirectMessage(msg: ChatMessage, imageBlob?: Blob): Promise<void> {
    const identity = userStore.identity.value
    const profile = userStore.profile.value
    if (!dmMesh || !identity || !activeDmKey || !activeFriendId || !profile)
      return

    const { contextId } = await derivePairSecrets(profile.id, activeFriendId)

    const networkMsg: ChatMessage = {
      ...msg,
      hasImage: Boolean(imageBlob),
      imageUrl: undefined,
    }

    const { rawPacket, packetIdHex } = await packChatMessage({
      identity,
      groupKey: activeDmKey,
      message: networkMsg,
    })

    seenDmPackets.add(packetIdHex)

    await callDbService.saveMessagePacket({
      packetIdHex,
      groupId: contextId,
      channelIdHex: 'dm',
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

    dmState.messages.push(uiMsg)
    dmMesh.sendPacket(rawPacket, { toPeerId: activeFriendId })

    if (imageBlob) {
      const imgBytes = new Uint8Array(await imageBlob.arrayBuffer())
      const imgPacket = await PacketCodec.pack({
        type: PacketType.CHAT_IMAGE,
        identity,
        groupKey: activeDmKey,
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
      dmMesh.sendPacket(imgPacket, { toPeerId: activeFriendId })
    }
  }

  async function ensureDirectCallMicrophone(): Promise<MediaStream | null> {
    if (directMicrophoneLease)
      return directMicrophoneLease.stream

    try {
      const lease = await acquireMicrophone(
        microphoneOptionsFromProfile(userStore.profile.value),
      )
      if (!dmMesh || !activeFriendId) {
        lease.release()
        return null
      }

      directMicrophoneLease = lease
      lease.onStreamChange((stream) => {
        if (!dmMesh || !localAudioStream)
          return
        dmMesh.replaceStream(localAudioStream, stream)
        localAudioStream = stream
      })
      return lease.stream
    }
    catch (error) {
      console.error('[DirectCall] Не удалось получить доступ к микрофону:', error)
      return null
    }
  }

  function releaseDirectCallMicrophone(): void {
    directMicrophoneLease?.release()
    directMicrophoneLease = null
  }

  async function startDirectCall(): Promise<void> {
    if (!dmMesh || !activeFriendId)
      return
    const audioStream = await ensureDirectCallMicrophone()
    if (!audioStream || !dmMesh)
      return
    localAudioStream = audioStream
    dmMesh.addStream(audioStream)
    dmState.callStatus = 'calling'
    await sendCallSignal('ring')
  }

  async function acceptDirectCall(): Promise<void> {
    if (!dmMesh || !activeFriendId)
      return
    const audioStream = await ensureDirectCallMicrophone()
    if (!audioStream || !dmMesh)
      return
    localAudioStream = audioStream
    dmMesh.addStream(audioStream)
    dmState.callStatus = 'in-call'
    dmState.incomingCallFrom = null
    await sendCallSignal('accept')
  }

  function endDirectCall(notifyPeer = true): void {
    if (notifyPeer && dmMesh && activeFriendId && dmState.callStatus !== 'idle') {
      void sendCallSignal('hangup')
    }

    if (dmMesh && localAudioStream) {
      dmMesh.removeStream(localAudioStream)
    }
    if (dmMesh && localScreenStream) {
      dmMesh.removeStream(localScreenStream)
    }
    localScreenStream?.getTracks().forEach(t => t.stop())
    localScreenStream = null
    localAudioStream = null

    if (remoteAudioEl) {
      remoteAudioEl.srcObject = null
      remoteAudioEl = null
    }
    if (remoteGainNode) {
      remoteGainNode.disconnect()
      remoteGainNode = null
    }
    if (remoteAudioSource) {
      remoteAudioSource.disconnect()
      remoteAudioSource = null
    }
    remoteAudioSourceStream = null

    dmState.callStatus = 'idle'
    dmState.incomingCallFrom = null
    dmState.remoteScreenStream = null
    dmState.errorMsg = null
    releaseDirectCallMicrophone()
  }

  async function toggleDirectScreenShare(): Promise<MediaStream | null> {
    if (!dmMesh || dmState.callStatus !== 'in-call')
      return null

    if (localScreenStream) {
      dmMesh.removeStream(localScreenStream)
      localScreenStream.getTracks().forEach(t => t.stop())
      localScreenStream = null
      return null
    }

    const isMac = navigator.userAgent.includes('Mac')
    localScreenStream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        frameRate: { ideal: 60, max: 60 },
      },
      audio: !isMac,
    })

    dmMesh.addStream(localScreenStream)

    const track = localScreenStream.getVideoTracks()[0]
    if (track) {
      track.onended = () => {
        if (dmMesh && localScreenStream) {
          dmMesh.removeStream(localScreenStream)
        }
        localScreenStream = null
      }
    }

    return localScreenStream
  }
  async function sendCallSignal(action: 'ring' | 'accept' | 'hangup'): Promise<void> {
    const identity = userStore.identity.value
    if (!dmMesh || !identity || !activeDmKey || !activeFriendId)
      return
    const pkt = await PacketCodec.pack({
      type: PacketType.CALL_SIGNAL,
      identity,
      groupKey: activeDmKey,
      fields: new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(action),
        ],
      ]),
    })
    dmMesh.sendPacket(pkt, { toPeerId: activeFriendId })
  }
  function handleRemoteMediaStream(friendId: string, stream: MediaStream): void {
    if (stream.getVideoTracks().length > 0) {
      dmState.remoteScreenStream = stream
      const vt = stream.getVideoTracks()[0]
      if (vt) {
        vt.onended = () => {
          dmState.remoteScreenStream = null
        }
      }
    }
    else {
      if (!remoteAudioEl) {
        remoteAudioEl = new Audio()
        remoteAudioEl.autoplay = true
        remoteAudioEl.muted = true
      }
      if (!remoteGainNode) {
        const ctx = getAudioContext()
        remoteGainNode = ctx.createGain()
        const savedPeer = userStore.peers.value.find(p => p.id === friendId)
        remoteGainNode.gain.value = ((savedPeer?.customVolume ?? 100) / 100) * 1.5
        remoteGainNode.connect(ctx.destination)
      }
      if (remoteAudioSourceStream !== stream) {
        remoteAudioSource?.disconnect()
        remoteAudioSource = getAudioContext().createMediaStreamSource(stream)
        remoteAudioSource.connect(remoteGainNode)
        remoteAudioSourceStream = stream
      }
      remoteAudioEl.srcObject = stream
    }
  }
  async function handleDirectPacket(
    contextId: string,
    identity: UserIdentity,
    pairKey: CryptoKey,
    rawBytes: Bytes,
  ): Promise<void> {
    try {
      const packet = await PacketCodec.unpack(rawBytes, pairKey)
      const packetIdHex = PacketCodec.toHex(packet.packetId)
      const authorHex = PacketCodec.toHex(packet.authorPubKey)
      if (authorHex !== activeFriendId || seenDmPackets.has(packetIdHex))
        return
      seenDmPackets.add(packetIdHex)
      if (packet.type === PacketType.MSG) {
        const msg = decodeChatMessage(packet)
        if (!msg)
          return
        const ts = PacketCodec.extractTimestamp(packet.packetId)
        await callDbService.saveMessagePacket({
          packetIdHex,
          groupId: contextId,
          channelIdHex: 'dm',
          timestamp: ts,
          rawPacket: rawBytes,
        })
        dmState.messages.push(msg)
        playMessageSound()
        if (navigation.screen.value !== 'dm')
          markChatUnread(dmUnreadKey(authorHex))
      }
      else if (packet.type === PacketType.CHAT_IMAGE) {
        const messageId = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
        const mime = PacketCodec.decodeText(packet.fields.get(TlvTag.MIME_TYPE)) || 'image/webp'
        const imgBytes = packet.fields.get(TlvTag.RAW_BYTES)
        if (!messageId || !imgBytes)
          return
        const blob = new Blob([imgBytes], { type: mime })
        const cacheCfg = userStore.profile.value?.cache
        if (cacheCfg?.cacheChatImages !== false) {
          await mediaDbService.saveMedia(messageId, blob, cacheCfg?.maxCachedImages ?? 100)
        }
        const targetMsg = dmState.messages.find(m => m.id === messageId)
        if (targetMsg) {
          if (targetMsg.imageUrl)
            URL.revokeObjectURL(targetMsg.imageUrl)
          targetMsg.imageUrl = URL.createObjectURL(blob)
        }
      }
      else if (packet.type === PacketType.CHAT_IMAGE_REQ) {
        const messageId = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
        if (!messageId)
          return
        const blob = await mediaDbService.getMediaBlob(messageId)
        if (!blob)
          return
        const imgBytes = new Uint8Array(await blob.arrayBuffer())
        await sendDirectFilePacket(
          PacketType.CHAT_IMAGE,
          new Map<number, Bytes>([
            [
              TlvTag.TEXT,
              PacketCodec.encodeText(messageId),
            ],
            [
              TlvTag.MIME_TYPE,
              PacketCodec.encodeText(blob.type || 'image/webp'),
            ],
            [TlvTag.RAW_BYTES, imgBytes],
          ]),
          authorHex,
        )
      }
      else if (packet.type === PacketType.CALL_SIGNAL) {
        const action = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
        if (action === 'ring') {
          dmState.callStatus = 'ringing'
          dmState.incomingCallFrom = userStore.peers.value.find(p => p.id === authorHex) ?? {
            id: authorHex,
            nickname: `User_${authorHex.slice(0, 6)}`,
            avatarId: 'default',
            lastSeen: Date.now(),
            customVolume: 100,
          }
        }
        else if (action === 'accept') {
          dmState.callStatus = 'in-call'
        }
        else if (action === 'hangup') {
          endDirectCall(false)
        }
      }
      else if (packet.type === PacketType.SYNC_REQ) {
        const sinceTs = Number(PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))) || 0
        const delta = await callDbService.getMessagesSince(contextId, sinceTs)
        for (const pkt of delta) {
          dmMesh?.sendPacket(pkt, { toPeerId: authorHex })
        }
      }

      else if (packet.type === PacketType.FILE_CHUNK_REQ) {
        const reqJson = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
        if (!reqJson || !dmMesh)
          return

        await fileShare.handleChunkRequest(authorHex, reqJson, async (replyFields, targetPeerId) => {
          if (!dmMesh || !activeDmKey)
            return
          const replyPkt = await PacketCodec.pack({
            type: PacketType.FILE_CHUNK_DATA,
            identity,
            groupKey: activeDmKey,
            fields: replyFields,
          })
          dmMesh.sendPacket(replyPkt, { toPeerId: targetPeerId })
        })
      }
      else if (packet.type === PacketType.FILE_CHUNK_DATA) {
        const metaJson = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
        const chunkBytes = packet.fields.get(TlvTag.RAW_BYTES)
        if (metaJson) {
          await fileShare.handleChunkData(metaJson, chunkBytes)
        }
      }
      else if (packet.type === PacketType.FILE_STOP) {
        const fileId = PacketCodec.decodeText(packet.fields.get(TlvTag.TEXT))
        if (fileId) {
          fileShare.markRemoteFileStopped(fileId)
          const targetMsg = dmState.messages.find(m => m.fileOffer?.fileId === fileId)
          if (targetMsg?.fileOffer) {
            targetMsg.fileOffer.isStopped = true
          }
        }
      }
    }
    catch (err) {
      console.warn('[DirectSession] Ошибка пакета:', err)
    }
  }
  async function decodeDirectHistory(
    records: StoredMessageRecord[],
    pairKey: CryptoKey,
  ): Promise<ChatMessage[]> {
    const list: ChatMessage[] = []
    for (const rec of records) {
      try {
        const msg = await unpackChatMessage(rec.rawPacket, pairKey)
        if (msg) {
          if (msg.hasImage) {
            const cachedBlob = await mediaDbService.getMediaBlob(msg.id)
            if (cachedBlob) {
              msg.imageUrl = URL.createObjectURL(cachedBlob)
            }
          }
          list.push(msg)
        }
      }
      catch {}
    }
    return list.sort((a, b) => a.timestamp - b.timestamp)
  }

  async function loadDirectHistory(contextId: string, pairKey: CryptoKey): Promise<void> {
    const records = await callDbService.getMessagesPage(contextId, 'dm', {
      limit: MESSAGE_PAGE_SIZE + 1,
    })
    const page = records.length > MESSAGE_PAGE_SIZE
      ? records.slice(-MESSAGE_PAGE_SIZE)
      : records
    const list = await decodeDirectHistory(page, pairKey)
    for (const msg of dmState.messages) {
      if (msg.imageUrl)
        URL.revokeObjectURL(msg.imageUrl)
    }
    dmState.messages = list
    dmHistoryCursor = page[0]
      ? { timestamp: page[0].timestamp, packetIdHex: page[0].packetIdHex }
      : null
    dmState.hasOlderMessages = records.length > MESSAGE_PAGE_SIZE
  }

  async function loadOlderDirectMessages(): Promise<boolean> {
    const profile = userStore.profile.value
    if (!activeFriendId || !activeDmKey || !dmHistoryCursor || !profile)
      return false

    const { contextId } = await derivePairSecrets(profile.id, activeFriendId)
    const records = await callDbService.getMessagesPage(contextId, 'dm', {
      before: dmHistoryCursor,
      limit: MESSAGE_PAGE_SIZE + 1,
    })
    if (records.length === 0) {
      dmState.hasOlderMessages = false
      return false
    }

    const page = records.length > MESSAGE_PAGE_SIZE
      ? records.slice(-MESSAGE_PAGE_SIZE)
      : records
    const list = await decodeDirectHistory(page, activeDmKey)
    dmHistoryCursor = page[0]
      ? { timestamp: page[0].timestamp, packetIdHex: page[0].packetIdHex }
      : dmHistoryCursor
    dmState.messages = [
      ...list,
      ...dmState.messages,
    ]
    dmState.hasOlderMessages = records.length > MESSAGE_PAGE_SIZE
    return list.length > 0
  }
  async function requestDmDeltaSync(
    contextId: string,
    identity: UserIdentity,
    pairKey: CryptoKey,
  ): Promise<void> {
    if (!dmMesh || !activeFriendId)
      return
    const existing = await callDbService.getGroupMessages(contextId)
    const lastTs = existing.reduce((max, r) => Math.max(max, r.timestamp), 0)
    const req = await PacketCodec.pack({
      type: PacketType.SYNC_REQ,
      identity,
      groupKey: pairKey,
      fields: new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(String(lastTs)),
        ],
      ]),
    })
    dmMesh.sendPacket(req, { toPeerId: activeFriendId })
  }
  async function knockFriendInbox(
    friendId: string,
    myId: string,
    transport?: GroupTransportConfig,
  ): Promise <void> {
    const inboxTopic = await CryptoEngine.hashTopic(`inbox:${friendId}`)
    const inboxKey = await CryptoEngine.importGroupKey(
      CryptoEngine.toBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(friendId)))),
    )
    const tempSig = transport?.mode === 'public'
      ? new PublicTrackerSignaling(inboxKey, transport.nostrRelays)
      : new WsSignaling(transport?.signalingUrl ?? 'wss://natone.ru/talktome/ws')
    await tempSig.connect(inboxTopic, myId)
    window.setTimeout(() => tempSig.disconnect(), 2000)
  }

  async function sendDirectFilePacket(
    type: PacketTypeValue,
    fields: Map<number, Bytes>,
    toPeerId?: string,
  ): Promise<void> {
    const identity = userStore.identity.value
    const targetId = toPeerId ?? activeFriendId
    if (!dmMesh || !identity || !activeDmKey || !targetId)
      return

    const pkt = await PacketCodec.pack({
      type,
      identity,
      groupKey: activeDmKey,
      fields,
    })
    dmMesh.sendPacket(pkt, { toPeerId: targetId })
  }

  async function stopSharingDirectFile(fileId: string): Promise<void> {
    await fileShare.stopSharingFile(fileId)
    const targetMsg = dmState.messages.find(m => m.fileOffer?.fileId === fileId)
    if (targetMsg?.fileOffer) {
      targetMsg.fileOffer.isStopped = true
    }
    await sendDirectFilePacket(
      PacketType.FILE_STOP,
      new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(fileId),
        ],
      ]),
    )
  }

  async function requestDirectImage(messageId: string): Promise<boolean> {
    if (!dmMesh || !dmState.isFriendOnline || !userStore.identity.value || !activeDmKey || !activeFriendId)
      return false
    await sendDirectFilePacket(
      PacketType.CHAT_IMAGE_REQ,
      new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(messageId),
        ],
      ]),
    )
    return true
  }

  return {
    state: readonly(dmState),
    startPersonalInbox,
    stopPersonalInbox,
    openDirectChat,
    closeDirectChat,
    sendDirectMessage,
    loadOlderDirectMessages,
    startDirectCall,
    acceptDirectCall,
    endDirectCall,
    toggleDirectScreenShare,
    stopSharingDirectFile,
    sendDirectFilePacket,
    requestDirectImage,
  }
}
