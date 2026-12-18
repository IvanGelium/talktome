<script setup lang="ts" vapor>
import { onMounted, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { callDbService } from '@/services/db/callDb'
import { mediaDbService } from '@/services/db/mediaDb'
import { useGroupSession } from '@/services/groupSession'
import { useCallStore } from '@/store/useCallStore'
import { useChatStore } from '@/store/useChatStore'
import { useNavigationStore } from '@/store/useNavigationStore'
import { useUserStore } from '@/store/useUserStore'

const userStore = useUserStore()
const groupSession = useGroupSession()
const callStore = useCallStore()
const chatStore = useChatStore()
const { openCall, openChat, openGroupSettings } = useNavigationStore()

const selectedGroupId = ref<string>('')
const kind = ref<'voice' | 'text'>('voice')
const name = ref('')
const coverFile = ref<File | null>(null)
const coverPreviewUrl = ref<string | null>(null)

onMounted(() => {
  selectedGroupId.value
    = userStore.state.activeGroupId
      || userStore.groups.value[0]?.id
      || ''
})

function handleCoverChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file)
    return

  if (coverPreviewUrl.value) {
    URL.revokeObjectURL(coverPreviewUrl.value)
  }
  coverFile.value = file
  coverPreviewUrl.value = URL.createObjectURL(file)
}

async function handleCreateRoom() {
  if (!selectedGroupId.value)
    return

  const cleanName = name.value.trim() || (kind.value === 'voice'
    ? 'Голосовая'
    : 'Новый чат')
  let coverKey: string | undefined

  if (coverFile.value) {
    coverKey = `room-cover-${crypto.randomUUID()}`
    await mediaDbService.saveAsset(coverKey, cleanName, 'room-cover', coverFile.value)
  }

  // Если целевая группа уже активна в сессии — создаем и рассылаем пирам по P2P
  let created = null
  if (groupSession.state.activeGroupId === selectedGroupId.value) {
    created = await groupSession.createGroupChannel(cleanName, kind.value)
    if (created && coverKey) {
      created.coverKey = coverKey
      const grp = userStore.groups.value.find(g => g.id === selectedGroupId.value)
      if (grp)
        await userStore.upsertGroup(grp)
    }
  }
  else {
    created = await userStore.addChannelToGroup(selectedGroupId.value, {
      name: cleanName,
      kind: kind.value,
      coverKey,
    })
  }

  if (!created)
    return

  if (created.kind === 'voice') {
    await callStore.joinRoomCall({
      groupId: selectedGroupId.value,
      roomId: created.id,
      roomName: created.name,
    })
    openCall()
  }
  else {
    await chatStore.openGroupTextChannel(selectedGroupId.value, created.id)
    openChat()
  }
}
</script>

<template>
  <div class="create-room">
    <div v-if="!userStore.groups.value.length" class="create-room__card">
      <h2 class="create-room__title">
        Сначала создайте группу
      </h2>
      <p class="create-room__hint">
        Комнаты и чаты создаются внутри групп. Создайте первую группу для общения.
      </p>
      <UiButton variant="primary" @click="openGroupSettings(null)">
        <AppIcon name="plus" :size="16" />
        Создать группу
      </UiButton>
    </div>

    <div v-else class="create-room__card">
      <h2 class="create-room__title">
        Создать комнату
      </h2>

      <div class="form-group">
        <label class="form-label">Группа</label>
        <select v-model="selectedGroupId" class="form-select">
          <option v-for="grp in userStore.groups.value" :key="grp.id" :value="grp.id">
            {{ grp.name }}
          </option>
        </select>
      </div>

      <div class="form-group">
        <label class="form-label">Тип комнаты</label>
        <div class="radio-row">
          <button
            type="button"
            class="segment-btn"
            :class="{ active: kind === 'voice' }"
            @click="kind = 'voice'"
          >
            <AppIcon name="volume-2" :size="15" />
            Звонок (Голос и экран)
          </button>
          <button
            type="button"
            class="segment-btn"
            :class="{ active: kind === 'text' }"
            @click="kind = 'text'"
          >
            <AppIcon name="hash" :size="15" />
            Чат (Переписка)
          </button>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">Название комнаты</label>
        <input
          v-model="name"
          type="text"
          class="form-input"
          placeholder="Например: Игровая или Мемы"
          @keyup.enter="handleCreateRoom"
        >
      </div>

      <div class="form-group">
        <label class="form-label">Обложка (опционально)</label>
        <div class="cover-upload">
          <div v-if="coverPreviewUrl" class="cover-preview">
            <img :src="coverPreviewUrl" alt="Обложка">
          </div>
          <label class="cover-upload__btn">
            <AppIcon name="image" :size="16" />
            <span>{{ coverFile ? 'Заменить обложку' : 'Выбрать изображение' }}</span>
            <input type="file" accept="image/*" hidden @change="handleCoverChange">
          </label>
        </div>
      </div>

      <div class="create-room__actions">
        <UiButton variant="primary" @click="handleCreateRoom">
          Создать комнату
        </UiButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.create-room {
  padding: var(--space-lg);
  max-width: 520px;
  width: 100%;
  margin: 0 auto;
}

.create-room__card {
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  box-shadow: var(--shadow-sm);
}

.create-room__title {
  font-size: var(--text-xl);
  font-weight: 600;
}

.create-room__hint {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.form-label {
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--text-secondary);
}

.form-input,
.form-select {
  padding: 8px 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  background-color: var(--bg-input);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
}

.radio-row {
  display: flex;
  gap: var(--space-sm);
}

.segment-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  background-color: var(--bg-page);
  color: var(--text-secondary);
  font-size: var(--text-sm);
  cursor: pointer;
}

.segment-btn.active {
  background-color: var(--primary-subtle);
  border-color: var(--primary);
  color: var(--primary);
  font-weight: 500;
}

.cover-upload {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.cover-preview {
  width: 56px;
  height: 56px;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--border-color);
}

.cover-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-upload__btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: var(--radius-md);
  border: 1px dashed var(--border-color);
  color: var(--text-secondary);
  font-size: var(--text-sm);
  cursor: pointer;
}

.cover-upload__btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.create-room__actions {
  display: flex;
  justify-content: flex-end;
  padding-top: var(--space-sm);
}
</style>
