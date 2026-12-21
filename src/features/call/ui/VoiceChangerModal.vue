<script setup vapor lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import { useCallStore } from '@/features/call/store'
import { t } from '@/i18n'
import { useUserStore } from '@/store/useUserStore'

const isOpen = defineModel<boolean>({ required: true })
const { profile, updateAudioSettings } = useUserStore()
const { syncAudioSettings } = useCallStore()

const enabled = ref(false)
const pitch = ref(0)
const formant = ref(0)

let applyTimer: ReturnType<typeof setTimeout> | null = null
let applyChain: Promise<void> = Promise.resolve()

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

function selectChangedVoice() {
  enabled.value = true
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

      <div class="voice__modes" role="group" :aria-label="t('call.voice_changer')">
        <button
          type="button"
          class="voice__mode"
          :class="{ 'is-active': !enabled }"
          :aria-pressed="!enabled"
          @click="selectNormalVoice"
        >
          {{ t('call.voice_normal') }}
        </button>
        <button
          type="button"
          class="voice__mode"
          :class="{ 'is-active': enabled }"
          :aria-pressed="enabled"
          @click="selectChangedVoice"
        >
          {{ t('call.voice_changed') }}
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
.voice__note {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--text-xs);
  line-height: 1.4;
}

.voice__modes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.voice__mode {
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

.voice__mode:hover {
  background-color: var(--bg-surface-hover);
  border-color: var(--primary);
}

.voice__mode.is-active {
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
