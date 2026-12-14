import type { CallParticipant } from '@/components/call/ParticipantCard.vue'
import type { PeerStatePayload, TabletopSyncState } from '@/services/rtc'
import type { ParsedVideoInfo, WatchPartySyncState } from '@/services/videoProviders'
import type { ChatMessage, ChatReplyRef } from '@/types/chat'
import { useTitle } from '@vueuse/core'
import { computed, reactive, readonly } from 'vue'
import { useCallTimer } from '@/composables/useCallTimer' // укажи свой путь до файла
import {
  applySpeakerToElement,
  getProcessedStream,
  initMicStream,
  setMicGain,
  setMuted,
  watchStreamVolume,
} from '@/services/audio'
import { broadcastMyState, connectToRoom, disconnectFromRoom, replaceLocalAudioStream, sendChatImage, sendChatMessage, sendTabletopState, sendWatchPartyState, setOutputDevice, setPeerVolume, startScreenShare, stopScreenShare } from '@/services/rtc'
import { preloadYouTubeApi } from '@/services/videoplayers/youtubeAdapter'
import { useUserStore } from '@/store/useUserStore'

const peerStopWatchers = new Map<string, () => void>()

const state = reactive({
  roomId: null as string | null,
  roomName: '',
  messages: [] as ChatMessage[],
  password: '',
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

export function useCallStore() {
  const { profile, peers: savedPeers, upsertRoom } = useUserStore()

  // Геттеры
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
  // Инициализация или перезапуск микрофона с настройками из useUserStore
  async function setupAudio() {
    state.errorMsg = ''
    const audioCfg = profile.value?.audio
    appliedMicId = audioCfg?.inputDeviceId
    appliedRnnoise = audioCfg?.noiseSuppression
    try {
      await initMicStream({
        micId: audioCfg?.inputDeviceId,
        micGain: (audioCfg?.micVolume ?? 100) / 100,
        useRnnoise: audioCfg?.noiseSuppression ?? true,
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

  // Вход в комнату
  async function joinRoomCall(params: { roomId: string, roomName?: string, password?: string }) {
    startTimer()
    preloadYouTubeApi().catch(() => {})
    if (!getProcessedStream()) {
      await setupAudio()
      if (!getProcessedStream())
        return
    }

    leaveCall() // На всякий случай чистим старую сессию

    state.roomId = params.roomId
    state.roomName = params.roomName || `Комната #${params.roomId.slice(0, 6)}`
    state.password = params.password || ''
    state.isMuted = false
    setMuted(false)

    // Сохраняем комнату в историю IndexedDB
    await upsertRoom({
      id: params.roomId,
      name: state.roomName,
      lastJoined: Date.now(),
    })

    state.myPeerId = await connectToRoom({
      roomId: params.roomId,
      password: params.password,
      localAudioStream: getProcessedStream(),
      getMyState: () => getMyPublicState(),
      getWatchPartyState: () => state.watchParty,
      getTabletopState: () => state.tabletop,
      callbacks: {
        onPeerJoin: (peerId) => {
          if (!state.peers[peerId]) {
            state.peers[peerId] = {
              peerId,
              userId: '',
              nickname: 'Подключение...',
              avatarId: 'dog',
              isSpeaking: false,
              isMuted: false,
              volume: 100,
            }
          }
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
          if (data.roomName && state.roomName.startsWith('Комната #') && state.roomId) {
            state.roomName = data.roomName
            upsertRoom({
              id: state.roomId,
              name: data.roomName,
              lastJoined: Date.now(),
            })
          }

          setPeerVolume(peerId, initialVolume)

          if ((data as any).isSharingScreen) {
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
  }

  function startTabletop(title = 'Игровой стол') {
    if (!state.roomId)
      return

    // Выключаем стрим экрана, если он был активен
    if (state.isSharingScreen) {
      stopScreenShare()
      state.isSharingScreen = false
      state.activeSharerId = null
      state.activeScreenStream = null
      broadcastMyState(getMyPublicState())
    }

    // Если включено видео/музыка — сворачиваем её в фон, чтобы музыка играла, а стол был на главном экране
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
    // Если разворачиваем стол обратно — сворачиваем плеер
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

  async function toggleScreenShare() {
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
      try {
        const stream = await startScreenShare(() => {
          state.isSharingScreen = false
          state.activeSharerId = null
          state.activeScreenStream = null
          broadcastMyState(getMyPublicState())
        })
        state.isSharingScreen = true
        state.activeSharerId = state.myPeerId
        state.activeScreenStream = stream
        broadcastMyState(getMyPublicState())
      }
      catch (err) {
        console.warn('Отмена демонстрации экрана:', err)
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

    // 1. Громкость микрофона и выбор динамиков применяются мгновенно без пересборки потока
    setMicGain(audioCfg.micVolume / 100)
    await setOutputDevice(audioCfg.outputDeviceId)

    // 2. Переинициализируем микрофон только если реально изменили устройство или шумодав
    const isDeviceChanged
      = appliedMicId !== undefined && appliedMicId !== audioCfg.inputDeviceId
    const isRnnoiseChanged
      = appliedRnnoise !== undefined && appliedRnnoise !== audioCfg.noiseSuppression

    appliedMicId = audioCfg.inputDeviceId
    appliedRnnoise = audioCfg.noiseSuppression

    if ((isDeviceChanged || isRnnoiseChanged) && getProcessedStream()) {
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
    state.peers = {}
    state.roomId = null
    state.myPeerId = null
    state.messages = []
    state.isSharingScreen = false
    state.activeSharerId = null
    state.activeScreenStream = null
    for (const msg of state.messages) {
      if (msg.imageUrl)
        URL.revokeObjectURL(msg.imageUrl)
    }
    state.messages = []
    state.watchParty = null
    state.isWatchPartyMinimized = false
    state.tabletop = null
    state.isTabletopMinimized = false
  }

  async function postChatMessage(params: {
    html: string
    plainText: string
    replyTo?: ChatReplyRef
    imageBlob?: Blob
  }) {
    if (!state.roomId || !profile.value)
      return

    const messageId = crypto.randomUUID()
    const localImageUrl = params.imageBlob
      ? URL.createObjectURL(params.imageBlob)
      : undefined

    const msg: ChatMessage = {
      id: messageId,
      senderPeerId: state.myPeerId || 'local',
      senderUserId: profile.value.id,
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
