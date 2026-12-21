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
const reverbEnabled = ref(false)
const reverbStrength = ref(60)
const muffleEnabled = ref(false)
const muffleStrength = ref(60)
const radioEnabled = ref(false)
const radioStrength = ref(60)
const chorusEnabled = ref(false)
const chorusStrength = ref(60)
const ringModEnabled = ref(false)
const ringModStrength = ref(60)
const ringModFrequency = ref(80)
const telephoneEnabled = ref(false)
const telephoneStrength = ref(60)
const psychoEchoEnabled = ref(false)
const psychoEchoStrength = ref(60)
type EffectName = 'reverb' | 'muffle' | 'radio' | 'chorus' | 'ringMod' | 'telephone' | 'psychoEcho'

const effectEnabled = {
  reverb: reverbEnabled,
  muffle: muffleEnabled,
  radio: radioEnabled,
  chorus: chorusEnabled,
  ringMod: ringModEnabled,
  telephone: telephoneEnabled,
  psychoEcho: psychoEchoEnabled,
}

const effectStrength = {
  reverb: reverbStrength,
  muffle: muffleStrength,
  radio: radioStrength,
  chorus: chorusStrength,
  ringMod: ringModStrength,
  telephone: telephoneStrength,
  psychoEcho: psychoEchoStrength,
}

let applyTimer: ReturnType<typeof setTimeout> | null = null
let applyChain: Promise<void> = Promise.resolve()

function readFromProfile() {
  const audio = profile.value?.audio
  enabled.value = audio?.voiceChangerEnabled ?? false
  pitch.value = audio?.voicePitchSemitones ?? 0
  formant.value = audio?.voiceFormantSemitones ?? 0
  reverbEnabled.value = audio?.voiceReverbEnabled ?? false
  reverbStrength.value = audio?.voiceReverbStrength ?? 60
  muffleEnabled.value = audio?.voiceMuffleEnabled ?? false
  muffleStrength.value = audio?.voiceMuffleStrength ?? 60
  radioEnabled.value = audio?.voiceRadioEnabled ?? false
  radioStrength.value = audio?.voiceRadioStrength ?? 60
  chorusEnabled.value = audio?.voiceChorusEnabled ?? false
  chorusStrength.value = audio?.voiceChorusStrength ?? 60
  ringModEnabled.value = audio?.voiceRingModEnabled ?? false
  ringModStrength.value = audio?.voiceRingModStrength ?? 60
  ringModFrequency.value = audio?.voiceRingModFrequency ?? 80
  telephoneEnabled.value = audio?.voiceTelephoneEnabled ?? false
  telephoneStrength.value = audio?.voiceTelephoneStrength ?? 60
  psychoEchoEnabled.value = audio?.voicePsychoEchoEnabled ?? false
  psychoEchoStrength.value = audio?.voicePsychoEchoStrength ?? 60
}

