<script setup vapor lang="ts">
import type { ChatReplyRef } from '@/types/chat'
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useImageInput } from '@/composables/useImageInput'
import { t } from '@/i18n'

const props = defineProps<{
  replyTo?: ChatReplyRef | null
  allowFiles?: boolean
}>()

const emit = defineEmits<{
  send: [payload: { html: string, plainText: string, imageBlob?: Blob }]
  cancelReply: []
  pasteImage: [file: File]
  shareFile: [File: File]
}>()

const editorRef = ref<HTMLDivElement | null>(null)
const shareFileInputRef = ref<HTMLInputElement | null>(null)
function triggerShareFile() {
  shareFileInputRef.value?.click()
}

function handleShareFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file)
    return

  input.value = ''
  emit('shareFile', file)
}

const { imageBlob, previewUrl, openFilePicker, handlePaste: handleImagePaste, clear: clearImage } = useImageInput('chat')

// Оборачиваем выделенный кусок текста в нужный тег
function wrapSelection(tagName: 'strong' | 'em' | 'code') {
  const editor = editorRef.value
  if (!editor)
    return

  editor.focus()
  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0)
    return

  const range = selection.getRangeAt(0)
  // Проверяем, что выделение находится именно внутри нашего редактора
  if (!editor.contains(range.commonAncestorContainer))
    return

  // Если текст не выделен, просто вставляем пустой тег и ставим курсор внутрь
  if (range.collapsed) {
    const el = document.createElement(tagName)
    el.textContent = '\u200B' // Невидимый пробел, чтобы курсор встал внутрь
    range.insertNode(el)
    range.setStart(el.firstChild!, 1)
    range.collapse(true)
    selection.removeAllRanges()
    selection.addRange(range)
    return
  }

  const wrapper = document.createElement(tagName)
  try {
    range.surroundContents(wrapper)
  }
  catch {
    // Если выделение пересекает несколько тегов — берем чистый текст выделения
    const text = range.toString()
    range.deleteContents()
    wrapper.textContent = text
    range.insertNode(wrapper)
  }

  selection.removeAllRanges()
}

// Перехват вставки: если картинка — кидаем наверх, если текст — вставляем без HTML-мусора
function onPaste(e: ClipboardEvent) {
  const hasImage = Array.from(e.clipboardData?.items || []).some(i => i.type.startsWith('image/'))
  if (hasImage) {
    handleImagePaste(e)
    return
  }
  const items = e.clipboardData?.items
  if (items) {
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault()
        const file = item.getAsFile()
        if (file)
          emit('pasteImage', file)
        return
      }
    }
  }

  e.preventDefault()
  const plainText = e.clipboardData?.getData('text/plain') || ''
  if (!plainText)
    return

  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0)
    return
  const range = selection.getRangeAt(0)
  range.deleteContents()
  range.insertNode(document.createTextNode(plainText))
  range.collapse(false)
}

function onKeyDown(e: KeyboardEvent) {
  // Хоткеи форматирования
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
    e.preventDefault()
    wrapSelection('strong')
    return
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
    e.preventDefault()
    wrapSelection('em')
    return
  }

  // Отправка по Enter (Shift+Enter делает перенос строки)
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    submit()
  }
}

function submit() {
  const editor = editorRef.value
  if (!editor)
    return

  const plainText = (editor.innerText || '').replace(/\u200B/g, '').trim()
  const html = editor.innerHTML.replace(/\u200B/g, '').trim()

  if (!plainText && !imageBlob.value)
    return

  emit('send', {
    html,
    plainText: plainText || t('chat.picture'),
    imageBlob: imageBlob.value ?? undefined,
  })

  editor.innerHTML = ''
  clearImage()
}
</script>

