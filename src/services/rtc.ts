import type { Room } from 'trystero'
import type { ChatMessage } from '@/types/chat'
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

export interface RtcCallbacks {
  onPeerJoin: (peerId: string) => void
  onPeerLeave: (peerId: string) => void
  onPeerStateUpdate: (peerId: string, state: PeerStatePayload) => void
  onScreenStream: (peerId: string, stream: MediaStream | null) => void
  onAudioElementCreated?: (peerId: string, audioEl: HTMLAudioElement) => void
  onAudioStream?: (peerId: string, stream: MediaStream) => void
  onChatMessage?: (message: ChatMessage) => void
}

let room: Room | null = null
let myPeerId: string | null = null
let sendStateAction: ((stateObj: PeerStatePayload, targetPeerId?: string) => void) | null = null
let sendChatAction: ((msg: ChatMessage, targetPeerId?: string) => void) | null = null
let screenStream: MediaStream | null = null
let currentLocalAudioStream: MediaStream | null = null

const remoteAudioEls = new Map<string, HTMLAudioElement>()

export function getMyPeerId(): string | null {
  return myPeerId
}

export async function connectToRoom(params: {
  roomId: string
  password?: string
  localAudioStream: MediaStream | null
  getMyState: () => PeerStatePayload
  callbacks: RtcCallbacks
}): Promise<string> {
  const { roomId, password, localAudioStream, getMyState, callbacks } = params

  if (room) {
    disconnectFromRoom()
  }

  // Создаем локальную константу — для TS она строго не null!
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

  currentRoom.onPeerJoin((event: any) => {
    const peerId = typeof event === 'string'
      ? event
      : event?.peerId
    if (!peerId || peerId === resolvedPeerId)
      return

    callbacks.onPeerJoin(peerId)

    if (currentLocalAudioStream) {
      ;(currentRoom as any).addStream(currentLocalAudioStream, { to: peerId })
    }
    if (screenStream) {
      ;(currentRoom as any).addStream(screenStream, { to: peerId })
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
        remoteAudioEls.set(peerId, audioEl)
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
  const audioEl = remoteAudioEls.get(peerId)
  if (!audioEl)
    return
  // Стандартный HTMLAudioElement поддерживает volume от 0.0 до 1.0
  // (если нужно усиление выше 100%, подключим GainNode в audio.ts)
  audioEl.volume = Math.min(1, Math.max(0, volumePercent / 100))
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
