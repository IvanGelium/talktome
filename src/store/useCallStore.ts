import type { CallParticipant } from '@/components/call/ParticipantCard.vue'
import type { PeerStatePayload, TabletopSyncState } from '@/services/rtc'
import type { ParsedVideoInfo, WatchPartySyncState } from '@/services/videoProviders'
import type { ChatMessage, ChatReplyRef } from '@/types/chat'
import { useTitle } from '@vueuse/core'
import { computed, reactive, readonly } from 'vue'
import { useCallTimer } from '@/composables/useCallTimer'
import { PacketCodec, PacketType, TlvTag } from '@/core/codec'
import { CryptoEngine } from '@/core/crypto'
import {
  applySpeakerToElement,
  getProcessedStream,
  initMicStream,
  playJoinSound,
  playMessageSound,
  setMicGain,
  setMuted,
  stopMicStream,
  watchStreamVolume,
} from '@/services/audio'
import { callDbService } from '@/services/db/callDb'
import { useGroupSession } from '@/services/groupSession'
import {
  broadcastMyState,
  connectToRoom,
  disconnectFromRoom,
  replaceLocalAudioStream,
  sendChatImage,
  sendChatMessage,
  sendTabletopState,
  sendWatchPartyState,
  setOutputDevice,
  setPeerVolume,
  startScreenShare,
  stopScreenShare,
} from '@/services/rtc'
import { preloadYouTubeApi } from '@/services/videoplayers/youtubeAdapter'
import { useUserStore } from '@/store/useUserStore'

const peerStopWatchers = new Map<string, () => void>()

const state = reactive({
  groupId: null as string | null,
  roomId: null as string | null,
  roomName: '',
  messages: [] as ChatMessage[],
  myPeerId: null as string | null,
  isWatchPartyMinimized: false,
  isMuted: false,
  micLevel: 0,
  isSharingScreen: false,
  tabletop: null as TabletopSyncState | null,
  isTabletopMinimized: false,
  activeSharerId: null as string | null,
  activeScreenStream: null as MediaStream | null,
  watchParty: null as WatchPartySyncState | null,
  errorMsg: '',
  peers: {} as Record<string, CallParticipant>,
})

const { formattedTime, isTimerActive, startTimer, resetTimer } = useCallTimer()

const pageTitle = computed(() =>
  state.roomId && isTimerActive.value
    ? `${formattedTime.value} — ${state.roomName || 'TalkToMe'}`
    : 'TalkToMe',
)
useTitle(pageTitle)

let activeCallRoomKey: CryptoKey | null = null

