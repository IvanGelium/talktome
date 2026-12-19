<script setup vapor lang="ts">
import type { SelectOption } from '@/components/ui/UiSelect.vue'
import { invoke } from '@tauri-apps/api/core'
import { computed, onMounted, ref } from 'vue'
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
import { downloadLocaleFile, getCustomLocales, getLocaleOptions, importLocaleFile, localeState, missingKeysCount, removeCustomLocale, setLocale, t, tPlural } from '@/i18n'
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
const localeInputRef = ref<HTMLInputElement | null>(null)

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

const inputDevices = ref<Array<{ value: string, label: string }>>([])
const outputDevices = ref<Array<{ value: string, label: string }>>([])
const inputOptions = computed<SelectOption[]>(() => [
  {
    value: 'default',
    label: t('settings.audio.defaultDevice'),
  },
  ...inputDevices.value.map((device, index) => ({
    value: device.value,
    label: device.label || t('settings.audio.microphoneFallback', { number: index + 1 }),
  })),
])
const outputOptions = computed<SelectOption[]>(() => [
  {
    value: 'default',
    label: t('settings.audio.defaultDevice'),
  },
  ...outputDevices.value.map((device, index) => ({
    value: device.value,
    label: device.label || t('settings.audio.speakersFallback', { number: index + 1 }),
  })),
])
const localeOptions = computed(() => getLocaleOptions())
const customLocales = computed(() => getCustomLocales())
const selectedCustomLocale = computed(() => customLocales.value
  .find(locale => locale.locale === localeState.current) ?? null)
const missingLocaleKeys = computed(() => missingKeysCount(localeState.current))

onMounted(async () => {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices()
    const inputs = devices
      .filter(d => d.kind === 'audioinput')
      .map(d => ({ value: d.deviceId, label: d.label }))
    const outputs = devices
      .filter(d => d.kind === 'audiooutput')
      .map(d => ({ value: d.deviceId, label: d.label }))

    if (inputs.length)
      inputDevices.value = inputs
    if (outputs.length)
      outputDevices.value = outputs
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
    toast.show(t('settings.errors.openDownloadsFolder'), 'error')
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

function handleLocaleChange(value: string | number) {
  setLocale(String(value))
}

function triggerLocaleUpload() {
  localeInputRef.value?.click()
}

async function handleLocaleUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file)
    return
  try {
    const result = await importLocaleFile(await file.text())
    if (!result.ok) {
      toast.show(t(`settings.language.errors.${result.error}`), 'error')
      return
    }
    toast.show(tPlural('settings.language.imported', result.messageCount, { name: result.locale.name }), 'success')
    if (result.missingCount > 0)
      toast.show(tPlural('settings.language.missing', result.missingCount), 'info')
  }
  catch (error) {
    console.warn(`[i18n] ${String(error)}`)
    toast.show(t('settings.language.errors.invalidJson'), 'error')
  }
  finally {
    input.value = ''
  }
}

function handleDownloadLocale(locale: 'ru' | 'en') {
  if (!downloadLocaleFile(locale))
    toast.show(t('settings.language.errors.download'), 'error')
}

async function handleRemoveLocale() {
  if (!await removeCustomLocale(localeState.current))
    toast.show(t('settings.language.errors.remove'), 'error')
  else
    toast.show(t('settings.language.removed'), 'success')
}
</script>

