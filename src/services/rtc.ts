import type { PacketTypeValue } from '@/core/codec'
import type { Bytes, UserIdentity } from '@/core/crypto'
import type { TabletopNetMessage } from '@/features/tabletop/net/protocol'
// src/services/rtc.ts
import type { WatchPartySyncState } from '@/services/videoProviders'
import type { ScreenAnnotationPacket } from '@/types/call'
import type { ChatMessage } from '@/types/chat'
import { PacketCodec, PacketType, TlvTag } from '@/core/codec'
import { CryptoEngine } from '@/core/crypto'
import { createChatMessageFields, decodeChatMessage } from '@/features/chat/messagePackets'
import { PeerMesh } from '@/network/peerMesh'
import { PublicTrackerSignaling } from '@/network/publicTrackerSignaling'
import { WsSignaling } from '@/network/wsSignaling'
import { getAudioContext } from '@/services/audio'
import { callDbService } from '@/services/db/callDb'
import { mediaDbService } from '@/services/db/mediaDb'

export interface PeerStatePayload {
  senderId?: string
  userId: string
  nickname: string
  avatarId: string
  isMuted: boolean
  isSpeaking?: boolean
  isSharingScreen?: boolean
  roomName?: string
}

export interface TabletopSyncState {
  isActive: boolean
  hostPeerId: string
  sessionId: string
  title: string
}

export interface RtcCallbacks {
  onPeerJoin: (peerId: string) => void
  onPeerLeave: (peerId: string) => void
  onPeerStateUpdate: (peerId: string, state: PeerStatePayload) => void
  onScreenStream: (peerId: string, stream: MediaStream | null) => void
  onScreenAnnotation?: (peerId: string, packet: ScreenAnnotationPacket) => void
  onAudioElementCreated?: (peerId: string, audioEl: HTMLAudioElement) => void
  onAudioStream?: (peerId: string, stream: MediaStream) => void
  onChatMessage?: (message: ChatMessage, fromHistory?: boolean) => void
  onChatImage?: (messageId: string, blob: Blob) => void
  onWatchPartyUpdate?: (state: WatchPartySyncState | null) => void
  onTabletopUpdate?: (state: TabletopSyncState | null) => void
  onTabletopPacket?: (peerId: string, message: TabletopNetMessage) => void
}

let mesh: PeerMesh | null = null
let myPeerId: string | null = null
let activeIdentity: UserIdentity | null = null
let activeRoomKey: CryptoKey | null = null
let screenStream: MediaStream | null = null
let currentLocalAudioStream: MediaStream | null = null

const remoteAudioEls = new Map<string, HTMLAudioElement>()
const remoteGainNodes = new Map<string, GainNode>()
// Web Audio-источник нужно переподключать, если собеседник присылает новый поток
// (например, после пересборки его микрофонного графа). Старый MediaStream уже
// не даёт звука, а MediaStreamAudioSourceNode сам по себе поток не меняет.
const remoteAudioSources = new Map<string, MediaStreamAudioSourceNode>()
const remoteAudioSourceStreams = new Map<string, MediaStream>()
// Видеотрек переиспользуемого transceiver не вызывает повторный ontrack.
// Поэтому держим последний экранный MediaStream и отдаём его при новом старте шаринга.
const remoteScreenStreams = new Map<string, MediaStream>()

export function getMyPeerId(): string | null {
  return myPeerId
}

function optimizeOpusSdp(sdp: string): string {
  const opusMatch = sdp.match(/a=rtpmap:(\d+) opus\/48000\/2/i)
  if (!opusMatch)
    return sdp

  const pt = opusMatch[1]
  const fmtpRegex = new RegExp(`(a=fmtp:${pt} .*)`, 'g')

  return sdp.replace(fmtpRegex, (match) => {
    let line = match
    if (!line.includes('maxaveragebitrate')) {
      line += ';maxaveragebitrate=64000'
    }
    if (!line.includes('useinbandfec')) {
      line += ';useinbandfec=1'
    }
    if (!line.includes('usedtx')) {
      line += ';usedtx=0'
    }
    return line
  })
}

