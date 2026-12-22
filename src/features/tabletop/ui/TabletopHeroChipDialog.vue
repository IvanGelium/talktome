<script setup vapor lang="ts">
import { computed, ref, watch } from 'vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import UiToggle from '@/components/ui/UiToggle.vue'
import { TtApp } from '@/features/tabletop/engine/app'
import { CHIP_LIGHT_DEFAULT, normalizeChipLight } from '@/features/tabletop/model/dungeon'
import { getHeroChipValues } from '@/features/tabletop/model/heroChips'
import { t } from '@/i18n'

interface HeroDraft {
  name: string
  speed: number
  visionBright: number
  visionDim: number
  visionDark: number
  allSeeing: boolean
  blinded: boolean
  playerSlotId: string | null
  familiarChipIds: string[]
  battleTrackerId: string
  flashlightBrightness: number
  flashlightEnabled: boolean
  lightEnabled: boolean
  lightLevel: 'bright' | 'dim'
  lightRadius: number
  lightIntensity: number
  lightColor: string
}

const targetChip = computed(() => {
  const id = TtApp.state.editingHeroChipId
  const session = TtApp.state.session
  if (!id || !session)
    return null
  return session.chips.find(chip => chip.instanceId === id) ?? null
})

const isMaster = computed(() => {
  const session = TtApp.state.session
  return Boolean(session && session.hostPeerId === TtApp.state.localPeerId)
})

const dialogTitle = computed(() => targetChip.value?.isHeroChip === true
  ? t('tabletop.hero_chip_settings')
  : t('tabletop.hero_familiar_settings'))

const open = computed({
  get: () => Boolean(targetChip.value),
  set: (value: boolean) => {
    if (!value)
      TtApp.state.editingHeroChipId = null
  },
})

const draft = ref<HeroDraft>({
  name: '',
  speed: 0,
  visionBright: 0,
  visionDim: 0,
  visionDark: 0,
  allSeeing: false,
  blinded: false,
  playerSlotId: null,
  familiarChipIds: [],
  battleTrackerId: '',
  flashlightBrightness: 50,
  flashlightEnabled: false,
  lightEnabled: false,
  lightLevel: 'bright',
  lightRadius: CHIP_LIGHT_DEFAULT.radius,
  lightIntensity: CHIP_LIGHT_DEFAULT.intensity,
  lightColor: CHIP_LIGHT_DEFAULT.color,
})

const playerOptions = computed(() => {
  const session = TtApp.state.session
  const occupied = session?.playerSlots.filter(slot => slot.peerId
    && (isMaster.value || slot.peerId === TtApp.state.localPeerId)) ?? []
  return [
    {
      value: '',
      label: t('tabletop.hero_no_player'),
    },
    ...occupied.map(slot => ({
      value: slot.slotId,
      label: slot.nickname || slot.slotId,
    })),
  ]
})

const familiarOptions = computed(() => {
  const session = TtApp.state.session
  const target = targetChip.value
  if (!session || !target) {
    return [
      {
        value: '',
        label: t('tabletop.hero_no_familiar'),
      },
    ]
  }
  return [
    {
      value: '',
      label: t('tabletop.hero_no_familiar'),
    },
    ...session.chips
      .filter(chip => chip.instanceId !== target.instanceId)
      .map(chip => ({
        value: chip.instanceId,
        label: chip.name || chip.instanceId,
      })),
  ]
})

watch(targetChip, (chip) => {
  if (!chip)
    return
  const values = getHeroChipValues(chip)
  const light = normalizeChipLight(chip.config.light) ?? CHIP_LIGHT_DEFAULT
  draft.value = {
    name: values.name || chip.name,
    speed: values.speed,
    visionBright: values.visionBright,
    visionDim: values.visionDim,
    visionDark: values.visionDark,
    allSeeing: values.allSeeing,
    blinded: values.blinded,
    playerSlotId: values.playerSlotId,
    familiarChipIds: [...values.familiarChipIds],
    battleTrackerId: values.battleTrackerId ?? '',
    flashlightBrightness: values.flashlightBrightness,
    flashlightEnabled: values.flashlightEnabled,
    lightEnabled: light.enabled,
    lightLevel: light.level,
    lightRadius: light.radius,
    lightIntensity: light.intensity,
    lightColor: light.color,
  }
}, { immediate: true })

