import type { ComputedRef } from 'vue'
import type { UserIdentity } from '@/core/crypto'
import type { useGroupSession } from '@/features/groups/session'
import type { PeerStatePayload } from '@/services/rtc'
import type { CallState } from '@/types/call'
import type { ChatMessage } from '@/types/chat'
import type { GroupRecord, PeerRecord, UserProfile } from '@/types/user'
import { useToast } from '@/composables/useToast'
import { CryptoEngine } from '@/core/crypto'
import { publishScreenAnnotation } from '@/features/call/screenAnnotations'
import { callUnreadKey, markChatUnread } from '@/features/chat/unread'
import {
  handleTabletopNetMessage,
  handleTabletopPeerLeave,
  joinTabletopSession,
  stopTabletopNetworking,
} from '@/features/tabletop/net/session'
import { t } from '@/i18n'
import {
  applySpeakerToElement,
  getProcessedStream,
  playJoinSound,
  playMessageSound,
  setMuted,
  watchStreamVolume,
} from '@/services/audio'
import { mediaDbService } from '@/services/db/mediaDb'
import { connectToRoom, setPeerVolume } from '@/services/rtc'
import { preloadYouTubeApi } from '@/services/videoplayers/youtubeAdapter'
import { useNavigationStore } from '@/store/useNavigationStore'

export interface ConnectCallRoomDeps {
  state: CallState
  profile: ComputedRef<UserProfile | null>
  savedPeers: ComputedRef<PeerRecord[]>
  groupSession: ReturnType<typeof useGroupSession>
  leaveCall: () => void
  startTimer: () => void
  setupAudio: () => Promise<void>
  loadCallChatHistory: (roomId: string, roomKey: CryptoKey) => Promise<void>
  loadCallChatCollapsed: (roomId: string) => Promise<boolean>
  persistCallChatMessage: (roomId: string, message: ChatMessage) => Promise<void>
  getMyPublicState: () => PeerStatePayload
  setActiveCallRoomKey: (key: CryptoKey | null) => void
  peerStopWatchers: Map<string, () => void>
}

