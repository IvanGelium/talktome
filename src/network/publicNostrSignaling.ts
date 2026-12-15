import type { SignalingTransport, SignalMessage } from '@/types/network'
// src/network/publicNostrSignaling.ts
import { CryptoEngine } from '../core/crypto'

const DEFAULT_NOSTR_RELAYS = [
  'wss://relay.damus.io',
  'wss://nos.lol',
  'wss://relay.snort.social',
]

// Ephemeral kind (не сохраняется в БД реле, только ретранслируется онлайн)
const NOSTR_EPHEMERAL_KIND = 29333

export class PublicNostrSignaling implements SignalingTransport {
  private sockets = new Map<string, WebSocket>()
  private seenEvents = new Set<string>()
  private handler: ((msg: SignalMessage) => void) | null = null
  private topicHash = ''
  private myPeerId = ''
  private subId = ''
  private closedByUser = false
  private encoder = new TextEncoder()
  private decoder = new TextDecoder()

  constructor(
    private readonly groupKey: CryptoKey,
    private readonly relayUrls: string[] = DEFAULT_NOSTR_RELAYS,
  ) {}

  onMessage(handler: (msg: SignalMessage) => void): void {
    this.handler = handler
  }

  async connect(topicHash: string, myPeerId: string): Promise<void> {
    this.topicHash = topicHash
    this.myPeerId = myPeerId
    this.subId = crypto.randomUUID().slice(0, 12)
    this.closedByUser = false

    const connectPromises = this.relayUrls.map(url => this.connectRelay(url))
    // Ждем подключения хотя бы к одному живому реле
    await Promise.any(connectPromises)

    // Анонсируем вход в комнату
    this.send({ kind: 'hello', from: this.myPeerId })
  }

  private connectRelay(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url)

      ws.onopen = () => {
        this.sockets.set(url, ws)
        // Подписываемся на эфемерные события текущего топика (начиная с текущего момента)
        const since = Math.floor(Date.now() / 1000) - 5
        const req = JSON.stringify([
          'REQ',
          this.subId,
          {
            'kinds': [NOSTR_EPHEMERAL_KIND],
            '#t': [this.topicHash],
            since,
          },
        ])
        ws.send(req)
        resolve()
      }

      ws.onerror = () => {
        if (ws.readyState !== WebSocket.OPEN) {
          reject(new Error(`Failed to connect to relay ${url}`))
        }
      }

      ws.onmessage = (event) => {
        if (typeof event.data !== 'string')
          return
        void this.handleRawFrame(event.data)
      }

      ws.onclose = () => {
        this.sockets.delete(url)
        if (!this.closedByUser) {
          window.setTimeout(() => {
            if (!this.closedByUser) {
              void this.connectRelay(url).catch(() => {})
            }
          }, 4000)
        }
      }
    })
  }

  private async handleRawFrame(raw: string): Promise<void> {
    try {
      const parsed = JSON.parse(raw) as unknown[]
      if (!Array.isArray(parsed) || parsed[0] !== 'EVENT' || !parsed[2])
        return

      const ev = parsed[2] as { id?: string, content?: string }
      if (!ev.id || !ev.content)
        return

      // Отсекаем дубликаты, пришедшие с разных реле
      if (this.seenEvents.has(ev.id))
        return
      this.seenEvents.add(ev.id)
      if (this.seenEvents.size > 1000) {
        const first = this.seenEvents.values().next().value
        if (first)
          this.seenEvents.delete(first)
      }

      // Расшифровываем полезную нагрузку ключом группы
      const cipherBytes = CryptoEngine.fromBase64Url(ev.content)
      const plainBytes = await CryptoEngine.decryptPayload(this.groupKey, cipherBytes)
      const msg = JSON.parse(this.decoder.decode(plainBytes)) as SignalMessage

      if (msg.from === this.myPeerId)
        return
      if (msg.to && msg.to !== this.myPeerId)
        return

      this.handler?.(msg)
    }
    catch {
      // Игнорируем чужие или поврежденные события
    }
  }

  send(msg: SignalMessage): void {
    void this.encryptAndPublish(msg)
  }

  private async encryptAndPublish(msg: SignalMessage): Promise<void> {
    const plainBytes = this.encoder.encode(JSON.stringify(msg))
    const cipherBytes = await CryptoEngine.encryptPayload(this.groupKey, plainBytes)
    const content = CryptoEngine.toBase64Url(cipherBytes)

    const createdAt = Math.floor(Date.now() / 1000)
    // Используем валидный одноразовый pubkey-заглушку для реле (настоящая криптопроверка идет в PacketCodec)
    const ephemPubkey = this.myPeerId.slice(0, 64).padEnd(64, '0')
    const tags = [
      ['t', this.topicHash],
    ]

    // Считаем SHA-256 ID события по спецификации Nostr (NIP-01)
    const serialized = JSON.stringify([
      0,
      ephemPubkey,
      createdAt,
      NOSTR_EPHEMERAL_KIND,
      tags,
      content,
    ])
    const idHash = await crypto.subtle.digest('SHA-256', this.encoder.encode(serialized))
    const idHex = Array.from(new Uint8Array(idHash))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')

    // Для kind 29333 без жесткого NIP-01 или с пустой подписью большинство публичных реле принимают фрейм,
    // либо можно подписать через schnorr (при необходимости). Если реле требует sig — формируем 64-байтный hex:
    const dummySig = '0'.repeat(128)

    const frame = JSON.stringify([
      'EVENT',
      {
        id: idHex,
        pubkey: ephemPubkey,
        created_at: createdAt,
        kind: NOSTR_EPHEMERAL_KIND,
        tags,
        content,
        sig: dummySig,
      },
    ])

    for (const ws of this.sockets.values()) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(frame)
      }
    }
  }

  disconnect(): void {
    this.closedByUser = true
    for (const ws of this.sockets.values()) {
      ws.close()
    }
    this.sockets.clear()
    this.seenEvents.clear()
  }
}
