<script setup lang="ts" vapor>
import type { GroupScaleMode } from '@/types/user'
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import IdbImage from '@/components/ui/IdbImage.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useGroupSession } from '@/services/groupSession'
import { dbService } from '@/services/indexDb'
import { useCallStore } from '@/store/useCallStore'
import { useChatStore } from '@/store/useChatStore'
import { useNavigationStore } from '@/store/useNavigationStore'
import { useUserStore } from '@/store/useUserStore'

const userStore = useUserStore()
const groupSession = useGroupSession()
const callStore = useCallStore()
const chatStore = useChatStore()
const { targetGroupId, openCall, openChat } = useNavigationStore()

const isEditMode = computed(() => Boolean(targetGroupId.value))
const currentGroup = computed(() =>
  targetGroupId.value
    ? userStore.groups.value.find(g => g.id === targetGroupId.value) ?? null
    : null,
)

// Редактируемые поля
const name = ref('')
const coverFile = ref<File | null>(null)
const coverPreviewUrl = ref<string | null>(null)

// Поля только для создания группы
const scaleMode = ref<GroupScaleMode>('small')
const transportMode = ref<'custom' | 'public'>('custom')
const signalingUrl = ref('wss://natone.ru/talktome/ws')
const stunUrl = ref('stun:natone.ru:3478')
const turnUrl = ref('')
const turnUsername = ref('')
const turnCredential = ref('')

watch(
  currentGroup,
  (grp) => {
    coverFile.value = null
    if (coverPreviewUrl.value) {
      URL.revokeObjectURL(coverPreviewUrl.value)
      coverPreviewUrl.value = null
    }

    if (grp) {
      name.value = grp.name
      scaleMode.value = grp.scaleMode
      transportMode.value = grp.transport.mode
      signalingUrl.value = grp.transport.signalingUrl || 'wss://natone.ru/talktome/ws'
    }
    else {
      name.value = ''
      scaleMode.value = 'small'
      transportMode.value = 'custom'
      signalingUrl.value = 'wss://natone.ru/talktome/ws'
      stunUrl.value = 'stun:natone.ru:3478'
      turnUrl.value = ''
      turnUsername.value = ''
      turnCredential.value = ''
    }
  },
  { immediate: true },
)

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

function buildIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = []
  if (stunUrl.value.trim()) {
    servers.push({
      urls: stunUrl.value.trim(),
    })
  }
  if (turnUrl.value.trim()) {
    servers.push({
      urls: turnUrl.value.trim(),
      ...(turnUsername.value.trim()
        ? {
            username: turnUsername.value.trim(),
          }
        : {}),
      ...(turnCredential.value.trim()
        ? {
            credential: turnCredential.value.trim(),
          }
        : {}),
    })
  }
  return servers.length
    ? servers
    : [
        { urls: 'stun:natone.ru:3478' },
      ]
}

async function handleSaveGroup() {
  const cleanName = name.value.trim() || 'Новая группа'

  if (isEditMode.value && currentGroup.value) {
    let coverKey = currentGroup.value.coverKey
    if (coverFile.value) {
      if (coverKey) {
        await dbService.deleteAsset(coverKey)
      }
      coverKey = `group-cover-${crypto.randomUUID()}`
      await dbService.saveAsset(coverKey, cleanName, 'room-cover', coverFile.value)
    }

    const updated = {
      ...currentGroup.value,
      name: cleanName,
      coverKey,
      updatedAt: Date.now(),
    }

    await userStore.upsertGroup(updated)

    // Если эта группа сейчас активна в P2P-сессии — рассылаем обновленное название всем онлайн
    if (groupSession.state.activeGroupId === updated.id) {
      await groupSession.broadcastGroupMeta(updated)
    }

    const firstText = updated.channels.find(c => c.kind === 'text')
    if (firstText) {
      await chatStore.openGroupTextChannel(updated.id, firstText.id)
      openChat()
    }
    else {
      openCall()
    }
  }
  else {
    let coverKey: string | undefined
    if (coverFile.value) {
      coverKey = `group-cover-${crypto.randomUUID()}`
      await dbService.saveAsset(coverKey, cleanName, 'room-cover', coverFile.value)
    }

    const transport = {
      mode: transportMode.value,
      ...(transportMode.value === 'custom'
        ? { signalingUrl: signalingUrl.value.trim() || 'wss://natone.ru/talktome/ws' }
        : {}),
      iceServers: buildIceServers(),
    }

    const created = await userStore.createGroup({
      name: cleanName,
      coverKey,
      scaleMode: scaleMode.value,
      transport,
    })

    const firstText = created.channels.find(c => c.kind === 'text')
    if (firstText) {
      await chatStore.openGroupTextChannel(created.id, firstText.id)
      openChat()
    }
    else {
      await groupSession.joinGroupSession(created)
      openCall()
    }
  }
}