function numberOr(value: number, fallback: number): number {
  return Number.isFinite(value)
    ? value
    : fallback
}

async function save() {
  const chip = targetChip.value
  if (!chip)
    return
  await TtApp.dispatch({
    type: 'update_hero_chip',
    id: chip.instanceId,
    patch: {
      heroName: draft.value.name.trim().slice(0, 60),
      heroSpeed: numberOr(Number(draft.value.speed), 0),
      heroVisionBright: numberOr(Number(draft.value.visionBright), 0),
      heroVisionDim: numberOr(Number(draft.value.visionDim), 0),
      heroVisionDark: numberOr(Number(draft.value.visionDark), 0),
      heroAllSeeing: draft.value.allSeeing,
      heroBlinded: draft.value.blinded,
      heroFlashlightBrightness: numberOr(Number(draft.value.flashlightBrightness), 0),
      heroFlashlightEnabled: draft.value.flashlightEnabled,
      ...(chip.isHeroChip
        ? {
            heroFamiliarChipIds: [...draft.value.familiarChipIds],
            heroBattleTrackerId: draft.value.battleTrackerId.trim() || null,
          }
        : {}),
    },
  })
  if (chip.isHeroChip) {
    await TtApp.dispatch({
      type: 'set_hero_chip_player',
      id: chip.instanceId,
      slotId: draft.value.playerSlotId || null,
    })
  }
  if (isMaster.value) {
    await TtApp.dispatch({
      type: 'update_chip',
      id: chip.instanceId,
      patch: {
        config: {
          ...chip.config,
          light: {
            enabled: draft.value.lightEnabled,
            level: draft.value.lightLevel,
            radius: numberOr(Number(draft.value.lightRadius), CHIP_LIGHT_DEFAULT.radius),
            intensity: numberOr(Number(draft.value.lightIntensity), CHIP_LIGHT_DEFAULT.intensity),
            color: /^#[0-9a-f]{6}$/i.test(draft.value.lightColor)
              ? draft.value.lightColor
              : CHIP_LIGHT_DEFAULT.color,
          },
        },
      },
    })
  }
  TtApp.state.editingHeroChipId = null
}
</script>

