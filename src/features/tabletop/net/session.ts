import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type {
  TabletopAssetData,
  TabletopAssetRequest,
  TabletopCommit,
  TabletopNetMessage,
  TabletopPeekEnd,
  TabletopPeekRequest,
  TabletopPeekResult,
  TabletopPeekReveal,
  TabletopPeekStateMessage,
  TabletopPeekUpdate,
  TabletopReject,
  TabletopSessionReset,
  TabletopSnapshot,
  TabletopSyncRequest,
} from '@/features/tabletop/net/protocol'
import type { HandItem, TabletopPeekPair, TabletopSession } from '@/features/tabletop/types/session'
import { useToast } from '@/composables/useToast'
import { playTabletopAttentionSound } from '@/features/tabletop/audio/tabletopSounds'
import { TtApp } from '@/features/tabletop/engine/app'
import {
  getFreePlayerSlot,
  getHandsForPeerView,
  getPlayerSlot,
  getPlayerSlotById,
} from '@/features/tabletop/model/playerSlots'
import { TABLETOP_PROTOCOL_VERSION } from '@/features/tabletop/net/protocol'
import { t } from '@/i18n'
import { mediaDbService } from '@/services/db/mediaDb'
import { sendTabletopPacket } from '@/services/rtc'

const INTENT_TIMEOUT_MS = 5000
const SYNC_RETRY_MS = 1500
const ASSET_RETRY_MS = 5000
const MAX_SHARED_ASSET_BYTES = 12 * 1024 * 1024

interface PendingIntent {
  resolve: (command: TabletopCommand | null) => void
  timer: ReturnType<typeof setTimeout>
}

interface Connection {
  sessionId: string
  hostPeerId: string
  localPeerId: string
  localNickname: string
  localAvatarId: string
  isHost: boolean
  hostEpoch: number
  latestPeekRequestId: string | null
  assetRequests: Map<string, { requestId: string, timer: ReturnType<typeof setTimeout> }>
  pendingIntents: Map<string, PendingIntent>
  pendingHostRequests: Map<string, string>
  bufferedCommits: Map<number, TabletopCommit>
  syncing: boolean
  syncRequestId: string | null
  syncTimer: ReturnType<typeof setTimeout> | null
}

let connection: Connection | null = null
let hostPeeks = new Map<string, string>()
/** Кто какую руку сейчас смотрит — для живого обновления содержимого. */
let hostPeekViews = new Map<string, string>()
const toast = useToast()

function newRequestId(): string {
  return crypto.randomUUID()
}

function clearSyncTimer(conn: Connection): void {
  if (conn.syncTimer !== null) {
    clearTimeout(conn.syncTimer)
    conn.syncTimer = null
  }
}

function clearAssetRequests(conn: Connection): void {
  for (const request of conn.assetRequests.values())
    clearTimeout(request.timer)
  conn.assetRequests.clear()
}

function resolvePending(
  conn: Connection,
  requestId: string | undefined,
  command: TabletopCommand | null,
): void {
  if (!requestId)
    return
  const pending = conn.pendingIntents.get(requestId)
  if (!pending)
    return
  clearTimeout(pending.timer)
  conn.pendingIntents.delete(requestId)
  pending.resolve(command)
}

function resetPending(conn: Connection): void {
  for (const pending of conn.pendingIntents.values()) {
    clearTimeout(pending.timer)
    pending.resolve(null)
  }
  conn.pendingIntents.clear()
  conn.pendingHostRequests.clear()
}

function isMessageForConnection(message: TabletopNetMessage): boolean {
  return Boolean(connection && message.sessionId === connection.sessionId)
}

function isTabletopAssetKey(session: TabletopSession, assetKey: string): boolean {
  return session.fields.some(field => field.fieldAssetKey === assetKey)
    || session.frames.some(frame => frame.front.imageAssetKey === assetKey || frame.back.imageAssetKey === assetKey)
    || session.playerSlots.some(slot => slot.avatarId === assetKey)
}

function getHostPeekPairs(): TabletopPeekPair[] {
  const session = TtApp.state.session
  if (!session)
    return []
  return [...hostPeeks]
    .filter(([actorSlotId, targetSlotId]) => (
      session.playerSlots.some(slot => slot.slotId === actorSlotId)
      && session.playerSlots.some(slot => slot.slotId === targetSlotId)
    ))
    .map(([actorSlotId, targetSlotId]) => ({ actorSlotId, targetSlotId }))
}

