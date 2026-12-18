import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type {
  TabletopCommit,
  TabletopNetMessage,
  TabletopReject,
  TabletopSessionReset,
  TabletopSnapshot,
  TabletopSyncRequest,
} from '@/features/tabletop/net/protocol'
import type { TabletopSession } from '@/features/tabletop/types/session'
import { useToast } from '@/composables/useToast'
import { TtApp } from '@/features/tabletop/engine/app'
import { getFreePlayerSlot, getHandsForPeerView, getPlayerSlot } from '@/features/tabletop/model/playerSlots'
import { TABLETOP_PROTOCOL_VERSION } from '@/features/tabletop/net/protocol'
import { sendTabletopPacket } from '@/services/rtc'

const INTENT_TIMEOUT_MS = 5000
const SYNC_RETRY_MS = 1500

interface PendingIntent {
  resolve: (accepted: boolean) => void
  timer: ReturnType<typeof setTimeout>
}

interface Connection {
  sessionId: string
  hostPeerId: string
  localPeerId: string
  localNickname: string
  isHost: boolean
  hostEpoch: number
  pendingIntents: Map<string, PendingIntent>
  pendingHostRequests: Map<string, string>
  bufferedCommits: Map<number, TabletopCommit>
  syncing: boolean
  syncRequestId: string | null
  syncTimer: ReturnType<typeof setTimeout> | null
}

let connection: Connection | null = null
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

function resolvePending(conn: Connection, requestId: string | undefined, accepted: boolean): void {
  if (!requestId)
    return
  const pending = conn.pendingIntents.get(requestId)
  if (!pending)
    return
  clearTimeout(pending.timer)
  conn.pendingIntents.delete(requestId)
  pending.resolve(accepted)
}

function resetPending(conn: Connection): void {
  for (const pending of conn.pendingIntents.values()) {
    clearTimeout(pending.timer)
    pending.resolve(false)
  }
  conn.pendingIntents.clear()
  conn.pendingHostRequests.clear()
}

function isMessageForConnection(message: TabletopNetMessage): boolean {
  return Boolean(connection && message.sessionId === connection.sessionId)
}

function createNetworkAdapter(): NonNullable<Parameters<typeof TtApp.setNetworkAdapter>[0]> {
  return {
    get isHost() {
      return connection?.isHost ?? false
    },

    submitIntent(cmd: TabletopCommand): Promise<boolean> {
      const conn = connection
      if (!conn || conn.isHost)
        return Promise.resolve(false)

      const requestId = newRequestId()
      return new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => {
          if (conn.pendingIntents.delete(requestId)) {
            resolve(false)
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
  }
}

function configureConnection(params: {
  sessionId: string
  hostPeerId: string
  localPeerId: string
  localNickname: string
  isHost: boolean
  hostEpoch: number
}): Connection {
  connection = {
    ...params,
    pendingIntents: new Map(),
    pendingHostRequests: new Map(),
    bufferedCommits: new Map(),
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
}): void {
  stopTabletopNetworking()
  TtApp.initNewSession(params.hostPeerId, params.hostNickname, params.sessionId)
  const session = TtApp.state.session
  configureConnection({
    sessionId: params.sessionId,
    hostPeerId: params.hostPeerId,
    localPeerId: params.hostPeerId,
    localNickname: params.hostNickname,
    isHost: true,
    hostEpoch: session?.hostEpoch ?? 1,
  })
}

export function joinTabletopSession(params: {
  sessionId: string
  hostPeerId: string
  localPeerId: string
  localNickname: string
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
  resetPending(connection)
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
  return snapshot
}

function ensurePeerSlot(conn: Connection, peerId: string, nickname: string): boolean {
  const session = TtApp.state.session
  if (!session)
    return false
  if (getPlayerSlot(session, peerId))
    return true
  const free = getFreePlayerSlot(session)
  if (!free)
    return false
  void TtApp.dispatch({
    type: 'assign_slot',
    slotId: free.slotId,
    peerId,
    nickname: nickname || `Игрок ${free.seatIndex + 1}`,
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
      resolvePending(conn, commit.requestId, true)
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
    resolvePending(conn, commit.requestId, true)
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
    resolvePending(conn, message.requestId, true)
    return
  }

  if (message.revision === session.revision + 1) {
    TtApp.applyAuthoritativeCommit(message.revision, message.hostEpoch, message.command)
    resolvePending(conn, message.requestId, true)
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
    toast.show(message.reason || 'Мастер отклонил подключение к столу', 'error')
    return
  }
  resolvePending(conn, message.requestId, false)
  toast.show(message.reason || 'Мастер отклонил действие', 'error')
  requestSnapshot()
}

function handleSessionReset(conn: Connection): void {
  resetPending(conn)
  conn.bufferedCommits.clear()
  conn.hostEpoch = 0
  conn.syncing = false
  conn.syncRequestId = null
  clearSyncTimer(conn)
  TtApp.clearSession()
  requestSnapshot()
  toast.show('Мастер загрузил сохранённую сессию', 'info')
}

export function handleTabletopNetMessage(peerId: string, message: TabletopNetMessage): void {
  const conn = connection
  if (!conn || !message || typeof message !== 'object' || !isMessageForConnection(message))
    return

  if (conn.isHost) {
    if (message.kind === 'sync_request') {
      if (!TtApp.state.session)
        return
      if (!ensurePeerSlot(conn, peerId, message.nickname)) {
        if (!getPlayerSlot(TtApp.state.session, peerId)) {
          sendTabletopPacket({
            v: TABLETOP_PROTOCOL_VERSION,
            kind: 'reject',
            sessionId: conn.sessionId,
            requestId: message.requestId,
            reason: 'Стол заполнен: максимум 10 игроков',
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
}

export function notifyTabletopSessionReloaded(): void {
  const conn = connection
  const session = TtApp.state.session
  if (!conn?.isHost || !session)
    return
  conn.hostEpoch = session.hostEpoch
  conn.pendingHostRequests.clear()
  sendTabletopPacket({
    v: TABLETOP_PROTOCOL_VERSION,
    kind: 'session_reset',
    sessionId: conn.sessionId,
  } satisfies TabletopSessionReset)
}

export function handleTabletopPeerLeave(peerId: string): boolean {
  if (!connection || connection.isHost || peerId !== connection.hostPeerId)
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
