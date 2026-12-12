export interface AudioSettings {
  inputDeviceId: string
  outputDeviceId: string
  micVolume: number
  noiseSuppression: boolean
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
