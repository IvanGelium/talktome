import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WsSignaling } from '@/network/wsSignaling'

const encoder = new TextEncoder()
const decoder = new TextDecoder()

class FakeWebSocket {
  static readonly CONNECTING = 0
  static readonly OPEN = 1
  static readonly CLOSING = 2
  static readonly CLOSED = 3

  readyState = FakeWebSocket.CONNECTING
  binaryType = 'blob'
  sent: string[] = []
  onopen: (() => void) | null = null
  onerror: ((event: Event) => void) | null = null
  onmessage: ((event: MessageEvent) => void) | null = null
  onclose: (() => void) | null = null

  constructor(public readonly url: string) {}

  send(data: ArrayBufferView) {
    this.sent.push(decoder.decode(data))
  }

  open() {
    this.readyState = FakeWebSocket.OPEN
    this.onopen?.()
  }

  serverClose() {
    this.readyState = FakeWebSocket.CLOSED
    this.onclose?.()
  }

  close() {
    this.serverClose()
  }

  receive(message: object) {
    const data = encoder.encode(JSON.stringify(message))
    this.onmessage?.({ data: data.buffer } as MessageEvent)
  }
}

let sockets: FakeWebSocket[] = []

beforeEach(() => {
  sockets = []
  vi.stubGlobal('WebSocket', class extends FakeWebSocket {
    constructor(url: string) {
      super(url)
      sockets.push(this)
    }
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('wsSignaling send queue', () => {
  it('sends the hello first and flushes messages queued before the socket opens', async () => {
    const signaling = new WsSignaling('wss://example.test')
    const connected = signaling.connect('topic', 'me')
    const socket = sockets[0]!
    const offer = {
      kind: 'offer' as const,
      from: 'me',
      to: 'peer',
      sdp: { type: 'offer' as const, sdp: 'offer-sdp' },
    }

    signaling.send(offer)
    expect(socket.sent).toEqual([])

    socket.open()
    await connected

    expect(socket.sent.map(data => JSON.parse(data))).toEqual([
      { kind: 'hello', from: 'me' },
      offer,
    ])
    signaling.disconnect()
  })

  it('queues signaling messages during reconnect and flushes them after reopening', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('window', {
      setTimeout: (callback: TimerHandler, delay?: number) => globalThis.setTimeout(callback, delay),
      clearTimeout: (id: ReturnType<typeof setTimeout>) => globalThis.clearTimeout(id),
    })
    const signaling = new WsSignaling('wss://example.test')
    const connected = signaling.connect('topic', 'me')
    const firstSocket = sockets[0]!
    firstSocket.open()
    await connected

    firstSocket.serverClose()
    const ice = {
      kind: 'ice' as const,
      from: 'me',
      to: 'peer',
      candidate: { candidate: 'candidate' },
    }
    signaling.send(ice)

    expect(sockets).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(2500)
    expect(sockets).toHaveLength(2)

    sockets[1]?.open()
    expect(sockets[1]?.sent.map(data => JSON.parse(data))).toEqual([
      { kind: 'hello', from: 'me' },
      ice,
    ])
    signaling.disconnect()
  })
})
