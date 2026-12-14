import type { Room } from 'trystero'
import type { WatchPartySyncState } from '@/services/videoProviders'
import type { ChatMessage } from '@/types/chat'
import { getAudioContext } from '@/services/audio'
import { joinRoom } from '@/thirdParty/vendor-trystero'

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
  title: string
}

export interface RtcCallbacks {
  onPeerJoin: (peerId: string) => void
  onPeerLeave: (peerId: string) => void
  onPeerStateUpdate: (peerId: string, state: PeerStatePayload) => void
  onScreenStream: (peerId: string, stream: MediaStream | null) => void
  onAudioElementCreated?: (peerId: string, audioEl: HTMLAudioElement) => void
  onAudioStream?: (peerId: string, stream: MediaStream) => void
  onChatMessage?: (message: ChatMessage) => void
  onChatImage?: (messageId: string, blob: Blob) => void
  onWatchPartyUpdate?: (state: WatchPartySyncState | null) => void
  onTabletopUpdate?: (state: TabletopSyncState | null) => void
}

let room: Room | null = null
let myPeerId: string | null = null
let sendStateAction: ((stateObj: PeerStatePayload, targetPeerId?: string) => void) | null = null
let sendChatAction: ((msg: ChatMessage, targetPeerId?: string) => void) | null = null
let screenStream: MediaStream | null = null
let currentLocalAudioStream: MediaStream | null = null
let sendImageAction: ((buffer: ArrayBuffer, target?: any, meta?: { messageId: string, mime: string }) => Promise<any>) | null = null
let sendWatchPartyAction: ((state: WatchPartySyncState | null, targetPeerId?: string) => void) | null = null
let sendTabletopAction: ((state: TabletopSyncState | null, targetPeerId?: string) => void) | null = null

const remoteAudioEls = new Map<string, HTMLAudioElement>()
const remoteGainNodes = new Map<string, GainNode>()

export function getMyPeerId(): string | null {
  return myPeerId
}

export async function connectToRoom(params: {
  roomId: string
  password?: string
  localAudioStream: MediaStream | null
  getMyState: () => PeerStatePayload
  getWatchPartyState?: () => WatchPartySyncState | null
  getTabletopState?: () => TabletopSyncState | null // <-- добавить
  callbacks: RtcCallbacks
}): Promise<string> {
  const { roomId, password, localAudioStream, getMyState, getWatchPartyState, getTabletopState, callbacks } = params

  if (room) {
    disconnectFromRoom()
  }

  const currentRoom: Room = joinRoom(
    {
      appId: 'talktome-p2p-voice-v1',
      ...(password
        ? { password }
        : {}),
    },
    `room-${roomId}`,
  )

  room = currentRoom
  currentLocalAudioStream = localAudioStream

  const selfInfo = await (currentRoom as any).getSelf?.()
  const resolvedPeerId: string = selfInfo?.peerId ?? (currentRoom as any).selfId ?? ''
  myPeerId = resolvedPeerId

  const stateAction = (currentRoom as any).makeAction('peerState')
  const chatAction = (currentRoom as any).makeAction('chat')

  chatAction.onMessage((msg: ChatMessage, meta: any) => {
    const peerId = meta?.peerId || msg?.senderPeerId
    if (!peerId || peerId === resolvedPeerId || !msg)
      return
    callbacks.onChatMessage?.(msg)
  })

  const imageAction = (currentRoom as any).makeAction('chatImage')

  imageAction.onMessage((buffer: ArrayBuffer, meta: any) => {
    const info = meta?.metadata || meta
    if (!info?.messageId || !buffer)
      return
    const blob = new Blob([buffer], { type: info.mime || 'image/webp' })
    callbacks.onChatImage?.(info.messageId, blob)
  })

  sendImageAction = (buffer, target, metadata) => {
    return imageAction.send(buffer, target, metadata)
  }

  sendChatAction = (msg: ChatMessage, targetPeerId?: string) => {
    return targetPeerId
      ? chatAction.send(msg, { target: targetPeerId })
      : chatAction.send(msg)
  }
  stateAction.onMessage((data: PeerStatePayload, meta: any) => {
    const peerId = meta?.peerId || data?.senderId
    if (!peerId || peerId === resolvedPeerId || !data)
      return
    callbacks.onPeerStateUpdate(peerId, data)
  })

  sendStateAction = (stateObj: PeerStatePayload, targetPeerId?: string) => {
    const payload: PeerStatePayload = { ...stateObj, senderId: resolvedPeerId }
    return targetPeerId
      ? stateAction.send(payload, { target: targetPeerId })
      : stateAction.send(payload)
  }
  const wpAction = (currentRoom as any).makeAction('watchParty')

  wpAction.onMessage((wpState: WatchPartySyncState | null, meta: any) => {
    const peerId = meta?.peerId
    if (!peerId || peerId === resolvedPeerId)
      return
    callbacks.onWatchPartyUpdate?.(wpState)
  })

  sendWatchPartyAction = (wpState, targetPeerId) => {
    return targetPeerId
      ? wpAction.send(wpState, { target: targetPeerId })
      : wpAction.send(wpState)
  }

  const tabletopAction = (currentRoom as any).makeAction('tabletop')

  tabletopAction.onMessage((ttState: TabletopSyncState | null, meta: any) => {
    const peerId = meta?.peerId
    if (!peerId || peerId === resolvedPeerId)
      return
    callbacks.onTabletopUpdate?.(ttState)
  })

  sendTabletopAction = (ttState, targetPeerId) => {
    return targetPeerId
      ? tabletopAction.send(ttState, { target: targetPeerId })
      : tabletopAction.send(ttState)
  }

  currentRoom.onPeerJoin((event: any) => {
    const peerId = typeof event === 'string'
      ? event
      : event?.peerId
    if (!peerId || peerId === resolvedPeerId)
      return

    const currentTt = getTabletopState?.()
    if (currentTt) {
      sendTabletopState(currentTt, peerId)
    }

    callbacks.onPeerJoin(peerId)

    if (currentLocalAudioStream) {
      ;(currentRoom as any).addStream(currentLocalAudioStream, { to: peerId })
    }
    if (screenStream) {
      ;(currentRoom as any).addStream(screenStream, { to: peerId })
    }

    const currentWp = getWatchPartyState?.()
    if (currentWp) {
      sendWatchPartyState(currentWp, peerId)
    }

    sendStateAction?.(getMyState(), peerId)
  })

  currentRoom.onPeerLeave((event: any) => {
    const peerId = typeof event === 'string'
      ? event
      : event?.peerId
    if (!peerId)
      return

    removePeerAudio(peerId)
    callbacks.onPeerLeave(peerId)
  })

  currentRoom.onPeerStream((stream: MediaStream, meta: any) => {
    const peerId = typeof meta === 'string'
      ? meta
      : meta?.peerId
    if (!peerId || peerId === resolvedPeerId)
      return

    const hasVideo = stream.getVideoTracks().length > 0

    if (hasVideo) {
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

        const ctx = getAudioContext()
        const source = ctx.createMediaStreamSource(stream)
        const peerGain = ctx.createGain()
        peerGain.gain.value = 1.5 // Базовое усиление входящего голоса +50%
        source.connect(peerGain)
        peerGain.connect(ctx.destination)
        remoteGainNodes.set(peerId, peerGain)
      }
      audioEl.srcObject = stream
      callbacks.onAudioElementCreated?.(peerId, audioEl)
      callbacks.onAudioStream?.(peerId, stream)
    }
  })

  return resolvedPeerId
}

