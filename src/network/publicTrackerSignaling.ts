import type { SignalingTransport, SignalMessage } from '@/types/network'
import { CryptoEngine } from '../core/crypto'

const DEFAULT_PUBLIC_TRACKERS = [
  'wss://https://openwebtorrent.com',
  'wss://tracker.webtorrent.dev',
  'wss://tracker.files.fm:7073/announce',
]

export class PublicTrackerSignaling implements SignalingTransport {
  private sockets = new Map<string, WebSocket>()
  private seenSignals = new Set<string>()
  private handler: ((msg: SignalMessage) => void) | null = null
  private infoHash = ''
  private myPeerId = ''
  private trackerPeerId = ''
  private closedByUser = false
  private announceTimer: number | null = null
  private encoder = new TextEncoder()
  private decoder = new TextDecoder()
  private pendingMessages: SignalMessage[] = []

  private static readonly MAX_PENDING_MESSAGES = 100

  constructor(
    private readonly groupKey: CryptoKey,
    private readonly trackerUrls: string[] = DEFAULT_PUBLIC_TRACKERS,
  ) {
    // WebTorrent требует ровно 20-символьный peer_id
    this.trackerPeerId = `-TM0001-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`
  }

  onMessage(handler: (msg: SignalMessage) => void): void {
    this.handler = handler
  }

  async connect(topicHash: string, myPeerId: string): Promise<void> {
    this.myPeerId = myPeerId
    // WebTorrent ожидает 20-байтный info_hash (берем первые 20 символов хэша)
    this.infoHash = topicHash.slice(0, 20).padEnd(20, '0')
    this.closedByUser = false

    const tasks = this.trackerUrls.map(url => this.connectTracker(url))
    await Promise.any(tasks)

    this.send({ kind: 'hello', from: this.myPeerId })

    // Поддерживаем присутствие на трекере каждые 30 секунд
    this.announceTimer = window.setInterval(() => {
      this.send({ kind: 'hello', from: this.myPeerId })
    }, 30_000)
  }

  private connectTracker(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url)

      ws.onopen = () => {
        this.sockets.set(url, ws)
        this.flushPendingMessages()
        resolve()
      }

      ws.onerror = () => {
        if (ws.readyState !== WebSocket.OPEN) {
          reject(new Error(`Tracker unavailable: ${url}`))
        }
      }

      ws.onmessage = (event) => {
        if (typeof event.data !== 'string')
          return
        void this.handleTrackerMessage(event.data)
      }

      ws.onclose = () => {
        this.sockets.delete(url)
        if (!this.closedByUser) {
          window.setTimeout(() => {
            if (!this.closedByUser) {
              void this.connectTracker(url).catch(() => {})
            }
          }, 5000)
        }
      }
    })
  }

  private async handleTrackerMessage(raw: string): Promise<void> {
    try {
      const data = JSON.parse(raw) as {
        offer_id?: string
        offer?: { sdp?: string }
      }

      // Мы упаковываем зашифрованный SignalMessage в поле offer.sdp
      const encryptedPayload = data.offer?.sdp
      const msgId = data.offer_id
      if (!encryptedPayload || !msgId)
        return

      if (this.seenSignals.has(msgId))
        return
      this.seenSignals.add(msgId)
      if (this.seenSignals.size > 1000) {
        const first = this.seenSignals.values().next().value
        if (first)
          this.seenSignals.delete(first)
      }

      const cipherBytes = CryptoEngine.fromBase64Url(encryptedPayload)
      const plainBytes = await CryptoEngine.decryptPayload(this.groupKey, cipherBytes)
      const msg = JSON.parse(this.decoder.decode(plainBytes)) as SignalMessage

      if (msg.from === this.myPeerId)
        return
      if (msg.to && msg.to !== this.myPeerId)
        return

      this.handler?.(msg)
    }
    catch {
      // Игнорируем посторонний трафик трекера
    }
  }

  send(msg: SignalMessage): void {
    if (this.closedByUser)
      return
    if (![
      ...this.sockets.values(),
    ].some(ws => ws.readyState === WebSocket.OPEN)) {
      this.pendingMessages.push(msg)
      if (this.pendingMessages.length > PublicTrackerSignaling.MAX_PENDING_MESSAGES)
        this.pendingMessages.shift()
      return
    }
    void this.broadcastToTrackers(msg)
  }

  private flushPendingMessages(): void {
    if (this.pendingMessages.length === 0)
      return
    const messages = this.pendingMessages.splice(0)
    for (const message of messages) {
      void this.broadcastToTrackers(message)
    }
  }

  private async broadcastToTrackers(msg: SignalMessage): Promise<void> {
    const plainBytes = this.encoder.encode(JSON.stringify(msg))
    const cipherBytes = await CryptoEngine.encryptPayload(this.groupKey, plainBytes)
    const encoded = CryptoEngine.toBase64Url(cipherBytes)
    const offerId = crypto.randomUUID().slice(0, 20)

    const frame = JSON.stringify({
      action: 'announce',
      info_hash: this.infoHash,
      peer_id: this.trackerPeerId,
      numwant: 10,
      offers: [
        {
          offer_id: offerId,
          offer: { type: 'offer', sdp: encoded },
        },
      ],
    })

    for (const ws of this.sockets.values()) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(frame)
      }
    }
  }

  disconnect(): void {
    this.closedByUser = true
    this.pendingMessages = []
    if (this.announceTimer !== null) {
      clearInterval(this.announceTimer)
      this.announceTimer = null
    }
    for (const ws of this.sockets.values()) {
      ws.close()
    }
    this.sockets.clear()
    this.seenSignals.clear()
  }
}
