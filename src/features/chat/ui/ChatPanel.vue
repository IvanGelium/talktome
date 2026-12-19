<script setup vapor lang="ts">
import type { ChatMessage } from '@/types/chat'
import { computed, nextTick, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import IdbImage from '@/components/ui/IdbImage.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useCallStore } from '@/features/call/store'
import { useHiddenMessages } from '@/features/chat/hiddenMessages'
import { sanitizeAndLinkify } from '@/features/chat/messageHtml'
import { useChatStore } from '@/features/chat/store'
import ImageLightbox from '@/features/chat/ui/ImageLightbox.vue'
import RichInput from '@/features/chat/ui/RichInput.vue'
import { useChatPanelActions } from '@/features/chat/useChatPanelActions'
import { getChatUserColor } from '@/features/chat/userColors'
import { useDirectSession } from '@/features/direct/session'
import { localeState, t } from '@/i18n'
import { formatFileSize } from '@/services/fileShare'

const props = withDefaults(defineProps<{
  mode?: 'main' | 'sidebar'
}>(), {
  mode: 'sidebar',
})

const { state: callState, setCallChatCollapsed } = useCallStore()
const chatStore = useChatStore()
const directSession = useDirectSession()

const previewImageUrl = ref<string | null>(null)
const listRef = ref<HTMLDivElement | null>(null)
const remoteScreenVideo = ref<HTMLVideoElement | null>(null)

const isMainMode = computed(() => props.mode === 'main')
const isDmMode = computed(() => isMainMode.value && chatStore.state.mode === 'dm')
const roomChatCollapsed = computed(() => !isMainMode.value && callState.isChatCollapsed)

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
  hideMessage,
  showMessage,
  deleteMessage,
  clearImageCache,
  isImageRequestPending,
  requestImage,
  loadOlderMessages,
} = useChatPanelActions({
  isMainMode: () => isMainMode.value,
  isDmMode: () => isDmMode.value,
})

const { isMessageHidden, isMessageDeleted } = useHiddenMessages()
const showHiddenMessages = ref(false)
const allActiveMessages = computed<readonly ChatMessage[]>(() =>
  isMainMode.value ? chatStore.messages.value : callState.messages,
)
const activeMessages = computed<readonly ChatMessage[]>(() =>
  allActiveMessages.value.filter(message =>
    !isMessageDeleted(message.id)
    && (showHiddenMessages.value || !isMessageHidden(message.id)),
  ),
)
const hiddenMessagesCount = computed(() =>
  allActiveMessages.value.filter(message =>
    !isMessageDeleted(message.id) && isMessageHidden(message.id),
  ).length,
)
const messagesHasOlder = computed(() => {
  if (isMainMode.value)
    return isDmMode.value ? directSession.state.hasOlderMessages : groupSession.state.hasOlderMessages
  return callState.hasOlderMessages
})
const loadingOlderMessages = ref(false)
let skipNextAutoScroll = false
const chatColorKey = computed(() => {
  if (isMainMode.value) {
    if (isDmMode.value)
      return `dm:${chatStore.state.activeFriendId ?? ''}`
    return `group:${userStore.state.activeGroupId ?? ''}:${chatStore.state.activeChannelId ?? ''}`
  }
  return `call:${callState.roomId ?? ''}`
})

const headerTitle = computed<string>(() =>
  isMainMode.value
    ? (chatStore.chatTitle.value || t('chat.chat'))
    : t('chat.chat_rooms'),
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
  return new Date(ts).toLocaleTimeString(localeState.current, { hour: '2-digit', minute: '2-digit' })
}

function isOwnMessage(message: ChatMessage): boolean {
  if (message.senderPeerId === userStore.profile.value?.id)
    return true
  return !isMainMode.value
    && (message.senderPeerId === callState.myPeerId || message.senderPeerId === 'local')
}

function authorColor(message: ChatMessage): string {
  return getChatUserColor(chatColorKey.value, message.senderPeerId)
}

function handleClearImageCache() {
  void clearImageCache(allActiveMessages.value)
}

watch(
  () => activeMessages.value.length,
  async () => {
    if (skipNextAutoScroll) {
      skipNextAutoScroll = false
      return
    }
    await nextTick()
    if (listRef.value) {
      listRef.value.scrollTop = listRef.value.scrollHeight
    }
  },
  { immediate: true },
)

async function handleLoadOlder() {
  if (loadingOlderMessages.value || !messagesHasOlder.value)
    return
  const list = listRef.value
  if (!list)
    return

  const previousHeight = list.scrollHeight
  const previousScrollTop = list.scrollTop
  loadingOlderMessages.value = true
  skipNextAutoScroll = true
  try {
    const loaded = await loadOlderMessages()
    await nextTick()
    if (loaded && listRef.value) {
      listRef.value.scrollTop = previousScrollTop + (listRef.value.scrollHeight - previousHeight)
    }
  }
  finally {
    skipNextAutoScroll = false
    loadingOlderMessages.value = false
  }
}

function handleMessagesScroll() {
  const list = listRef.value
  if (!list || loadingOlderMessages.value || !messagesHasOlder.value)
    return
  if (list.scrollTop <= 80)
    void handleLoadOlder()
}
</script>

