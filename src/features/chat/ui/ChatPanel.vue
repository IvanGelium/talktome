<script setup vapor lang="ts">
import type { ChatMessage } from '@/types/chat'
import { computed, nextTick, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import IdbImage from '@/components/ui/IdbImage.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useCallStore } from '@/features/call/store'
import { sanitizeAndLinkify } from '@/features/chat/messageHtml'
import { useChatStore } from '@/features/chat/store'
import ImageLightbox from '@/features/chat/ui/ImageLightbox.vue'
import RichInput from '@/features/chat/ui/RichInput.vue'
import { useChatPanelActions } from '@/features/chat/useChatPanelActions'
import { useDirectSession } from '@/features/direct/session'
import { formatFileSize } from '@/services/fileShare'

const props = withDefaults(defineProps<{
  mode?: 'main' | 'sidebar'
}>(), {
  mode: 'sidebar',
})

const { state: callState } = useCallStore()
const chatStore = useChatStore()
const directSession = useDirectSession()

const previewImageUrl = ref<string | null>(null)
const listRef = ref<HTMLDivElement | null>(null)
const remoteScreenVideo = ref<HTMLVideoElement | null>(null)

const isMainMode = computed(() => props.mode === 'main')
const isDmMode = computed(() => isMainMode.value && chatStore.state.mode === 'dm')

const {
  userStore,
  fileShare,
  groupSession,
  replyingTo,
  handleSend,
  startReply,
  handleStartDmCall,
  handleAcceptDmCall,
  handleShareFile,
  isFileOwnerOnline,
  handleDownloadFile,
} = useChatPanelActions({
  isMainMode: () => isMainMode.value,
  isDmMode: () => isDmMode.value,
})

const activeMessages = computed<readonly ChatMessage[]>(() =>
  isMainMode.value ? chatStore.messages.value : callState.messages,
)

const headerTitle = computed<string>(() =>
  isMainMode.value
    ? (chatStore.chatTitle.value || 'Чат')
    : 'Чат комнаты',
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

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

watch(
  () => activeMessages.value.length,
  async () => {
    await nextTick()
    if (listRef.value) {
      listRef.value.scrollTop = listRef.value.scrollHeight
    }
  },
  { immediate: true },
)
</script>

<template>
  <aside class="chat-panel" :class="{ 'chat-panel--main': isMainMode }">
    <header class="chat-panel__header">
      <div class="chat-panel__header-left">
        <AppIcon :name="isDmMode ? 'user' : 'messageSquare'" size="16" />
        <span>{{ headerTitle }}</span>
        <span
          v-if="isDmMode"
          class="dm-status-badge"
          :class="{ online: directSession.state.isFriendOnline }"
        >
          {{ directSession.state.isFriendOnline ? 'В сети' : 'Оффлайн' }}
        </span>
      </div>

      <!-- Кнопки звонка 1-на-1, если открыт личный диалог -->
      <div v-if="isDmMode" class="chat-panel__dm-controls">
        <UiButton
          v-if="directSession.state.callStatus === 'idle'"
          variant="primary"
          size="sm"
          :disabled="!directSession.state.isFriendOnline"
          @click="handleStartDmCall"
        >
          <AppIcon name="phone" size="14" />
          Позвонить
        </UiButton>

        <template v-else-if="directSession.state.callStatus === 'ringing'">
          <UiButton variant="primary" size="sm" @click="handleAcceptDmCall">
            Принять
          </UiButton>
          <UiButton variant="danger" size="sm" @click="directSession.endDirectCall(true)">
            Отклонить
          </UiButton>
        </template>

        <template v-else>
          <UiButton
            v-if="directSession.state.callStatus === 'in-call'"
            variant="secondary"
            size="sm"
            @click="directSession.toggleDirectScreenShare"
          >
            <AppIcon name="monitor" size="14" />
            Экран
          </UiButton>
          <UiButton variant="danger" size="sm" @click="directSession.endDirectCall(true)">
            <AppIcon name="phone-off" size="14" />
          </UiButton>
        </template>
      </div>
    </header>

    <!-- Стрим экрана собеседника в ЛС -->
    <div v-if="isDmMode && directSession.state.remoteScreenStream" class="dm-screen-box">
      <video ref="remoteScreenVideo" autoplay playsinline class="dm-screen-video" />
    </div>

    <div ref="listRef" class="chat-panel__messages">
      <div v-if="!activeMessages.length" class="chat-panel__empty">
        Сообщений пока нет. Напиши первым!
      </div>

      <div
        v-for="msg in activeMessages"
        :key="msg.id"
        class="chat-msg"
      >
        <div class="chat-msg__avatar">
          <IdbImage :file-key="msg.avatarId" store-type="assets" />
        </div>

        <div class="chat-msg__body">
          <div v-if="msg.replyTo" class="chat-msg__reply">
            <AppIcon name="cornerUpLeft" size="12" />
            <strong>{{ msg.replyTo.authorName }}:</strong>
            <span>{{ msg.replyTo.previewText }}</span>
          </div>

          <div class="chat-msg__meta">
            <span class="chat-msg__author">{{ msg.authorName }}</span>
            <span class="chat-msg__time">{{ formatTime(msg.timestamp) }}</span>

            <div
              class="icon-button"
              @click="startReply(msg)"
            >
              <AppIcon name="message-square-reply" :size="13" />
            </div>
          </div>

          <div v-if="msg.fileOffer" class="file-card">
            <div class="file-card__header">
              <div class="file-card__info">
                <div class="file-card__name">
                  <AppIcon name="file" :size="20" />   {{ msg.fileOffer.fileName }}
                </div>
                <div class="file-card__size">
                  {{ formatFileSize(msg.fileOffer.fileSize) }}
                </div>
              </div>
            </div>

            <div v-if="msg.senderPeerId === userStore.profile.value?.id" class="file-card__actions">
              <template v-if="fileShare.state.sharedIds[msg.fileOffer.fileId]">
                <span class="file-card__badge file-card__badge--active">Раздаётся с диска</span>
                &nbsp;
                <UiButton
                  variant="danger"
                  size="sm"
                  @click="groupSession.stopSharingGroupFile(msg.fileOffer.fileId)"
                >
                  Остановить раздачу
                </UiButton>
              </template>
              <span
                v-else-if="
                  msg.fileOffer.isStopped
                    || fileShare.state.stoppedIds[msg.fileOffer.fileId]
                    || fileShare.state.downloads[msg.fileOffer.fileId]?.status === 'stopped'
                "
                class="file-card__badge"
              >
                Раздача закрыта
              </span>
            </div>

            <!-- Если файл раздаёт собеседник -->
            <div v-else class="file-card__actions">
              <template v-if="fileShare.state.downloads[msg.fileOffer.fileId]?.status === 'downloading'">
                <div class="file-progress">
                  <div
                    class="file-progress__bar"
                    :style="{
                      width: `${Math.round((fileShare.state.downloads[msg.fileOffer.fileId]!.bytesReceived / msg.fileOffer.fileSize) * 100)}%`,
                    }"
                  />
                </div>
                <div class="file-card__meta-row">
                  <span>
                    {{ Math.round((fileShare.state.downloads[msg.fileOffer.fileId]!.bytesReceived / msg.fileOffer.fileSize) * 100) }}%
                    ({{ formatFileSize(fileShare.state.downloads[msg.fileOffer.fileId]!.speedBytesPerSec) }}/с)
                  </span>
                  <button
                    type="button"
                    class="icon-button"
                    @click="fileShare.cancelDownload(msg.fileOffer.fileId)"
                  >
                    <AppIcon name="x" :size="14" />
                  </button>
                </div>
              </template>

              <template v-else-if="fileShare.state.downloads[msg.fileOffer.fileId]?.status === 'error'">
                <span class="file-card__badge file-card__error">
                  {{ fileShare.state.downloads[msg.fileOffer.fileId]?.errorText || 'Не удалось скачать файл' }}
                </span>
                <UiButton
                  variant="primary"
                  size="sm"
                  :disabled="!isFileOwnerOnline(msg.senderPeerId)"
                  @click="handleDownloadFile(msg)"
                >
                  <AppIcon name="download" :size="14" />
                  Повторить
                </UiButton>
              </template>

              <span
                v-else-if="
                  fileShare.state.completedIds[msg.fileOffer.fileId]
                    || fileShare.state.downloads[msg.fileOffer.fileId]?.status === 'completed'
                "
                class="file-card__badge file-card__badge--done"
              >
                Скачано на диск
              </span>

              <span
                v-else-if="
                  msg.fileOffer.isStopped
                    || fileShare.state.stoppedIds[msg.fileOffer.fileId]
                    || fileShare.state.downloads[msg.fileOffer.fileId]?.status === 'stopped'
                "
                class="file-card__badge"
              >
                Раздача закрыта
              </span>

              <template v-else>
                <UiButton
                  variant="primary"
                  size="sm"
                  :disabled="!isFileOwnerOnline(msg.senderPeerId)"
                  @click="handleDownloadFile(msg)"
                >
                  <AppIcon name="download" :size="14" />
                  {{ isFileOwnerOnline(msg.senderPeerId) ? 'Скачать' : 'Раздающий оффлайн' }}
                </UiButton>
              </template>
            </div>
          </div>

          <div v-if="msg.html" class="chat-msg__content" v-html="sanitizeAndLinkify(msg.html)" />
          <img
            v-if="msg.imageUrl"
            :src="msg.imageUrl"
            alt="image"
            class="chat-msg__image"
            loading="lazy"
            @click="previewImageUrl = msg.imageUrl"
          >
          <div v-else-if="msg.hasImage" class="chat-msg__missing-image">
            <AppIcon name="image-off" :size="15" />
            <span>Изображение недоступно (не сохранено в локальном кэше)</span>
          </div>
        </div>
      </div>
    </div>

    <RichInput
      :reply-to="replyingTo"
      :allow-files="isMainMode"
      @send="handleSend"
      @cancel-reply="replyingTo = null"
      @share-file="handleShareFile"
    />
    <ImageLightbox v-model="previewImageUrl" />
  </aside>
</template>

<style scoped>
.chat-panel {
  width: 320px;
  display: flex;
  flex-direction: column;
  background-color: var(--bg-surface);
  border-left: 1px solid var(--border-color);
  height: 100%;
  min-height: 0;
}

.chat-panel__header {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: 12px var(--space-md);
  border-bottom: 1px solid var(--border-color);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-primary);
}