export async function connectCallRoom(
  params: { groupId: string, roomId: string, roomName?: string },
  targetGroup: GroupRecord,
  identity: UserIdentity,
  deps: ConnectCallRoomDeps,
): Promise<void> {
  const { state, profile, savedPeers, groupSession, peerStopWatchers } = deps
  const navigation = useNavigationStore()
  const toast = useToast()

  deps.leaveCall()
  state.isChatCollapsed = await deps.loadCallChatCollapsed(params.roomId)

  deps.startTimer()
  preloadYouTubeApi().catch(() => {})
  if (!getProcessedStream()) {
    await deps.setupAudio()
    if (!getProcessedStream())
      return
  }

  const channel = targetGroup.channels.find(item => item.id === params.roomId)
  state.groupId = targetGroup.id
  state.roomId = params.roomId
  state.roomName = params.roomName || channel?.name || t('call.room_number', {
    id: (params.roomId.slice(0, 6)),
  })
  state.isMuted = false
  setMuted(false)

  // Убеждаемся, что подключены к P2P-лобби этой группы и отмечаем, в какой комнате сидим
  if (groupSession.state.activeGroupId !== targetGroup.id) {
    await groupSession.joinGroupSession(targetGroup)
  }
  await groupSession.setActiveVoiceChannel(params.roomId)

  const roomKey = await CryptoEngine.importGroupKey(targetGroup.secretKeyBase64)
  deps.setActiveCallRoomKey(roomKey)

  // Подгружаем историю правого чата этой голосовой комнаты
  await deps.loadCallChatHistory(params.roomId, roomKey)

  state.myPeerId = await connectToRoom({
    roomId: params.roomId,
    identity,
    roomKey,
    transportMode: targetGroup.transport.mode,
    signalingUrl: targetGroup.transport.signalingUrl,
    nostrRelays: targetGroup.transport.nostrRelays,
    iceServers: targetGroup.transport.iceServers,
    localAudioStream: getProcessedStream(),
    getMyState: () => deps.getMyPublicState(),
    getWatchPartyState: () => state.watchParty,
    getTabletopState: () => state.tabletop,
    callbacks: {
      onPeerJoin: (peerId) => {
        if (!state.peers[peerId]) {
          state.peers[peerId] = {
            peerId,
            userId: peerId,
            nickname: t('call.connection'),
            avatarId: 'dog',
            isSpeaking: false,
            isMuted: false,
            volume: 100,
          }
        }
        playJoinSound()
      },
      onPeerLeave: (peerId) => {
        const stopWatching = peerStopWatchers.get(peerId)
        if (stopWatching) {
          stopWatching()
          peerStopWatchers.delete(peerId)
        }
        if (state.activeSharerId === peerId) {
          state.activeSharerId = null
          state.activeScreenStream = null
        }
        delete state.peers[peerId]
        if (handleTabletopPeerLeave(peerId)) {
          state.tabletop = null
          state.isTabletopMinimized = false
          toast.show(t('call.the_gm_left_the_table_game_session_ended'), 'error')
        }
      },
      onPeerStateUpdate: (peerId, data) => {
        const knownFriend = savedPeers.value.find(peer => peer.id === data.userId)
        const initialVolume = state.peers[peerId]?.volume ?? knownFriend?.customVolume ?? 100

        state.peers[peerId] = {
          peerId,
          userId: data.userId,
          nickname: data.nickname,
          avatarId: data.avatarId,
          isMuted: data.isMuted,
          isSpeaking: state.peers[peerId]?.isSpeaking ?? false,
          volume: initialVolume,
        }

        setPeerVolume(peerId, initialVolume)

        if (data.isSharingScreen) {
          state.activeSharerId = peerId
        }
        else if (state.activeSharerId === peerId) {
          state.activeSharerId = null
          state.activeScreenStream = null
        }
      },
      onScreenStream: (peerId, stream) => {
        state.activeSharerId = stream ? peerId : null
        state.activeScreenStream = stream
      },
      onScreenAnnotation: (_peerId, packet) => {
        publishScreenAnnotation(packet)
      },
      onAudioElementCreated: (_peerId, audioElement) => {
        applySpeakerToElement(audioElement, profile.value?.audio.outputDeviceId)
      },
      onAudioStream: (peerId, stream) => {
        const stopWatching = peerStopWatchers.get(peerId)
        if (stopWatching)
          stopWatching()

        const stop = watchStreamVolume(stream, (isSpeaking) => {
          if (state.peers[peerId]) {
            state.peers[peerId].isSpeaking = isSpeaking
          }
        })
        peerStopWatchers.set(peerId, stop)
      },
      onChatMessage: (message, fromHistory) => {
        if (!state.messages.some(item => item.id === message.id)) {
          state.messages.push(message)
          playMessageSound()
          state.messages.sort((a, b) => a.timestamp - b.timestamp)
          if (state.roomId) {
            void deps.persistCallChatMessage(state.roomId, message)
          }
          if (
            !fromHistory
            && (navigation.screen.value !== 'call' || state.isChatCollapsed)
          ) {
            markChatUnread(callUnreadKey(targetGroup.id, params.roomId))
          }
        }
      },
      onChatImage: (messageId, blob) => {
        const targetMessage = state.messages.find(item => item.id === messageId)
        if (targetMessage) {
          if (targetMessage.imageUrl)
            URL.revokeObjectURL(targetMessage.imageUrl)
          targetMessage.imageUrl = URL.createObjectURL(blob)
        }
        const cacheCfg = profile.value?.cache
        if (cacheCfg?.cacheChatImages !== false) {
          void mediaDbService.saveMedia(messageId, blob, cacheCfg?.maxCachedImages ?? 100)
        }
      },
      onWatchPartyUpdate: (watchParty) => {
        state.watchParty = watchParty
      },
      onTabletopUpdate: (tabletop) => {
        state.tabletop = tabletop
        if (tabletop) {
          state.isTabletopMinimized = false
          if (state.watchParty) {
            state.isWatchPartyMinimized = true
          }
          joinTabletopSession({
            sessionId: tabletop.sessionId,
            hostPeerId: tabletop.hostPeerId,
            localPeerId: profile.value?.id ?? state.myPeerId ?? 'local',
            localNickname: profile.value?.nickname ?? t('call.player'),
            localAvatarId: profile.value?.avatarId ?? 'dog',
          })
        }
        else {
          stopTabletopNetworking()
        }
      },
      onTabletopPacket: (peerId, message) => {
        handleTabletopNetMessage(peerId, message)
      },
    },
  })
  playJoinSound()
}
