export interface AudioSettings {
  inputDeviceId: string
  outputDeviceId: string
  micVolume: number // 0..200 (%)
  noiseSuppression: boolean
  soundpadVolume: number // 0..100 (%)
}

export interface PeerRecord {
  id: string
  nickname: string
  avatarId: string
  lastSeen: number
  customVolume: number
}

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
}

export interface UserContextState {
  profile: UserProfile | null
  peers: PeerRecord[]
  rooms: RoomRecord[]
  isInitialized: boolean
}
