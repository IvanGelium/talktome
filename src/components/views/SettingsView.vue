<script setup vapor lang="ts">
import type { SelectOption } from '@/components/ui/UiSelect.vue'
import { invoke } from '@tauri-apps/api/core'
import { onMounted, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import IdbImage from '@/components/ui/IdbImage.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import UiToggle from '@/components/ui/UiToggle.vue'
import { useImageInput } from '@/composables/useImageInput'
import { useToast } from '@/composables/useToast'
import { useCallStore } from '@/features/call/store'
import { useGroupSession } from '@/features/groups/session'
import { playRecordedSample, recordMicSample } from '@/services/audio'
import { callDbService } from '@/services/db/callDb'
import { mediaDbService } from '@/services/db/mediaDb'
import { useNavigationStore } from '@/store/useNavigationStore'
import { useUserStore } from '@/store/useUserStore'
import { AVATARS, isDefaultAvatar } from '@/utils/defaultUser'

const { profile, updateProfile, updateAudioSettings, updateCacheSettings } = useUserStore()
const { syncAudioSettings, syncProfileState } = useCallStore()
const { openCall, openTabletopPackEditor } = useNavigationStore()
const { imageBlob, previewUrl, clear: clearUploadedImage } = useImageInput('avatar')
const toast = useToast()
const isDesktop = '__TAURI_INTERNALS__' in window

const nickname = ref(profile.value?.nickname ?? '')
const selectedAvatar = ref(profile.value?.avatarId ?? 'dog')
const inputDevice = ref(profile.value?.audio.inputDeviceId ?? 'default')
const outputDevice = ref(profile.value?.audio.outputDeviceId ?? 'default')
const micVolume = ref(profile.value?.audio.micVolume ?? 100)
const sfxVolume = ref(profile.value?.audio.sfxVolume ?? 80)
const noiseSuppression = ref(profile.value?.audio.noiseSuppression ?? true)
const useCompressor = ref(profile.value?.audio.useCompressor ?? true)
const cacheChatImages = ref(profile.value?.cache?.cacheChatImages ?? true)
const maxCachedImages = ref(profile.value?.cache?.maxCachedImages ?? 100)
const groupSession = useGroupSession()

const isSaving = ref(false)
const restoreInputRef = ref<HTMLInputElement | null>(null)

const avatarInputRef = ref<HTMLInputElement | null>(null)

function triggerAvatarUpload() {
  avatarInputRef.value?.click()
}

function handleAvatarFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file)
    return

  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value)
  }
  previewUrl.value = URL.createObjectURL(file)
  imageBlob.value = file
  input.value = ''
}

const inputOptions = ref<SelectOption[]>([
  { value: 'default', label: 'По умолчанию' },
])
const outputOptions = ref<SelectOption[]>([
  { value: 'default', label: 'По умолчанию' },
])

onMounted(async () => {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices()
    const inputs = devices
      .filter(d => d.kind === 'audioinput')
      .map((d, i) => ({ value: d.deviceId, label: d.label || `Микрофон ${i + 1}` }))
    const outputs = devices
      .filter(d => d.kind === 'audiooutput')
      .map((d, i) => ({ value: d.deviceId, label: d.label || `Динамики ${i + 1}` }))

    if (inputs.length)
      inputOptions.value = inputs
    if (outputs.length)
      outputOptions.value = outputs
  }
  catch (e) {
    console.warn('Не удалось получить список аудиоустройств', e)
  }
})

function pickDefaultAvatar(name: string) {
  clearUploadedImage()
  selectedAvatar.value = name
}

async function handleOpenDownloadsFolder() {
  try {
    await invoke('open_downloads_folder')
  }
  catch {
    toast.show('Не удалось открыть папку загрузок', 'error')
  }
}

async function handleSave() {
  if (isSaving.value)
    return
  isSaving.value = true

  try {
    let finalAvatarId = selectedAvatar.value

    if (imageBlob.value) {
      const customKey = crypto.randomUUID()
      await mediaDbService.saveAsset(customKey, 'custom-avatar', 'room-cover', imageBlob.value)
      finalAvatarId = customKey
    }

    await updateProfile({
      nickname: nickname.value.trim() || profile.value?.nickname,
      avatarId: finalAvatarId,
    })

    await updateAudioSettings({
      inputDeviceId: inputDevice.value,
      outputDeviceId: outputDevice.value,
      micVolume: micVolume.value,
      sfxVolume: sfxVolume.value,
      noiseSuppression: noiseSuppression.value,
      useCompressor: useCompressor.value,
    })

    await updateCacheSettings({
      cacheChatImages: cacheChatImages.value,
      maxCachedImages: Math.max(10, Math.min(1000, Number(maxCachedImages.value) || 100)),
    })
    await syncAudioSettings()
    syncProfileState()
    if (profile.value && groupSession.state.activeGroupId) {
      await groupSession.broadcastPresence(profile.value)
    }

    openCall()
  }
  finally {
    isSaving.value = false
  }
}