// Вспомогательная функция упаковки и отправки любого события в бинарном виде
async function sendBinaryEvent(
  type: PacketTypeValue,
  fields: Map<number, Bytes>,
  targetPeerId?: string,
  reliable = true,
): Promise<void> {
  if (!mesh || !activeIdentity || !activeRoomKey)
    return

  const packet = await PacketCodec.pack({
    type,
    identity: activeIdentity,
    groupKey: activeRoomKey,
    fields,
  })

  mesh.sendPacket(packet, { toPeerId: targetPeerId, reliable })
}

export async function connectToRoom(params: {
  roomId: string
  identity: UserIdentity
  roomKey: CryptoKey
  transportMode?: 'custom' | 'public'
  signalingUrl?: string
  stunUrls?: string[]
  nostrRelays?: string[]
  iceServers?: RTCIceServer[]
  localAudioStream: MediaStream | null
  getMyState: () => PeerStatePayload
  getWatchPartyState?: () => WatchPartySyncState | null
  getTabletopState?: () => TabletopSyncState | null
  callbacks: RtcCallbacks
}): Promise<string> {
  const {
    roomId,
    identity,
    roomKey,
    // signalingUrl = 'wss://natone.ru/talktome/ws',
    // stunUrls = ['stun:natone.ru:3478'],
    localAudioStream,
    getMyState,
    getWatchPartyState,
    getTabletopState,
    callbacks,
  } = params

  if (mesh) {
    disconnectFromRoom()
  }

  activeIdentity = identity
  activeRoomKey = roomKey
  currentLocalAudioStream = localAudioStream

  const resolvedPeerId = PacketCodec.toHex(identity.publicKeyRaw)
  myPeerId = resolvedPeerId

  const topicHash = await CryptoEngine.hashTopic(`room-${roomId}`)

  const signaling = params.transportMode === 'public'
    ? new PublicTrackerSignaling(roomKey, params.nostrRelays)
    : new WsSignaling(params.signalingUrl ?? 'wss://natone.ru/talktome/ws')

  const currentMesh = new PeerMesh(signaling, topicHash, resolvedPeerId, {
    iceServers: params.iceServers ?? [
      { urls: 'stun:natone.ru:3478' },
    ],
    sdpTransformer: optimizeOpusSdp,
  })

  mesh = currentMesh

  if (localAudioStream) {
    currentMesh.addStream(localAudioStream)
  }

  let hasRequestedCallDelta = false
  const pendingCallSyncClaims = new Map<string, number>()

  async function requestCallDeltaSync(targetRoomId: string) {
    if (!mesh || !activeIdentity || !activeRoomKey)
      return
    const existing = await callDbService.getGroupMessages(`call:${targetRoomId}`)
    const lastTs = existing.reduce((max, r) => Math.max(max, r.timestamp), 0)

    const req = await PacketCodec.pack({
      type: PacketType.SYNC_REQ,
      identity: activeIdentity,
      groupKey: activeRoomKey,
      fields: new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(String(lastTs)),
        ],
      ]),
    })
    mesh.sendPacket(req)
  }

  // Обработка всех входящих бинарных пакетов
  currentMesh.onPacket = async (peerId: string, rawBytes: Bytes) => {
    if (!activeRoomKey)
      return
    try {
      const decoded = await PacketCodec.unpack(rawBytes, activeRoomKey)
      // Сверяем, что криптоподпись пакета принадлежит именно тому пиру, от которого он пришел
      const signerHex = PacketCodec.toHex(decoded.authorPubKey)
      if (signerHex !== peerId)
        return

      switch (decoded.type) {
        case PacketType.SYNC_DATA: {
          const compressed = decoded.fields.get(TlvTag.RAW_BYTES)
          if (!compressed || !activeRoomKey)
            break

          const ds = new DecompressionStream('gzip')
          const writer = ds.writable.getWriter()
          void writer.write(compressed)
          void writer.close()
          const rawBundle = new Uint8Array(await new Response(ds.readable).arrayBuffer())
          const view = new DataView(rawBundle.buffer)

          let offset = 0
          while (offset + 4 <= rawBundle.length) {
            const len = view.getUint32(offset, false)
            offset += 4
            if (offset + len > rawBundle.length)
              break
            const pktBytes = rawBundle.slice(offset, offset + len)
            offset += len

            try {
              const unpacked = await PacketCodec.unpack(pktBytes, activeRoomKey)
              if (unpacked.type !== PacketType.MSG)
                continue

              const idHex = PacketCodec.toHex(unpacked.packetId)
              const ts = PacketCodec.extractTimestamp(unpacked.packetId)
              const msg = decodeChatMessage(unpacked)
              if (!msg)
                continue

              await callDbService.saveMessagePacket({
                packetIdHex: idHex,
                groupId: `call:${roomId}`,
                channelIdHex: roomId,
                timestamp: ts,
                rawPacket: pktBytes,
              })
              callbacks.onChatMessage?.(msg, true)
            }
            catch {}
          }
          break
        }

        case PacketType.SYNC_CLAIM: {
          const claimKey = PacketCodec.decodeText(decoded.fields.get(TlvTag.TEXT))
          const timer = pendingCallSyncClaims.get(claimKey)
          if (timer !== undefined) {
            clearTimeout(timer)
            pendingCallSyncClaims.delete(claimKey)
          }
          break
        }

        case PacketType.SYNC_REQ: {
          const sinceTs = Number(PacketCodec.decodeText(decoded.fields.get(TlvTag.TEXT))) || 0
          const delta = await callDbService.getMessagesSince(`call:${roomId}`, sinceTs)
          if (delta.length === 0)
            break

          const claimKey = `${peerId}:${sinceTs}`
          if (pendingCallSyncClaims.has(claimKey))
            break

          const timer = window.setTimeout(async () => {
            pendingCallSyncClaims.delete(claimKey)
            if (!mesh || !activeIdentity || !activeRoomKey)
              return

            // Отправляем SYNC_CLAIM
            const claimPkt = await PacketCodec.pack({
              type: PacketType.SYNC_CLAIM,
              identity: activeIdentity,
              groupKey: activeRoomKey,
              fields: new Map([
                [
                  TlvTag.TEXT,
                  PacketCodec.encodeText(claimKey),
                ],
              ]),
            })
            mesh.sendPacket(claimPkt)

            // Упаковываем пакеты дельты в gzip
            let totalSize = 0
            for (const p of delta) totalSize += 4 + p.length
            const rawBundle = new Uint8Array(totalSize)
            const view = new DataView(rawBundle.buffer)
            let offset = 0
            for (const p of delta) {
              view.setUint32(offset, p.length, false)
              offset += 4
              rawBundle.set(p, offset)
              offset += p.length
            }

            const cs = new CompressionStream('gzip')
            const writer = cs.writable.getWriter()
            void writer.write(rawBundle)
            void writer.close()
            const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer())

            const dataPkt = await PacketCodec.pack({
              type: PacketType.SYNC_DATA,
              identity: activeIdentity,
              groupKey: activeRoomKey,
              fields: new Map([
                [TlvTag.RAW_BYTES, compressed],
              ]),
            })
            mesh.sendPacket(dataPkt, { toPeerId: peerId })
          }, 50 + Math.floor(Math.random() * 350))

          pendingCallSyncClaims.set(claimKey, timer)
          break
        }
        case PacketType.PEER_STATE: {
          const json = PacketCodec.decodeText(decoded.fields.get(TlvTag.TEXT))
          if (json) {
            const state = JSON.parse(json) as PeerStatePayload
            callbacks.onPeerStateUpdate(peerId, state)
            if (state.isSharingScreen) {
              let screen = remoteScreenStreams.get(peerId)
              if (!screen)
                screen = mesh?.getRemoteVideoStream(peerId) ?? undefined
              if (screen) {
                remoteScreenStreams.set(peerId, screen)
                callbacks.onScreenStream(peerId, screen)
              }
            }
          }
          break
        }
        case PacketType.MSG: {
          const msg = decodeChatMessage(decoded)
          if (msg) {
            callbacks.onChatMessage?.(msg)
          }
          break
        }
        case PacketType.CHAT_IMAGE: {
          const messageId = PacketCodec.decodeText(decoded.fields.get(TlvTag.TEXT))
          const mime = PacketCodec.decodeText(decoded.fields.get(TlvTag.MIME_TYPE)) || 'image/webp'
          const imgBytes = decoded.fields.get(TlvTag.RAW_BYTES)
          if (messageId && imgBytes) {
            callbacks.onChatImage?.(messageId, new Blob([imgBytes], { type: mime }))
          }
          break
        }
        case PacketType.CHAT_IMAGE_REQ: {
          const messageId = PacketCodec.decodeText(decoded.fields.get(TlvTag.TEXT))
          if (!messageId)
            break
          const blob = await mediaDbService.getMediaBlob(messageId)
          if (!blob)
            break
          const rawBytes = new Uint8Array(await blob.arrayBuffer())
          await sendBinaryEvent(PacketType.CHAT_IMAGE, new Map<number, Bytes>([
            [
              TlvTag.TEXT,
              PacketCodec.encodeText(messageId),
            ],
            [
              TlvTag.MIME_TYPE,
              PacketCodec.encodeText(blob.type || 'image/webp'),
            ],
            [TlvTag.RAW_BYTES, rawBytes],
          ]), peerId)
          break
        }
        case PacketType.WATCH_PARTY: {
          const json = PacketCodec.decodeText(decoded.fields.get(TlvTag.TEXT))
          const wpState = json
            ? (JSON.parse(json) as WatchPartySyncState | null)
            : null
          callbacks.onWatchPartyUpdate?.(wpState)
          break
        }
        case PacketType.TABLETOP: {
          const json = PacketCodec.decodeText(decoded.fields.get(TlvTag.TEXT))
          const ttState = json
            ? (JSON.parse(json) as TabletopSyncState | null)
            : null
          callbacks.onTabletopUpdate?.(ttState)
          break
        }
        case PacketType.TABLETOP_NET: {
          const json = PacketCodec.decodeText(decoded.fields.get(TlvTag.TEXT))
          if (!json)
            break
          try {
            callbacks.onTabletopPacket?.(peerId, JSON.parse(json) as TabletopNetMessage)
          }
          catch {}
          break
        }
        case PacketType.APP_DATA: {
          const json = PacketCodec.decodeText(decoded.fields.get(TlvTag.TEXT))
          if (!json)
            break
          try {
            const packet = JSON.parse(json) as Partial<ScreenAnnotationPacket>
            if (packet.kind === 'screen-annotation'
              && typeof packet.sharerId === 'string'
              && typeof packet.strokeId === 'string'
              && Array.isArray(packet.points)
              && packet.points.length > 0
              && typeof packet.diameter === 'number'
              && Number.isFinite(packet.diameter)
              && typeof packet.startedAt === 'number'
              && Number.isFinite(packet.startedAt)) {
              const points = packet.points
                .filter((point): point is { x: number, y: number } => Boolean(point)
                  && Number.isFinite(point.x) && Number.isFinite(point.y)
                  && point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1)
                .slice(-512)
              if (points.length > 0) {
                callbacks.onScreenAnnotation?.(peerId, {
                  kind: 'screen-annotation',
                  sharerId: packet.sharerId,
                  strokeId: packet.strokeId,
                  points,
                  diameter: Math.min(64, Math.max(1, packet.diameter)),
                  contentWidth: typeof packet.contentWidth === 'number' && Number.isFinite(packet.contentWidth) && packet.contentWidth > 0
                    ? packet.contentWidth
                    : 0,
                  startedAt: packet.startedAt,
                })
              }
            }
          }
          catch {}
          break
        }
        default:
          // Неизвестные типы пакетов молча игнорируем (Forward Compatibility)
          break
      }
    }
    catch (err) {
      console.warn(`[RTC] Отброшен невалидный пакет от ${peerId}:`, err)
    }
  }

  currentMesh.onPeerJoin = (peerId: string) => {
    if (!peerId || peerId === resolvedPeerId)
      return

    const currentTt = getTabletopState?.()
    if (currentTt) {
      sendTabletopState(currentTt, peerId)
    }

    callbacks.onPeerJoin(peerId)

    const currentWp = getWatchPartyState?.()
    if (currentWp) {
      sendWatchPartyState(currentWp, peerId)
    }

    broadcastMyState(getMyState(), peerId)
    if (!hasRequestedCallDelta) {
      hasRequestedCallDelta = true
      void requestCallDeltaSync(roomId)
    }
  }

  currentMesh.onPeerLeave = (peerId: string) => {
    if (!peerId)
      return
    removePeerAudio(peerId)
    remoteScreenStreams.delete(peerId)
    callbacks.onPeerLeave(peerId)
  }

  currentMesh.onRemoteStream = (peerId: string, stream: MediaStream) => {
    if (!peerId || peerId === resolvedPeerId)
      return

    const hasVideo = stream.getVideoTracks().length > 0

    if (hasVideo) {
      remoteScreenStreams.set(peerId, stream)
      callbacks.onScreenStream(peerId, stream)
      const videoTrack = stream.getVideoTracks()[0]
      if (videoTrack) {
        videoTrack.onended = () => {
          callbacks.onScreenStream(peerId, null)
        }
      }
    }
    else {
      let audioEl = remoteAudioEls.get(peerId)
      if (!audioEl) {
        audioEl = new Audio()
        audioEl.autoplay = true
        audioEl.muted = true
        remoteAudioEls.set(peerId, audioEl)
      }
      if (!remoteGainNodes.has(peerId)) {
        const ctx = getAudioContext()
        const peerGain = ctx.createGain()
        peerGain.gain.value = 1.5
        peerGain.connect(ctx.destination)
        remoteGainNodes.set(peerId, peerGain)
      }
      if (remoteAudioSourceStreams.get(peerId) !== stream) {
        remoteAudioSources.get(peerId)?.disconnect()

        const ctx = getAudioContext()
        const source = ctx.createMediaStreamSource(stream)
        source.connect(remoteGainNodes.get(peerId)!)
        remoteAudioSources.set(peerId, source)
        remoteAudioSourceStreams.set(peerId, stream)
      }
      audioEl.srcObject = stream
      callbacks.onAudioElementCreated?.(peerId, audioEl)
      callbacks.onAudioStream?.(peerId, stream)
    }
  }

  await currentMesh.connect()
  return resolvedPeerId
}

