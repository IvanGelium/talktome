// import type { UserIdentity } from '@/core/crypto'
import type { GroupTransportConfig } from '@/types/network'
import type {
  AudioSettings,
  CacheSettings,
  GroupChannel,
  GroupRecord,
  GroupScaleMode,
  PeerRecord,
  UserContextState,
  UserProfile,
} from '@/types/user'
import { computed, reactive, readonly } from 'vue'
import { PacketCodec } from '@/core/codec'
import { CryptoEngine } from '@/core/crypto'
import { t } from '@/i18n'
import { callDbService } from '@/services/db/callDb'
import { mediaDbService } from '@/services/db/mediaDb'
import { normalizeUserProfile } from '@/utils/defaultUser'

const PUBLIC_APP_URL = 'https://natone.ru'

const state = reactive<UserContextState>({
  identity: null,
  profile: null,
  peers: [],
  groups: [],
  activeGroupId: null,
  activeTextChannelId: null,
  isInitialized: false,
})

export function useUserStore() {
  const identity = computed(() => state.identity)
  const profile = computed(() => state.profile)
  const peers = computed(() => state.peers)
  const groups = computed(() => state.groups)
  const activeGroup = computed(() => state.groups.find(g => g.id === state.activeGroupId) ?? null)
  const isReady = computed(() => state.isInitialized)

  async function initUserStore() {
    if (state.isInitialized)
      return

    await callDbService.ensureReady()

    // 1. Инициализируем или загружаем криптопаспорт (Ed25519)
    let currentIdentity = await callDbService.getIdentity()
    if (!currentIdentity) {
      currentIdentity = await CryptoEngine.generateIdentity()
      await callDbService.saveIdentity(currentIdentity)
    }
    state.identity = currentIdentity
    const cryptoUserId = PacketCodec.toHex(currentIdentity.publicKeyRaw)

    // 2. Загружаем профиль, глобальные контакты и группы
    const [rawProfile, savedPeers, savedGroups] = await Promise.all([
      callDbService.getProfile(),
      callDbService.getAllPeers(),
      callDbService.getAllGroups(),
    ])

    const validProfile = normalizeUserProfile(cryptoUserId, rawProfile)
    if (!rawProfile || JSON.stringify(rawProfile) !== JSON.stringify(validProfile)) {
      await callDbService.saveProfile(validProfile)
    }

    state.profile = validProfile
    state.peers = Array.isArray(savedPeers)
      ? savedPeers.sort((a, b) => b.lastSeen - a.lastSeen)
      : []
    state.groups = Array.isArray(savedGroups)
      ? savedGroups.sort((a, b) => b.lastJoined - a.lastJoined)
      : []

    // Выбираем последнюю активную группу, если есть
    const firstGroup = state.groups[0]
    if (firstGroup) {
      selectGroup(firstGroup.id)
    }

    state.isInitialized = true
  }

  function selectGroup(groupId: string | null) {
    state.activeGroupId = groupId
    if (!groupId) {
      state.activeTextChannelId = null
      return
    }
    const group = state.groups.find(g => g.id === groupId)
    const firstTextChannel = group?.channels.find(c => c.kind === 'text')
    state.activeTextChannelId = firstTextChannel?.id ?? null
  }

  function selectTextChannel(channelId: string | null) {
    state.activeTextChannelId = channelId
  }

  async function updateProfile(patch: Partial<Omit<UserProfile, 'id' | 'audio'>>) {
    if (!state.profile)
      return
    Object.assign(state.profile, patch)
    await callDbService.saveProfile(state.profile)
  }

  async function updateAudioSettings(patch: Partial<AudioSettings>) {
    if (!state.profile)
      return
    Object.assign(state.profile.audio, patch)
    await callDbService.saveProfile(state.profile)
  }

  async function updateCacheSettings(patch: Partial<CacheSettings>) {
    if (!state.profile)
      return
    if (!state.profile.cache) {
      state.profile.cache = { cacheChatImages: true, maxCachedImages: 100 }
    }
    Object.assign(state.profile.cache, patch)
    await callDbService.saveProfile(state.profile)
  }

  // --- Глобальные контакты ---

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
    await callDbService.savePeer(peer)
  }

  async function removePeer(peerId: string) {
    state.peers = state.peers.filter(p => p.id !== peerId)
    await callDbService.deletePeer(peerId)
  }

  // --- Управление Группами ---

  async function createGroup(params: {
    name: string
    coverKey?: string
    scaleMode?: GroupScaleMode
    transport?: GroupTransportConfig
  }): Promise<GroupRecord> {
    const groupId = PacketCodec.toHex(PacketCodec.generateUuidV7())
    const { rawBase64Url } = await CryptoEngine.generateGroupKey()
    const now = Date.now()
    const defaultChannels = await deriveDefaultChannels(groupId, now)

    const newGroup: GroupRecord = {
      id: groupId,
      name: params.name.trim() || t('groups.new_group'),
      coverKey: params.coverKey,
      secretKeyBase64: rawBase64Url,
      scaleMode: params.scaleMode ?? 'small',
      transport: params.transport ?? {
        mode: 'custom',
        signalingUrl: 'wss://natone.ru/talktome/ws',
        iceServers: [
          { urls: 'stun:natone.ru:3478' },
        ],
      },
      channels: defaultChannels,
      memberIds: state.profile
        ? [state.profile.id]
        : [],
      lastJoined: now,
      updatedAt: now,
    }

    await upsertGroup(newGroup)
    selectGroup(newGroup.id)
    return newGroup
  }

  async function applyRemoteGroupMeta(
    groupId: string,
    meta: { name: string, coverKey?: string, channels: GroupChannel[], updatedAt: number },
  ): Promise<void> {
    const group = state.groups.find(g => g.id === groupId)
    if (!group)
      return

    const localUpdated = group.updatedAt || 0
    if (localUpdated > 0 && meta.updatedAt <= localUpdated)
      return

    const updated: GroupRecord = {
      ...JSON.parse(JSON.stringify(group)),
      name: meta.name,
      coverKey: meta.coverKey,
      channels: meta.channels,
      updatedAt: meta.updatedAt || Date.now(),
    }
    await upsertGroup(updated)
  }

  async function upsertGroup(group: GroupRecord) {
    const plainGroup: GroupRecord = JSON.parse(JSON.stringify(group))
    const index = state.groups.findIndex(g => g.id === plainGroup.id)
    if (index !== -1 && state.groups[index]) {
      Object.assign(state.groups[index], plainGroup)
    }
    else {
      state.groups.unshift(plainGroup)
    }
    await callDbService.saveGroup(plainGroup)
  }

  async function removeGroup(groupId: string) {
    const target = state.groups.find(g => g.id === groupId)
    state.groups = state.groups.filter(g => g.id !== groupId)
    await callDbService.deleteGroup(groupId)

    if (target) {
      for (const ch of target.channels) {
        if (ch.coverKey) {
          await mediaDbService.deleteAsset(ch.coverKey)
        }
      }
    }

    if (state.activeGroupId === groupId) {
      selectGroup(state.groups[0]?.id ?? null)
    }
  }

  /** Добавить текстовую или голосовую комнату внутрь группы */
  async function addChannelToGroup(
    groupId: string,
    channel: Omit<GroupChannel, 'id' | 'createdAt'> & { id?: string },
  ): Promise<GroupChannel | null> {
    const group = state.groups.find(g => g.id === groupId)
    if (!group)
      return null

    const newChannel: GroupChannel = {
      id: channel.id ?? PacketCodec.toHex(PacketCodec.generateUuidV7()),
      name: channel.name.trim(),
      kind: channel.kind,
      coverKey: channel.coverKey,
      createdAt: Date.now(),
    }

    if (!group.channels.some(c => c.id === newChannel.id)) {
      group.channels.push(newChannel)
      await callDbService.saveGroup(group)
    }
    return newChannel
  }

  /** Зарегистрировать участника в списке членов группы */
  async function addMemberToGroup(groupId: string, memberId: string) {
    const group = state.groups.find(g => g.id === groupId)
    if (!group || group.memberIds.includes(memberId))
      return

    group.memberIds.push(memberId)
    await callDbService.saveGroup(group)
  }

  function buildGroupInviteUrl(group: GroupRecord): string {
    const base = '__TAURI_INTERNALS__' in window
      ? PUBLIC_APP_URL
      : `${window.location.origin}${window.location.pathname}`

    const serverParam = group.transport.mode === 'public'
      ? ':public'
      : (group.transport.signalingUrl && group.transport.signalingUrl !== 'wss://natone.ru/talktome/ws'
          ? `:${encodeURIComponent(group.transport.signalingUrl)}`
          : '')

    return `${base}#g:${group.id}:${group.secretKeyBase64}${serverParam}`
  }

  async function removeMemberFromGroup(groupId: string, memberId: string) {
    const group = state.groups.find(g => g.id === groupId)
    if (!group || !group.memberIds.includes(memberId))
      return

    group.memberIds = group.memberIds.filter(id => id !== memberId)
    await callDbService.saveGroup(JSON.parse(JSON.stringify(group)))
  }

  async function joinGroupByInviteString(rawInput: string): Promise<GroupRecord | null> {
    const trimmed = rawInput.trim()
    const hashIndex = trimmed.indexOf('#g:')
    if (hashIndex === -1)
      return null

    // Формат: #g:<groupId>:<secretKeyBase64>[:<encodedTransportParam>]
    const parts = trimmed.slice(hashIndex + 3).split(':')
    const groupId = parts[0]
    const secretKeyBase64 = parts[1]
    const encodedTransport = parts[2]

    if (!groupId || !secretKeyBase64)
      return null

    let group = state.groups.find(g => g.id === groupId)
    if (!group) {
      const transportParam = encodedTransport
        ? decodeURIComponent(encodedTransport)
        : undefined
      const now = Date.now()
      const defaultChannels = await deriveDefaultChannels(groupId, now)

      const transport = transportParam === 'public'
        ? {
            mode: 'public' as const,
            iceServers: [
              { urls: 'stun:natone.ru:3478' },
            ],
          }
        : {
            mode: 'custom' as const,
            signalingUrl: transportParam || 'wss://natone.ru/talktome/ws',
            iceServers: [
              { urls: 'stun:natone.ru:3478' },
            ],
          }

      group = {
        id: groupId,
        name: t('app.group_number', {
          id: (groupId.slice(0, 6)),
        }),
        secretKeyBase64,
        scaleMode: 'small',
        transport,
        channels: defaultChannels,
        memberIds: state.profile
          ? [state.profile.id]
          : [],
        lastJoined: now,
        updatedAt: 0,
      }
      await upsertGroup(group)
    }

    return group
  }

  return {
    state: readonly(state),
    identity,
    profile,
    peers,
    groups,
    activeGroup,
    isReady,
    joinGroupByInviteString,
    initUserStore,
    selectGroup,
    selectTextChannel,
    updateProfile,
    updateAudioSettings,
    upsertPeer,
    removePeer,
    createGroup,
    upsertGroup,
    removeGroup,
    addChannelToGroup,
    addMemberToGroup,
    buildGroupInviteUrl,
    applyRemoteGroupMeta,
    updateCacheSettings,
    removeMemberFromGroup,
  }
}

export async function deriveDefaultChannels(groupId: string, createdAt: number): Promise<GroupChannel[]> {
  const enc = new TextEncoder()
  const [textHash, voiceHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(`${groupId}:default-text`)),
    crypto.subtle.digest('SHA-256', enc.encode(`${groupId}:default-voice`)),
  ])

  const textId = PacketCodec.toHex(new Uint8Array(textHash).slice(0, 16))
  const voiceId = PacketCodec.toHex(new Uint8Array(voiceHash).slice(0, 16))

  return [
    {
      id: textId,
      name: t('app.general_chat'),
      kind: 'text',
      createdAt,
    },
    {
      id: voiceId,
      name: t('app.voice'),
      kind: 'voice',
      createdAt,
    },
  ]
}