watch(
  () => [
    profile.value?.audio.voiceChangerEnabled,
    profile.value?.audio.voicePitchSemitones,
    profile.value?.audio.voiceFormantSemitones,
    profile.value?.audio.voiceReverbEnabled,
    profile.value?.audio.voiceReverbStrength,
    profile.value?.audio.voiceMuffleEnabled,
    profile.value?.audio.voiceMuffleStrength,
    profile.value?.audio.voiceRadioEnabled,
    profile.value?.audio.voiceRadioStrength,
    profile.value?.audio.voiceChorusEnabled,
    profile.value?.audio.voiceChorusStrength,
    profile.value?.audio.voiceRingModEnabled,
    profile.value?.audio.voiceRingModStrength,
    profile.value?.audio.voiceRingModFrequency,
    profile.value?.audio.voiceTelephoneEnabled,
    profile.value?.audio.voiceTelephoneStrength,
    profile.value?.audio.voicePsychoEchoEnabled,
    profile.value?.audio.voicePsychoEchoStrength,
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
    voiceReverbEnabled: reverbEnabled.value,
    voiceReverbStrength: reverbStrength.value,
    voiceMuffleEnabled: muffleEnabled.value,
    voiceMuffleStrength: muffleStrength.value,
    voiceRadioEnabled: radioEnabled.value,
    voiceRadioStrength: radioStrength.value,
    voiceChorusEnabled: chorusEnabled.value,
    voiceChorusStrength: chorusStrength.value,
    voiceRingModEnabled: ringModEnabled.value,
    voiceRingModStrength: ringModStrength.value,
    voiceRingModFrequency: ringModFrequency.value,
    voiceTelephoneEnabled: telephoneEnabled.value,
    voiceTelephoneStrength: telephoneStrength.value,
    voicePsychoEchoEnabled: psychoEchoEnabled.value,
    voicePsychoEchoStrength: psychoEchoStrength.value,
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

function toggleEffect(effect: EffectName) {
  effectEnabled[effect].value = !effectEnabled[effect].value
  enqueueApply(0)
}

function setEffectStrength(effect: EffectName, value: number) {
  effectStrength[effect].value = value
  effectEnabled[effect].value = true
  enqueueApply(120)
}

function setRingModFrequency(value: number) {
  ringModFrequency.value = value
  ringModEnabled.value = true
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

      <section class="voice__effects">
        <h3 class="voice__section-title">
          {{ t('call.voice_effects') }}
        </h3>
        <p class="voice__effects-hint">
          {{ t('call.voice_effects_hint') }}
        </p>

        <div class="voice__effect">
          <button
            type="button"
            class="voice__mode"
            :class="{ 'is-active': reverbEnabled }"
            :aria-pressed="reverbEnabled"
            @click="toggleEffect('reverb')"
          >
            {{ t('call.voice_effect_reverb') }}
          </button>
          <UiSlider
            :model-value="reverbStrength"
            :label="t('call.voice_effect_strength')"
            :min="0"
            :max="100"
            :step="1"
            unit="%"
            @update:model-value="setEffectStrength('reverb', $event)"
          />
        </div>

        <div class="voice__effect">
          <button
            type="button"
            class="voice__mode"
            :class="{ 'is-active': muffleEnabled }"
            :aria-pressed="muffleEnabled"
            @click="toggleEffect('muffle')"
          >
            {{ t('call.voice_effect_muffle') }}
          </button>
          <UiSlider
            :model-value="muffleStrength"
            :label="t('call.voice_effect_strength')"
            :min="0"
            :max="100"
            :step="1"
            unit="%"
            @update:model-value="setEffectStrength('muffle', $event)"
          />
        </div>

        <div class="voice__effect">
          <button
            type="button"
            class="voice__mode"
            :class="{ 'is-active': radioEnabled }"
            :aria-pressed="radioEnabled"
            @click="toggleEffect('radio')"
          >
            {{ t('call.voice_effect_radio') }}
          </button>
          <UiSlider
            :model-value="radioStrength"
            :label="t('call.voice_effect_strength')"
            :min="0"
            :max="100"
            :step="1"
            unit="%"
            @update:model-value="setEffectStrength('radio', $event)"
          />
        </div>

        <div class="voice__effect">
          <button
            type="button"
            class="voice__mode"
            :class="{ 'is-active': chorusEnabled }"
            :aria-pressed="chorusEnabled"
            @click="toggleEffect('chorus')"
          >
            {{ t('call.voice_effect_chorus') }}
          </button>
          <UiSlider
            :model-value="chorusStrength"
            :label="t('call.voice_effect_strength')"
            :min="0"
            :max="100"
            :step="1"
            unit="%"
            @update:model-value="setEffectStrength('chorus', $event)"
          />
        </div>

        <div class="voice__effect">
          <button
            type="button"
            class="voice__mode"
            :class="{ 'is-active': ringModEnabled }"
            :aria-pressed="ringModEnabled"
            @click="toggleEffect('ringMod')"
          >
            {{ t('call.voice_effect_ring_mod') }}
          </button>
          <UiSlider
            :model-value="ringModStrength"
            :label="t('call.voice_effect_strength')"
            :min="0"
            :max="100"
            :step="1"
            unit="%"
            @update:model-value="setEffectStrength('ringMod', $event)"
          />
          <UiSlider
            :model-value="ringModFrequency"
            :label="t('call.voice_effect_ring_frequency')"
            :min="30"
            :max="300"
            :step="1"
            unit="Гц"
            @update:model-value="setRingModFrequency"
          />
        </div>

        <div class="voice__effect">
          <button
            type="button"
            class="voice__mode"
            :class="{ 'is-active': telephoneEnabled }"
            :aria-pressed="telephoneEnabled"
            @click="toggleEffect('telephone')"
          >
            {{ t('call.voice_effect_telephone') }}
          </button>
          <UiSlider
            :model-value="telephoneStrength"
            :label="t('call.voice_effect_strength')"
            :min="0"
            :max="100"
            :step="1"
            unit="%"
            @update:model-value="setEffectStrength('telephone', $event)"
          />
        </div>

        <div class="voice__effect">
          <button
            type="button"
            class="voice__mode"
            :class="{ 'is-active': psychoEchoEnabled }"
            :aria-pressed="psychoEchoEnabled"
            @click="toggleEffect('psychoEcho')"
          >
            {{ t('call.voice_effect_psycho_echo') }}
          </button>
          <UiSlider
            :model-value="psychoEchoStrength"
            :label="t('call.voice_effect_strength')"
            :min="0"
            :max="100"
            :step="1"
            unit="%"
            @update:model-value="setEffectStrength('psychoEcho', $event)"
          />
        </div>
      </section>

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
  max-height: 70dvh;
  overflow-y: auto;
  padding-right: var(--space-xs);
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

.voice__effects {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding-top: var(--space-sm);
  border-top: 1px solid var(--border-color);
}

.voice__section-title {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
}

.voice__effects-hint {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--text-xs);
  line-height: 1.4;
}

.voice__effect {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  align-items: flex-start;
}
</style>