function peekPairKey(pair: TabletopPeekPair): string {
  return `${pair.actorSlotId}:${pair.targetSlotId}`
}

function hasNewForeignPeek(
  previous: TabletopPeekPair[],
  next: TabletopPeekPair[],
  localSlotId: string | null,
): boolean {
  const previousKeys = new Set(previous.map(pairKey => peekPairKey(pairKey)))
  return next.some(pair => pair.actorSlotId !== localSlotId && !previousKeys.has(peekPairKey(pair)))
}

function broadcastPeekState(): void {
  const conn = connection
  if (!conn?.isHost)
    return
  const peeks = getHostPeekPairs()
  const session = TtApp.state.session
  const localSlotId = session
    ? getPlayerSlot(session, conn.localPeerId)?.slotId ?? null
    : null
  const shouldPlayAttention = hasNewForeignPeek(TtApp.state.peek.active, peeks, localSlotId)
  TtApp.state.peek.active = peeks
  sendTabletopPacket({
    v: TABLETOP_PROTOCOL_VERSION,
    kind: 'peek_state',
    sessionId: conn.sessionId,
    peeks,
  } satisfies TabletopPeekStateMessage)
  if (shouldPlayAttention)
    playTabletopAttentionSound()
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(typeof reader.result === 'string'
      ? reader.result
      : '')
    reader.onerror = () => reject(reader.error ?? new Error(t('tabletop.failed_to_read_asset')))
    reader.readAsDataURL(blob)
  })
}

function dataUrlToBlob(dataUrl: string, fallbackMime: string): Blob {
  const comma = dataUrl.indexOf(',')
  if (comma === -1)
    throw new Error(t('tabletop.incorrect_data_url'))
  const meta = dataUrl.slice(0, comma)
  const base64 = dataUrl.slice(comma + 1)
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++)
    bytes[i] = binary.charCodeAt(i)
  const mime = /^data:([^;,]+)/.exec(meta)?.[1] ?? fallbackMime
  return new Blob([bytes], { type: mime })
}

export function requestTabletopAsset(assetKey: string): void {
  const conn = connection
  const session = TtApp.state.session
  if (!conn || !session || !assetKey || !isTabletopAssetKey(session, assetKey))
    return
  if (conn.assetRequests.has(assetKey))
    return

  const requestId = newRequestId()
  const timer = setTimeout(() => {
    if (conn.assetRequests.get(assetKey)?.requestId === requestId)
      conn.assetRequests.delete(assetKey)
  }, ASSET_RETRY_MS)
  conn.assetRequests.set(assetKey, { requestId, timer })
  sendTabletopPacket({
    v: TABLETOP_PROTOCOL_VERSION,
    kind: 'asset_request',
    sessionId: conn.sessionId,
    requestId,
    assetKey,
  } satisfies TabletopAssetRequest)
}

async function handleAssetRequest(peerId: string, message: TabletopAssetRequest): Promise<void> {
  const session = TtApp.state.session
  if (!session || !isTabletopAssetKey(session, message.assetKey))
    return
  const blob = await mediaDbService.getAssetBlob(message.assetKey)
  if (!blob || blob.size > MAX_SHARED_ASSET_BYTES)
    return
  try {
    const dataUrl = await blobToDataUrl(blob)
    if (connection?.sessionId !== message.sessionId)
      return
    sendTabletopPacket({
      v: TABLETOP_PROTOCOL_VERSION,
      kind: 'asset_data',
      sessionId: message.sessionId,
      requestId: message.requestId,
      assetKey: message.assetKey,
      mimeType: blob.type || 'application/octet-stream',
      dataUrl,
    } satisfies TabletopAssetData, peerId)
  }
  catch (error) {
    console.warn('[Tabletop] Не удалось отдать ассет:', error)
  }
}

