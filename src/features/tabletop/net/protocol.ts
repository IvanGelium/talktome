import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type { TabletopSession } from '@/features/tabletop/types/session'

export const TABLETOP_PROTOCOL_VERSION = 1

export interface TabletopSyncRequest {
  v: typeof TABLETOP_PROTOCOL_VERSION
  kind: 'sync_request'
  sessionId: string
  requestId: string
  nickname: string
}

export interface TabletopSnapshot {
  v: typeof TABLETOP_PROTOCOL_VERSION
  kind: 'snapshot'
  sessionId: string
  hostPeerId: string
  hostEpoch: number
  revision: number
  session: TabletopSession
}

export interface TabletopIntent {
  v: typeof TABLETOP_PROTOCOL_VERSION
  kind: 'intent'
  sessionId: string
  requestId: string
  command: TabletopCommand
}

export interface TabletopCommit {
  v: typeof TABLETOP_PROTOCOL_VERSION
  kind: 'commit'
  sessionId: string
  hostEpoch: number
  revision: number
  actorPeerId: string
  requestId?: string
  command: TabletopCommand
}

export interface TabletopReject {
  v: typeof TABLETOP_PROTOCOL_VERSION
  kind: 'reject'
  sessionId: string
  requestId: string
  reason: string
}

export interface TabletopSessionReset {
  v: typeof TABLETOP_PROTOCOL_VERSION
  kind: 'session_reset'
  sessionId: string
}

export type TabletopNetMessage
  = | TabletopSyncRequest
    | TabletopSnapshot
    | TabletopIntent
    | TabletopCommit
    | TabletopReject
    | TabletopSessionReset
