<script setup vapor lang="ts">
import { onMounted } from 'vue'
import Header from '@/components/layout/Header.vue'
import Sidebar from '@/components/layout/Sidebar.vue'
import ToastHost from '@/components/ui/ToastHost.vue'
import AboutView from '@/components/views/aboutView.vue'
import CallView from '@/components/views/CallView.vue'
import GroupSettingsView from '@/components/views/GroupSettingsView.vue'
import SettingsView from '@/components/views/SettingsView.vue'
import { useCallStore } from '@/features/call/store'
import DirectCallBar from '@/features/call/ui/DirectCallBar.vue'
import { useChatStore } from '@/features/chat/store'
import ChatPanel from '@/features/chat/ui/ChatPanel.vue'
import { useDirectSession } from '@/features/direct/session'
import { useGroupSession } from '@/features/groups/session'
import GamepackEditor from '@/features/tabletop/ui/GamepackEditor.vue'
import { t } from '@/i18n'
import { useFileShare } from '@/services/fileShare'
import { useNavigationStore } from '@/store/useNavigationStore'
import { deriveDefaultChannels, useUserStore } from '@/store/useUserStore'

const userStore = useUserStore()
const callStore = useCallStore()
const chatStore = useChatStore()
const groupSession = useGroupSession()
const directSession = useDirectSession()
const fileShare = useFileShare()
const { screen, openChat } = useNavigationStore()

async function handleInviteHash() {
  const hash = window.location.hash
  if (!hash.startsWith('#g:'))
    return

  // Формат: #g:<groupId>:<secretKeyBase64>[:<encodedTransportParam>]
  const parts = hash.slice(3).split(':')
  const groupId = parts[0]
  const secretKeyBase64 = parts[1]
  const encodedTransport = parts[2]

  if (!groupId || !secretKeyBase64)
    return

  // Очищаем хэш из URL сразу после чтения
  window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}`)

  let group = userStore.groups.value.find(g => g.id === groupId)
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
      memberIds: userStore.profile.value
        ? [userStore.profile.value.id]
        : [],
      lastJoined: now,
      updatedAt: 0, // 0 гарантирует, что при встрече с создателем примется его актуальное имя группы
    }
    await userStore.upsertGroup(group)
  }

  const firstText = group.channels.find(c => c.kind === 'text')
  if (firstText) {
    await chatStore.openGroupTextChannel(group.id, firstText.id)
    openChat()
  }
  else {
    userStore.selectGroup(group.id)
    await groupSession.joinGroupSession(group)
  }
}

onMounted(async () => {
  await userStore.initUserStore()
  await fileShare.restoreSharedFiles()

  const isTauri = '__TAURI_INTERNALS__' in window

  if (isTauri) {
    const { listen } = await import('@tauri-apps/api/event')
    await listen<string>('deep-link-url', async (event) => {
      const url = new URL(event.payload)
      if (url.hash) {
        window.location.hash = url.hash
        await handleInviteHash()
      }
    })
  }
  else if (window.location.hash.startsWith('#g:')) {
  // Пробуем открыть ссылку в нативном клиенте, если он установлен на ПК
    const nativeUrl = `talktome://join${window.location.hash}`
    const iframe = document.createElement('iframe')
    iframe.style.display = 'none'
    iframe.src = nativeUrl
    document.body.appendChild(iframe)
    window.setTimeout(() => iframe.remove(), 1500)
  }

  // Запускаем фоновый прием входящих ЛС и звонков 1-на-1
  const defaultTransport = userStore.activeGroup.value?.transport
  void directSession.startPersonalInbox(defaultTransport)

  // Проверяем, не зашел ли юзер по инвайт-ссылке #g:...
  await handleInviteHash()

  // Если инвайта не было, но есть активная группа — подключаемся к её P2P-лобби
  if (!groupSession.state.activeGroupId && userStore.activeGroup.value) {
    await groupSession.joinGroupSession(userStore.activeGroup.value)
  }
})
</script>

<template>
  <div class="main-page">
    <Header />
    <DirectCallBar />
    <ToastHost />
    <div v-if="userStore.isReady.value" class="main-wrapper">
      <Sidebar />
      <main class="main-slot">
        <CallView v-if="screen === 'call'" />
        <ChatPanel v-else-if="screen === 'chat' || screen === 'dm'" mode="main" />
        <GroupSettingsView v-else-if="screen === 'group-settings'" />
        <SettingsView v-else-if="screen === 'settings'" />
        <AboutView v-else-if="screen === 'about'" />
        <GamepackEditor v-else-if="screen === 'pack-editor'" />
      </main>
      <ChatPanel v-if="callStore.isInCall.value && screen === 'call'" mode="sidebar" />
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