.chat-panel__messages {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-md);
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.chat-panel__empty {
  margin: auto;
  text-align: center;
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.chat-msg {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
}

.chat-msg__avatar {
  width: 32px;
  height: 32px;
  border-radius: var(--radius-full);
  overflow: hidden;
  border: 1px solid var(--border-color);
  flex-shrink: 0;
  margin-top: 2px;
}

.chat-msg__body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.chat-msg__reply {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: var(--text-xs);
  color: var(--text-muted);
  background-color: var(--bg-page);
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  border-left: 2px solid var(--primary);
  margin-bottom: 2px;
  overflow: hidden;
}

.chat-msg__reply span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chat-msg__meta {
  display: flex;
  align-items: center;
  gap: 6px;
}

.chat-msg__author {
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--text-primary);
}

.chat-msg__time {
  font-size: 11px;
  color: var(--text-muted);
}

.chat-msg__reply-btn {
  margin-left: auto;
  opacity: 0;
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 2px 4px;
  border-radius: var(--radius-sm);
  transition:
    opacity var(--transition-fast),
    color var(--transition-fast);
}

.chat-msg:hover .chat-msg__reply-btn {
  opacity: 1;
}

.chat-msg__reply-btn:hover {
  color: var(--primary);
}

.chat-msg__content {
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  color: var(--text-primary);
  word-break: break-word;
}

