// src/network/peerMesh.ts
import type { Bytes } from '@/core/crypto'
import type { RoomNetwork, SignalingTransport, SignalMessage } from '@/types/network'

interface PeerContext {
  pc: RTCPeerConnection
  reliable?: RTCDataChannel
  unreliable?: RTCDataChannel
  makingOffer: boolean
  ignoreOffer: boolean
  polite: boolean
  connected: boolean
  disconnectTimer: ReturnType<typeof setTimeout> | null
  iceRestartAttempts: number
}

export const PEER_DISCONNECT_GRACE_MS = 6000
export const PEER_MAX_ICE_RESTARTS = 2
export const INCOMING_CHUNK_TTL_MS = 30_000
export const MAX_INCOMING_CHUNKS = 1024
export const MAX_INCOMING_BYTES = 32 * 1024 * 1024
export const MAX_INCOMING_MESSAGES = 16

export class PeerMesh implements RoomNetwork {
  private readonly CHUNK_LIMIT = 16384
  private incomingChunks = new Map<string, {
    total: number
    received: number
    parts: Uint8Array[]
    bytes: number
    updatedAt: number
  }>()

  private peers = new Map<string, PeerContext>()
  private activeStreams = new Set<MediaStream>()
  private readonly iceServers: RTCIceServer[]

  onPeerJoin?: (peerId: string) => void
  onPeerLeave?: (peerId: string) => void
  onPacket?: (peerId: string, data: Bytes) => void
  onRemoteStream?: (peerId: string, stream: MediaStream) => void

  constructor(
    private readonly signaling: SignalingTransport,
    private readonly topicHash: string,
    private readonly myPeerId: string,
    options?: {
      iceServers?: RTCIceServer[]
      sdpTransformer?: (sdp: string) => string
    },
  ) {
    this.iceServers = options?.iceServers ?? [
      { urls: 'stun:natone.ru:3478' },
    ]
    this.sdpTransformer = options?.sdpTransformer
  }

  private readonly sdpTransformer?: (sdp: string) => string

  async connect(): Promise<void> {
    this.signaling.onMessage((msg) => {
      void this.handleSignal(msg)
    })
    await this.signaling.connect(this.topicHash, this.myPeerId)
  }

  disconnect(): void {
    this.signaling.disconnect()
    for (const [peerId] of this.peers) {
      this.removePeer(peerId)
    }
    this.activeStreams.clear()
    this.incomingChunks.clear()
  }

  setLocalStream(stream: MediaStream | null): void {
    for (const old of this.activeStreams) {
      this.removeStream(old)
    }
    if (stream) {
      this.addStream(stream)
    }
  }

  addStream(stream: MediaStream): void {
    if (this.activeStreams.has(stream))
      return
    this.activeStreams.add(stream)

    for (const ctx of this.peers.values()) {
      for (const track of stream.getTracks())
        this.attachTrack(ctx, track, stream)
    }
  }

  /**
   * Меняет поток на лету, переиспользуя те же RTCRtpSender'ы и transceiver'ы.
   *
   * Нельзя делать removeStream() + addStream() в одном тике: в Chrome
   * sender.replaceTrack(null) применяется асинхронно, поэтому addStream ещё
   * видит старый sender.track и вызывает pc.addTrack() — создаётся новый
   * transceiver с пересогласованием. У собеседника появляется новый поток,
   * а Web Audio-граф остаётся подключён к старому (уже остановленному).
   */
  replaceStream(oldStream: MediaStream, newStream: MediaStream): void {
    if (oldStream === newStream)
      return
    this.activeStreams.delete(oldStream)
    this.activeStreams.add(newStream)

    for (const ctx of this.peers.values()) {
      const remain = [
        ...newStream.getTracks(),
      ]
      for (const oldTrack of oldStream.getTracks()) {
        const sender = ctx.pc.getSenders().find(candidate => candidate.track === oldTrack)
        if (!sender)
          continue
        const index = remain.findIndex(track => track.kind === oldTrack.kind)
        const replacement = index >= 0
          ? remain.splice(index, 1)[0]!
          : null
        void sender.replaceTrack(replacement)
      }
      for (const track of remain)
        this.attachTrack(ctx, track, newStream)
    }
  }

