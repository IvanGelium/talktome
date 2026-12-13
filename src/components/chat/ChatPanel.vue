<script setup vapor lang="ts">
import type { ChatMessage, ChatReplyRef } from '@/types/chat'
import { nextTick, ref, watch } from 'vue'
import ImageLightbox from '@/components/chat/ImageLightbox.vue'
import RichInput from '@/components/chat/RichInput.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import IdbImage from '@/components/ui/IdbImage.vue'
import { useCallStore } from '@/store/useCallStore'

const previewImageUrl = ref<string | null>(null)
const { state: callState, postChatMessage } = useCallStore()

const listRef = ref<HTMLDivElement | null>(null)
const replyingTo = ref<ChatReplyRef | null>(null)

// Безопасная очистка входящего HTML через нативный DOMParser + автоссылки
function sanitizeAndLinkify(rawHtml: string): string {
  const parser = new DOMParser()
  const doc = parser.parseFromString(rawHtml, 'text/html')

  function cleanNode(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      const escaped = (node.textContent || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')

      // Превращаем URL в кликабельные ссылки
      return escaped.replace(
        /(https?:\/\/[^\s<]+)/g,
        '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>',
      )
    }

    if (node.nodeType !== Node.ELEMENT_NODE)
      return ''

    const el = node as HTMLElement
    const tag = el.tagName.toLowerCase()
    const childrenHtml = Array.from(el.childNodes).map(cleanNode).join('')

    if (tag === 'br')
      return '<br>'
    if (tag === 'div' || tag === 'p') {
      return childrenHtml
        ? `<br>${childrenHtml}`
        : ''
    }
    if (tag === 'strong' || tag === 'b')
      return `<strong>${childrenHtml}</strong>`
    if (tag === 'em' || tag === 'i')
      return `<em>${childrenHtml}</em>`
    if (tag === 'code')
      return `<code>${childrenHtml}</code>`

    return childrenHtml
  }

  const result = Array.from(doc.body.childNodes).map(cleanNode).join('')
  return result.replace(/^(<br>)+/, '')
}

function handleSend(payload: { html: string, plainText: string, imageBlob?: Blob }) {
  postChatMessage({
    html: sanitizeAndLinkify(payload.html),
    plainText: payload.plainText,
    replyTo: replyingTo.value ?? undefined,
    imageBlob: payload.imageBlob,
  })
  replyingTo.value = null
}

function startReply(msg: ChatMessage) {
  replyingTo.value = {
    messageId: msg.id,
    authorName: msg.authorName,
    previewText: msg.plainText.slice(0, 80),
  }
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

// Автопрокрутка ленты вниз при появлении нового сообщения
watch(
  () => callState.messages.length,
  async () => {
    await nextTick()
    if (listRef.value) {
      listRef.value.scrollTop = listRef.value.scrollHeight
    }
  },
)
</script>

<template>
  <aside class="chat-panel">
    <header class="chat-panel__header">
      <AppIcon name="messageSquare" size="16" />
      <span>Чат комнаты</span>
    </header>

    <div ref="listRef" class="chat-panel__messages">
      <div v-if="!callState.messages.length" class="chat-panel__empty">
        Сообщений пока нет. Напиши первым!
      </div>

      <div
        v-for="msg in callState.messages"
        :key="msg.id"
        class="chat-msg"
      >
        <div class="chat-msg__avatar">
          <IdbImage :file-key="msg.avatarId" store-type="assets" />
        </div>

        <div class="chat-msg__body">
          <!-- Блок цитаты, если это ответ -->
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

          <!-- Отформатированный текст сообщения -->
          <div v-if="msg.html" class="chat-msg__content" v-html="sanitizeAndLinkify(msg.html)" />
          <img
            v-if="msg.imageUrl"
            :src="msg.imageUrl"
            alt="image"
            class="chat-msg__image"
            loading="lazy"
            @click="previewImageUrl = msg.imageUrl"
          >
        </div>
      </div>
    </div>

    <RichInput
      :reply-to="replyingTo"
      @send="handleSend"
      @cancel-reply="replyingTo = null"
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
</style>
