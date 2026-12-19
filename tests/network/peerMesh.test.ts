import type { SignalingTransport } from '@/types/network'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  PEER_DISCONNECT_GRACE_MS,
  PeerMesh,
} from '@/network/peerMesh'

class FakePeerConnection {
  connectionState: RTCPeerConnectionState = 'new'
  signalingState: RTCSignalingState = 'stable'
  localDescription: RTCSessionDescriptionInit | null = null
  onicecandidate: ((event: { candidate: RTCIceCandidate | null }) => void) | null = null
  onnegotiationneeded: (() => void) | null = null
  ontrack: ((event: RTCTrackEvent) => void) | null = null
  ondatachannel: ((event: RTCDataChannelEvent) => void) | null = null
  onconnectionstatechange: (() => void) | null = null
  restartIce = vi.fn()
  close = vi.fn(() => {
    this.connectionState = 'closed'
  })

  createDataChannel = vi.fn()
  addTrack = vi.fn()
  getTransceivers = vi.fn(() => [])
  getSenders = vi.fn(() => [])
  setLocalDescription = vi.fn(async () => {})
  setRemoteDescription = vi.fn(async () => {})
  createOffer = vi.fn(async () => ({ type: 'offer' as const, sdp: 'offer' }))
  createAnswer = vi.fn(async () => ({ type: 'answer' as const, sdp: 'answer' }))
}

class FakePeerContext {
  pc: FakePeerConnection
  reliable?: undefined
  unreliable?: undefined
  makingOffer = false
  ignoreOffer = false
  polite = true
  connected = true
  disconnectTimer: ReturnType<typeof setTimeout> | null = null
  iceRestartAttempts = 0

  constructor() {
    this.pc = new FakePeerConnection()
  }
}

interface PeerMeshInternals {
  getOrCreatePeer: (remoteId: string) => FakePeerContext
}

const signaling: SignalingTransport = {
  connect: vi.fn(async () => {}),
  send: vi.fn(),
  onMessage: vi.fn(),
  disconnect: vi.fn(),
}

function makePeer() {
  const mesh = new PeerMesh(signaling, 'topic', 'a')
  const internals = mesh as unknown as PeerMeshInternals
  const peer = internals.getOrCreatePeer('z')
  peer.connected = true
  return { mesh, peer }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('RTCPeerConnection', FakePeerConnection)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('peerMesh recovery', () => {
  it('waits before dropping a disconnected peer and restarts ICE in the meantime', async () => {
    const { mesh, peer } = makePeer()
    const onPeerLeave = vi.fn()
    mesh.onPeerLeave = onPeerLeave
    peer.pc.connectionState = 'disconnected'
    peer.pc.onconnectionstatechange?.()

    expect(onPeerLeave).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(PEER_DISCONNECT_GRACE_MS)
    expect(peer.pc.restartIce).toHaveBeenCalledOnce()
    expect(onPeerLeave).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(PEER_DISCONNECT_GRACE_MS * 3)
    expect(peer.pc.restartIce).toHaveBeenCalledTimes(2)
    expect(onPeerLeave).toHaveBeenCalledOnce()
    expect(peer.pc.close).toHaveBeenCalled()
  })

  it('cancels recovery when the connection comes back during the grace period', async () => {
    const { mesh, peer } = makePeer()
    const onPeerLeave = vi.fn()
    mesh.onPeerLeave = onPeerLeave
    peer.pc.connectionState = 'disconnected'
    peer.pc.onconnectionstatechange?.()

    peer.pc.connectionState = 'connected'
    peer.pc.onconnectionstatechange?.()
    await vi.advanceTimersByTimeAsync(PEER_DISCONNECT_GRACE_MS * 3)

    expect(peer.pc.restartIce).not.toHaveBeenCalled()
    expect(onPeerLeave).not.toHaveBeenCalled()
  })
})

describe('peerMesh screen-share renegotiation', () => {
  it('lets a polite peer send an offer when a new track is added', async () => {
    const { mesh, peer } = makePeer()
    void mesh
    const sent = vi.mocked(signaling.send)
    sent.mockClear()
    peer.pc.setLocalDescription = vi.fn(async function (this: FakePeerConnection) {
      this.localDescription = { type: 'offer', sdp: 'offer' }
    })

    peer.pc.onnegotiationneeded?.()
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()

    expect(sent).toHaveBeenCalledWith(expect.objectContaining({
      kind: 'offer',
      from: 'a',
      to: 'z',
    }))
  })
})
