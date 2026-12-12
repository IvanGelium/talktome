<script setup vapor lang="ts">
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useImageInput } from '@/composables/useImageInput'
import { dbService } from '@/services/indexDb'
import { useCallStore } from '@/store/useCallStore'
import { useNavigationStore } from '@/store/useNavigationStore'
import { useUserStore } from '@/store/useUserStore'

const { upsertRoom } = useUserStore()
const { joinRoomCall } = useCallStore()
const { openCall } = useNavigationStore()
const { imageBlob, previewUrl, openFilePicker, handlePaste, handleDrop, clear }
  = useImageInput('avatar')

const roomName = ref('')
const password = ref('')
const isJoining = ref(false)

async function createRoom() {
  if (isJoining.value)
    return
  isJoining.value = true

  try {
    const roomId = crypto.randomUUID()
    const finalName = roomName.value.trim() || 'Комната друзей'
    let coverKey: string | undefined

    if (imageBlob.value) {
      coverKey = crypto.randomUUID()
      await dbService.saveAsset(coverKey, 'room-cover', 'room-cover', imageBlob.value)
    }

    await upsertRoom({
      id: roomId,
      name: finalName,
      coverKey,
      lastJoined: Date.now(),
    })

    // Сразу подключаемся к звонку
    await joinRoomCall({
      roomId,
      roomName: finalName,
      password: password.value.trim() || undefined,
    })

    openCall()
  }
  finally {
    isJoining.value = false
  }
}
</script>

<template>
  <div class="create-room-view" @paste="handlePaste" @dragover.prevent @drop.prevent="handleDrop">
    <header class="create-room__header">
      <h2>Новая встреча</h2>
      <UiButton variant="ghost" size="sm" @click="openCall">
        <AppIcon name="x" size="16" />
      </UiButton>
    </header>

    <label class="field">
      <span class="field__label">Название комнаты</span>
      <input
        v-model="roomName"
        type="text"
        class="field__input"
        placeholder="Например: Вечерний созвон"
        @keyup.enter="createRoom"
      >
    </label>

    <label class="field">
      <span class="field__label">Пароль комнаты (необязательно)</span>
      <input
        v-model="password"
        type="password"
        class="field__input"
        placeholder="Оставь пустым для входа по ссылке"
        @keyup.enter="createRoom"
      >
    </label>

    <div class="cover-picker">
      <span class="field__label">Обложка (можно вставить через Ctrl+V)</span>
      <div v-if="previewUrl" class="cover-preview">
        <img :src="previewUrl" alt="cover">
        <button type="button" class="cover-preview__remove" @click="clear">
          <AppIcon name="x" size="12" />
        </button>
      </div>
      <UiButton v-else size="sm" @click="openFilePicker()">
        <AppIcon name="image" size="14" />
        Выбрать картинку
      </UiButton>
    </div>

    <footer class="actions">
      <UiButton variant="ghost" @click="openCall">
        Отмена
      </UiButton>
      <UiButton variant="primary" :disabled="isJoining" @click="createRoom">
        {{ isJoining ? 'Подключение...' : 'Создать и войти' }}
      </UiButton>
    </footer>
  </div>
</template>

<style scoped>
.create-room-view {
  max-width: 440px;
  width: 100%;
  margin: auto;
  padding: var(--space-lg);
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  border-radius: var(--radius-lg);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-md);
}

.create-room__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.create-room__header h2 {
  font-size: var(--text-lg);
  font-weight: 600;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field__label {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.field__input {
  padding: 9px 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  background-color: var(--bg-input);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  outline: none;
  transition: border-color var(--transition-fast);
}

.field__input:focus {
  border-color: var(--border-focus);
}

.cover-picker {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-sm);
}

.cover-preview {
  position: relative;
  width: 88px;
  height: 88px;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--border-color);
}

.cover-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-preview__remove {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 22px;
  height: 22px;
  border-radius: var(--radius-full);
  border: none;
  background-color: rgba(15, 23, 36, 0.75);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
  margin-top: var(--space-sm);
}
</style>
