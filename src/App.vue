<script setup vapor lang="ts">
import { onMounted } from 'vue'
import Header from '@/components/layout/Header.vue'
import Sidebar from '@/components/layout/Sidebar.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import IdbImage from '@/components/ui/IdbImage.vue'
import UiButton from '@/components/ui/UiButton.vue'
import CallView from '@/components/views/CallView.vue'
import CreateRoomView from '@/components/views/CreateRoomView.vue'
import SettingsView from '@/components/views/SettingsView.vue'
import { useCallStore } from '@/store/useCallStore'
import { useNavigationStore } from '@/store/useNavigationStore'
import { useUserStore } from '@/store/useUserStore'

const userStore = useUserStore()
const callStore = useCallStore()
const { screen, openCall } = useNavigationStore()

onMounted(async () => {
  await userStore.initUserStore()

  // Проверяем, не зашел ли пользователь по ссылке-приглашению ?room=...
  const url = new URL(window.location.href)
  const invitedRoomId = url.searchParams.get('room')

  if (invitedRoomId) {
    // Убираем параметр из URL, чтобы адресная строка оставалась чистой
    url.searchParams.delete('room')
    window.history.replaceState({}, '', url.toString())

    // Ищем, может эта комната уже есть в истории (чтобы подтянуть ее название)
    const existing = userStore.rooms.value.find(r => r.id === invitedRoomId)
    await callStore.joinRoomCall({
      roomId: invitedRoomId,
      roomName: existing?.name,
    })
    openCall()
  }
})
</script>

<template>
  <div class="main-page">
    <Header />
    <div v-if="userStore.isReady.value" class="main-wrapper">
      <Sidebar />
      <main class="main-slot">
        <CallView v-if="screen === 'call'" />
        <SettingsView v-else-if="screen === 'settings'" />
        <CreateRoomView v-else-if="screen === 'create-room'" />
      </main>
    </div>
  </div>
</template>

<style scoped>
.main-page {
  height: 100dvh;
  max-height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--bg-page);
}

.main-wrapper {
  flex: 1;
  display: flex;
  min-height: 0;
}

.main-slot {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow-y: auto;
}
</style>