async function handleAssetData(conn: Connection, message: TabletopAssetData): Promise<void> {
  const pending = conn.assetRequests.get(message.assetKey)
  if (!pending || pending.requestId !== message.requestId || !message.dataUrl)
    return
  try {
    const blob = dataUrlToBlob(message.dataUrl, message.mimeType || 'application/octet-stream')
    await mediaDbService.saveAsset(message.assetKey, message.assetKey, 'app', blob)
    if (conn.assetRequests.get(message.assetKey)?.requestId === message.requestId) {
      clearTimeout(pending.timer)
      conn.assetRequests.delete(message.assetKey)
    }
  }
  catch (error) {
    console.warn('[Tabletop] Не удалось принять ассет:', error)
  }
}

function pickRandomCardIndex(hand: HandItem[]): number | null {
  if (hand.length === 0)
    return null
  const cardIndexes = hand
    .map((item, index) => item.entityType === 'card'
      ? index
      : -1)
    .filter(index => index >= 0)
  const pool = cardIndexes.length > 0
    ? cardIndexes
    : hand.map((_, index) => index)
  return pool[Math.floor(Math.random() * pool.length)] ?? null
}

export function requestTabletopPeek(targetSlotId: string, mode: 'all' | 'random' = 'all'): void {
  const conn = connection
  const session = TtApp.state.session
  if (!conn || !session)
    return
  const actorSlot = getPlayerSlot(session, conn.localPeerId)
  const targetSlot = getPlayerSlotById(session, targetSlotId)
  if (!actorSlot || !targetSlot || !targetSlot.peerId || actorSlot.slotId === targetSlotId)
    return

  if (conn.isHost) {
    if (hostPeeks.delete(actorSlot.slotId))
      broadcastPeekState()
    hostPeekViews.set(actorSlot.slotId, targetSlotId)
    const hand = JSON.parse(JSON.stringify(session.hands[targetSlotId] ?? [])) as HandItem[]
    TtApp.state.peek.targetSlotId = targetSlotId
    TtApp.state.peek.hand = hand
    TtApp.state.peek.loading = false
    TtApp.state.peek.mode = mode
    TtApp.state.peek.revealedItemIds = []
    TtApp.state.peek.randomIndex = mode === 'random'
      ? pickRandomCardIndex(hand)
      : null
    conn.latestPeekRequestId = null
    return
  }

  const requestId = newRequestId()
  conn.latestPeekRequestId = requestId
  TtApp.state.peek.targetSlotId = targetSlotId
  TtApp.state.peek.hand = null
  TtApp.state.peek.loading = true
  TtApp.state.peek.mode = mode
  TtApp.state.peek.revealedItemIds = []
  TtApp.state.peek.randomIndex = null
  sendTabletopPacket({
    v: TABLETOP_PROTOCOL_VERSION,
    kind: 'peek_request',
    sessionId: conn.sessionId,
    requestId,
    targetSlotId,
  } satisfies TabletopPeekRequest)
}

/** Открытие скрытой карты — это и есть подглядывание: именно здесь включаем сигнал. */
export function notifyTabletopPeekReveal(targetSlotId: string): void {
  const conn = connection
  const session = TtApp.state.session
  if (!conn || !session)
    return
  const actorSlot = getPlayerSlot(session, conn.localPeerId)
  const targetSlot = getPlayerSlotById(session, targetSlotId)
  if (!actorSlot || !targetSlot?.peerId || actorSlot.slotId === targetSlotId)
    return
  if (conn.isHost) {
    hostPeekViews.set(actorSlot.slotId, targetSlotId)
    hostPeeks.set(actorSlot.slotId, targetSlotId)
    broadcastPeekState()
    return
  }
  sendTabletopPacket({
    v: TABLETOP_PROTOCOL_VERSION,
    kind: 'peek_reveal',
    sessionId: conn.sessionId,
    targetSlotId,
  } satisfies TabletopPeekReveal)
}

export function stopTabletopPeek(): void {
  const conn = connection
  const session = TtApp.state.session
  if (!conn || !session) {
    TtApp.clearPeekState()
    return
  }
  const actorSlot = getPlayerSlot(session, conn.localPeerId)
  conn.latestPeekRequestId = null
  TtApp.state.peek.targetSlotId = null
  TtApp.state.peek.hand = null
  TtApp.state.peek.loading = false
  TtApp.state.peek.mode = 'all'
  TtApp.state.peek.revealedItemIds = []
  TtApp.state.peek.randomIndex = null
  if (conn.isHost) {
    if (actorSlot)
      hostPeekViews.delete(actorSlot.slotId)
    if (actorSlot && hostPeeks.delete(actorSlot.slotId))
      broadcastPeekState()
    return
  }
  sendTabletopPacket({
    v: TABLETOP_PROTOCOL_VERSION,
    kind: 'peek_end',
    sessionId: conn.sessionId,
  } satisfies TabletopPeekEnd)
}