async function handleDownloadBackup() {
  await callDbService.downloadBackupFile()
}

function triggerRestoreFile() {
  restoreInputRef.value?.click()
}

async function handleRestoreFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file)
    return

  try {
    const text = await file.text()
    await callDbService.importBackup(JSON.parse(text))
    window.location.reload()
  }
  catch (err) {
    console.warn(`Ошибка восстановления резервной копии: ${String(err)}`)
  }
}
const confirmWipeStep = ref(false)

async function handleWipeDatabase() {
  if (!confirmWipeStep.value) {
    confirmWipeStep.value = true
    window.setTimeout(() => {
      confirmWipeStep.value = false
    }, 4000)
    return
  }
  await callDbService.wipeDatabase()
  localStorage.removeItem('talktome:files:stopped')
  localStorage.removeItem('talktome:files:completed')
  window.location.reload()
}

const isRecordingTest = ref(false)
const isPlayingTest = ref(false)
const testMicLevel = ref(0)
const recordedBlob = ref<Blob | null>(null)

async function handleRecordTest() {
  if (isRecordingTest.value || isPlayingTest.value)
    return
  isRecordingTest.value = true
  recordedBlob.value = null

  try {
    recordedBlob.value = await recordMicSample({
      micId: inputDevice.value,
      micGain: micVolume.value / 100,
      useRnnoise: noiseSuppression.value,
      durationMs: 3000,
      onLevel: (lvl) => {
        testMicLevel.value = lvl
      },
    })
  }
  finally {
    isRecordingTest.value = false
    testMicLevel.value = 0
  }
}

async function handlePlayTest() {
  if (!recordedBlob.value || isPlayingTest.value)
    return
  isPlayingTest.value = true

  try {
    await playRecordedSample(recordedBlob.value, outputDevice.value, () => {
      isPlayingTest.value = false
    })
  }
  catch {
    isPlayingTest.value = false
  }
}
</script>