.chat-msg__content :deep(code) {
  font-family: var(--font-mono);
  background-color: var(--bg-page);
  border: 1px solid var(--border-color);
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 0.88em;
}

.chat-msg__image-link {
  display: block;
  margin-top: 4px;
  max-width: 100%;
}

.chat-msg__image {
  display: block;
  margin-top: 4px;
  max-width: 100%;
  max-height: 240px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  object-fit: contain;
  cursor: zoom-in;
  transition: opacity var(--transition-fast);
}

.chat-msg__image:hover {
  opacity: 0.92;
}

.chat-panel--main {
  width: 100%;
  flex: 1;
  border-left: none;
  background-color: var(--bg-page);
}

.chat-panel__header {
  justify-content: space-between;
}

.chat-panel__header-left,
.chat-panel__dm-controls {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.dm-status-badge {
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.dm-status-badge.online {
  color: var(--status-success);
}

.dm-screen-box {
  background: #000;
  max-height: 340px;
  display: flex;
  justify-content: center;
  border-bottom: 1px solid var(--border-color);
}

.dm-screen-video {
  max-width: 100%;
  max-height: 340px;
}

.chat-msg__missing-image {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  background-color: var(--bg-page);
  border: 1px dashed var(--border-color);
  color: var(--text-muted);
  font-size: var(--text-xs);
  margin-top: 4px;
}

.file-card {
  margin-top: 6px;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background-color: var(--bg-page);
  border: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 240px;
  max-width: 340px;
}

.file-card__header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.file-card__info {
  min-width: 0;
  flex: 1;
}

.file-card__name {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-card__size {
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.file-card__actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.file-progress {
  width: 100%;
  height: 6px;
  border-radius: var(--radius-full);
  background-color: var(--border-color);
  overflow: hidden;
}

.file-progress__bar {
  height: 100%;
  background-color: var(--primary);
  transition: width 150ms ease;
}

.file-card__meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--text-xs);
  color: var(--text-secondary);
}

.file-card__badge {
  font-size: var(--text-xs);
  color: var(--text-muted);
  font-weight: 500;
}

.file-card__badge--active {
  color: var(--primary);
}

.file-card__badge--done {
  color: var(--status-success);
}

.file-card__error {
  color: var(--status-danger);
}
</style>
