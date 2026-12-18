import type { TabletopSyncState } from '@/services/rtc'
import type { WatchPartySyncState } from '@/services/videoProviders'
import type { ChatMessage } from '@/types/chat'

export interface CallParticipant {
  peerId: string // Временный ID пира в Trystero
  userId: string // Постоянный UUID пользователя
  nickname: string
  avatarId: string
  isSpeaking: boolean
  isMuted: boolean
  volume: number // Локальная громкость 0..200%
  isLocal?: boolean
}

export interface CallState {
  groupId: string | null
  roomId: string | null
  roomName: string
  isChatCollapsed: boolean
  messages: ChatMessage[]
  hasOlderMessages: boolean
  myPeerId: string | null
  isWatchPartyMinimized: boolean
  isMuted: boolean
  micLevel: number
  isSharingScreen: boolean
  tabletop: TabletopSyncState | null
  isTabletopMinimized: boolean
  activeSharerId: string | null
  activeScreenStream: MediaStream | null
  watchParty: WatchPartySyncState | null
  errorMsg: string
  peers: Record<string, CallParticipant>
}
