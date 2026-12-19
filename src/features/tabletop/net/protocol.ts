import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type { HandItem, TabletopPeekPair, TabletopSession } from '@/features/tabletop/types/session'

export const TABLETOP_PROTOCOL_VERSION = 1

export interface TabletopSyncRequest {
  v: typeof TABLETOP_PROTOCOL_VERSION
  kind: 'sync_request'
  sessionId: string
  requestId: string
  nickname: string
  avatarId: string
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

export interface TabletopPeekRequest {
  v: typeof TABLETOP_PROTOCOL_VERSION
  kind: 'peek_request'
  sessionId: string
  requestId: string
  targetSlotId: string
}

export interface TabletopPeekEnd {
  v: typeof TABLETOP_PROTOCOL_VERSION
  kind: 'peek_end'
  sessionId: string
}

export interface TabletopPeekReveal {
  v: typeof TABLETOP_PROTOCOL_VERSION
  kind: 'peek_reveal'
  sessionId: string
  targetSlotId: string
}

export interface TabletopPeekResult {
  v: typeof TABLETOP_PROTOCOL_VERSION
  kind: 'peek_result'
  sessionId: string
  requestId: string
  targetSlotId: string
  hand: HandItem[]
  error?: string
}

export interface TabletopPeekUpdate {
  v: typeof TABLETOP_PROTOCOL_VERSION
  kind: 'peek_update'
  sessionId: string
  targetSlotId: string
  hand: HandItem[]
}

export interface TabletopPeekStateMessage {
  v: typeof TABLETOP_PROTOCOL_VERSION
  kind: 'peek_state'
  sessionId: string
  peeks: TabletopPeekPair[]
}

export interface TabletopAssetRequest {
  v: typeof TABLETOP_PROTOCOL_VERSION
  kind: 'asset_request'
  sessionId: string
  requestId: string
  assetKey: string
}

export interface TabletopAssetData {
  v: typeof TABLETOP_PROTOCOL_VERSION
  kind: 'asset_data'
  sessionId: string
  requestId: string
  assetKey: string
  mimeType: string
  dataUrl: string
}

export type TabletopNetMessage
  = | TabletopSyncRequest
    | TabletopSnapshot
    | TabletopIntent
    | TabletopCommit
    | TabletopReject
    | TabletopSessionReset
    | TabletopPeekRequest
    | TabletopPeekEnd
    | TabletopPeekReveal
    | TabletopPeekResult
    | TabletopPeekUpdate
    | TabletopPeekStateMessage
    | TabletopAssetRequest
    | TabletopAssetData
