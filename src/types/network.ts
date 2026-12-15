// src/network/types.ts
import type { Bytes } from '../core/crypto'

export type SignalKind = 'hello' | 'offer' | 'answer' | 'ice'

export interface SignalMessage {
  kind: SignalKind
  from: string
  to?: string
  sdp?: RTCSessionDescriptionInit
  candidate?: RTCIceCandidateInit
}

export interface SignalingTransport {
  connect: (topicHash: string, myPeerId: string) => Promise<void>
  send: (msg: SignalMessage) => void
  onMessage: (handler: (msg: SignalMessage) => void) => void
  disconnect: () => void
}

export interface GroupTransportConfig {
  mode: 'custom' | 'public'
  signalingUrl?: string
  nostrRelays?: string[]
  iceServers: RTCIceServer[]
}

export interface RoomNetwork {
  connect: () => Promise<void>
  disconnect: () => void
  sendPacket: (data: Bytes, options?: { toPeerId?: string, reliable?: boolean }) => void
  setLocalStream: (stream: MediaStream | null) => void
  onPeerJoin?: (peerId: string) => void
  onPeerLeave?: (peerId: string) => void
  onPacket?: (peerId: string, data: Bytes) => void
  onRemoteStream?: (peerId: string, stream: MediaStream) => void
}
