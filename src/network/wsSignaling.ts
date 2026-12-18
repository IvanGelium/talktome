// src/network/wsSignaling.ts
import type { SignalingTransport, SignalMessage } from '@/types/network'

export class WsSignaling implements SignalingTransport {
  private ws: WebSocket | null = null
  private handler: ((msg: SignalMessage) => void) | null = null
  private encoder = new TextEncoder()
  private decoder = new TextDecoder()
  private topicHash = ''
  private myPeerId = ''
  private closedByUser = false
  private reconnectTimer: number | null = null
  private pendingMessages: SignalMessage[] = []

  private static readonly MAX_PENDING_MESSAGES = 100

  constructor(private readonly baseUrl: string) {}

  onMessage(handler: (msg: SignalMessage) => void): void {
    this.handler = handler
  }

  connect(topicHash: string, myPeerId: string): Promise<void> {
    this.topicHash = topicHash
    this.myPeerId = myPeerId
    this.closedByUser = false

    return this.openSocket()
  }

  private openSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      const url = new URL(this.baseUrl)
      url.searchParams.set('topic', this.topicHash)

      const ws = new WebSocket(url.toString())
      ws.binaryType = 'arraybuffer'
      this.ws = ws

      ws.onopen = () => {
        // Анонсируем себя всем, кто уже сидит в комнате
        this.send({ kind: 'hello', from: this.myPeerId })
        this.flushPendingMessages()
        resolve()
      }

      ws.onerror = (err) => {
        if (ws.readyState !== WebSocket.OPEN) {
          reject(err)
        }
      }

      ws.onmessage = (event) => {
        if (!(event.data instanceof ArrayBuffer))
          return
        try {
          const text = this.decoder.decode(new Uint8Array(event.data))
          const msg = JSON.parse(text) as SignalMessage

          // Игнорируем чужие приватные сигналы и свои собственные эхо-пакеты
          if (msg.from === this.myPeerId)
            return
          if (msg.to && msg.to !== this.myPeerId)
            return

          this.handler?.(msg)
        }
        catch {
          // Игнорируем некорректные фреймы
        }
      }

      ws.onclose = () => {
        const isCurrentSocket = this.ws === ws
        if (isCurrentSocket)
          this.ws = null
        if (isCurrentSocket && !this.closedByUser) {
          this.scheduleReconnect()
        }
      }
    })
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer !== null)
      return
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null
      if (!this.closedByUser) {
        void this.openSocket().catch(() => this.scheduleReconnect())
      }
    }, 2500)
  }

  send(msg: SignalMessage): void {
    if (this.closedByUser)
      return

    if (this.ws?.readyState === WebSocket.OPEN) {
      const bytes = this.encoder.encode(JSON.stringify(msg))
      this.ws.send(bytes)
      return
    }

    this.pendingMessages.push(msg)
    if (this.pendingMessages.length > WsSignaling.MAX_PENDING_MESSAGES)
      this.pendingMessages.shift()
  }

  private flushPendingMessages(): void {
    if (this.ws?.readyState !== WebSocket.OPEN || this.pendingMessages.length === 0)
      return

    const messages = this.pendingMessages.splice(0)
    for (const message of messages) {
      const bytes = this.encoder.encode(JSON.stringify(message))
      this.ws.send(bytes)
    }
  }

  disconnect(): void {
    this.closedByUser = true
    this.pendingMessages = []
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    this.ws?.close()
    this.ws = null
  }
}