export function useCallStore() {
  const userStore = useUserStore()
  const { profile, identity, peers: savedPeers, groups } = userStore
  const groupSession = useGroupSession()

  const isInCall = computed(() => Boolean(state.roomId))
  const amISpeaking = computed(() => !state.isMuted && state.micLevel > 8)

  const syncProfileState = () => {
    if (state.roomId) {
      broadcastMyState(getMyPublicState())
    }
  }

  const allParticipants = computed<CallParticipant[]>(() => {
    const list: CallParticipant[] = []

    if (profile.value) {
      list.push({
        peerId: state.myPeerId || 'local',
        userId: profile.value.id,
        nickname: profile.value.nickname,
        avatarId: profile.value.avatarId,
        isSpeaking: amISpeaking.value,
        isMuted: state.isMuted,
        volume: 100,
        isLocal: true,
      })
    }

    return [
      ...list,
      ...Object.values(state.peers),
    ]
  })

  const activeSharerName = computed(() => {
    if (!state.activeSharerId)
      return ''
    if (state.activeSharerId === state.myPeerId) {
      return `${profile.value?.nickname || 'Вы'} (Вы)`
    }
    return state.peers[state.activeSharerId]?.nickname || 'Участник'
  })

  let appliedMicId: string | undefined
  let appliedRnnoise: boolean | undefined
  let appliedCompressor: boolean | undefined

  async function setupAudio() {
    state.errorMsg = ''
    const audioCfg = profile.value?.audio
    appliedMicId = audioCfg?.inputDeviceId
    appliedRnnoise = audioCfg?.noiseSuppression
    appliedCompressor = audioCfg?.useCompressor

    try {
      await initMicStream({
        micId: audioCfg?.inputDeviceId,
        micGain: (audioCfg?.micVolume ?? 100) / 100,
        useRnnoise: audioCfg?.noiseSuppression ?? true,
        useCompressor: audioCfg?.useCompressor ?? true,
        onLevel: (lvl) => {
          state.micLevel = lvl
        },
      })
      setMuted(state.isMuted)
    }
    catch (err) {
      console.error(err)
      state.errorMsg = 'Нет доступа к микрофону. Проверьте разрешения браузера.'
    }
  }

  function toggleWatchPartyMinimized() {
    state.isWatchPartyMinimized = !state.isWatchPartyMinimized
    if (!state.isWatchPartyMinimized && state.tabletop) {
      state.isTabletopMinimized = true
    }
  }

  function getMyPublicState(): PeerStatePayload {
    return {
      userId: profile.value?.id || 'unknown',
      nickname: profile.value?.nickname || 'Аноним',
      avatarId: profile.value?.avatarId || 'dog',
      isMuted: state.isMuted,
      isSharingScreen: state.isSharingScreen,
      roomName: state.roomName,
    }
  }

  // Загрузка последних сообщений правого чата комнаты из IndexedDB
  async function loadCallChatHistory(roomId: string, roomKey: CryptoKey) {
    const records = await callDbService.getGroupMessages(`call:${roomId}`)
    const list: ChatMessage[] = []
    for (const rec of records) {
      try {
        const pkt = await PacketCodec.unpack(rec.rawPacket, roomKey)
        const json = PacketCodec.decodeText(pkt.fields.get(TlvTag.TEXT))
        if (json)
          list.push(JSON.parse(json) as ChatMessage)
      }
      catch {}
    }
    state.messages = list.sort((a, b) => a.timestamp - b.timestamp)
  }

  async function persistCallChatMessage(roomId: string, msg: ChatMessage) {
    if (!identity.value || !activeCallRoomKey)
      return
    const packetId = PacketCodec.generateUuidV7(msg.timestamp)
    const packetIdHex = PacketCodec.toHex(packetId)

    // Сохраняем копию без временного blob-URL картинки
    const cleanMsg: ChatMessage = { ...msg, imageUrl: undefined }
    const rawPacket = await PacketCodec.pack({
      type: PacketType.MSG,
      identity: identity.value,
      groupKey: activeCallRoomKey,
      packetId,
      fields: new Map([
        [
          TlvTag.TEXT,
          PacketCodec.encodeText(JSON.stringify(cleanMsg)),
        ],
      ]),
    })

    await callDbService.saveMessagePacket({
      packetIdHex,
      groupId: `call:${roomId}`,
      channelIdHex: roomId,
      timestamp: msg.timestamp,
      rawPacket,
    })
  }

  // Вход в голосовую комнату внутри группы
  async function joinRoomCall(params: { groupId: string, roomId: string, roomName?: string }) {
    const targetGroup = groups.value.find(g => g.id === params.groupId)
    if (!targetGroup || !identity.value) {
      state.errorMsg = 'Группа или криптопаспорт не найдены'
      return
    }
    leaveCall()

    startTimer()
    preloadYouTubeApi().catch(() => {})
    if (!getProcessedStream()) {
      await setupAudio()
      if (!getProcessedStream())
        return
    }

    const channel = targetGroup.channels.find(c => c.id === params.roomId)
    state.groupId = targetGroup.id
    state.roomId = params.roomId
    state.roomName = params.roomName || channel?.name || `Комната #${params.roomId.slice(0, 6)}`
    state.isMuted = false
    setMuted(false)

    // Убеждаемся, что подключены к P2P-лобби этой группы и отмечаем, в какой комнате сидим
    userStore.selectGroup(targetGroup.id)
    if (groupSession.state.activeGroupId !== targetGroup.id) {
      await groupSession.joinGroupSession(targetGroup)
    }
    await groupSession.setActiveVoiceChannel(params.roomId)

    const roomKey = await CryptoEngine.importGroupKey(targetGroup.secretKeyBase64)
    activeCallRoomKey = roomKey

    // Подгружаем историю правого чата этой голосовой комнаты
    await loadCallChatHistory(params.roomId, roomKey)

    state.myPeerId = await connectToRoom({
      roomId: params.roomId,
      identity: identity.value,
      roomKey,
      transportMode: targetGroup.transport.mode,
      signalingUrl: targetGroup.transport.signalingUrl,
      nostrRelays: targetGroup.transport.nostrRelays,
      iceServers: targetGroup.transport.iceServers,
      localAudioStream: getProcessedStream(),
      getMyState: () => getMyPublicState(),
      getWatchPartyState: () => state.watchParty,
      getTabletopState: () => state.tabletop,
      callbacks: {
        onPeerJoin: (peerId) => {
          if (!state.peers[peerId]) {
            state.peers[peerId] = {
              peerId,
              userId: peerId,
              nickname: 'Подключение...',
              avatarId: 'dog',
              isSpeaking: false,
              isMuted: false,
              volume: 100,
            }
          }
          playJoinSound()
        },
        onPeerLeave: (peerId) => {
          if (peerStopWatchers.has(peerId)) {
            peerStopWatchers.get(peerId)!()
            peerStopWatchers.delete(peerId)
          }
          if (state.activeSharerId === peerId) {
            state.activeSharerId = null
            state.activeScreenStream = null
          }
          delete state.peers[peerId]
        },
        onPeerStateUpdate: (peerId, data) => {
          const knownFriend = savedPeers.value.find(p => p.id === data.userId)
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
        onAudioElementCreated: (_peerId, audioEl) => {
          applySpeakerToElement(audioEl, profile.value?.audio.outputDeviceId)
        },
        onAudioStream: (peerId, stream) => {
          if (peerStopWatchers.has(peerId)) {
            peerStopWatchers.get(peerId)!()
          }

          const stop = watchStreamVolume(stream, (isSpeaking) => {
            if (state.peers[peerId]) {
              state.peers[peerId].isSpeaking = isSpeaking
            }
          })
          peerStopWatchers.set(peerId, stop)
        },
        onChatMessage: (msg) => {
          if (!state.messages.some(m => m.id === msg.id)) {
            state.messages.push(msg)
            playMessageSound()
            state.messages.sort((a, b) => a.timestamp - b.timestamp)
            if (state.roomId) {
              void persistCallChatMessage(state.roomId, msg)
            }
          }
        },
        onChatImage: (messageId, blob) => {
          const url = URL.createObjectURL(blob)
          const targetMsg = state.messages.find(m => m.id === messageId)
          if (targetMsg) {
            targetMsg.imageUrl = url
          }
        },
        onWatchPartyUpdate: (wpState) => {
          state.watchParty = wpState
        },
        onTabletopUpdate: (ttState) => {
          state.tabletop = ttState
          if (ttState) {
            state.isTabletopMinimized = false
            if (state.watchParty) {
              state.isWatchPartyMinimized = true
            }
          }
        },
      },
    })
    playJoinSound()
  }
  function startTabletop(title = 'Игровой стол') {
    if (!state.roomId)
      return
    if (state.isSharingScreen) {
      stopScreenShare()
      state.isSharingScreen = false
      state.activeSharerId = null
      state.activeScreenStream = null
      broadcastMyState(getMyPublicState())
    }
    if (state.watchParty) {
      state.isWatchPartyMinimized = true
    }
    const ttState: TabletopSyncState = {
      isActive: true,
      hostPeerId: state.myPeerId || 'local',
      title,
    }
    state.tabletop = ttState
    state.isTabletopMinimized = false
    sendTabletopState(ttState)
  }

  function toggleTabletopMinimized() {
    state.isTabletopMinimized = !state.isTabletopMinimized
    if (!state.isTabletopMinimized && state.watchParty) {
      state.isWatchPartyMinimized = true
    }
  }

  function stopTabletop() {
    if (!state.tabletop)
      return
    state.tabletop = null
    state.isTabletopMinimized = false
    sendTabletopState(null)
  }
  function toggleMute() {
    state.isMuted = !state.isMuted
    setMuted(state.isMuted)
    if (state.roomId) {
      broadcastMyState(getMyPublicState())
    }
  }
  let isStartingScreenShare = false

  async function toggleScreenShare() {
    if (isStartingScreenShare)
      return

    if (state.tabletop)
      stopTabletop()
    if (state.activeSharerId && state.activeSharerId !== state.myPeerId)
      return
    if (state.watchParty) {
      stopWatchParty()
    }
    if (state.activeSharerId && state.activeSharerId !== state.myPeerId)
      return
    if (state.isSharingScreen) {
      stopScreenShare()
      state.isSharingScreen = false
      state.activeSharerId = null
      state.activeScreenStream = null
      broadcastMyState(getMyPublicState())
    }
    else {
      isStartingScreenShare = true

      try {
        const stream = await startScreenShare(() => {
          state.isSharingScreen = false
          state.activeSharerId = null
          state.activeScreenStream = null
          broadcastMyState(getMyPublicState())
        })
        state.isSharingScreen = true
        state.activeSharerId = state.myPeerId || profile.value?.id || 'local'
        state.activeScreenStream = stream
        broadcastMyState(getMyPublicState())
      }
      catch (err) {
        console.warn('Отмена демонстрации экрана:', err)
      }
      finally {
        isStartingScreenShare = false
      }
    }
  }
  function changePeerVolume(peerId: string, volume: number) {
    if (state.peers[peerId]) {
      state.peers[peerId].volume = volume
    }
    setPeerVolume(peerId, volume)
  }
  async function syncAudioSettings() {
    const audioCfg = profile.value?.audio
    if (!audioCfg)
      return
    setMicGain(audioCfg.micVolume / 100)
    await setOutputDevice(audioCfg.outputDeviceId)
    const isDeviceChanged
      = appliedMicId !== undefined && appliedMicId !== audioCfg.inputDeviceId
    const isRnnoiseChanged
      = appliedRnnoise !== undefined && appliedRnnoise !== audioCfg.noiseSuppression
    const isCompressorChanged
      = appliedCompressor !== undefined && appliedCompressor !== audioCfg.useCompressor

    appliedMicId = audioCfg.inputDeviceId
    appliedRnnoise = audioCfg.noiseSuppression
    appliedCompressor = audioCfg.useCompressor

    if ((isDeviceChanged || isRnnoiseChanged || isCompressorChanged) && getProcessedStream()) {
      await setupAudio()
      const freshStream = getProcessedStream()
      if (state.roomId && freshStream) {
        replaceLocalAudioStream(freshStream)
      }
    }
  }
  function startWatchParty(info: ParsedVideoInfo) {
    if (!state.roomId)
      return
    if (state.isSharingScreen) {
      stopScreenShare()
      state.isSharingScreen = false
      state.activeSharerId = null
      state.activeScreenStream = null
      broadcastMyState(getMyPublicState())
    }
    const wpState: WatchPartySyncState = {
      isActive: true,
      platform: info.platform,
      videoId: info.videoId,
      title: info.title,
      hostPeerId: state.myPeerId || 'local',
      isPlaying: true,
      currentTime: 0,
      playbackRate: 1,
      updatedAt: Date.now(),
    }
    state.watchParty = wpState
    state.isWatchPartyMinimized = false
    sendWatchPartyState(wpState)
  }
  function updateWatchPartyState(nextState: WatchPartySyncState) {
    state.watchParty = nextState
    sendWatchPartyState(nextState)
  }
  function stopWatchParty() {
    if (!state.watchParty)
      return
    state.watchParty = null
    state.isWatchPartyMinimized = false
    sendWatchPartyState(null)
  }
  function leaveCall() {
    resetTimer()
    peerStopWatchers.forEach(stop => stop())
    peerStopWatchers.clear()
    disconnectFromRoom()
    if (state.roomId) {
      void groupSession.setActiveVoiceChannel(null)
    }
    for (const msg of state.messages) {
      if (msg.imageUrl)
        URL.revokeObjectURL(msg.imageUrl)
    }
    stopMicStream()
    state.peers = {}
    state.groupId = null
    state.roomId = null
    state.myPeerId = null
    state.messages = []
    state.isSharingScreen = false
    state.activeSharerId = null
    state.activeScreenStream = null
    state.watchParty = null
    state.isWatchPartyMinimized = false
    state.tabletop = null
    state.isTabletopMinimized = false
    activeCallRoomKey = null
  }
  async function postChatMessage(params: {
    html: string
    plainText: string
    replyTo?: ChatReplyRef
    imageBlob?: Blob
  }) {
    if (!state.roomId || !profile.value)
      return
    const messageId = PacketCodec.toHex(PacketCodec.generateUuidV7())
    const localImageUrl = params.imageBlob
      ? URL.createObjectURL(params.imageBlob)
      : undefined
    const msg: ChatMessage = {
      id: messageId,
      contextId: state.roomId,
      senderPeerId: state.myPeerId || 'local',
      authorName: profile.value.nickname,
      avatarId: profile.value.avatarId,
      html: params.html,
      plainText: params.plainText,
      timestamp: Date.now(),
      replyTo: params.replyTo,
      imageUrl: localImageUrl,
    }
    state.messages.push(msg)
    sendChatMessage(msg)
    void persistCallChatMessage(state.roomId, msg)
    if (params.imageBlob) {
      await sendChatImage(messageId, params.imageBlob)
    }
  }
  return {
    state: readonly(state),
    isInCall,
    allParticipants,
    activeSharerName,
    formattedTime,
    syncProfileState,
    startWatchParty,
    updateWatchPartyState,
    stopWatchParty,
    setupAudio,
    toggleWatchPartyMinimized,
    joinRoomCall,
    postChatMessage,
    toggleMute,
    toggleScreenShare,
    changePeerVolume,
    syncAudioSettings,
    leaveCall,
    startTabletop,
    toggleTabletopMinimized,
    stopTabletop,
  }
}