function handlePeekRequest(conn: Connection, peerId: string, message: TabletopPeekRequest): void {
  const session = TtApp.state.session
  if (!session)
    return
  const actorSlot = getPlayerSlot(session, peerId)
  const targetSlot = getPlayerSlotById(session, message.targetSlotId)
  let error: string | undefined
  if (!actorSlot)
    error = t('tabletop.you_don_t_have_a_seat_at_this_table')
  else if (!targetSlot || !targetSlot.peerId)
    error = t('tabletop.player_not_found_at_table')
  else if (actorSlot.slotId === targetSlot.slotId)
    error = t('tabletop.you_can_t_peek_at_yourself')

  if (error) {
    sendTabletopPacket({
      v: TABLETOP_PROTOCOL_VERSION,
      kind: 'peek_result',
      sessionId: conn.sessionId,
      requestId: message.requestId,
      targetSlotId: message.targetSlotId,
      hand: [],
      error,
    } satisfies TabletopPeekResult, peerId)
    return
  }

  hostPeekViews.set(actorSlot!.slotId, targetSlot!.slotId)
  if (hostPeeks.delete(actorSlot!.slotId))
    broadcastPeekState()
  sendTabletopPacket({
    v: TABLETOP_PROTOCOL_VERSION,
    kind: 'peek_result',
    sessionId: conn.sessionId,
    requestId: message.requestId,
    targetSlotId: targetSlot!.slotId,
    hand: JSON.parse(JSON.stringify(session.hands[targetSlot!.slotId] ?? [])),
  } satisfies TabletopPeekResult, peerId)
}

function handlePeekReveal(conn: Connection, peerId: string, message: TabletopPeekReveal): void {
  const session = TtApp.state.session
  if (!session)
    return
  const actorSlot = getPlayerSlot(session, peerId)
  const targetSlot = getPlayerSlotById(session, message.targetSlotId)
  if (!actorSlot || !targetSlot?.peerId || actorSlot.slotId === targetSlot.slotId)
    return
  hostPeekViews.set(actorSlot.slotId, targetSlot.slotId)
  hostPeeks.set(actorSlot.slotId, targetSlot.slotId)
  broadcastPeekState()
}

function handlePeekEnd(conn: Connection, peerId: string): void {
  const session = TtApp.state.session
  const actorSlot = session
    ? getPlayerSlot(session, peerId)
    : undefined
  if (actorSlot)
    hostPeekViews.delete(actorSlot.slotId)
  if (actorSlot && hostPeeks.delete(actorSlot.slotId))
    broadcastPeekState()
}

function handlePeekUpdate(conn: Connection, message: TabletopPeekUpdate): void {
  if (TtApp.state.peek.targetSlotId !== message.targetSlotId)
    return
  TtApp.state.peek.hand = message.hand
  const ids = new Set(message.hand.map(item => item.id))
  TtApp.state.peek.revealedItemIds = TtApp.state.peek.revealedItemIds.filter(id => ids.has(id))
  if (TtApp.state.peek.mode === 'random' && TtApp.state.peek.randomIndex !== null && message.hand.length > 0)
    TtApp.state.peek.randomIndex = Math.min(TtApp.state.peek.randomIndex, message.hand.length - 1)
}

function handlePeekResult(conn: Connection, message: TabletopPeekResult): void {
  if (conn.latestPeekRequestId !== message.requestId)
    return
  conn.latestPeekRequestId = null
  TtApp.state.peek.loading = false
  if (message.error) {
    TtApp.state.peek.targetSlotId = null
    TtApp.state.peek.hand = null
    TtApp.state.peek.mode = 'all'
    TtApp.state.peek.revealedItemIds = []
    TtApp.state.peek.randomIndex = null
    toast.show(message.error, 'error')
    return
  }
  if (TtApp.state.peek.targetSlotId !== message.targetSlotId)
    return
  TtApp.state.peek.hand = message.hand
  TtApp.state.peek.revealedItemIds = []
  TtApp.state.peek.randomIndex = TtApp.state.peek.mode === 'random'
    ? pickRandomCardIndex(message.hand)
    : null
}