<template>
  <div class="rich-input">
    <div v-if="props.replyTo" class="rich-input__reply">
      <div class="rich-input__reply-info">
        <AppIcon name="chevron-right" size="14" />
        <span class="rich-input__reply-author">{{ t('chat.reply_for') }} {{ props.replyTo.authorName }}:</span>
        <span class="rich-input__reply-text">{{ props.replyTo.previewText }}</span>
      </div>
      <button
        type="button"
        class="icon-button rich-input__tool"
        :aria-label="t('chat.cancel_reply')"
        @click="emit('cancelReply')"
      >
        <AppIcon name="x" :size="16" />
      </button>
    </div>
    <div v-if="previewUrl" class="rich-input__attachment">
      <img :src="previewUrl" alt="attachment" class="rich-input__attachment-img">
      <button type="button" class="rich-input__attachment-remove" @click="clearImage">
        <AppIcon name="x" :size="14" />
      </button>
    </div>

    <!-- Мини-тулбар форматирования -->
    <div class="rich-input__toolbar-wrapper">
      <div class="rich-input__toolbar">
        <button
          type="button"
          class="icon-button rich-input__tool"
          :aria-label="t('chat.bold_text')"
          @click="wrapSelection('strong')"
        >
          <AppIcon name="letter-b" :size="18" />
        </button>
        <button
          type="button"
          class="icon-button rich-input__tool"
          :aria-label="t('chat.italic')"
          @click="wrapSelection('em')"
        >
          <AppIcon name="italic" :size="18" />
        </button>
        <button
          type="button"
          class="icon-button rich-input__tool"
          :aria-label="t('chat.code')"
          @click="wrapSelection('code')"
        >
          <AppIcon name="code" :size="18" />
        </button>

        <button
          type="button"
          class="icon-button rich-input__tool"
          :aria-label="t('chat.attach_an_image')"
          @click="openFilePicker()"
        >
          <AppIcon name="image" :size="18" />
        </button>

        <button
          v-if="props.allowFiles"
          type="button"
          class="icon-button rich-input__tool"
          :aria-label="t('chat.send_file')"
          @click="triggerShareFile"
        >
          <AppIcon name="paperclip" :size="18" />
        </button>

        <input
          ref="shareFileInputRef"
          type="file"
          hidden
          @change="handleShareFileChange"
        >
      </div>

      <div class="rich-input__box">
        <div
          ref="editorRef"
          contenteditable="true"
          class="rich-input__editor"
          :data-placeholder="t('chat.write_a_message')"
          @paste="onPaste"
          @keydown="onKeyDown"
        />
        <UiButton variant="primary" size="md" class="rich-input__send" @click="submit">
          <AppIcon name="send-horizontal" size="18" />
        </UiButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rich-input {
  display: flex;
  flex-direction: column;
  border-top: 1px solid var(--border-color);
  background-color: var(--bg-surface);
  padding: var(--space-sm) var(--space-sm) 12px;
  gap: 6px;
}

.rich-input__reply {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  padding: 4px 8px;
  border-radius: var(--radius-sm);
  background-color: var(--bg-page);
  border-left: 3px solid var(--primary);
  font-size: var(--text-xs);
}

.rich-input__reply-info {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--text-secondary);
}

.rich-input__reply-author {
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
}

.rich-input__reply-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text-muted);
}

.rich-input__tool {
  width: 30px;
  height: 30px;
  padding: 0;
  border: none;
  background: transparent;
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.rich-input__tool:hover {
  background-color: var(--bg-surface-hover);
  color: var(--text-primary);
}

.rich-input__toolbar,
.rich-input__media-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

/* .fmt-btn {
  width: 26px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--text-xs);
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
} */

.fmt-btn:hover {
  background-color: var(--bg-surface-hover);
  color: var(--text-primary);
}

.rich-input__box {
  display: flex;
  align-items: flex-end;
  gap: var(--space-sm);
  background-color: var(--bg-input);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 7px 8px 7px 10px;
  transition: border-color var(--transition-fast);
}

.rich-input__send {
  width: 36px;
  height: 36px;
  padding: 0;
  flex-shrink: 0;
}

.rich-input__box:focus-within {
  border-color: var(--border-focus);
}

.rich-input__editor {
  flex: 1;
  min-height: 22px;
  max-height: 120px;
  overflow-y: auto;
  outline: none;
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  color: var(--text-primary);
  word-break: break-word;
}

.rich-input__editor:empty::before {
  content: attr(data-placeholder);
  color: var(--text-muted);
  pointer-events: none;
}

.rich-input__editor :deep(code) {
  font-family: var(--font-mono);
  background-color: var(--bg-surface-hover);
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 0.9em;
}

.rich-input__toolbar-wrapper {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.rich-input__attachment {
  position: relative;
  width: fit-content;
  max-width: 140px;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--border-color);
}

.rich-input__attachment-img {
  display: block;
  max-height: 90px;
  width: auto;
  object-fit: contain;
}

.rich-input__attachment-remove {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 24px;
  height: 24px;
  border-radius: var(--radius-full);
  border: none;
  background-color: rgba(15, 23, 36, 0.75);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
</style>
