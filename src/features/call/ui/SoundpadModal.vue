<script setup vapor lang="ts">
import type { SoundItem } from '@/utils/defaultSounds'
import { useFileDialog } from '@vueuse/core'
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import { useCallStore } from '@/features/call/store'
import { t } from '@/i18n'
import { getMicMixerDestination } from '@/services/audio'
import { mediaDbService } from '@/services/db/mediaDb'
import { soundService } from '@/services/soundService'
import { useUserStore } from '@/store/useUserStore'

const isOpen = defineModel<boolean>({ required: true })

const { profile, updateAudioSettings } = useUserStore()
const { state: callState } = useCallStore()

const sounds = ref<SoundItem[]>([])
const searchQuery = ref('')
const activeSoundKey = ref<string | null>(null)

const volume = computed({
  get: () => profile.value?.audio.soundpadVolume ?? 80,
  set: (val: number) => {
    updateAudioSettings({ soundpadVolume: val })
  },
})

// Загружаем список всех звуков при открытии окна
async function loadSounds() {
  sounds.value = await soundService.getAllAvailableSounds()
}

watch(isOpen, (open) => {
  if (open)
    loadSounds()
})

const filteredSounds = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q)
    return sounds.value
  return sounds.value.filter(s => s.name.toLowerCase().includes(q))
})

async function playSound(sound: SoundItem) {
  activeSoundKey.value = sound.key
  // Подмешиваем в поток микрофона, если мы в звонке и микрофон не выключен
  const micDest = callState.roomId
    ? getMicMixerDestination() ?? undefined
    : undefined

  await soundService.play(sound.key, {
    volume: volume.value / 100,
    destinationNode: micDest,
  })
}

function stopAllSounds() {
  soundService.stopAll()
  activeSoundKey.value = null
}

// Загрузка кастомного аудиофайла в IndexedDB
const { open: openAudioPicker, onChange } = useFileDialog({
  accept: 'audio/*',
  multiple: false,
})

onChange(async (files) => {
  const file = files?.[0]
  if (!file)
    return

  const cleanName = file.name.replace(/\.[^/.]+$/, '').slice(0, 24)
  const key = crypto.randomUUID()
  await mediaDbService.saveAsset(key, cleanName, 'sound', file)
  await loadSounds()
})

async function deleteCustomSound(key: string) {
  await mediaDbService.deleteAsset(key)
  await loadSounds()
}
</script>

<template>
  <UiDialog v-model="isOpen" :title="t('call.soundpad')">
    <div class="soundpad">
      <!-- Предупреждение, если микрофон замучен -->
      <div v-if="callState.isMuted" class="soundpad__notice">
        <AppIcon name="micOff" size="14" />
        <span>{{ t('call.microphone_is_muted_only_you_can_hear_the_sound') }}</span>
      </div>

      <!-- Верхняя панель: громкость и управление -->
      <div class="soundpad__controls">
        <UiSlider v-model="volume" :label="t('call.meme_volume')" :min="0" :max="100" />

        <div class="soundpad__actions">
          <input
            v-model="searchQuery"
            type="text"
            class="soundpad__search"
            :placeholder="t('call.search_for_sound')"
          >
          <UiButton size="sm" variant="secondary" @click="openAudioPicker()">
            <AppIcon name="plus" size="14" />
            {{ t('call.your_own') }}
          </UiButton>
          <UiButton size="sm" variant="danger" :title="t('call.stop_all_sounds')" @click="stopAllSounds">
            <AppIcon name="audio-lines-x" size="14" />
          </UiButton>
        </div>
      </div>

      <!-- Сетка кнопок со звуками -->
      <div class="soundpad__grid">
        <div
          v-for="sound in filteredSounds"
          :key="sound.key"
          class="sound-btn"
          :class="{ 'sound-btn--active': activeSoundKey === sound.key }"
          @click="playSound(sound)"
        >
          <AppIcon name="volume2" size="14" class="sound-btn__icon" />
          <span class="sound-btn__label">{{ sound.name }}</span>

          <button
            v-if="!sound.isDefault"
            type="button"
            class="sound-btn__del"
            :title="t('call.remove_sound')"
            @click.stop="deleteCustomSound(sound.key)"
          >
            <AppIcon name="x" size="12" />
          </button>
        </div>
      </div>
    </div>
  </UiDialog>
</template>

<style scoped>
.soundpad {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.soundpad__notice {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: 6px 10px;
  border-radius: var(--radius-md);
  background-color: color-mix(in srgb, var(--status-warning) 15%, transparent);
  color: var(--status-warning);
  font-size: var(--text-xs);
}

.soundpad__controls {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.soundpad__actions {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.soundpad__search {
  flex: 1;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-color);
  background-color: var(--bg-input);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  outline: none;
}

.soundpad__search:focus {
  border-color: var(--border-focus);
}

.soundpad__grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-xs);
  max-height: 280px;
  overflow-y: auto;
  padding-right: 2px;
}

.sound-btn {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border-radius: var(--radius-md);
  background-color: var(--bg-page);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
  font-size: var(--text-xs);
  cursor: pointer;
  user-select: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-fast);
}

.sound-btn:hover {
  background-color: var(--bg-surface-hover);
  border-color: var(--primary);
}

.sound-btn:active {
  transform: scale(0.96);
}

.sound-btn__icon {
  color: var(--primary);
  flex-shrink: 0;
}

.sound-btn__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.sound-btn__del {
  background: transparent;
  border: none;
  color: var(--text-muted);
  padding: 2px;
  cursor: pointer;
  display: flex;
  align-items: center;
}

.sound-btn__del:hover {
  color: var(--status-danger);
}
</style>
