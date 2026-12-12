<script setup lang="ts" vapor>
import type { PeerRecord } from '@/types/user'
import AppIcon from '@/components/ui/AppIcon.vue'
import IdbImage from '@/components/ui/IdbImage.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useCallStore } from '@/store/useCallStore'
import { useNavigationStore } from '@/store/useNavigationStore'
import { useUserStore } from '@/store/useUserStore'

const userStore = useUserStore()
const callStore = useCallStore()
const { openCall, openCreateRoom } = useNavigationStore()

async function handleSelectRoom(room: { id: string, name: string }) {
  await callStore.joinRoomCall({ roomId: room.id, roomName: room.name })
  openCall()
}

async function handleDeleteRoom(roomId: string) {
  if (callStore.state.roomId === roomId) {
    callStore.leaveCall()
  }
  await userStore.removeRoom(roomId)
}
async function handleDeletePeer(friend: PeerRecord) {
  userStore.removePeer(friend.id)
}
</script>

<template>
  <aside class="main-sidebar">
    <UiButton variant="primary" block @click="openCreateRoom">
      <AppIcon name="plus" size="16" />
      Новая встреча
    </UiButton>

    <div v-if="userStore.rooms.value.length" class="sidebar-section">
      <span class="sidebar-section__title">Комнаты</span>
      <div
        v-for="room in userStore.rooms.value"
        :key="room.id"
        class="sidebar-item"
        :class="{ active: callStore.state.roomId === room.id }"
        @click="handleSelectRoom(room)"
      >
        <div class="sidebar-item__avatar">
          <IdbImage v-if="room.coverKey" :file-key="room.coverKey" store-type="assets" />
          <AppIcon v-else name="hash" size="16" />
        </div>
        <span class="sidebar-item__name">{{ room.name }}</span>

        <div class="icon-button" @click.stop="handleDeleteRoom(room.id)">
          <AppIcon name="x" :size="16" />
        </div>
      </div>
    </div>

    <div v-if="userStore.peers.value.length" class="sidebar-section">
      <span class="sidebar-section__title">Друзья</span>
      <div
        v-for="friend in userStore.peers.value"
        :key="friend.id"
        class="sidebar-item sidebar-item--static"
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

<style scoped>
.main-sidebar {
  width: 240px;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-md);
  background-color: var(--bg-surface);
  border-right: 1px solid var(--border-color);
  overflow-y: auto;
}

.sidebar-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.sidebar-section__title {
  font-size: var(--text-xs);
  font-weight: 600;
  text-transform: uppercase;
  color: var(--text-muted);
  padding: 0 var(--space-xs);
  margin-bottom: 2px;
}

.sidebar-item {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: 6px 8px;
  border-radius: var(--radius-md);
  border: none;
  background: transparent;
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  text-align: left;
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
  width: 28px;
  height: 28px;
  border-radius: var(--radius-full);
  overflow: hidden;
  background-color: var(--bg-page);
  border: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--text-secondary);
}

.sidebar-item__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
