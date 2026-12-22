import type { MicrophoneLease } from '@/services/audio'
import type { MessageHistoryCursor, StoredMessageRecord } from '@/services/db/callDb'
import type { PeerStatePayload, TabletopSyncState } from '@/services/rtc'
import type { ParsedVideoInfo, WatchPartySyncState } from '@/services/videoProviders'
import type { CallParticipant, CallState } from '@/types/call'
import type { ChatMessage, ChatReplyRef } from '@/types/chat'
import { useTitle } from '@vueuse/core'
import { computed, reactive, readonly, ref } from 'vue'
import { useCallTimer } from '@/composables/useCallTimer'
import { PacketCodec } from '@/core/codec'
import { isSameCallRoom } from '@/features/call/callIdentity'
import { connectCallRoom } from '@/features/call/connectCall'
import { microphoneOptionsFromProfile, voiceChangerOptionsFromProfile, voiceEffectsOptionsFromProfile } from '@/features/call/microphoneOptions'
import { packChatMessage, unpackChatMessage } from '@/features/chat/messagePackets'
import { callUnreadKey, clearChatUnread } from '@/features/chat/unread'
import { useGroupSession } from '@/features/groups/session'
import { startHostingTabletop, stopTabletopNetworking } from '@/features/tabletop/net/session'
import { t } from '@/i18n'
import {
  acquireMicrophone,
  getProcessedStream,
  reconfigureMicrophone,
  setMicGain,
  setMuted,
  setVoiceChangerSettings,
  setVoiceEffects,
} from '@/services/audio'
import { callDbService, MESSAGE_PAGE_SIZE } from '@/services/db/callDb'
import { mediaDbService } from '@/services/db/mediaDb'
import {
  broadcastMyState,
  disconnectFromRoom,
  replaceLocalAudioStream,
  requestChatImage,
  sendChatImage,
  sendChatMessage,
  sendTabletopState,
  sendWatchPartyState,
  setOutputDevice,
  setPeerVolume,
  startScreenShare,
  stopScreenShare,
} from '@/services/rtc'
import { useUserStore } from '@/store/useUserStore'

const peerStopWatchers = new Map<string, () => void>()

