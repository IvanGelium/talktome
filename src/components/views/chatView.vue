<script setup lang="ts" vapor>
import { nextTick, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import IdbImage from '@/components/ui/IdbImage.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useChatStore } from '@/features/chat/store'
import { useDirectSession } from '@/features/direct/session'
import { getProcessedStream, initMicStream } from '@/services/audio'
import { useNavigationStore } from '@/store/useNavigationStore'
import { useUserStore } from '@/store/useUserStore'

const userStore = useUserStore()
const chatStore = useChatStore()
const directSession = useDirectSession()
const { screen } = useNavigationStore()

const draftText = ref('')
const messagesContainer = ref<HTMLElement | null>(null)
const remoteScreenVideo = ref<HTMLVideoElement | null>(null)

// Автоскролл вниз при появлении новых сообщений
watch(
  () => chatStore.messages.value.length,
  async () => {
    await nextTick()
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  },
  { immediate: true },
)

// Привязка потока экрана собеседника в ЛС-звонке
watch(
  () => directSession.state.remoteScreenStream,
  (stream) => {
    if (remoteScreenVideo.value) {
      remoteScreenVideo.value.srcObject = stream
    }
  },
)

async function handleSend() {
  const text = draftText.value.trim()
  if (!text)
    return
  draftText.value = ''
  await chatStore.sendTextMessage(text)
}

async function ensureLocalMic(): Promise<MediaStream | null> {
  if (!getProcessedStream()) {
    const cfg = userStore.profile.value?.audio
    await initMicStream({
      micId: cfg?.inputDeviceId,
      micGain: (cfg?.micVolume ?? 100) / 100,
      useRnnoise: cfg?.noiseSuppression ?? true,
    })
  }
  return getProcessedStream()
}

async function handleStartDmCall() {
  const stream = await ensureLocalMic()
  if (stream) {
    await directSession.startDirectCall(stream)
  }
}

async function handleAcceptDmCall() {
  const stream = await ensureLocalMic()
  if (stream) {
    await directSession.acceptDirectCall(stream)
  }
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}
</script>

<template>
  <div class="chat-view">
    <!-- Шапка чата -->
    <header class="chat-view__header">
      <div class="chat-view__title-wrap">
        <h2 class="chat-view__title">
          {{ chatStore.chatTitle.value }}
        </h2>
        <span
          v-if="screen === 'dm'"
          class="chat-view__status"
          :class="{ online: directSession.state.isFriendOnline }"
        >
          {{ directSession.state.isFriendOnline ? 'В сети (P2P)' : 'Не в сети' }}
        </span>
      </div>

      <!-- Кнопки звонка 1-на-1 в режиме личной переписки -->
      <div v-if="screen === 'dm'" class="chat-view__call-controls">
        <UiButton
          v-if="directSession.state.callStatus === 'idle'"
          variant="primary"
          :disabled="!directSession.state.isFriendOnline"
          @click="handleStartDmCall"
        >
          <AppIcon name="phone" :size="16" />
          Позвонить
        </UiButton>

        <template v-else-if="directSession.state.callStatus === 'ringing'">
          <UiButton variant="primary" @click="handleAcceptDmCall">
            <AppIcon name="phone-incoming" :size="16" />
            Принять звонок
          </UiButton>
          <UiButton variant="danger" @click="directSession.endDirectCall(true)">
            Отклонить
          </UiButton>
        </template>

        <template v-else>
          <span class="call-badge">
            {{ directSession.state.callStatus === 'calling' ? 'Вызов...' : 'В разговоре' }}
          </span>
          <UiButton
            v-if="directSession.state.callStatus === 'in-call'"
            variant="secondary"
            @click="directSession.toggleDirectScreenShare"
          >
            <AppIcon name="monitor" :size="16" />
            Экран
          </UiButton>
          <UiButton variant="danger" @click="directSession.endDirectCall(true)">
            <AppIcon name="phone-off" :size="16" />
            Завершить
          </UiButton>
        </template>
      </div>
    </header>

    <!-- Стрим экрана собеседника в ЛС, если включен -->
    <div v-if="screen === 'dm' && directSession.state.remoteScreenStream" class="dm-screen-box">
      <video ref="remoteScreenVideo" autoplay playsinline class="dm-screen-video" />
    </div>

    <!-- Список сообщений -->
    <div ref="messagesContainer" class="chat-view__messages">
      <div v-if="!chatStore.messages.value.length" class="chat-view__empty">
        Сообщений пока нет. Напишите первым!
      </div>

      <div
        v-for="msg in chatStore.messages.value"
        :key="msg.id"
        class="msg-row"
        :class="{ own: msg.senderPeerId === userStore.profile.value?.id }"
      >
        <div class="msg-row__avatar">
          <IdbImage :file-key="msg.avatarId" store-type="assets" />
        </div>

        <div class="msg-row__body">
          <div class="msg-row__meta">
            <span class="msg-row__author">{{ msg.authorName }}</span>
            <span class="msg-row__time">{{ formatTime(msg.timestamp) }}</span>
          </div>

          <div v-if="msg.replyTo" class="msg-row__reply">
            <strong>{{ msg.replyTo.authorName }}:</strong> {{ msg.replyTo.previewText }}
          </div>

          <div class="msg-row__text">
            {{ msg.plainText }}
          </div>
        </div>
      </div>
    </div>

    <!-- Поле ввода -->
    <footer class="chat-view__footer">
      <div v-if="chatStore.state.replyingTo" class="reply-banner">
        <span>Ответ для <strong>{{ chatStore.state.replyingTo.authorName }}</strong></span>
        <button type="button" class="icon-button" @click="chatStore.setReplyTo(null)">
          <AppIcon name="x" :size="14" />
        </button>
      </div>

      <div class="input-row">
        <input
          v-model="draftText"
          type="text"
          class="chat-input"
          placeholder="Написать сообщение..."
          @keyup.enter="handleSend"
        >
        <UiButton variant="primary" @click="handleSend">
          <AppIcon name="send" :size="16" />
        </UiButton>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.chat-view {
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background-color: var(--bg-page);
}

.chat-view__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-md) var(--space-lg);
  background-color: var(--bg-surface);
  border-bottom: 1px solid var(--border-color);
}