export function setPeerVolume(peerId: string, volumePercent: number): void {
  const peerGain = remoteGainNodes.get(peerId)
  if (peerGain) {
    peerGain.gain.value = (volumePercent / 100) * 1.5
  }
}

export async function setOutputDevice(deviceId: string): Promise<void> {
  for (const audioEl of remoteAudioEls.values()) {
    if ('setSinkId' in audioEl && typeof (audioEl as any).setSinkId === 'function') {
      try {
        await (audioEl as any).setSinkId(deviceId === 'default'
          ? ''
          : deviceId)
      }
      catch (e) {
        console.warn('Ошибка смены устройства вывода:', e)
      }
    }
  }
}

function removePeerAudio(peerId: string): void {
  const audioEl = remoteAudioEls.get(peerId)
  if (audioEl) {
    audioEl.srcObject = null
    remoteAudioEls.delete(peerId)
  }
  const source = remoteAudioSources.get(peerId)
  if (source) {
    source.disconnect()
    remoteAudioSources.delete(peerId)
  }
  remoteAudioSourceStreams.delete(peerId)
  const peerGain = remoteGainNodes.get(peerId)
  if (peerGain) {
    peerGain.disconnect()
    remoteGainNodes.delete(peerId)
  }
}

export function broadcastMyState(stateObj: PeerStatePayload, targetPeerId?: string): void {
  if (!myPeerId)
    return
  const payload: PeerStatePayload = { ...stateObj, senderId: myPeerId }
  const fields = new Map<number, Bytes>([
    [
      TlvTag.TEXT,
      PacketCodec.encodeText(JSON.stringify(payload)),
    ],
  ])
  void sendBinaryEvent(PacketType.PEER_STATE, fields, targetPeerId)
}