function handlePeekState(conn: Connection, message: TabletopPeekStateMessage): void {
  if (!conn || message.sessionId !== conn.sessionId)
    return
  const session = TtApp.state.session
  const localSlotId = session
    ? getPlayerSlot(session, conn.localPeerId)?.slotId ?? null
    : null
  const shouldPlayAttention = hasNewForeignPeek(TtApp.state.peek.active, message.peeks, localSlotId)
  TtApp.state.peek.active = message.peeks
  if (shouldPlayAttention)
    playTabletopAttentionSound()
}

/** Разослать актуальное содержимое рук тем, кто сейчас смотрит чужую руку. */
function pushPeekUpdates(): void {
  const conn = connection
  const session = TtApp.state.session
  if (!conn?.isHost || !session)
    return
  for (const [actorSlotId, targetSlotId] of hostPeekViews) {
    const actorSlot = getPlayerSlotById(session, actorSlotId)
    if (!actorSlot?.peerId || actorSlot.peerId === conn.localPeerId)
      continue
    sendTabletopPacket({
      v: TABLETOP_PROTOCOL_VERSION,
      kind: 'peek_update',
      sessionId: conn.sessionId,
      targetSlotId,
      hand: JSON.parse(JSON.stringify(session.hands[targetSlotId] ?? [])) as HandItem[],
    } satisfies TabletopPeekUpdate, actorSlot.peerId)
  }
}

function createNetworkAdapter(): NonNullable<Parameters<typeof TtApp.setNetworkAdapter>[0]> {
  return {
    get isHost() {
      return connection?.isHost ?? false
    },

    pushPeekUpdates() {
      pushPeekUpdates()
    },

    submitIntent(cmd: TabletopCommand): Promise<TabletopCommand | null> {
      const conn = connection
      if (!conn || conn.isHost)
        return Promise.resolve(null)

      const requestId = newRequestId()
      return new Promise<TabletopCommand | null>((resolve) => {
        const timer = setTimeout(() => {
          if (conn.pendingIntents.delete(requestId)) {
            resolve(null)
            if (connection === conn)
              requestSnapshot()
          }
        }, INTENT_TIMEOUT_MS)
        conn.pendingIntents.set(requestId, { resolve, timer })
        sendTabletopPacket({
          v: TABLETOP_PROTOCOL_VERSION,
          kind: 'intent',
          sessionId: conn.sessionId,
          requestId,
          command: cmd,
        })
      })
    },

    broadcastCommit(cmd: TabletopCommand, actorPeerId: string, requestId?: string): void {
      const conn = connection
      const session = TtApp.state.session
      if (!conn?.isHost || !session)
        return
      sendTabletopPacket({
        v: TABLETOP_PROTOCOL_VERSION,
        kind: 'commit',
        sessionId: conn.sessionId,
        hostEpoch: session.hostEpoch,
        revision: session.revision,
        actorPeerId,
        requestId,
        command: cmd,
      })
      if (requestId)
        conn.pendingHostRequests.delete(requestId)
      if (cmd.type === 'assign_slot') {
        let changed = false
        for (const [actorSlotId, targetSlotId] of hostPeeks) {
          if (actorSlotId === cmd.slotId || targetSlotId === cmd.slotId) {
            hostPeeks.delete(actorSlotId)
            changed = true
          }
        }
        for (const [actorSlotId, targetSlotId] of hostPeekViews) {
          if (actorSlotId === cmd.slotId || targetSlotId === cmd.slotId)
            hostPeekViews.delete(actorSlotId)
        }
        if (changed)
          broadcastPeekState()
      }
    },

    rejectIntent(requestId: string, reason: string): void {
      const conn = connection
      if (!conn?.isHost)
        return
      const targetPeerId = conn.pendingHostRequests.get(requestId)
      conn.pendingHostRequests.delete(requestId)
      if (targetPeerId) {
        sendTabletopPacket({
          v: TABLETOP_PROTOCOL_VERSION,
          kind: 'reject',
          sessionId: conn.sessionId,
          requestId,
          reason,
        }, targetPeerId)
      }
    },

    requestAsset(assetKey: string): void {
      requestTabletopAsset(assetKey)
    },
  }
}