<template>
  <UiDialog
    v-model="open"
    theme="tabletop"
    :title="dialogTitle"
  >
    <div v-if="targetChip" class="hero-form">
      <div class="hero-form__grid">
        <label class="hero-form__field hero-form__field--wide">
          <span>{{ t('tabletop.hero_name') }}</span>
          <input v-model="draft.name" type="text" class="hero-form__input" maxlength="60" :placeholder="targetChip.name">
        </label>
        <!-- Скорость пока скрыта в UI: поле heroSpeed остаётся в модели и сохраняется.
        <label class="hero-form__field">
          <span>{{ t('tabletop.hero_speed') }}</span>
          <input v-model.number="draft.speed" type="number" min="0" max="999" step="0.5" class="hero-form__input">
        </label>
        -->
        <label class="hero-form__field">
          <span>{{ t('tabletop.hero_vision_bright') }}</span>
          <input v-model.number="draft.visionBright" type="number" min="0" max="999" step="0.5" class="hero-form__input">
        </label>
        <label class="hero-form__field">
          <span>{{ t('tabletop.hero_vision_dim') }}</span>
          <input v-model.number="draft.visionDim" type="number" min="0" max="999" step="0.5" class="hero-form__input">
        </label>
        <label class="hero-form__field">
          <span>{{ t('tabletop.hero_vision_dark') }}</span>
          <input v-model.number="draft.visionDark" type="number" min="0" max="999" step="0.5" class="hero-form__input">
        </label>
      </div>

      <div class="hero-form__row">
        <span>{{ t('tabletop.hero_all_seeing') }}</span>
        <UiToggle v-model="draft.allSeeing" theme="tabletop" />
      </div>

      <div class="hero-form__row">
        <span>{{ t('tabletop.hero_blinded') }}</span>
        <UiToggle v-model="draft.blinded" theme="tabletop" />
      </div>

      <template v-if="targetChip.isHeroChip === true">
        <UiSelect
          :label="t('tabletop.hero_player')"
          theme="tabletop"
          :model-value="draft.playerSlotId ?? ''"
          :options="playerOptions"
          @update:model-value="(value) => draft.playerSlotId = value || null"
        />

        <label class="hero-form__field">
          <span>{{ t('tabletop.hero_familiars') }}</span>
          <select
            v-model="draft.familiarChipIds"
            class="hero-form__multi"
            multiple
            size="4"
            :aria-label="t('tabletop.hero_familiars')"
          >
            <option
              v-for="option in familiarOptions.filter(option => option.value !== '')"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </option>
          </select>
        </label>

        <label class="hero-form__field">
          <span>{{ t('tabletop.hero_battle_tracker_id') }}</span>
          <input
            v-model="draft.battleTrackerId"
            type="text"
            class="hero-form__input"
            maxlength="120"
            :placeholder="t('tabletop.hero_battle_tracker_id_placeholder')"
          >
        </label>
      </template>

      <template v-if="isMaster">
        <div class="hero-form__row">
          <span>{{ t('tabletop.chip_light_enabled') }}</span>
          <UiToggle v-model="draft.lightEnabled" theme="tabletop" />
        </div>
        <div class="hero-form__grid">
          <label class="hero-form__field">
            <span>{{ t('tabletop.chip_light_level') }}</span>
            <select v-model="draft.lightLevel" class="hero-form__input">
              <option value="bright">{{ t('tabletop.chip_light_bright') }}</option>
              <option value="dim">{{ t('tabletop.chip_light_dim') }}</option>
            </select>
          </label>
          <label class="hero-form__field">
            <span>{{ t('tabletop.chip_light_radius') }}</span>
            <input v-model.number="draft.lightRadius" type="number" min="0" max="200" step="0.5" class="hero-form__input">
          </label>
        </div>
        <UiSlider
          v-model="draft.lightIntensity"
          :label="t('tabletop.chip_light_intensity')"
          theme="tabletop"
          :min="0"
          :max="100"
          :step="1"
          unit="%"
        />
        <label class="hero-form__field">
          <span>{{ t('tabletop.chip_light_color') }}</span>
          <input v-model="draft.lightColor" type="color" class="hero-form__input">
        </label>
      </template>

      <div class="hero-form__actions">
        <UiButton theme="tabletop" @click="open = false">
          {{ t('common.cancel') }}
        </UiButton>
        <UiButton theme="tabletop" variant="primary" @click="save">
          {{ t('tabletop.save') }}
        </UiButton>
      </div>
    </div>
  </UiDialog>
</template>

<style scoped>
.hero-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.hero-form__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 12px;
}

.hero-form__field--wide {
  grid-column: 1 / -1;
}

.hero-form__field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: var(--tt-text-secondary);
  font-size: 11px;
}

.hero-form__field > span {
  color: var(--tt-text-secondary);
}

.hero-form__input {
  width: 100%;
  min-width: 0;
  height: 30px;
  padding: 4px 7px;
  color: var(--tt-text);
  font: inherit;
  font-size: 12px;
  background: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.hero-form__multi {
  width: 100%;
  min-height: 82px;
  padding: 4px 7px;
  color: var(--tt-text);
  font: inherit;
  font-size: 12px;
  background: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.hero-form__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: var(--tt-text-secondary);
  font-size: 12px;
}

.hero-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}
</style>