async function handleDeleteGroup() {
  if (!currentGroup.value)
    return
  const id = currentGroup.value.id
  if (currentGroup.value.coverKey) {
    await dbService.deleteAsset(currentGroup.value.coverKey)
  }
  if (callStore.state.groupId === id) {
    callStore.leaveCall()
  }
  if (groupSession.state.activeGroupId === id) {
    groupSession.leaveGroupSession()
  }
  await userStore.removeGroup(id)
  openCall()
}

const inviteLinkInput = ref('')
const inviteError = ref('')

async function handleJoinByInvite() {
  inviteError.value = ''
  const group = await userStore.joinGroupByInviteString(inviteLinkInput.value)
  if (!group) {
    inviteError.value = 'Неверный формат ссылки-приглашения'
    return
  }

  inviteLinkInput.value = ''
  const firstText = group.channels.find(c => c.kind === 'text')
  if (firstText) {
    await chatStore.openGroupTextChannel(group.id, firstText.id)
    openChat()
  }
  else {
    await groupSession.joinGroupSession(group)
    openCall()
  }
}
</script>

<template>
  <div class="group-settings">
    <div class="group-settings__card">
      <h2 class="group-settings__title">
        {{ isEditMode ? 'Настройки группы' : 'Создать новую группу' }}
      </h2>
      <div v-if="!isEditMode" class="group-settings__card">
        <h2 class="group-settings__title">
          Войти по приглашению
        </h2>
        <div class="invite-join-row">
          <input
            v-model="inviteLinkInput"
            type="text"
            class="form-input"
            placeholder="Вставьте ссылку вида https://...#g:..."
            @keyup.enter="handleJoinByInvite"
          >
          <UiButton variant="primary" :disabled="!inviteLinkInput.trim()" @click="handleJoinByInvite">
            Войти
          </UiButton>
        </div>
        <span v-if="inviteError" class="invite-error">{{ inviteError }}</span>
      </div>

      <!-- Обложка группы -->
      <div class="form-group">
        <label class="form-label">Обложка группы</label>
        <div class="cover-upload">
          <div v-if="coverPreviewUrl" class="cover-preview">
            <img :src="coverPreviewUrl" alt="Обложка">
          </div>
          <div v-else-if="currentGroup?.coverKey" class="cover-preview">
            <IdbImage :file-key="currentGroup.coverKey" store-type="assets" />
          </div>

          <label class="cover-upload__btn">
            <AppIcon name="image" :size="16" />
            <span>{{ coverFile || currentGroup?.coverKey ? 'Изменить обложку' : 'Выбрать изображение' }}</span>
            <input type="file" accept="image/*" hidden @change="handleCoverChange">
          </label>
        </div>
      </div>

      <!-- Название группы -->
      <div class="form-group">
        <label class="form-label">Название группы</label>
        <input
          v-model="name"
          type="text"
          class="form-input"
          placeholder="Например: Вечерние катки или Киноклуб"
          @keyup.enter="handleSaveGroup"
        >
      </div>

      <!-- Настройки транспорта: редактируются ТОЛЬКО при создании -->
      <template v-if="!isEditMode">
        <div class="form-group">
          <label class="form-label">Размер и топология сети</label>
          <div class="radio-row">
            <button
              type="button"
              class="segment-btn"
              :class="{ active: scaleMode === 'small' }"
              @click="scaleMode = 'small'"
            >
              Маленькая группа (до 25 чел.)
            </button>
            <button
              type="button"
              class="segment-btn"
              :class="{ active: scaleMode === 'community' }"
              @click="scaleMode = 'community'"
            >
              Сообщество (Gossip до 200 чел.)
            </button>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Транспорт знакомства пиров (Signaling)</label>
          <div class="radio-row">
            <button
              type="button"
              class="segment-btn"
              :class="{ active: transportMode === 'custom' }"
              @click="transportMode = 'custom'"
            >
              Свой сервер (WebSocket)
            </button>
            <button
              type="button"
              class="segment-btn"
              :class="{ active: transportMode === 'public' }"
              @click="transportMode = 'public'"
            >
              Публичная сеть (Serverless)
            </button>
          </div>
        </div>

        <div v-if="transportMode === 'custom'" class="form-group">
          <label class="form-label">Адрес сигналинг-сервера</label>
          <input
            v-model="signalingUrl"
            type="text"
            class="form-input"
            placeholder="wss://natone.ru/talktome/ws"
          >
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">STUN сервер</label>
            <input
              v-model="stunUrl"
              type="text"
              class="form-input"
              placeholder="stun:natone.ru:3478"
            >
          </div>
          <div class="form-group">
            <label class="form-label">TURN сервер (опционально)</label>
            <input
              v-model="turnUrl"
              type="text"
              class="form-input"
              placeholder="turn:example.com:3478"
            >
          </div>
        </div>

        <div v-if="turnUrl.trim()" class="form-grid">
          <div class="form-group">
            <label class="form-label">TURN Логин</label>
            <input v-model="turnUsername" type="text" class="form-input">
          </div>
          <div class="form-group">
            <label class="form-label">TURN Пароль</label>
            <input v-model="turnCredential" type="password" class="form-input">
          </div>
        </div>
      </template>

      <!-- В режиме редактирования показываем параметры сети только для чтения -->
      <div v-else-if="currentGroup" class="readonly-info">
        <div class="readonly-info__row">
          <span>Режим сети:</span>
          {{ currentGroup.scaleMode === 'small' ? 'Маленькая группа' : 'Сообщество (Gossip)' }}

          Транспорт:

          {{ currentGroup.transport.mode === 'public' ? 'Публичная сеть' : currentGroup.transport.signalingUrl }}
        </div>
      </div>
      <UiButton variant="primary" @click="handleSaveGroup">
        {{ isEditMode ? 'Сохранить изменения' : 'Создать группу' }}
      </UiButton>

      <UiButton v-if="isEditMode" variant="danger" @click="handleDeleteGroup">
        Покинуть и удалить группу
      </UiButton>
    </div>
  </div>