export async function startScreenShare(onStoppedCallback?: () => void): Promise<MediaStream | null> {
  if (!mesh)
    return null

  const isMac = navigator.userAgent.includes('Mac')
  screenStream = await navigator.mediaDevices.getDisplayMedia({
    video: {
      frameRate: { ideal: 60, max: 60 },
    },
    audio: !isMac,
  })

  mesh.addStream(screenStream)

  const videoTrack = screenStream.getVideoTracks()[0]
  if (videoTrack) {
    videoTrack.onended = () => {
      stopScreenShare()
      onStoppedCallback?.()
    }
  }

  return screenStream
}

export function stopScreenShare(): void {
  if (!screenStream)
    return
  if (mesh) {
    mesh.removeStream(screenStream)
  }
  screenStream.getTracks().forEach(t => t.stop())
  screenStream = null
}
export function disconnectFromRoom(): void {
  stopScreenShare()
  remoteAudioEls.forEach((el) => {
    el.srcObject = null
  })
  remoteAudioEls.clear()
  remoteGainNodes.forEach((node) => {
    node.disconnect()
  })
  remoteGainNodes.clear()
  remoteAudioSources.forEach((source) => {
    source.disconnect()
  })
  remoteAudioSources.clear()
  remoteAudioSourceStreams.clear()
  remoteScreenStreams.clear()
  if (mesh) {
    mesh.disconnect()
    mesh = null
  }
  myPeerId = null
  activeIdentity = null
  activeRoomKey = null
  currentLocalAudioStream = null
}
export function replaceLocalAudioStream(newStream: MediaStream): void {
  const previousStream = currentLocalAudioStream
  currentLocalAudioStream = newStream
  if (!mesh)
    return
  if (previousStream && previousStream !== newStream)
    mesh.replaceStream(previousStream, newStream)
  else if (!previousStream)
    mesh.addStream(newStream)
}
export function sendChatMessage(msg: ChatMessage, targetPeerId?: string): void {
  void sendBinaryEvent(PacketType.MSG, createChatMessageFields(msg), targetPeerId)
}
export async function sendChatImage(messageId: string, blob: Blob): Promise<void> {
  const rawBytes = new Uint8Array(await blob.arrayBuffer())
  const fields = new Map<number, Bytes>([
    [
      TlvTag.TEXT,
      PacketCodec.encodeText(messageId),
    ],
    [
      TlvTag.MIME_TYPE,
      PacketCodec.encodeText(blob.type || 'image/webp'),
    ],
    [TlvTag.RAW_BYTES, rawBytes],
  ])
  await sendBinaryEvent(PacketType.CHAT_IMAGE, fields)
}