<template>
  <aside
    class="chat-panel"
    :class="{
      'chat-panel--main': isMainMode,
      'chat-panel--collapsed': roomChatCollapsed,
    }"
  >
    <header class="chat-panel__header">
      <template v-if="!roomChatCollapsed">
        <div class="chat-panel__header-left">
          <AppIcon :name="isDmMode ? 'user' : 'messageSquare'" size="16" />
          <span>{{ headerTitle }}</span>
          <span
            v-if="isDmMode"
            class="dm-status-badge"
            :class="{ online: directSession.state.isFriendOnline }"
          >
            {{ directSession.state.isFriendOnline ? t('chat.online') : t('chat.offline') }}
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
            {{ t('chat.call') }}
          </UiButton>

          <template v-else-if="directSession.state.callStatus === 'ringing'">
            <UiButton variant="primary" size="sm" @click="handleAcceptDmCall">
              {{ t('call.accept') }}
            </UiButton>
            <UiButton variant="danger" size="sm" @click="directSession.endDirectCall(true)">
              {{ t('call.reject') }}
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
              {{ t('call.screen') }}
            </UiButton>
            <UiButton variant="danger" size="sm" @click="directSession.endDirectCall(true)">
              <AppIcon name="phone-off" size="14" />
            </UiButton>
          </template>
        </div>

        <div class="chat-panel__tools">
          <button
            v-if="hiddenMessagesCount"
            type="button"
            class="chat-tool-button"
            :title="showHiddenMessages
              ? t('chat.hide_hidden_messages')
              : t('chat.show_hidden_messages_count', { count: (hiddenMessagesCount) })"
            :aria-label="showHiddenMessages
              ? t('chat.hide_hidden_messages')
              : t('chat.show_hidden_messages_count', { count: (hiddenMessagesCount) })"
            @click="showHiddenMessages = !showHiddenMessages"
          >
            <AppIcon :name="showHiddenMessages ? 'eye' : 'eye-closed'" :size="15" />
          </button>
          <button
            type="button"
            class="chat-tool-button"
            :title="t('chat.clear_the_image_cache_of_this_chat')"
            :aria-label="t('chat.clear_the_image_cache_of_this_chat')"
            @click="handleClearImageCache"
          >
            <AppIcon name="image-off" :size="15" />
          </button>
        </div>
      </template>
      <button
        v-if="!isMainMode"
        type="button"
        class="icon-button chat-panel__collapse-button"
        :title="roomChatCollapsed ? t('chat.expand_chat_room') : t('chat.collapse_chat_room')"
        :aria-label="roomChatCollapsed ? t('chat.expand_chat_room') : t('chat.collapse_chat_room')"
        @click="setCallChatCollapsed(!callState.isChatCollapsed)"
      >
        <AppIcon :name="roomChatCollapsed ? 'chevron-left' : 'chevron-right'" :size="17" />
      </button>
    </header>

    <!-- Стрим экрана собеседника в ЛС -->
    <div v-if="isDmMode && directSession.state.remoteScreenStream" class="dm-screen-box">
      <video ref="remoteScreenVideo" autoplay playsinline class="dm-screen-video" />
    </div>

    <div
      v-if="!roomChatCollapsed"
      ref="listRef"
      class="chat-panel__messages"
      @scroll="handleMessagesScroll"
    >
      <button
        v-if="messagesHasOlder"
        type="button"
        class="chat-history-more"
        :disabled="loadingOlderMessages"
        @click="handleLoadOlder"
      >
        {{ loadingOlderMessages ? t('chat.loading') : t('chat.load_150_more') }}
      </button>
      <div v-if="!activeMessages.length" class="chat-panel__empty">
        {{ t('chat.no_messages_yet_write_first') }}
      </div>

      <div
        v-for="msg in activeMessages"
        :key="msg.id"
        class="chat-msg"
        :class="{ 'chat-msg--own': isOwnMessage(msg) }"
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
            <span class="chat-msg__author" :style="{ color: authorColor(msg) }">
              {{ isOwnMessage(msg) ? t('call.you') : msg.authorName }}
            </span>
            <span class="chat-msg__time">{{ formatTime(msg.timestamp) }}</span>

            <div
              class="icon-button"
              @click="startReply(msg)"
            >
              <AppIcon name="message-square-reply" :size="13" />
            </div>
            <div
              class="icon-button chat-msg__action"
              :title="isMessageHidden(msg.id) ? t('chat.show_message') : t('chat.hide_message')"
              :aria-label="isMessageHidden(msg.id) ? t('chat.show_message') : t('chat.hide_message')"
              @click="isMessageHidden(msg.id) ? showMessage(msg) : hideMessage(msg)"
            >
              <AppIcon :name="isMessageHidden(msg.id) ? 'eye' : 'eye-closed'" :size="13" />
            </div>
            <div
              class="icon-button chat-msg__action"
              :title="t('chat.delete_message_from_device')"
              :aria-label="t('chat.delete_message_from_device')"
              @click="deleteMessage(msg)"
            >
              <AppIcon name="trash" :size="13" />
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
                <span class="file-card__badge file-card__badge--active">{{ t('chat.sharing_from_disk') }}</span>
                &nbsp;
                <UiButton
                  variant="danger"
                  size="sm"
                  @click="groupSession.stopSharingGroupFile(msg.fileOffer.fileId)"
                >
                  {{ t('chat.stop_sharing') }}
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
                {{ t('chat.sharing_is_closed') }} </span>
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
                    ({{ formatFileSize(fileShare.state.downloads[msg.fileOffer.fileId]!.speedBytesPerSec) }}{{ t('chat.c') }} </span>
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
                  {{ fileShare.state.downloads[msg.fileOffer.fileId]?.errorText || t('chat.failed_to_download_file') }}
                </span>
                <UiButton
                  variant="primary"
                  size="sm"
                  :disabled="!isFileOwnerOnline(msg.senderPeerId)"
                  @click="handleDownloadFile(msg)"
                >
                  <AppIcon name="download" :size="14" />
                  {{ t('chat.redo') }}
                </UiButton>
              </template>

              <span
                v-else-if="
                  fileShare.state.completedIds[msg.fileOffer.fileId]
                    || fileShare.state.downloads[msg.fileOffer.fileId]?.status === 'completed'
                "
                class="file-card__badge file-card__badge--done"
              >
                {{ t('chat.downloaded_to_disk') }} </span>

              <span
                v-else-if="
                  msg.fileOffer.isStopped
                    || fileShare.state.stoppedIds[msg.fileOffer.fileId]
                    || fileShare.state.downloads[msg.fileOffer.fileId]?.status === 'stopped'
                "
                class="file-card__badge"
              >
                {{ t('chat.sharing_is_closed') }} </span>

              <template v-else>
                <UiButton
                  variant="primary"
                  size="sm"
                  :disabled="!isFileOwnerOnline(msg.senderPeerId)"
                  @click="handleDownloadFile(msg)"
                >
                  <AppIcon name="download" :size="14" />
                  {{ isFileOwnerOnline(msg.senderPeerId) ? t('chat.download') : t('chat.sender_is_offline') }}
                </UiButton>
              </template>
            </div>
          </div>

          <div v-if="msg.html || msg.hasImage" class="chat-msg__bubble">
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
              <span>{{ t('chat.image_not_available_not_stored_in_local_cache') }}</span>
              <button
                type="button"
                class="chat-msg__request-image"
                :disabled="isImageRequestPending(msg.id)"
                @click="requestImage(msg)"
              >
                <AppIcon name="download" :size="13" />
                {{ isImageRequestPending(msg.id) ? t('chat.i_request') : t('chat.ask_participants') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <RichInput
      v-if="!roomChatCollapsed"
      :reply-to="replyingTo"
      :allow-files="isMainMode"
      @send="handleSend"
      @cancel-reply="replyingTo = null"
      @share-file="handleShareFile"
    />
    <ImageLightbox v-if="!roomChatCollapsed" v-model="previewImageUrl" />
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
  transition: width var(--transition-normal);
  background-image: radial-gradient(
    ellipse 90% 80% at 70% 0%,
    color-mix(in srgb, var(--primary-subtle) 70%, transparent),
    transparent 100%
  );
  background-repeat: no-repeat;
  background-size: 100% 720px;
}

.chat-panel--collapsed {
  width: 44px;
  align-items: center;
  overflow: hidden;
}

.chat-panel--collapsed .chat-panel__header {
  width: 100%;
  justify-content: center;
  padding: 10px 4px;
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

.chat-history-more {
  align-self: center;
  border: none;
  background: transparent;
  color: var(--text-muted);
  font-size: var(--text-xs);
  cursor: pointer;
  padding: 2px 8px;
}

.chat-history-more:hover:not(:disabled) {
  color: var(--primary);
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

.chat-msg__bubble {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  align-self: flex-start;
  width: fit-content;
  max-width: 100%;
  margin-top: 2px;
  padding: 6px 10px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background-color: color-mix(in srgb, var(--bg-surface) 70%, var(--bg-page));
}

.chat-msg--own .chat-msg__bubble {
  border-color: color-mix(in srgb, var(--primary) 55%, var(--border-color));
  background-color: color-mix(in srgb, var(--primary) 24%, var(--bg-surface));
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

.chat-panel__tools {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  flex-shrink: 0;
}

.chat-panel__collapse-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  padding: 0;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  transition: color var(--transition-fast);
}

.chat-panel__collapse-button:hover {
  color: var(--primary);
}

.chat-tool-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
}

.chat-tool-button:hover {
  border-color: var(--border-color);
  background-color: var(--bg-surface-hover);
  color: var(--text-primary);
}

.chat-msg__action {
  opacity: 0.55;
}

.chat-msg:hover .chat-msg__action {
  opacity: 1;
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

.chat-msg__request-image {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: transparent;
  padding: 0;
  color: var(--primary);
  cursor: pointer;
  font: inherit;
}

.chat-msg__request-image:disabled {
  color: var(--text-muted);
  cursor: default;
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
