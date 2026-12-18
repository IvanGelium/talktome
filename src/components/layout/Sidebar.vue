<script setup lang="ts" vapor>
import type { GroupChannel, GroupRecord, PeerRecord } from '@/types/user'
import { reactive, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import IdbImage from '@/components/ui/IdbImage.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useToast } from '@/composables/useToast'
import { useCallStore } from '@/features/call/store'
import { useChatStore } from '@/features/chat/store'
import { useGroupSession } from '@/features/groups/session'
import { useNavigationStore } from '@/store/useNavigationStore'
import { useUserStore } from '@/store/useUserStore'

const userStore = useUserStore()
const callStore = useCallStore()
const chatStore = useChatStore()
const groupSession = useGroupSession()
const { screen, openCall, openChat, openDm, openGroupSettings } = useNavigationStore()
const toast = useToast()

const SIDEBAR_COLLAPSED_KEY = 'talktome:sidebar-collapsed'
const sidebarCollapsed = ref(readSidebarCollapsed())

function readSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1'
  }
  catch {
    return false
  }
}

function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value
  try {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, sidebarCollapsed.value ? '1' : '0')
  }
  catch {}
}

// Состояние открытых аккордеонов групп
const expandedGroups = reactive<Record<string, boolean>>({})
const copiedGroupId = ref<string | null>(null)

// Автоматически раскрываем активную группу
watch(
  () => userStore.state.activeGroupId,
  (id) => {
    if (id) {
      expandedGroups[id] = true
    }
  },
  { immediate: true },
)

async function toggleGroupAccordion(group: GroupRecord) {
  const isCurrentlyOpen = Boolean(expandedGroups[group.id])
  expandedGroups[group.id] = !isCurrentlyOpen

  // Если раскрыли группу и она еще не подключена — подключаем её P2P-лобби
  if (!isCurrentlyOpen && groupSession.state.activeGroupId !== group.id) {
    userStore.selectGroup(group.id)
    await groupSession.joinGroupSession(group)
  }
}

async function handleCopyInvite(group: GroupRecord) {
  const inviteUrl = userStore.buildGroupInviteUrl(group)
  await navigator.clipboard.writeText(inviteUrl)
  copiedGroupId.value = group.id
  window.setTimeout(() => {
    if (copiedGroupId.value === group.id) {
      copiedGroupId.value = null
    }
  }, 1500)
}

async function handleJoinFromClipboard() {
  let text = ''
  try {
    text = await navigator.clipboard.readText()
  }
  catch {
    toast.show('Не удалось прочитать буфер обмена', 'error')
    return
  }

  let group: GroupRecord | null = null
  try {
    group = await userStore.joinGroupByInviteString(text)
  }
  catch {}
  if (!group) {
    toast.show('В буфере нет подходящей ссылки-приглашения', 'error')
    return
  }

  toast.show(`Вы вошли в группу «${group.name}»`, 'success')
  const firstText = group.channels.find(channel => channel.kind === 'text')
  if (firstText) {
    await chatStore.openGroupTextChannel(group.id, firstText.id)
    openChat()
  }
  else {
    await groupSession.joinGroupSession(group)
    openCall()
  }
}

async function handleSelectTextChannel(group: GroupRecord, channel: GroupChannel) {
  await chatStore.openGroupTextChannel(group.id, channel.id)
  openChat()
}

async function handleSelectVoiceChannel(group: GroupRecord, channel: GroupChannel) {
  await callStore.joinRoomCall({
    groupId: group.id,
    roomId: channel.id,
    roomName: channel.name,
  })
  openCall()
}

async function handleOpenDirect(peerId: string) {
  if (peerId === userStore.profile.value?.id)
    return
  if (await chatStore.openDirectChat(peerId))
    openDm()
}

function handleDeletePeer(friend: PeerRecord) {
  void userStore.removePeer(friend.id)
}

function getVoiceOccupants(groupId: string, channelId: string) {
  if (groupSession.state.activeGroupId !== groupId)
    return []
  const list = []
  for (const member of groupSession.state.onlineMembers.values()) {
    if (member.activeVoiceChannelId === channelId) {
      list.push(member)
    }
  }
  return list
}

function getGroupMembersDisplay(group: GroupRecord) {
  const isCurrentGroup = groupSession.state.activeGroupId === group.id
  return group.memberIds.map((memberId) => {
    const onlineInfo = isCurrentGroup
      ? groupSession.state.onlineMembers.get(memberId)
      : undefined
    const savedInfo = userStore.peers.value.find(p => p.id === memberId)
    const isMe = memberId === userStore.profile.value?.id

    return {
      id: memberId,
      nickname: isMe
        ? `${userStore.profile.value?.nickname} (Вы)`
        : (onlineInfo?.nickname || savedInfo?.nickname || `User_${memberId.slice(0, 6)}`),
      avatarId: isMe
        ? (userStore.profile.value?.avatarId || 'dog')
        : (onlineInfo?.avatarId || savedInfo?.avatarId || 'dog'),
      isOnline: Boolean(onlineInfo) || isMe,
      isMe,
    }
  })
}
</script>