export function requestChatImage(messageId: string): void {
  void sendBinaryEvent(PacketType.CHAT_IMAGE_REQ, new Map([
    [
      TlvTag.TEXT,
      PacketCodec.encodeText(messageId),
    ],
  ]))
}

export function sendWatchPartyState(wpState: WatchPartySyncState | null, targetPeerId?: string): void {
  const fields = new Map<number, Bytes>([
    [
      TlvTag.TEXT,
      PacketCodec.encodeText(JSON.stringify(wpState)),
    ],
  ])
  void sendBinaryEvent(PacketType.WATCH_PARTY, fields, targetPeerId)
}
export function sendScreenAnnotation(packet: ScreenAnnotationPacket): void {
  const fields = new Map<number, Bytes>([
    [
      TlvTag.TEXT,
      PacketCodec.encodeText(JSON.stringify(packet)),
    ],
  ])
  void sendBinaryEvent(PacketType.APP_DATA, fields)
}

export function sendTabletopState(ttState: TabletopSyncState | null, targetPeerId?: string): void {
  const fields = new Map<number, Bytes>([
    [
      TlvTag.TEXT,
      PacketCodec.encodeText(JSON.stringify(ttState)),
    ],
  ])
  void sendBinaryEvent(PacketType.TABLETOP, fields, targetPeerId)
}

export function sendTabletopPacket(message: TabletopNetMessage, targetPeerId?: string): void {
  const fields = new Map<number, Bytes>([
    [
      TlvTag.TEXT,
      PacketCodec.encodeText(JSON.stringify(message)),
    ],
  ])
  void sendBinaryEvent(PacketType.TABLETOP_NET, fields, targetPeerId)
}
