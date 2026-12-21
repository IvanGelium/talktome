<script setup vapor lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import { useCallStore } from '@/features/call/store'
import { t } from '@/i18n'
import { useUserStore } from '@/store/useUserStore'

interface VoicePreset {
  id: string
  labelKey: string
  pitch: number
  formant: number
}

const isOpen = defineModel<boolean>({ required: true })
const { profile, updateAudioSettings } = useUserStore()
const { syncAudioSettings } = useCallStore()

const voicePresets = computed<VoicePreset[]>(() => [
  {
    id: 'demon',
    labelKey: 'call.voice_demon',
    pitch: -7,
    formant: -3,
  },
  {
    id: 'baby',
    labelKey: 'call.voice_baby',
    pitch: 7,
    formant: 4,
  },
  {
    id: 'giant',
    labelKey: 'call.voice_giant',
    pitch: -12,
    formant: -5,
  },
  {
    id: 'alien',
    labelKey: 'call.voice_alien',
    pitch: 4,
    formant: -6,
  },
])

const enabled = ref(false)
const pitch = ref(0)
const formant = ref(0)

let applyTimer: ReturnType<typeof setTimeout> | null = null
let applyChain: Promise<void> = Promise.resolve()

const activePresetId = computed(() => {
  if (!enabled.value)
    return 'normal'
  return voicePresets.value.find(preset => preset.pitch === pitch.value && preset.formant === formant.value)?.id ?? 'custom'
})

function readFromProfile() {
  const audio = profile.value?.audio
  enabled.value = audio?.voiceChangerEnabled ?? false
  pitch.value = audio?.voicePitchSemitones ?? 0
  formant.value = audio?.voiceFormantSemitones ?? 0
}

watch(
  () => [
    profile.value?.audio.voiceChangerEnabled,
    profile.value?.audio.voicePitchSemitones,
    profile.value?.audio.voiceFormantSemitones,
  ] as const,
  readFromProfile,
  { immediate: true },
)

async function persistVoiceSettings(): Promise<void> {
  if (!profile.value)
    return
  await updateAudioSettings({
    voiceChangerEnabled: enabled.value,
    voicePitchSemitones: pitch.value,
    voiceFormantSemitones: formant.value,
  })
  await syncAudioSettings()
}

function enqueueApply(delay: number) {
  if (applyTimer !== null)
    clearTimeout(applyTimer)
  applyTimer = setTimeout(() => {
    applyTimer = null
    applyChain = applyChain
      .catch(() => {})
      .then(persistVoiceSettings)
      .catch(error => console.error('[Call] Не удалось применить войс-ченджер:', error))
  }, delay)
}

function selectNormalVoice() {
  enabled.value = false
  enqueueApply(0)
}

function selectPreset(preset: VoicePreset) {
  enabled.value = true
  pitch.value = preset.pitch
  formant.value = preset.formant
  enqueueApply(0)
}

function setPitch(value: number) {
  pitch.value = value
  enabled.value = true
  enqueueApply(120)
}

function setFormant(value: number) {
  formant.value = value
  enabled.value = true
  enqueueApply(120)
}

function flushApply() {
  if (applyTimer !== null) {
    clearTimeout(applyTimer)
    applyTimer = null
    applyChain = applyChain
      .catch(() => {})
      .then(persistVoiceSettings)
      .catch(error => console.error('[Call] Не удалось применить войс-ченджер:', error))
  }
}

watch(isOpen, (open) => {
  if (open)
    readFromProfile()
  else
    flushApply()
})

onUnmounted(flushApply)
</script>

<template>
  <UiDialog
    v-model="isOpen"
    width="min(500px, 94vw)"
    :title="t('call.voice_changer')"
  >
    <div class="voice">
      <p class="voice__hint">
        {{ t('call.voice_changer_hint') }}
      </p>

      <div class="voice__presets" role="group" :aria-label="t('call.voice_changer')">
        <button
          type="button"
          class="voice__preset"
          :class="{ 'is-active': activePresetId === 'normal' }"
          :aria-pressed="activePresetId === 'normal'"
          @click="selectNormalVoice"
        >
          {{ t('call.voice_normal') }}
        </button>
        <button
          v-for="preset in voicePresets"
          :key="preset.id"
          type="button"
          class="voice__preset"
          :class="{ 'is-active': activePresetId === preset.id }"
          :aria-pressed="activePresetId === preset.id"
          @click="selectPreset(preset)"
        >
          {{ t(preset.labelKey) }}
        </button>
      </div>

      <div class="voice__sliders">
        <UiSlider
          :model-value="pitch"
          :label="t('call.voice_pitch')"
          :min="-12"
          :max="12"
          :step="1"
          unit=""
          @update:model-value="setPitch"
        />
        <UiSlider
          :model-value="formant"
          :label="t('call.voice_formant')"
          :min="-8"
          :max="8"
          :step="1"
          unit=""
          @update:model-value="setFormant"
        />
      </div>

      <p v-if="activePresetId === 'custom'" class="voice__custom">
        {{ t('call.voice_custom') }}
      </p>
      <p class="voice__note">
        {{ t('call.voice_changer_note') }}
      </p>
    </div>
  </UiDialog>
</template>

<style scoped>
.voice {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  color: var(--text-primary);
}

.voice__hint,
.voice__note,
.voice__custom {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--text-xs);
  line-height: 1.4;
}

.voice__custom {
  color: var(--primary);
  font-weight: 600;
}

.voice__presets {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.voice__preset {
  padding: 6px 10px;
  color: var(--text-primary);
  font: inherit;
  font-size: var(--text-xs);
  background-color: var(--bg-page);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast);
}

.voice__preset:hover {
  background-color: var(--bg-surface-hover);
  border-color: var(--primary);
}

.voice__preset.is-active {
  color: var(--text-on-primary, #fff);
  background-color: var(--primary);
  border-color: var(--primary);
}

.voice__sliders {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}
</style>