function configureConnection(params: {
  sessionId: string
  hostPeerId: string
  localPeerId: string
  localNickname: string
  localAvatarId: string
  isHost: boolean
  hostEpoch: number
}): Connection {
  connection = {
    ...params,
    pendingIntents: new Map(),
    pendingHostRequests: new Map(),
    bufferedCommits: new Map(),
    assetRequests: new Map(),
    latestPeekRequestId: null,
    syncing: false,
    syncRequestId: null,
    syncTimer: null,
  }
  TtApp.state.localPeerId = params.localPeerId
  TtApp.state.localNickname = params.localNickname
  TtApp.setNetworkAdapter(createNetworkAdapter())
  return connection
}

export function startHostingTabletop(params: {
  sessionId: string
  hostPeerId: string
  hostNickname: string
  hostAvatarId: string
}): void {
  stopTabletopNetworking()
  TtApp.initNewSession(params.hostPeerId, params.hostNickname, params.sessionId, params.hostAvatarId)
  const session = TtApp.state.session
  configureConnection({
    sessionId: params.sessionId,
    hostPeerId: params.hostPeerId,
    localPeerId: params.hostPeerId,
    localNickname: params.hostNickname,
    localAvatarId: params.hostAvatarId,
    isHost: true,
    hostEpoch: session?.hostEpoch ?? 1,
  })
}

export function joinTabletopSession(params: {
  sessionId: string
  hostPeerId: string
  localPeerId: string
  localNickname: string
  localAvatarId: string
}): void {
  stopTabletopNetworking()
  if (TtApp.state.session?.id !== params.sessionId)
    TtApp.clearSession()
  configureConnection({
    ...params,
    isHost: false,
    hostEpoch: 0,
  })
  requestSnapshot()
}

export function stopTabletopNetworking(): void {
  if (!connection) {
    TtApp.setNetworkAdapter(null)
    TtApp.clearSession()
    return
  }
  clearSyncTimer(connection)
  clearAssetRequests(connection)
  resetPending(connection)
  hostPeeks = new Map()
  hostPeekViews = new Map()
  connection = null
  TtApp.setNetworkAdapter(null)
  TtApp.clearSession()
}

function requestSnapshot(): void {
  const conn = connection
  if (!conn || conn.isHost)
    return
  if (conn.syncing)
    return

  const requestId = newRequestId()
  conn.syncRequestId = requestId
  conn.syncing = true
  sendTabletopPacket({
    v: TABLETOP_PROTOCOL_VERSION,
    kind: 'sync_request',
    sessionId: conn.sessionId,
    requestId,
    nickname: conn.localNickname,
    avatarId: conn.localAvatarId,
  } satisfies TabletopSyncRequest)
  clearSyncTimer(conn)
  conn.syncTimer = setTimeout(() => {
    if (connection !== conn)
      return
    conn.syncRequestId = null
    conn.syncing = false
    requestSnapshot()
  }, SYNC_RETRY_MS)
}

function snapshotFor(conn: Connection, targetPeerId: string): TabletopSession | null {
  const session = TtApp.state.session
  if (!session || session.id !== conn.sessionId)
    return null
  const snapshot = JSON.parse(JSON.stringify(session)) as TabletopSession
  snapshot.hands = getHandsForPeerView(snapshot, targetPeerId)
  // Личные броски мастера никогда не уходят другим игрокам, в том числе через снимок.
  snapshot.gmDiceHistory = []
  return snapshot
}

function ensurePeerSlot(conn: Connection, peerId: string, nickname: string, avatarId: string): boolean {
  const session = TtApp.state.session
  if (!session)
    return false
  const existingSlot = getPlayerSlot(session, peerId)
  if (existingSlot) {
    if (
      (nickname && existingSlot.nickname !== nickname)
      || (avatarId && existingSlot.avatarId !== avatarId)
    ) {
      void TtApp.dispatch({
        type: 'assign_slot',
        slotId: existingSlot.slotId,
        peerId,
        nickname: nickname || existingSlot.nickname,
        avatarId: avatarId || existingSlot.avatarId || 'dog',
      })
    }
    return true
  }
  const free = getFreePlayerSlot(session)
  if (!free)
    return false
  void TtApp.dispatch({
    type: 'assign_slot',
    slotId: free.slotId,
    peerId,
    nickname: nickname || t('tabletop.player_number', { number: (free.seatIndex + 1) }),
    avatarId: avatarId || 'dog',
  })
  return true
}