// Управление громкостью конкретного участника (0..200%)
export function setPeerVolume(peerId: string, volumePercent: number): void {
  const peerGain = remoteGainNodes.get(peerId)
  if (peerGain) {
    // 100% на ползунке = 1.5x громкости, 200% = 3.0x громкости
    peerGain.gain.value = (volumePercent / 100) * 1.5
  }
}

// Переключение устройства вывода (наушники/колонки) для всех активных аудиопотоков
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
  const peerGain = remoteGainNodes.get(peerId)
  if (peerGain) {
    peerGain.disconnect()
    remoteGainNodes.delete(peerId)
  }
}

export function broadcastMyState(stateObj: PeerStatePayload): void {
  if (sendStateAction) {
    sendStateAction(stateObj)
  }
}

export async function startScreenShare(onStoppedCallback?: () => void): Promise<MediaStream | null> {
  if (!room)
    return null

  screenStream = await navigator.mediaDevices.getDisplayMedia({
    video: {
      frameRate: { ideal: 60, max: 60 },
    },
    audio: true,
  })

  ;(room as any).addStream(screenStream)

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
  if (room) {
    ;(room as any).removeStream(screenStream)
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
  if (room) {
    room.leave()
    room = null
  }
  myPeerId = null
  sendStateAction = null
  currentLocalAudioStream = null
  sendChatAction = null
  sendTabletopAction = null
}

export function replaceLocalAudioStream(newStream: MediaStream): void {
  if (room && currentLocalAudioStream) {
    ;(room as any).removeStream(currentLocalAudioStream)
  }
  currentLocalAudioStream = newStream
  if (room) {
    ;(room as any).addStream(newStream)
  }
}

export function sendChatMessage(msg: ChatMessage): void {
  if (sendChatAction) {
    sendChatAction(msg)
  }
}

export async function sendChatImage(messageId: string, blob: Blob): Promise<void> {
  if (!sendImageAction)
    return
  const buffer = await blob.arrayBuffer()
  await sendImageAction(buffer, null, { messageId, mime: blob.type })
}

export function sendWatchPartyState(wpState: WatchPartySyncState | null, targetPeerId?: string): void {
  if (sendWatchPartyAction) {
    sendWatchPartyAction(wpState, targetPeerId)
  }
}

export function sendTabletopState(ttState: TabletopSyncState | null, targetPeerId?: string): void {
  if (sendTabletopAction) {
    sendTabletopAction(ttState, targetPeerId)
  }
}