const state = reactive<CallState>({
  groupId: null as string | null,
  roomId: null as string | null,
  roomName: '',
  isChatCollapsed: false,
  messages: [] as ChatMessage[],
  hasOlderMessages: false,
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
let callHistoryCursor: MessageHistoryCursor | null = null
let groupMicrophoneLease: MicrophoneLease | null = null
// Окно войс-ченджера можно открыть не только кнопкой в звонке, но и кликом
// по своему аватару на столе (tabletop) — состояние общее для всех компонентов.
const voiceChangerModalOpen = ref(false)
// Снимок настроек, с которыми собран текущий микрофонный граф. Он общий для
// всех useCallStore(): раньше объявлялся внутри функции, поэтому каждый
// компонент (VoiceChangerModal, SettingsView) видел «undefined» и первое же
// изменение настроек зря пересобирало микрофон (reconfigureMicrophone).
let appliedMicId: string | undefined
let appliedRnnoise: boolean | undefined
let appliedCompressor: boolean | undefined
let appliedVoiceChangerEnabled: boolean | undefined
let appliedVoicePitch: number | undefined
let appliedVoiceFormant: number | undefined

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
      return t('call.nickname_you', { name: (profile.value?.nickname || t('call.you')) })
    }
    return state.peers[state.activeSharerId]?.nickname || t('call.member')
  })

  async function setupAudio() {
    state.errorMsg = ''
    const audioCfg = profile.value?.audio
    appliedMicId = audioCfg?.inputDeviceId
    appliedRnnoise = audioCfg?.noiseSuppression
    appliedCompressor = audioCfg?.useCompressor
    appliedVoiceChangerEnabled = audioCfg?.voiceChangerEnabled ?? false
    appliedVoicePitch = audioCfg?.voicePitchSemitones ?? 0
    appliedVoiceFormant = audioCfg?.voiceFormantSemitones ?? 0

    try {
      if (!groupMicrophoneLease) {
        const lease = await acquireMicrophone(
          microphoneOptionsFromProfile(profile.value),
          (level) => {
            state.micLevel = level
          },
        )
        groupMicrophoneLease = lease
        lease.onStreamChange((stream) => {
          if (state.roomId)
            replaceLocalAudioStream(stream)
        })
      }
      setMuted(state.isMuted)
    }
    catch (err) {
      console.error(err)
      state.errorMsg = t('call.no_access_to_microphone_check_your_browser_permissions')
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
      nickname: profile.value?.nickname || t('call.anonymous'),
      avatarId: profile.value?.avatarId || 'dog',
      isMuted: state.isMuted,
      isSharingScreen: state.isSharingScreen,
      roomName: state.roomName,
    }
  }

  // Загрузка последних сообщений правого чата комнаты из IndexedDB
  async function decodeCallHistory(
    records: StoredMessageRecord[],
    roomKey: CryptoKey,
  ): Promise<ChatMessage[]> {
    const list: ChatMessage[] = []
    for (const rec of records) {
      try {
        const msg = await unpackChatMessage(rec.rawPacket, roomKey)
        if (msg) {
          if (msg.hasImage) {
            const blob = await mediaDbService.getMediaBlob(msg.id)
            if (blob)
              msg.imageUrl = URL.createObjectURL(blob)
          }
          list.push(msg)
        }
      }
      catch {}
    }
    return list.sort((a, b) => a.timestamp - b.timestamp)
  }

  async function loadCallChatHistory(roomId: string, roomKey: CryptoKey) {
    const records = await callDbService.getMessagesPage(`call:${roomId}`, roomId, {
      limit: MESSAGE_PAGE_SIZE + 1,
    })
    const page = records.length > MESSAGE_PAGE_SIZE
      ? records.slice(-MESSAGE_PAGE_SIZE)
      : records
    const list = await decodeCallHistory(page, roomKey)
    state.messages = list
    callHistoryCursor = page[0]
      ? { timestamp: page[0].timestamp, packetIdHex: page[0].packetIdHex }
      : null
    state.hasOlderMessages = records.length > MESSAGE_PAGE_SIZE
  }

  async function loadOlderCallMessages(): Promise<boolean> {
    if (!state.roomId || !activeCallRoomKey || !callHistoryCursor)
      return false
    const records = await callDbService.getMessagesPage(
      `call:${state.roomId}`,
      state.roomId,
      {
        before: callHistoryCursor,
        limit: MESSAGE_PAGE_SIZE + 1,
      },
    )
    if (records.length === 0) {
      state.hasOlderMessages = false
      return false
    }
    const page = records.length > MESSAGE_PAGE_SIZE
      ? records.slice(-MESSAGE_PAGE_SIZE)
      : records
    const list = await decodeCallHistory(page, activeCallRoomKey)
    callHistoryCursor = page[0]
      ? { timestamp: page[0].timestamp, packetIdHex: page[0].packetIdHex }
      : callHistoryCursor
    state.messages = [
      ...list,
      ...state.messages,
    ]
    state.hasOlderMessages = records.length > MESSAGE_PAGE_SIZE
    return list.length > 0
  }

  async function persistCallChatMessage(roomId: string, msg: ChatMessage) {
    if (!identity.value || !activeCallRoomKey)
      return

    // Сохраняем копию без временного blob-URL картинки
    const cleanMsg: ChatMessage = { ...msg, imageUrl: undefined }
    const { rawPacket, packetIdHex } = await packChatMessage({
      identity: identity.value,
      groupKey: activeCallRoomKey,
      message: cleanMsg,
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
    if (isSameCallRoom(state, params))
      return

    const targetGroup = groups.value.find(group => group.id === params.groupId)
    if (!targetGroup || !identity.value) {
      state.errorMsg = t('call.group_or_crypto_passport_not_found')
      return
    }

    try {
      await connectCallRoom(params, targetGroup, identity.value, {
        state,
        profile,
        savedPeers,
        groupSession,
        leaveCall,
        startTimer,
        setupAudio,
        loadCallChatHistory,
        loadCallChatCollapsed: async (roomId) => {
          try {
            return (await callDbService.getCallUiState(roomId))?.chatCollapsed ?? false
          }
          catch {
            return false
          }
        },
        persistCallChatMessage,
        getMyPublicState,
        setActiveCallRoomKey: (key) => {
          activeCallRoomKey = key
        },
        peerStopWatchers,
      })
      clearChatUnread(callUnreadKey(params.groupId, params.roomId))
    }
    catch (error) {
      console.error('[Call] Не удалось подключиться к комнате:', error)
      leaveCall()
      state.errorMsg = t('call.failed_to_connect_to_the_room')
    }
  }
  function startTabletop(title = t('call.gaming_table')) {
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
      hostPeerId: profile.value?.id ?? state.myPeerId ?? 'local',
      sessionId: crypto.randomUUID(),
      title,
    }
    state.tabletop = ttState
    state.isTabletopMinimized = false
    startHostingTabletop({
      sessionId: ttState.sessionId,
      hostPeerId: ttState.hostPeerId,
      hostNickname: profile.value?.nickname ?? t('call.gm'),
      hostAvatarId: profile.value?.avatarId ?? 'dog',
    })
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
    stopTabletopNetworking()
  }
  function openVoiceChangerModal() {
    voiceChangerModalOpen.value = true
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
    setVoiceEffects(voiceEffectsOptionsFromProfile(profile.value))
    await setOutputDevice(audioCfg.outputDeviceId)
    const hasActiveMic = Boolean(getProcessedStream())
    const isDeviceChanged
      = hasActiveMic && appliedMicId !== audioCfg.inputDeviceId
    const isRnnoiseChanged
      = hasActiveMic && appliedRnnoise !== audioCfg.noiseSuppression
    const isCompressorChanged
      = hasActiveMic && appliedCompressor !== audioCfg.useCompressor
    const nextVoiceChangerEnabled = audioCfg.voiceChangerEnabled ?? false
    const nextVoicePitch = audioCfg.voicePitchSemitones ?? 0
    const nextVoiceFormant = audioCfg.voiceFormantSemitones ?? 0
    const isVoiceChanged = hasActiveMic && (appliedVoiceChangerEnabled !== nextVoiceChangerEnabled
      || appliedVoicePitch !== nextVoicePitch
      || appliedVoiceFormant !== nextVoiceFormant)

    appliedMicId = audioCfg.inputDeviceId
    appliedRnnoise = audioCfg.noiseSuppression
    appliedCompressor = audioCfg.useCompressor
    appliedVoiceChangerEnabled = nextVoiceChangerEnabled
    appliedVoicePitch = nextVoicePitch
    appliedVoiceFormant = nextVoiceFormant

    try {
      if (isDeviceChanged || isRnnoiseChanged || isCompressorChanged) {
        await reconfigureMicrophone(microphoneOptionsFromProfile(profile.value))
      }
      else if (isVoiceChanged) {
        await setVoiceChangerSettings(voiceChangerOptionsFromProfile(profile.value))
      }
    }
    catch (err) {
      console.error('[Audio] Не удалось применить настройки микрофона:', err)
      state.errorMsg = t('call.failed_to_switch_microphone_device')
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
    groupMicrophoneLease?.release()
    groupMicrophoneLease = null
    state.peers = {}
    state.groupId = null
    state.roomId = null
    state.isChatCollapsed = false
    state.hasOlderMessages = false
    callHistoryCursor = null
    state.myPeerId = null
    state.messages = []
    state.isSharingScreen = false
    state.activeSharerId = null
    state.activeScreenStream = null
    state.watchParty = null
    state.isWatchPartyMinimized = false
    state.tabletop = null
    state.isTabletopMinimized = false
    stopTabletopNetworking()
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
      senderPeerId: profile.value.id,
      authorName: profile.value.nickname,
      avatarId: profile.value.avatarId,
      html: params.html,
      plainText: params.plainText,
      timestamp: Date.now(),
      replyTo: params.replyTo,
      hasImage: Boolean(params.imageBlob),
      imageUrl: localImageUrl,
    }
    state.messages.push(msg)
    sendChatMessage(msg)
    void persistCallChatMessage(state.roomId, msg)
    if (params.imageBlob) {
      const cacheCfg = profile.value.cache
      if (cacheCfg?.cacheChatImages !== false) {
        await mediaDbService.saveMedia(messageId, params.imageBlob, cacheCfg?.maxCachedImages ?? 100)
      }
      await sendChatImage(messageId, params.imageBlob)
    }
  }

  function requestCallImage(messageId: string): boolean {
    if (!state.roomId)
      return false
    requestChatImage(messageId)
    return true
  }

  function setCallChatCollapsed(collapsed: boolean): void {
    state.isChatCollapsed = collapsed
    if (!collapsed && state.groupId && state.roomId)
      clearChatUnread(callUnreadKey(state.groupId, state.roomId))
    if (state.roomId) {
      void callDbService.saveCallUiState({
        roomId: state.roomId,
        chatCollapsed: collapsed,
        updatedAt: Date.now(),
      }).catch(() => {})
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
    loadOlderCallMessages,
    requestCallImage,
    setCallChatCollapsed,
    toggleMute,
    toggleScreenShare,
    changePeerVolume,
    syncAudioSettings,
    leaveCall,
    startTabletop,
    toggleTabletopMinimized,
    stopTabletop,
    voiceChangerOpen: voiceChangerModalOpen,
    openVoiceChangerModal,
  }
}