function sendSnapshot(conn: Connection, targetPeerId: string): void {
  const snapshot = snapshotFor(conn, targetPeerId)
  if (!snapshot)
    return
  const message: TabletopSnapshot = {
    v: TABLETOP_PROTOCOL_VERSION,
    kind: 'snapshot',
    sessionId: conn.sessionId,
    hostPeerId: conn.hostPeerId,
    hostEpoch: snapshot.hostEpoch,
    revision: snapshot.revision,
    session: snapshot,
  }
  sendTabletopPacket(message, targetPeerId)
  sendTabletopPacket({
    v: TABLETOP_PROTOCOL_VERSION,
    kind: 'peek_state',
    sessionId: conn.sessionId,
    peeks: getHostPeekPairs(),
  } satisfies TabletopPeekStateMessage, targetPeerId)
}

function applySnapshot(conn: Connection, message: TabletopSnapshot): void {
  if (message.session.id !== conn.sessionId)
    return
  if (conn.hostEpoch !== 0 && message.hostEpoch < conn.hostEpoch)
    return
  const current = TtApp.state.session
  if (
    current
    && current.id === message.sessionId
    && current.hostEpoch === message.hostEpoch
    && message.revision < current.revision
  ) {
    conn.syncing = false
    conn.syncRequestId = null
    clearSyncTimer(conn)
    drainBufferedCommits(conn)
    return
  }

  TtApp.applyAuthoritativeSnapshot(message.session)
  conn.hostEpoch = message.hostEpoch
  conn.syncing = false
  conn.syncRequestId = null
  clearSyncTimer(conn)

  for (const [revision, commit] of [...conn.bufferedCommits]) {
    if (revision <= message.revision) {
      conn.bufferedCommits.delete(revision)
      resolvePending(conn, commit.requestId, commit.command)
    }
  }
  drainBufferedCommits(conn)
}

function drainBufferedCommits(conn: Connection): void {
  const session = TtApp.state.session
  if (!session)
    return
  let expected = session.revision + 1
  while (conn.bufferedCommits.has(expected)) {
    const commit = conn.bufferedCommits.get(expected)!
    conn.bufferedCommits.delete(expected)
    if (commit.hostEpoch !== conn.hostEpoch)
      break
    TtApp.applyAuthoritativeCommit(commit.revision, commit.hostEpoch, commit.command)
    resolvePending(conn, commit.requestId, commit.command)
    if (commit.command.type === 'assign_slot')
      requestSnapshot()
    expected += 1
  }
  const hasGap = [
    ...conn.bufferedCommits.keys(),
  ].some(revision => revision > session.revision + 1)
  if (hasGap)
    requestSnapshot()
}

function handleCommit(conn: Connection, message: TabletopCommit): void {
  if (message.hostEpoch !== conn.hostEpoch && conn.hostEpoch !== 0)
    return
  if (conn.hostEpoch === 0) {
    // Первый commit может прийти раньше снимка; его применим после снимка.
    conn.bufferedCommits.set(message.revision, message)
    return
  }

  const session = TtApp.state.session
  if (!session || message.revision <= session.revision) {
    resolvePending(conn, message.requestId, message.command)
    return
  }

  if (message.revision === session.revision + 1) {
    TtApp.applyAuthoritativeCommit(message.revision, message.hostEpoch, message.command)
    resolvePending(conn, message.requestId, message.command)
    drainBufferedCommits(conn)
    if (message.command.type === 'assign_slot')
      requestSnapshot()
    return
  }

  conn.bufferedCommits.set(message.revision, message)
  requestSnapshot()
}

function handleReject(conn: Connection, message: TabletopReject): void {
  if (message.requestId === conn.syncRequestId) {
    conn.syncing = false
    conn.syncRequestId = null
    clearSyncTimer(conn)
    toast.show(message.reason || t('tabletop.the_gm_rejected_the_connection_to_the_table'), 'error')
    return
  }
  resolvePending(conn, message.requestId, null)
  toast.show(message.reason || t('tabletop.the_gm_rejected_the_action'), 'error')
  requestSnapshot()
}