  private attachTrack(ctx: PeerContext, track: MediaStreamTrack, stream: MediaStream): void {
    const transceiver = ctx.pc
      .getTransceivers()
      .find(t => t.sender.track === null && t.receiver.track?.kind === track.kind)

    if (transceiver) {
      transceiver.direction = 'sendrecv'
      void transceiver.sender.replaceTrack(track)
    }
    else {
      ctx.pc.addTrack(track, stream)
    }
  }

  /** Возвращает уже существующий remote video-track, даже если ontrack не сработал повторно. */
  getRemoteVideoStream(peerId: string): MediaStream | null {
    const ctx = this.peers.get(peerId)
    if (!ctx)
      return null
    const tracks = ctx.pc.getReceivers()
      .map(receiver => receiver.track)
      .filter(track => track.kind === 'video' && track.readyState === 'live')
    return tracks.length > 0
      ? new MediaStream(tracks)
      : null
  }

  removeStream(stream: MediaStream): void {
    if (!this.activeStreams.has(stream))
      return
    this.activeStreams.delete(stream)

    const trackIds = new Set(stream.getTracks().map(t => t.id))
    for (const ctx of this.peers.values()) {
      for (const sender of ctx.pc.getSenders()) {
        if (sender.track && trackIds.has(sender.track.id)) {
          void sender.replaceTrack(null)
        }
      }
    }
  }

  private writeToPeer(ctx: PeerContext, data: Bytes, reliable: boolean): void {
    const channel = reliable ? ctx.reliable : ctx.unreliable
    if (!channel || channel.readyState !== 'open')
      return

    if (data.length <= this.CHUNK_LIMIT) {
      const frame = new Uint8Array(1 + data.length)
      frame[0] = 0
      frame.set(data, 1)
      channel.send(frame)
      return
    }

    const msgId = crypto.getRandomValues(new Uint8Array(8))
    const totalChunks = Math.ceil(data.length / this.CHUNK_LIMIT)

    for (let i = 0; i < totalChunks; i++) {
      const slice = data.subarray(i * this.CHUNK_LIMIT, (i + 1) * this.CHUNK_LIMIT)
      const frame = new Uint8Array(13 + slice.length)
      const view = new DataView(frame.buffer)
      frame[0] = 1
      frame.set(msgId, 1)
      view.setUint16(9, i, false)
      view.setUint16(11, totalChunks, false)
      frame.set(slice, 13)
      channel.send(frame)
    }
  }

  sendPacket(data: Bytes, options?: { toPeerId?: string, reliable?: boolean }): void {
    const isReliable = options?.reliable ?? true

    if (options?.toPeerId) {
      const ctx = this.peers.get(options.toPeerId)
      if (ctx)
        this.writeToPeer(ctx, data, isReliable)
      return
    }

    for (const ctx of this.peers.values()) {
      this.writeToPeer(ctx, data, isReliable)
    }
  }

  private transformSdp(desc: RTCSessionDescriptionInit): RTCSessionDescriptionInit {
    if (!this.sdpTransformer || !desc.sdp)
      return desc
    return {
      type: desc.type,
      sdp: this.sdpTransformer(desc.sdp),
    }
  }

  private async handleSignal(msg: SignalMessage): Promise<void> {
    const remoteId = msg.from

    if (msg.kind === 'hello') {
      if (!this.peers.has(remoteId)) {
        this.signaling.send({ kind: 'hello', from: this.myPeerId, to: remoteId })
      }
      const ctx = this.getOrCreatePeer(remoteId)
      if (!ctx.polite) {
        await this.createAndSendOffer(remoteId, ctx)
      }
      return
    }

    const ctx = this.getOrCreatePeer(remoteId)

    try {
      if (msg.kind === 'offer' && msg.sdp) {
        const offerCollision = ctx.makingOffer || ctx.pc.signalingState !== 'stable'
        ctx.ignoreOffer = !ctx.polite && offerCollision
        if (ctx.ignoreOffer)
          return

        await ctx.pc.setRemoteDescription(this.transformSdp(msg.sdp))
        const answer = await ctx.pc.createAnswer()
        const transformedAnswer = this.transformSdp(answer)
        await ctx.pc.setLocalDescription(transformedAnswer)

        if (ctx.pc.localDescription) {
          this.signaling.send({
            kind: 'answer',
            from: this.myPeerId,
            to: remoteId,
            sdp: ctx.pc.localDescription,
          })
        }
      }
      else if (msg.kind === 'answer' && msg.sdp) {
        await ctx.pc.setRemoteDescription(this.transformSdp(msg.sdp))
      }
      else if (msg.kind === 'ice' && msg.candidate) {
        try {
          await ctx.pc.addIceCandidate(msg.candidate)
        }
        catch (err) {
          if (!ctx.ignoreOffer)
            throw err
        }
      }
    }
    catch (err) {
      console.error(`[PeerMesh] Ошибка сигналинга с ${remoteId}:`, err)
    }
  }

