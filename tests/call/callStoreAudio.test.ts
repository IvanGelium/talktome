// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { reactive } from 'vue'
import { useCallStore } from '@/features/call/store'

const shared = vi.hoisted(() => ({
  profile: null as any,
}))

const audioMock = vi.hoisted(() => ({
  acquireMicrophone: vi.fn(async () => ({
    stream: { id: 'processed-stream' },
    onStreamChange: vi.fn(() => () => {}),
    release: vi.fn(),
  })),
  getProcessedStream: vi.fn(() => ({ id: 'processed-stream' })),
  reconfigureMicrophone: vi.fn(async () => true),
  setMicGain: vi.fn(),
  setMuted: vi.fn(),
  setVoiceChangerSettings: vi.fn(async () => {}),
  setVoiceEffects: vi.fn(),
}))

vi.mock('@/services/audio', () => audioMock)

const rtcMock = vi.hoisted(() => ({
  broadcastMyState: vi.fn(),
  disconnectFromRoom: vi.fn(),
  replaceLocalAudioStream: vi.fn(),
  requestChatImage: vi.fn(),
  sendChatImage: vi.fn(async () => {}),
  sendChatMessage: vi.fn(),
  sendTabletopState: vi.fn(),
  sendWatchPartyState: vi.fn(),
  setOutputDevice: vi.fn(async () => {}),
  setPeerVolume: vi.fn(),
  startScreenShare: vi.fn(async () => null),
  stopScreenShare: vi.fn(),
}))

vi.mock('@/services/rtc', () => rtcMock)

vi.mock('@/store/useUserStore', async () => {
  const { computed } = await import('vue')
  return {
    useUserStore: () => ({
      profile: computed(() => shared.profile),
      identity: computed(() => null),
      peers: computed(() => []),
      groups: computed(() => []),
    }),
  }
})

vi.mock('@/features/call/connectCall', () => ({
  connectCallRoom: vi.fn(),
}))
vi.mock('@/features/groups/session', () => ({
  useGroupSession: () => ({
    state: { activeGroupId: null },
    setActiveVoiceChannel: vi.fn(),
  }),
}))
vi.mock('@/features/tabletop/net/session', () => ({
  startHostingTabletop: vi.fn(),
  stopTabletopNetworking: vi.fn(),
}))
vi.mock('@/features/chat/messagePackets', () => ({
  packChatMessage: vi.fn(),
  unpackChatMessage: vi.fn(),
}))
vi.mock('@/features/chat/unread', () => ({
  callUnreadKey: vi.fn(),
  clearChatUnread: vi.fn(),
}))
vi.mock('@/services/db/callDb', () => ({
  callDbService: {},
  MESSAGE_PAGE_SIZE: 30,
}))
vi.mock('@/services/db/mediaDb', () => ({
  mediaDbService: {},
}))
vi.mock('@/i18n', () => ({
  t: (key: string) => key,
}))

function baseProfile() {
  return reactive({
    id: 'me',
    nickname: 'Me',
    avatarId: 'dog',
    audio: {
      inputDeviceId: 'default',
      outputDeviceId: 'default',
      micVolume: 100,
      noiseSuppression: true,
      useCompressor: true,
      voiceChangerEnabled: true,
      voicePitchSemitones: 0,
      voiceFormantSemitones: 0,
      voiceReverbEnabled: false,
      voiceReverbStrength: 60,
      voiceMuffleEnabled: false,
      voiceMuffleStrength: 60,
      voiceRadioEnabled: false,
      voiceRadioStrength: 60,
      voiceChorusEnabled: false,
      voiceChorusStrength: 60,
      voiceRingModEnabled: false,
      voiceRingModStrength: 60,
      voiceRingModFrequency: 80,
      voicePsychoEchoEnabled: false,
      voicePsychoEchoStrength: 60,
    },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  shared.profile = baseProfile()
})

describe('call store audio sync', () => {
  it('does not rebuild the microphone for a voice change from a fresh store instance', async () => {
    const first = useCallStore()
    await first.setupAudio()
    audioMock.reconfigureMicrophone.mockClear()
    audioMock.setVoiceChangerSettings.mockClear()
    audioMock.setVoiceEffects.mockClear()

    shared.profile.audio.voicePitchSemitones = 4
    const modalStore = useCallStore()
    await modalStore.syncAudioSettings()

    expect(audioMock.reconfigureMicrophone).not.toHaveBeenCalled()
    expect(audioMock.setVoiceChangerSettings).toHaveBeenCalledWith({
      enabled: true,
      pitchSemitones: 4,
      formantSemitones: 0,
    })
    expect(audioMock.setVoiceEffects).toHaveBeenCalled()
  })

  it('does not rebuild the microphone when only an effect strength changes', async () => {
    const first = useCallStore()
    await first.setupAudio()
    audioMock.reconfigureMicrophone.mockClear()
    audioMock.setVoiceChangerSettings.mockClear()

    shared.profile.audio.voiceReverbEnabled = true
    shared.profile.audio.voiceReverbStrength = 85
    const modalStore = useCallStore()
    await modalStore.syncAudioSettings()

    expect(audioMock.reconfigureMicrophone).not.toHaveBeenCalled()
    expect(audioMock.setVoiceEffects).toHaveBeenCalledWith(expect.objectContaining({
      reverbEnabled: true,
      reverbStrength: 85,
    }))
    expect(audioMock.setVoiceChangerSettings).not.toHaveBeenCalled()
  })

  it('still rebuilds the microphone when the input device really changes', async () => {
    const first = useCallStore()
    await first.setupAudio()
    audioMock.reconfigureMicrophone.mockClear()
    audioMock.setVoiceChangerSettings.mockClear()

    shared.profile.audio.inputDeviceId = 'usb-mic'
    await first.syncAudioSettings()

    expect(audioMock.reconfigureMicrophone).toHaveBeenCalledOnce()
    expect(audioMock.setVoiceChangerSettings).not.toHaveBeenCalled()
  })

  it('shares the voice changer modal state between store instances', () => {
    const first = useCallStore()
    const second = useCallStore()
    first.voiceChangerOpen.value = false

    second.openVoiceChangerModal()

    expect(first.voiceChangerOpen.value).toBe(true)
  })
})