<template>
  <aside class="main-sidebar" :class="{ 'main-sidebar--collapsed': sidebarCollapsed }">
    <div class="sidebar-topline">
      <div v-if="!sidebarCollapsed" class="sidebar-create-actions">
        <UiButton variant="primary" block @click="openGroupSettings(null)">
          <AppIcon name="plus" size="16" />
          Новая группа
        </UiButton>
        <UiButton
          variant="secondary"
          class="sidebar-invite-button"
          title="Войти по ссылке из буфера обмена"
          aria-label="Войти по ссылке из буфера обмена"
          @click="handleJoinFromClipboard"
        >
          <AppIcon name="link" size="17" />
        </UiButton>
      </div>
      <button
        type="button"
        class="sidebar-toggle"
        :title="sidebarCollapsed ? 'Развернуть сайдбар' : 'Свернуть сайдбар'"
        :aria-label="sidebarCollapsed ? 'Развернуть сайдбар' : 'Свернуть сайдбар'"
        @click="toggleSidebar"
      >
        <AppIcon :name="sidebarCollapsed ? 'chevron-right' : 'chevron-left'" :size="18" />
      </button>
    </div>

    <!-- Секция Групп (Аккордеоны) -->
    <div v-if="!sidebarCollapsed && userStore.groups.value.length" class="sidebar-section">
      <span class="sidebar-section__title">Группы</span>

      <div v-for="group in userStore.groups.value" :key="group.id" class="group-accordion">
        <div
          class="group-header"
          :class="{ active: userStore.state.activeGroupId === group.id }"
          @click="toggleGroupAccordion(group)"
        >
          <div class="group-header__left">
            <AppIcon
              :name="expandedGroups[group.id] ? 'chevron-down' : 'chevron-right'"
              :size="16"
            />
            <div class="group-header__cover">
              <IdbImage v-if="group.coverKey" :file-key="group.coverKey" store-type="assets" />
            </div>

            <span class="group-header__name">{{ group.name }}</span>
          </div>

          <div class="group-header__actions">
            <div
              class="icon-button"
              @click.stop="handleCopyInvite(group)"
            >
              <AppIcon :name="copiedGroupId === group.id ? 'check' : 'link'" :size="17" />
            </div>
            <div
              class="icon-button"
              @click.stop="openGroupSettings(group.id)"
            >
              <AppIcon name="settings" :size="17" />
            </div>
          </div>
        </div>

        <!-- Внутренности раскрытой группы -->
        <div v-if="expandedGroups[group.id]" class="group-body">
          <!-- Подраздел: Чаты -->
          <div class="group-sub">
            <span class="group-sub__label">Чаты</span>
            <div
              v-for="ch in group.channels.filter(c => c.kind === 'text')"
              :key="ch.id"
              class="sidebar-item"
              :class="{
                active: screen === 'chat' && chatStore.state.activeChannelId === ch.id,
              }"
              @click="handleSelectTextChannel(group, ch)"
            >
              <AppIcon name="hash" :size="17" />
              <span class="sidebar-item__name">{{ ch.name }}</span>
            </div>
          </div>

          <!-- Подраздел: Звонки -->
          <div class="group-sub">
            <span class="group-sub__label">Звонки</span>
            <div
              v-for="ch in group.channels.filter(c => c.kind === 'voice')"
              :key="ch.id"
              class="voice-channel-wrap"
            >
              <div
                class="sidebar-item"
                :class="{
                  active: screen === 'call' && callStore.state.roomId === ch.id,
                }"
                @click="handleSelectVoiceChannel(group, ch)"
              >
                <AppIcon name="volume-2" :size="17" />
                <span class="sidebar-item__name">{{ ch.name }}</span>
              </div>

              <!-- Мини-список тех, кто сейчас в голосовой комнате -->
              <div
                v-if="getVoiceOccupants(group.id, ch.id).length"
                class="voice-occupants"
              >
                <div
                  v-for="occ in getVoiceOccupants(group.id, ch.id)"
                  :key="occ.peerId"
                  class="voice-occupant"
                >
                  <div class="voice-occupant__avatar">
                    <IdbImage :file-key="occ.avatarId" store-type="assets" />
                  </div>
                  <span class="voice-occupant__name">{{ occ.nickname }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Подраздел: Участники группы -->
          <div class="group-sub">
            <span class="group-sub__label">Участники</span>
            <div
              v-for="member in getGroupMembersDisplay(group)"
              :key="member.id"
              class="sidebar-item"
              :class="{ 'sidebar-item--static': member.isMe }"
              @click="!member.isMe && handleOpenDirect(member.id)"
            >
              <div class="sidebar-item__avatar">
                <IdbImage :file-key="member.avatarId" store-type="assets" />
                <span
                  class="status-dot"
                  :class="member.isOnline ? 'status-dot--online' : 'status-dot--offline'"
                />
              </div>
              <span class="sidebar-item__name">{{ member.nickname }}</span>
              <div
                v-if="!member.isMe && groupSession.state.activeGroupId === group.id"
                class="icon-button"
                @click.stop="groupSession.removeGroupMember(member.id)"
              >
                <AppIcon name="x" :size="16" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Библиотека сохраненных пиров -->
    <div v-if="!sidebarCollapsed && userStore.peers.value.length" class="sidebar-section">
      <span class="sidebar-section__title">Библиотека пиров</span>
      <div
        v-for="friend in userStore.peers.value"
        :key="friend.id"
        class="sidebar-item"
        :class="{
          active: screen === 'dm' && chatStore.state.activeFriendId === friend.id,
        }"
        @click="handleOpenDirect(friend.id)"
      >
        <div class="sidebar-item__avatar">
          <IdbImage :file-key="friend.avatarId" store-type="assets" />
        </div>
        <span class="sidebar-item__name">{{ friend.nickname }}</span>
        <div class="icon-button" @click.stop="handleDeletePeer(friend)">
          <AppIcon name="x" :size="16" />
        </div>
      </div>
    </div>
  </aside>