  private getOrCreatePeer(remoteId: string): PeerContext {
    const existing = this.peers.get(remoteId)
    if (existing)
      return existing

    const pc = new RTCPeerConnection({ iceServers: this.iceServers })
    const polite = this.myPeerId < remoteId

    const ctx: PeerContext = {
      pc,
      makingOffer: false,
      ignoreOffer: false,
      polite,
      connected: false,
      disconnectTimer: null,
      iceRestartAttempts: 0,
    }

    this.peers.set(remoteId, ctx)

    if (!polite) {
      const reliable = pc.createDataChannel('reliable', { ordered: true })
      const unreliable = pc.createDataChannel('unreliable', { ordered: false, maxRetransmits: 0 })
      this.setupDataChannel(remoteId, ctx, reliable, true)
      this.setupDataChannel(remoteId, ctx, unreliable, false)
    }
    else {
      pc.ondatachannel = (event) => {
        const isReliable = event.channel.label === 'reliable'
        this.setupDataChannel(remoteId, ctx, event.channel, isReliable)
      }
    }

    // Прикрепляем все текущие локальные потоки (микрофон + экран, если активен)
    for (const stream of this.activeStreams) {
      for (const track of stream.getTracks()) {
        pc.addTrack(track, stream)
      }
    }

    pc.onicecandidate = ({ candidate }) => {
      if (candidate) {
        this.signaling.send({
          kind: 'ice',
          from: this.myPeerId,
          to: remoteId,
          candidate: candidate.toJSON(),
        })
      }
    }

    pc.onnegotiationneeded = () => {
      // Perfect-negotiation: инициатором может быть любой участник.
      // Ограничение только на !polite ломало демонстрацию экрана:
      // если экран включает «вежливый» пир, его новый video-трансивер
      // никто не анонсировал. Коллизии офферов разрешает polite-сторона.
      if (!ctx.makingOffer)
        void this.createAndSendOffer(remoteId, ctx)
    }

    pc.ontrack = (event) => {
      const stream = event.streams[0]
      if (stream) {
        this.onRemoteStream?.(remoteId, stream)
      }
    }

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState
      if (state === 'connected') {
        if (ctx.disconnectTimer !== null) {
          clearTimeout(ctx.disconnectTimer)
          ctx.disconnectTimer = null
        }
        ctx.iceRestartAttempts = 0
      }
      else if (state === 'closed') {
        this.removePeer(remoteId)
      }
      else if (state === 'disconnected' || state === 'failed') {
        this.schedulePeerRecovery(remoteId, ctx)
      }
    }