.chat-view__title-wrap {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.chat-view__title {
  font-size: var(--text-lg);
  font-weight: 600;
}

.chat-view__status {
  font-size: var(--text-xs);
  color: var(--text-muted);
  padding: 2px 8px;
  border-radius: var(--radius-full);
  background-color: var(--bg-page);
}

.chat-view__status.online {
  color: var(--status-success);
}

.chat-view__call-controls {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.call-badge {
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--status-success);
}

.dm-screen-box {
  background-color: #000;
  max-height: 360px;
  display: flex;
  justify-content: center;
  border-bottom: 1px solid var(--border-color);
}

.dm-screen-video {
  max-width: 100%;
  max-height: 360px;
}

.chat-view__messages {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-lg);
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.chat-view__empty {
  margin: auto;
  color: var(--text-muted);
  font-size: var(--text-sm);
}

.msg-row {
  display: flex;
  gap: var(--space-sm);
  max-width: 78%;
}

.msg-row.own {
  align-self: flex-end;
  flex-direction: row-reverse;
}

.msg-row__avatar {
  width: 34px;
  height: 34px;
  border-radius: var(--radius-full);
  overflow: hidden;
  flex-shrink: 0;
  border: 1px solid var(--border-color);
}

.msg-row__body {
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 8px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.msg-row.own .msg-row__body {
  background-color: var(--primary-subtle);
  border-color: var(--primary);
}

.msg-row__meta {
  display: flex;
  align-items: baseline;
  gap: var(--space-sm);
}

.msg-row__author {
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--text-secondary);
}

.msg-row__time {
  font-size: 11px;
  color: var(--text-muted);
}

.msg-row__reply {
  font-size: var(--text-xs);
  color: var(--text-secondary);
  border-left: 2px solid var(--primary);
  padding-left: 6px;
}

.msg-row__text {
  font-size: var(--text-sm);
  word-break: break-word;
  white-space: pre-wrap;
}

.chat-view__footer {
  padding: var(--space-md) var(--space-lg);
  background-color: var(--bg-surface);
  border-top: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.reply-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--text-xs);
  color: var(--text-secondary);
  padding: 4px 8px;
  background-color: var(--bg-page);
  border-radius: var(--radius-sm);
}

.input-row {
  display: flex;
  gap: var(--space-sm);
}

.chat-input {
  flex: 1;
  padding: 10px 14px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  background-color: var(--bg-input);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
}

.chat-input:focus {
  outline: none;
  border-color: var(--border-focus);
}
</style>
