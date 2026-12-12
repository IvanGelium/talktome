import type {
  AudioSettings,
  PeerRecord,
  RoomRecord,
  UserContextState,
  UserProfile,
} from '@/types/user'
import { computed, reactive, readonly } from 'vue'
import { dbService } from '@/services/indexDb'
import { normalizeUserProfile } from '@/utils/defaultUser'

const state = reactive<UserContextState>({
  profile: null,
  peers: [],
  rooms: [],
  isInitialized: false,
})

export function useUserStore() {
  const profile = computed(() => state.profile)
  const peers = computed(() => state.peers)
  const rooms = computed(() => state.rooms)
  const isReady = computed(() => state.isInitialized)

  async function initUserStore() {
    if (state.isInitialized)
      return

    await dbService.ensureReady()

    const [rawProfile, savedPeers, savedRooms] = await Promise.all([
      dbService.getProfile(),
      dbService.getAllPeers(),
      dbService.getAllRooms(),
    ])
    const validProfile = normalizeUserProfile(rawProfile)

    if (!rawProfile || JSON.stringify(rawProfile) !== JSON.stringify(validProfile)) {
      await dbService.saveProfile(validProfile)
    }

    state.profile = validProfile
    state.peers = Array.isArray(savedPeers)
      ? savedPeers.sort((a, b) => b.lastSeen - a.lastSeen)
      : []
    state.rooms = Array.isArray(savedRooms)
      ? savedRooms.sort((a, b) => b.lastJoined - a.lastJoined)
      : []

    state.isInitialized = true
  }

  async function updateProfile(patch: Partial<Omit<UserProfile, 'id' | 'audio'>>) {
    if (!state.profile)
      return
    Object.assign(state.profile, patch)
    await dbService.saveProfile(state.profile)
  }

  async function updateAudioSettings(patch: Partial<AudioSettings>) {
    if (!state.profile)
      return
    Object.assign(state.profile.audio, patch)
    await dbService.saveProfile(state.profile)
  }

  async function upsertPeer(peer: PeerRecord) {
    const index = state.peers.findIndex(p => p.id === peer.id)
    if (index !== -1) {
      state.peers[index] = {
        ...state.peers[index],
        ...peer,
      }
    }
    else {
      state.peers.unshift(peer)
    }
    await dbService.savePeer(peer)
  }

  async function upsertRoom(room: RoomRecord) {
    const index = state.rooms.findIndex(r => r.id === room.id)
    if (index !== -1) {
      state.rooms[index] = {
        ...state.rooms[index],
        ...room,
      }
    }
    else {
      state.rooms.unshift(room)
    }
    await dbService.saveRoom(room)
  }

  async function removeRoom(roomId: string) {
    const target = state.rooms.find(r => r.id === roomId)
    state.rooms = state.rooms.filter(r => r.id !== roomId)

    await dbService.deleteRoom(roomId)
    if (target?.coverKey) {
      await dbService.deleteAsset(target.coverKey)
    }
  }

  async function removePeer(peerId: string) {
    state.peers = state.peers.filter(p => p.id !== peerId)
    await dbService.deletePeer(peerId)
  }

  return {
    state: readonly(state),
    profile,
    peers,
    rooms,
    isReady,

    initUserStore,
    updateProfile,
    removeRoom,
    removePeer,
    updateAudioSettings,
    upsertPeer,
    upsertRoom,
  }
}