<template>
  <div class="settings-view">
    <header class="settings-header">
      <h2>Настройки профиля и звука</h2>
      <UiButton variant="ghost" size="sm" @click="openCall">
        <AppIcon name="x" size="16" />
        Закрыть
      </UiButton>
    </header>

    <section class="settings-section">
      <h3 class="settings-section__title">
        Профиль
      </h3>

      <label class="field">
        <span class="field__label">Никнейм</span>
        <input
          v-model="nickname"
          type="text"
          class="field__input"
          placeholder="Введи ник"
          @keyup.enter="handleSave"
        >
      </label>

      <div class="avatar-picker">
        <span class="field__label">Аватарка</span>
        <div class="avatar-grid">
          <button
            v-for="name in AVATARS"
            :key="name"
            type="button"
            class="avatar-item"
            :class="{ active: selectedAvatar === name && !previewUrl }"
            @click="pickDefaultAvatar(name)"
          >
            <IdbImage :file-key="name" />
          </button>

          <!-- Кнопка загрузки своей аватарки или превью текущей кастомной -->
          <button
            type="button"
            class="avatar-item avatar-upload"
            :class="{ active: Boolean(previewUrl) || (!isDefaultAvatar(selectedAvatar) && Boolean(selectedAvatar)) }"
            title="Загрузить свою картинку"
            @click="triggerAvatarUpload"
          >
            <img v-if="previewUrl" :src="previewUrl" alt="custom" class="avatar-upload__img">
            <IdbImage
              v-else-if="selectedAvatar && !isDefaultAvatar(selectedAvatar)"
              :file-key="selectedAvatar"
              store-type="assets"
            />
            <AppIcon v-else name="upload" size="18" />
          </button>

          <input
            ref="avatarInputRef"
            type="file"
            accept="image/*"
            hidden
            @change="handleAvatarFileChange"
          >
        </div>
      </div>
    </section>

    <section v-if="isDesktop" class="settings-section">
      <h3 class="settings-section__title">
        Desktop
      </h3>
      <UiButton variant="secondary" size="sm" @click="handleOpenDownloadsFolder">
        <AppIcon name="download" :size="14" />
        Открыть папку загрузок
      </UiButton>
    </section>

    <section class="settings-section">
      <h3 class="settings-section__title">
        Голос и звук
      </h3>

      <UiSelect v-model="inputDevice" label="Микрофон (ввод)" :options="inputOptions" />
      <UiSelect v-model="outputDevice" label="Наушники / динамики (вывод)" :options="outputOptions" />

      <UiSlider v-model="micVolume" label="Громкость моего микрофона" :min="0" :max="200" />

      <UiSlider v-model="sfxVolume" label="Громкость звуков игры" :min="0" :max="100" />

      <UiToggle
        v-model="noiseSuppression"
        label="Шумоподавление (RNNoise)"
        description="Фильтрует фоновый шум и стук клавиатуры в реальном времени"
      />

      <UiToggle
        v-model="useCompressor"
        label="Подключать компрессор для звонков"
        description="Выравнивает громкость голоса: усиливает тихую речь и сглаживает крики"
      />

      <div class="mic-test">
        <UiButton
          variant="secondary"
          size="sm"
          :disabled="isRecordingTest || isPlayingTest"
          @click="handleRecordTest"
        >
          <AppIcon name="mic" :size="14" />
          {{ isRecordingTest ? 'Запись (3 сек)...' : 'Записать (3 сек)' }}
        </UiButton>

        <UiButton
          v-if="recordedBlob"
          variant="primary"
          size="sm"
          :disabled="isRecordingTest || isPlayingTest"
          @click="handlePlayTest"
        >
          <AppIcon name="play" :size="14" />
          {{ isPlayingTest ? 'Играет...' : 'Прослушать' }}
        </UiButton>

        <div class="mic-test__meter">
          <div
            class="mic-test__fill"
            :style="{ width: `${isRecordingTest ? testMicLevel : 0}%` }"
          />
        </div>
      </div>
    </section>

    <!-- Новая секция: Кэш медиа и резервное копирование БД -->
    <section class="settings-section">
      <h3 class="settings-section__title">
        Кэш и хранилище
      </h3>

      <UiToggle
        v-model="cacheChatImages"
        label="Кэшировать изображения в чатах"
        description="Сохраняет входящие и отправленные картинки в IndexedDB для просмотра после обновления страницы"
      />

      <UiSlider
        v-if="cacheChatImages"
        v-model="maxCachedImages"
        label="Максимум изображений в кэше (ротация старых)"
        :min="10"
        :max="500"
      />

      <div class="backup-actions" style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;">
        <UiButton variant="secondary" size="sm" @click="handleDownloadBackup">
          <AppIcon name="download" :size="14" />
          Скачать паспорт (.json)
        </UiButton>

        <UiButton variant="secondary" size="sm" @click="triggerRestoreFile">
          <AppIcon name="upload" :size="14" />
          Восстановить из файла
        </UiButton>
        <input
          ref="restoreInputRef"
          type="file"
          accept=".json"
          hidden
          @change="handleRestoreFile"
        >

        <UiButton variant="danger" size="sm" @click="handleWipeDatabase">
          <AppIcon name="trash" :size="14" />
          {{ confirmWipeStep ? 'Нажмите ещё раз для подтверждения!' : 'Сбросить все данные' }}
        </UiButton>
      </div>
    </section>

    <section class="settings-section">
      <h3 class="settings-section__title">
        Виртуальный стол
      </h3>

      <div class="backup-actions" style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;">
        <UiButton variant="secondary" size="sm" @click="openTabletopPackEditor">
          <AppIcon name="dices" :size="14" />
          Открыть редактор игровых наборов виртуального стола
        </UiButton>
      </div>
    </section>

    <footer class="settings-footer">
      <UiButton variant="ghost" @click="openCall">
        Отмена
      </UiButton>
      <UiButton variant="primary" :disabled="isSaving" @click="handleSave">
        {{ isSaving ? 'Сохранение...' : 'Сохранить изменения' }}
      </UiButton>
    </footer>
  </div>
</template>

<style scoped>
.settings-view {
  max-width: 560px;
  width: 100%;
  margin: 0 auto;
  padding: var(--space-lg);
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.settings-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.settings-header h2 {
  font-size: var(--text-lg);
  font-weight: 600;
  color: var(--text-primary);
}

.settings-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-md);
  border-radius: var(--radius-lg);
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}

.settings-section__title {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.03em;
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

.avatar-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(48px, 1fr));
  gap: var(--space-sm);
  margin-top: var(--space-sm);
}

.avatar-item,
.avatar-upload {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-full);
  overflow: hidden;
  padding: 0;
  border: 2px solid var(--border-color);
  cursor: pointer;
  background-color: var(--bg-page);
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  transition:
    border-color var(--transition-fast),
    transform var(--transition-fast);
}

.avatar-item:hover,
.avatar-upload:hover {
  border-color: var(--primary-hover);
}

.avatar-item.active,
.avatar-upload.active {
  border-color: var(--primary);
  transform: scale(1.08);
  box-shadow: 0 0 0 2px var(--primary-subtle);
}

.avatar-upload__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.settings-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
}

.mic-test {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding-top: var(--space-xs);
}

.mic-test__meter {
  flex: 1;
  height: 8px;
  border-radius: var(--radius-full);
  background-color: var(--bg-input);
  border: 1px solid var(--border-color);
  overflow: hidden;
}

.mic-test__fill {
  height: 100%;
  background-color: var(--status-success);
  transition: width 60ms linear;
}
</style>