    return ctx
  }

  private schedulePeerRecovery(remoteId: string, ctx: PeerContext): void {
    if (ctx.disconnectTimer !== null)
      return

    ctx.disconnectTimer = setTimeout(() => {
      ctx.disconnectTimer = null
      if (this.peers.get(remoteId) !== ctx)
        return

      const state = ctx.pc.connectionState
      if (state === 'connected' || state === 'closed')
        return

      if (ctx.iceRestartAttempts >= PEER_MAX_ICE_RESTARTS) {
        this.removePeer(remoteId)
        return
      }

      ctx.iceRestartAttempts += 1
      try {
        ctx.pc.restartIce()
      }
      catch (error) {
        console.warn(`[PeerMesh] Не удалось перезапустить ICE для ${remoteId}:`, error)
      }

      if (!ctx.polite && !ctx.makingOffer && ctx.pc.signalingState === 'stable') {
        void this.createAndSendOffer(remoteId, ctx)
      }
      this.schedulePeerRecovery(remoteId, ctx)
    }, PEER_DISCONNECT_GRACE_MS)
  }

  private pruneIncomingChunks(): void {
    const now = Date.now()
    let totalBytes = 0
    for (const [key, entry] of this.incomingChunks) {
      if (now - entry.updatedAt > INCOMING_CHUNK_TTL_MS) {
        this.incomingChunks.delete(key)
        continue
      }
      totalBytes += entry.bytes
    }

    while (this.incomingChunks.size > MAX_INCOMING_MESSAGES || totalBytes > MAX_INCOMING_BYTES) {
      const oldestKey = this.incomingChunks.keys().next().value
      if (oldestKey === undefined)
        break
      const oldest = this.incomingChunks.get(oldestKey)
      this.incomingChunks.delete(oldestKey)
      totalBytes -= oldest?.bytes ?? 0
    }
  }

  private async createAndSendOffer(remoteId: string, ctx: PeerContext): Promise<void> {
    try {
      ctx.makingOffer = true
      await ctx.pc.setLocalDescription()
      if (ctx.pc.localDescription) {
        this.signaling.send({
          kind: 'offer',
          from: this.myPeerId,
          to: remoteId,
          sdp: ctx.pc.localDescription,
        })
      }
    }
    catch (err) {
      console.warn(`[PeerMesh] Offer retry with ${remoteId}:`, err)
    }
    finally {
      ctx.makingOffer = false
    }
  }

  private setupDataChannel(
    remoteId: string,
    ctx: PeerContext,
    channel: RTCDataChannel,
    isReliable: boolean,
  ): void {
    channel.binaryType = 'arraybuffer'

    if (isReliable) {
      ctx.reliable = channel
    }
    else {
      ctx.unreliable = channel
    }

    channel.onopen = () => {
      if (isReliable && !ctx.connected) {
        ctx.connected = true
        this.onPeerJoin?.(remoteId)
      }
    }

    channel.onmessage = (event) => {
      if (!(event.data instanceof ArrayBuffer))
        return
      const frame = new Uint8Array(event.data)
      if (frame.length < 2)
        return

      const packetKind = frame[0]

      if (packetKind === 0) {
        this.onPacket?.(remoteId, frame.slice(1))
        return
      }

      if (packetKind === 1 && frame.length > 13) {
        const view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength)
        let idHex = ''
        for (let i = 1; i < 9; i++) {
          idHex += (frame[i] ?? 0).toString(16).padStart(2, '0')
        }
        const index = view.getUint16(9, false)
        const total = view.getUint16(11, false)
        const chunkData = frame.slice(13)
        if (total === 0 || index >= total || total > MAX_INCOMING_CHUNKS || chunkData.length > this.CHUNK_LIMIT)
          return

        this.pruneIncomingChunks()

        let entry = this.incomingChunks.get(idHex)
        if (!entry) {
          if (this.incomingChunks.size >= MAX_INCOMING_MESSAGES) {
            const oldestKey = this.incomingChunks.keys().next().value
            if (oldestKey !== undefined)
              this.incomingChunks.delete(oldestKey)
          }
          entry = {
            total,
            received: 0,
            parts: [],
            bytes: 0,
            updatedAt: Date.now(),
          }
          this.incomingChunks.set(idHex, entry)
        }
        if (entry.total !== total)
          return

        if (!entry.parts[index]) {
          entry.parts[index] = chunkData
          entry.received++
          entry.bytes += chunkData.length
          entry.updatedAt = Date.now()
        }

        if (entry.received === entry.total) {
          this.incomingChunks.delete(idHex)
          let totalLen = 0
          for (const p of entry.parts) {
            if (p)
              totalLen += p.length
          }
          const full = new Uint8Array(totalLen)
          let offset = 0
          for (const p of entry.parts) {
            if (p) {
              full.set(p, offset)
              offset += p.length
            }
          }
          this.onPacket?.(remoteId, full)
        }
      }
    }

    channel.onclose = () => {
      if (isReliable) {
        this.removePeer(remoteId)
      }
    }
  }

  private removePeer(remoteId: string): void {
    const ctx = this.peers.get(remoteId)
    if (!ctx)
      return

    if (ctx.disconnectTimer !== null) {
      clearTimeout(ctx.disconnectTimer)
      ctx.disconnectTimer = null
    }
    this.peers.delete(remoteId)
    ctx.reliable?.close()
    ctx.unreliable?.close()
    ctx.pc.close()

    if (ctx.connected) {
      this.onPeerLeave?.(remoteId)
    }
  }
}