</template>

<style>
.group-settings {
  padding: var(--space-lg);
  max-width: 600px;
  width: 100%;
  margin: 0 auto;
}
.group-settings__card {
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  box-shadow: var(--shadow-sm);
}
.group-settings__title {
  font-size: var(--text-xl);
  font-weight: 600;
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
.form-input {
  padding: 8px 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  background-color: var(--bg-input);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
}
.form-input:focus {
  outline: none;
  border-color: var(--border-focus);
}
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-md);
}
.radio-row {
  display: flex;
  gap: var(--space-sm);
}
.segment-btn {
  flex: 1;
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
.cover-preview img,
.cover-preview :deep(img) {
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
.readonly-info {
  background-color: var(--bg-page);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: var(--text-xs);
  color: var(--text-secondary);
}
.readonly-info__row {
  display: flex;
  justify-content: space-between;
  gap: var(--space-sm);
}
.group-settings__actions {
  display: flex;
  justify-content: space-between;
  gap: var(--space-md);
  margin-top: var(--space-sm);
  padding-top: var(--space-md);
  border-top: 1px solid var(--border-color);
}

.group-settings {
  padding: var(--space-lg);
  max-width: 600px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.invite-join-row {
  display: flex;
  gap: var(--space-sm);
}

.invite-join-row .form-input {
  flex: 1;
}

.invite-error {
  font-size: var(--text-xs);
  color: var(--status-danger);
}
</style>