</template>

<style>
.sidebar-topline {
  display: flex;
  align-items: center;
  gap: 6px;
}

.sidebar-create-actions {
  display: flex;
  gap: var(--space-sm);
  flex: 1;
  min-width: 0;
}

.sidebar-invite-button {
  padding-left: 10px;
  padding-right: 10px;
  flex-shrink: 0;
}

.sidebar-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 36px;
  flex-shrink: 0;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background-color: var(--bg-page);
  color: var(--text-secondary);
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast),
    border-color var(--transition-fast);
}

.sidebar-toggle:hover {
  border-color: var(--primary);
  background-color: var(--primary-subtle);
  color: var(--primary);
}

.main-sidebar {
  width: 248px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px;
  background-color: var(--bg-surface);
  border-right: 1px solid var(--border-color);
  overflow-y: auto;
  transition:
    width var(--transition-normal),
    padding var(--transition-normal);
}

.main-sidebar--collapsed {
  width: 44px;
  padding: 10px 5px;
  align-items: center;
  overflow: hidden;
}

.main-sidebar--collapsed .sidebar-topline {
  width: 100%;
  justify-content: center;
}

.main-sidebar--collapsed .sidebar-toggle {
  width: 32px;
  height: 32px;
  border-color: transparent;
  background-color: transparent;
}
.sidebar-section {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.sidebar-section__title {
  font-size: var(--text-xs);
  font-weight: 600;
  text-transform: uppercase;
  color: var(--text-muted);
  padding: 0 6px;
  margin-bottom: 2px;
}
.group-accordion {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  overflow: hidden;
  background-color: var(--bg-page);
}
.group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 7px;
  background-color: var(--bg-surface);
  cursor: pointer;
  user-select: none;
  transition: background-color var(--transition-fast);
}
.group-header:hover {
  background-color: var(--bg-surface-hover);
}
.group-header.active {
  color: var(--primary);
  font-weight: 600;
}
.group-header__left {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
}

.group-header__cover {
  width: 28px;
  height: 28px;
  min-width: 28px;
  min-height: 28px;
  border-radius: var(--radius-sm);
  overflow: hidden;
  flex-shrink: 0;
  border: 1px solid var(--border-color);
  background-color: var(--bg-page);
}

.group-header__name {
  font-size: var(--text-sm);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.group-header__actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.group-header__actions .icon-button,
.sidebar-item > .icon-button {
  width: 24px;
  height: 24px;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
}

.group-header__actions .icon-button:hover,
.sidebar-item > .icon-button:hover {
  background-color: var(--bg-surface-hover);
}

.group-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 6px;
  border-top: 1px solid var(--border-color);
}
.group-sub {
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.group-sub__label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--text-muted);
  padding: 0 4px;
}
.sidebar-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 3px 6px;
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-size: var(--text-sm);
  cursor: pointer;
  transition: background-color var(--transition-fast);
}
.sidebar-item:hover:not(.sidebar-item--static) {
  background-color: var(--bg-surface-hover);
}
.sidebar-item.active {
  background-color: var(--primary-subtle);
  color: var(--primary);
  font-weight: 500;
}
.sidebar-item--static {
  cursor: default;
}
.sidebar-item__avatar {
  position: relative;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-full);
  overflow: visible;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.sidebar-item__avatar :deep(img) {
  border-radius: var(--radius-full);
}
.status-dot {
  position: absolute;
  bottom: -1px;
  right: -1px;
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  border: 1.5px solid var(--bg-surface);
}
.status-dot--online {
  background-color: var(--status-success);
}
.status-dot--offline {
  background-color: var(--text-muted);
}
.sidebar-item__name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.voice-occupants {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-left: 22px;
  margin-top: 2px;
}
.voice-occupant {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--text-xs);
  color: var(--text-secondary);
}
.voice-occupant__avatar {
  width: 18px;
  height: 18px;
  border-radius: var(--radius-full);
  overflow: hidden;
}
</style>