function handleSessionReset(conn: Connection): void {
  resetPending(conn)
  conn.bufferedCommits.clear()
  conn.hostEpoch = 0
  conn.syncing = false
  conn.syncRequestId = null
  clearSyncTimer(conn)
  clearAssetRequests(conn)
  TtApp.clearSession()
  requestSnapshot()
  toast.show(t('tabletop.the_gm_loaded_the_saved_session'), 'info')
}

export function handleTabletopNetMessage(peerId: string, message: TabletopNetMessage): void {
  const conn = connection
  if (!conn || !message || typeof message !== 'object' || !isMessageForConnection(message))
    return

  if (message.kind === 'asset_request') {
    void handleAssetRequest(peerId, message)
    return
  }
  if (message.kind === 'asset_data') {
    void handleAssetData(conn, message)
    return
  }

  if (conn.isHost) {
    if (message.kind === 'sync_request') {
      if (!TtApp.state.session)
        return
      if (!ensurePeerSlot(conn, peerId, message.nickname, message.avatarId)) {
        if (!getPlayerSlot(TtApp.state.session, peerId)) {
          sendTabletopPacket({
            v: TABLETOP_PROTOCOL_VERSION,
            kind: 'reject',
            sessionId: conn.sessionId,
            requestId: message.requestId,
            reason: t('tabletop.table_full_maximum_10_players'),
          }, peerId)
          return
        }
      }
      sendSnapshot(conn, peerId)
    }
    else if (message.kind === 'intent') {
      conn.pendingHostRequests.set(message.requestId, peerId)
      void TtApp.applyHostIntent(peerId, message.requestId, message.command)
    }
    else if (message.kind === 'peek_request') {
      handlePeekRequest(conn, peerId, message)
    }
    else if (message.kind === 'peek_end') {
      handlePeekEnd(conn, peerId)
    }
    else if (message.kind === 'peek_reveal') {
      handlePeekReveal(conn, peerId, message)
    }
    return
  }

  if (message.kind === 'snapshot')
    applySnapshot(conn, message)
  else if (message.kind === 'commit')
    handleCommit(conn, message)
  else if (message.kind === 'reject')
    handleReject(conn, message)
  else if (message.kind === 'session_reset')
    handleSessionReset(conn)
  else if (message.kind === 'peek_result')
    handlePeekResult(conn, message)
  else if (message.kind === 'peek_update')
    handlePeekUpdate(conn, message)
  else if (message.kind === 'peek_state')
    handlePeekState(conn, message)
}

export function notifyTabletopSessionReloaded(): void {
  const conn = connection
  const session = TtApp.state.session
  if (!conn?.isHost || !session)
    return
  conn.hostEpoch = session.hostEpoch
  conn.pendingHostRequests.clear()
  clearAssetRequests(conn)
  hostPeeks = new Map()
  hostPeekViews = new Map()
  TtApp.clearPeekState()
  sendTabletopPacket({
    v: TABLETOP_PROTOCOL_VERSION,
    kind: 'session_reset',
    sessionId: conn.sessionId,
  } satisfies TabletopSessionReset)
}

export function handleTabletopPeerLeave(peerId: string): boolean {
  if (!connection)
    return false
  if (connection.isHost) {
    const session = TtApp.state.session
    const slot = session
      ? getPlayerSlot(session, peerId)
      : undefined
    if (slot) {
      let changed = false
      for (const [actorSlotId, targetSlotId] of hostPeeks) {
        if (actorSlotId === slot.slotId || targetSlotId === slot.slotId) {
          hostPeeks.delete(actorSlotId)
          changed = true
        }
      }
      for (const [actorSlotId, targetSlotId] of hostPeekViews) {
        if (actorSlotId === slot.slotId || targetSlotId === slot.slotId)
          hostPeekViews.delete(actorSlotId)
      }
      if (changed)
        broadcastPeekState()
    }
    return false
  }
  if (peerId !== connection.hostPeerId)
    return false
  stopTabletopNetworking()
  return true
}

export function getTabletopConnectionInfo(): { sessionId: string, hostPeerId: string, localPeerId: string, isHost: boolean } | null {
  if (!connection)
    return null
  return {
    sessionId: connection.sessionId,
    hostPeerId: connection.hostPeerId,
    localPeerId: connection.localPeerId,
    isHost: connection.isHost,
  }
}