<template>
  <div class="settings-view">
    <header class="settings-header">
      <h2>{{ t('settings.header.title') }}</h2>
      <UiButton variant="ghost" size="sm" @click="openCall">
        <AppIcon name="x" size="16" />
        {{ t('common.close') }}
      </UiButton>
    </header>

    <section class="settings-section">
      <h3 class="settings-section__title">
        {{ t('settings.language.title') }}
      </h3>
      <UiSelect
        :model-value="localeState.current"
        :label="t('settings.language.label')"
        :options="localeOptions"
        @update:model-value="handleLocaleChange"
      />
      <p class="settings-language__hint">
        {{ t('settings.language.description') }}
      </p>
      <p v-if="missingLocaleKeys > 0" class="settings-language__warning">
        {{ tPlural('settings.language.missing', missingLocaleKeys) }}
      </p>
      <div class="backup-actions" style="display: flex; flex-wrap: wrap; gap: 8px;">
        <UiButton variant="secondary" size="sm" @click="handleDownloadLocale('ru')">
          <AppIcon name="download" :size="14" />
          {{ t('settings.language.downloadRu') }}
        </UiButton>
        <UiButton variant="secondary" size="sm" @click="handleDownloadLocale('en')">
          <AppIcon name="download" :size="14" />
          {{ t('settings.language.downloadEn') }}
        </UiButton>
        <UiButton variant="secondary" size="sm" @click="triggerLocaleUpload">
          <AppIcon name="upload" :size="14" />
          {{ t('settings.language.upload') }}
        </UiButton>
        <input
          ref="localeInputRef"
          type="file"
          accept=".json,application/json"
          hidden
          @change="handleLocaleUpload"
        >
        <UiButton
          v-if="selectedCustomLocale"
          variant="danger"
          size="sm"
          @click="handleRemoveLocale"
        >
          {{ t('settings.language.remove') }}: {{ selectedCustomLocale.name }}
        </UiButton>
      </div>
      <p class="settings-language__hint">
        {{ t('settings.language.uploadHint') }}
      </p>
    </section>

    <section class="settings-section">
      <h3 class="settings-section__title">
        {{ t('settings.profile.title') }}
      </h3>

      <label class="field">
        <span class="field__label">{{ t('settings.profile.nickname') }}</span>
        <input
          v-model="nickname"
          type="text"
          class="field__input"
          :placeholder="t('settings.profile.nicknamePlaceholder')"
          @keyup.enter="handleSave"
        >
      </label>

      <div class="avatar-picker">
        <span class="field__label">{{ t('settings.profile.avatar') }}</span>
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
            :title="t('settings.profile.uploadAvatar')"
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
        {{ t('settings.desktop.openDownloads') }}
      </UiButton>
    </section>

    <section class="settings-section">
      <h3 class="settings-section__title">
        {{ t('settings.audio.title') }}
      </h3>

      <UiSelect v-model="inputDevice" :label="t('settings.audio.inputDevice')" :options="inputOptions" />
      <UiSelect v-model="outputDevice" :label="t('settings.audio.outputDevice')" :options="outputOptions" />

      <UiSlider v-model="micVolume" :label="t('settings.audio.micVolume')" :min="0" :max="200" />

      <UiSlider v-model="sfxVolume" :label="t('settings.audio.sfxVolume')" :min="0" :max="100" />

      <UiToggle
        v-model="noiseSuppression"
        :label="t('settings.audio.noiseSuppression')"
        :description="t('settings.audio.noiseSuppressionDescription')"
      />

      <UiToggle
        v-model="useCompressor"
        :label="t('settings.audio.compressor')"
        :description="t('settings.audio.compressorDescription')"
      />

      <div class="mic-test">
        <UiButton
          variant="secondary"
          size="sm"
          :disabled="isRecordingTest || isPlayingTest"
          @click="handleRecordTest"
        >
          <AppIcon name="mic" :size="14" />
          {{ isRecordingTest ? t('settings.audio.recording') : t('settings.audio.record') }}
        </UiButton>

        <UiButton
          v-if="recordedBlob"
          variant="primary"
          size="sm"
          :disabled="isRecordingTest || isPlayingTest"
          @click="handlePlayTest"
        >
          <AppIcon name="play" :size="14" />
          {{ isPlayingTest ? t('settings.audio.playing') : t('settings.audio.listen') }}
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
        {{ t('settings.storage.title') }}
      </h3>

      <UiToggle
        v-model="cacheChatImages"
        :label="t('settings.storage.cacheImages')"
        :description="t('settings.storage.cacheImagesDescription')"
      />

      <UiSlider
        v-if="cacheChatImages"
        v-model="maxCachedImages"
        :label="t('settings.storage.maxImages')"
        :min="10"
        :max="500"
      />

      <div class="backup-actions" style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;">
        <UiButton variant="secondary" size="sm" @click="handleDownloadBackup">
          <AppIcon name="download" :size="14" />
          {{ t('settings.storage.downloadPassport') }}
        </UiButton>

        <UiButton variant="secondary" size="sm" @click="triggerRestoreFile">
          <AppIcon name="upload" :size="14" />
          {{ t('settings.storage.restore') }}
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
          {{ confirmWipeStep ? t('settings.storage.confirmWipe') : t('settings.storage.wipe') }}
        </UiButton>
      </div>
    </section>

    <section class="settings-section">
      <h3 class="settings-section__title">
        {{ t('settings.tabletop.title') }}
      </h3>

      <div class="backup-actions" style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;">
        <UiButton variant="secondary" size="sm" @click="openTabletopPackEditor">
          <AppIcon name="dices" :size="14" />
          {{ t('settings.tabletop.openEditor') }}
        </UiButton>
      </div>
    </section>

    <footer class="settings-footer">
      <UiButton variant="ghost" @click="openCall">
        {{ t('settings.footer.cancel') }}
      </UiButton>
      <UiButton variant="primary" :disabled="isSaving" @click="handleSave">
        {{ isSaving ? t('settings.footer.saving') : t('settings.footer.save') }}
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

.settings-language__hint {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--text-xs);
  line-height: 1.45;
}

.settings-language__warning {
  margin: 0;
  color: var(--status-danger);
  font-size: var(--text-xs);
  line-height: 1.45;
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
