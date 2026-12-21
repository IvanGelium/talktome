import type { UserIdentity } from '@/core/crypto'
import type { GroupTransportConfig } from '@/types/network'

export interface AudioSettings {
  inputDeviceId: string
  outputDeviceId: string
  micVolume: number // 0..200 (%)
  noiseSuppression: boolean
  useCompressor: boolean // Компрессор динамического диапазона
  voiceChangerEnabled: boolean
  voicePitchSemitones: number // -12..12
  voiceFormantSemitones: number // -8..8
  voiceReverbEnabled: boolean
  voiceReverbStrength: number // 0..100 (%)
  voiceMuffleEnabled: boolean
  voiceMuffleStrength: number // 0..100 (%)
  voiceRadioEnabled: boolean
  voiceRadioStrength: number // 0..100 (%)
  voiceChorusEnabled: boolean
  voiceChorusStrength: number // 0..100 (%)
  voiceRingModEnabled: boolean
  voiceRingModStrength: number // 0..100 (%)
  voiceRingModFrequency: number // 30..300 (Hz)
  voiceTelephoneEnabled: boolean
  voiceTelephoneStrength: number // 0..100 (%)
  voicePsychoEchoEnabled: boolean
  voicePsychoEchoStrength: number // 0..100 (%)
  soundpadVolume: number // 0..100 (%)
  sfxVolume: number // 0..100 (%), громкость звуков интерфейса/игр
}

export interface CacheSettings {
  cacheChatImages: boolean
  maxCachedImages: number // Лимит файлов до ротации (например, 100)
}

/** Глобальная адресная книга пиров (не привязана к конкретной группе) */
export interface PeerRecord {
  id: string
  nickname: string
  avatarId: string
  lastSeen: number
  customVolume: number
}

/** Канал/комната внутри конкретной группы */
export interface GroupChannel {
  id: string
  name: string
  kind: 'voice' | 'text'
  coverKey?: string
  createdAt: number
}

export type GroupScaleMode = 'small' | 'community'

export interface GroupRecord {
  id: string
  name: string
  coverKey?: string
  secretKeyBase64: string
  scaleMode: GroupScaleMode
  transport: GroupTransportConfig
  channels: GroupChannel[]
  memberIds: string[]
  lastJoined: number
  updatedAt: number
}
/** Старая RoomRecord (можно оставить как deprecated для мягкой миграции) */
export interface RoomRecord {
  id: string
  name: string
  coverKey?: string
  lastJoined: number
}

export interface UserProfile {
  id: string
  nickname: string
  avatarId: string
  audio: AudioSettings
  cache: CacheSettings
}

export interface UserContextState {
  identity: UserIdentity | null
  profile: UserProfile | null
  peers: PeerRecord[] // Глобальные контакты
  groups: GroupRecord[] // Группы пользователя
  activeGroupId: string | null // Текущая открытая группа
  activeTextChannelId: string | null // Текущий открытый текстовый чат
  isInitialized: boolean
}
