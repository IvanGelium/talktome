<script setup vapor lang="ts">
import type {
  AnchorBoxType,
  AnchorSlot,
  ChipPatternType,
  ChipSideConfig,
  ChipStampPlacement,
} from '@/features/tabletop/types/chipEditor'
import type {
  GamepackChipBackTemplate,
  GamepackChipTemplate,
} from '@/features/tabletop/types/gamepack'
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import UiToggle from '@/components/ui/UiToggle.vue'
import { buildChipSideSvg } from '@/features/tabletop/engine/chipBaker'
import { getAllShapes } from '@/features/tabletop/engine/shapesRegistry'
import { CHIP_LIGHT_DEFAULT } from '@/features/tabletop/model/dungeon'
import { DEFAULT_RECOMMENDED_HAND_SIZE, normalizeRecommendedHandSize } from '@/features/tabletop/model/handSize'
import { t } from '@/i18n'

const props = defineProps<{
  mode: 'chip' | 'back'
  availableBacks?: GamepackChipBackTemplate[]
}>()

const chip = defineModel<GamepackChipTemplate | null>('chip', { default: null })
const back = defineModel<GamepackChipBackTemplate | null>('back', { default: null })

function setRecommendedHandSize(event: Event) {
  const input = event.target as HTMLInputElement
  const value = normalizeRecommendedHandSize(input.value)
  if (chip.value)
    chip.value.recommendedHandSize = value
  input.value = String(value)
}

const chipLight = computed(() => {
  const config = chip.value?.config
  if (!config)
    return null
  if (!config.light)
    config.light = { ...CHIP_LIGHT_DEFAULT }
  return config.light
})

const showGuide = ref(true)
const selectedStampId = ref<string | null>(null)

const shapeOptions = computed(() => [
  {
    label: t('tabletop.no_icon_text_only'),
    value: 'none',
  },
  ...getAllShapes().map(s => ({
    label: t(`tabletop.shape.${s.id}`),
    value: s.id,
  })),
])

const baseShapeOptions = computed(() =>
  getAllShapes().map(s => ({
    label: t(`tabletop.shape.${s.id}`),
    value: s.id,
  })),
)

const entityTypeOptions = computed(() => [
  {
    label: t('tabletop.chip'),
    value: 'chip',
  },
  {
    label: t('tabletop.card'),
    value: 'card',
  },
])

const patternOptions = computed(() => [
  {
    label: t('tabletop.solid'),
    value: 'solid',
  },
  {
    label: t('tabletop.stripes'),
    value: 'striped',
  },
  {
    label: t('tabletop.diagonal'),
    value: 'diagonal',
  },
  {
    label: t('tabletop.cell'),
    value: 'checkered',
  },
  {
    label: t('tabletop.points'),
    value: 'dots',
  },
])

const slotOptions = computed<Array<{ label: string, value: AnchorSlot }>>(() => [
  {
    label: t('tabletop.center'),
    value: 'center',
  },
  {
    label: t('tabletop.top_left'),
    value: 'top-left',
  },
  {
    label: t('tabletop.top'),
    value: 'top',
  },
  {
    label: t('tabletop.top_right'),
    value: 'top-right',
  },
  {
    label: t('tabletop.right'),
    value: 'right',
  },
  {
    label: t('tabletop.bottom_right'),
    value: 'bottom-right',
  },
  {
    label: t('tabletop.bottom'),
    value: 'bottom',
  },
  {
    label: t('tabletop.bottom_left'),
    value: 'bottom-left',
  },
  {
    label: t('tabletop.left'),
    value: 'left',
  },
])

const activeSide = computed<ChipSideConfig | null>(() => {
  if (props.mode === 'chip' && chip.value)
    return chip.value.config.front
  if (props.mode === 'back' && back.value)
    return back.value.visual
  return null
})

const aspectW = computed(() => {
  if (props.mode === 'chip' && chip.value)
    return chip.value.config.aspectW
  if (props.mode === 'back' && back.value)
    return back.value.aspectW
  return 1
})

const aspectH = computed(() => {
  if (props.mode === 'chip' && chip.value)
    return chip.value.config.aspectH
  if (props.mode === 'back' && back.value)
    return back.value.aspectH
  return 1
})

const compatibleBacks = computed(() => {
  if (!chip.value || !props.availableBacks)
    return []
  const { aspectW: w, aspectH: h, front } = chip.value.config
  return props.availableBacks
    .filter(b => b.shapeId === front.base.shapeId && b.aspectW === w && b.aspectH === h)
    .map(b => ({ label: b.name, value: b.id }))
})

const previewSvg = computed(() => {
  if (!activeSide.value)
    return ''
  return buildChipSideSvg(activeSide.value, aspectW.value, aspectH.value, showGuide.value)
})

const selectedStamp = computed(() => {
  if (!activeSide.value || !selectedStampId.value)
    return null
  return activeSide.value.stamps.find(s => s.id === selectedStampId.value) ?? null
})

function onBaseShapeChange(val: string) {
  if (!activeSide.value)
    return
  activeSide.value.base.shapeId = val
  if (props.mode === 'back' && back.value) {
    back.value.shapeId = val
  }
}

function onEntityTypeChange(value: string | number) {
  if (props.mode === 'chip' && chip.value && (value === 'chip' || value === 'card'))
    chip.value.entityType = value
}

function updatePattern(target: { fillType: 'solid' | 'pattern', pattern: ChipPatternType }, val: string) {
  target.pattern = val as ChipPatternType
  target.fillType = val === 'solid'
    ? 'solid'
    : 'pattern'
}

function addStamp() {
  if (!activeSide.value)
    return
  const stamp: ChipStampPlacement = {
    id: crypto.randomUUID(),
    shapeId: 'sword',
    fillType: 'solid',
    primaryColor: '#1e293b',
    secondaryColor: '#64748b',
    pattern: 'solid',
    strokeColor: '#1e293b',
    strokeWidth: 1,
    slot: 'center',
    scale: 0.4,
    rotation: 0,
    text: '',
    textColor: '#1e293b',
    fontSize: 32,
  }
  activeSide.value.stamps.push(stamp)
  selectedStampId.value = stamp.id
}

function removeStamp(id: string) {
  if (!activeSide.value)
    return
  activeSide.value.stamps = activeSide.value.stamps.filter(s => s.id !== id)
  if (selectedStampId.value === id)
    selectedStampId.value = null
}
</script>

<template>
  <div v-if="activeSide" class="chip-editor">
    <div class="preview-pane">
      <div class="preview-toolbar">
        <span class="badge-label">{{ t('tabletop.proportions') }} {{ aspectW }}×{{ aspectH }} {{ t('tabletop.units_short') }}</span>
        <div class="guide-toggle">
          <span class="control-label">{{ t('tabletop.anchors_frame') }}</span>
          <UiToggle v-model="showGuide" theme="tabletop" />
        </div>
      </div>

      <div class="svg-stage" v-html="previewSvg" />
    </div>

    <div class="controls-pane">
      <!-- Метаданные -->
      <div class="section">
        <span class="section-title">
          {{ mode === 'chip' ? t('tabletop.chip_card_parameters') : t('tabletop.card_back_options') }}
        </span>

        <input
          v-if="mode === 'chip' && chip"
          v-model="chip.name"
          type="text"
          class="text-input"
          :placeholder="t('tabletop.title_for_example_ace_of_spades')"
        >
        <input
          v-else-if="mode === 'back' && back"
          v-model="back.name"
          type="text"
          class="text-input"
          :placeholder="t('tabletop.card_back_name')"
        >

        <div v-if="mode === 'chip' && chip" class="grid-2">
          <label class="control-group">
            <span class="control-label">{{ t('tabletop.width_w') }}</span>
            <input v-model.number="chip.config.aspectW" type="number" min="1" max="10" class="num-input">
          </label>
          <label class="control-group">
            <span class="control-label">{{ t('tabletop.height_h') }}</span>
            <input v-model.number="chip.config.aspectH" type="number" min="1" max="10" class="num-input">
          </label>
        </div>

        <div v-if="mode === 'chip' && chip" class="control-group">
          <span class="control-label">{{ t('tabletop.entity_type') }}</span>
          <UiSelect
            :model-value="chip.entityType"
            theme="tabletop"
            :options="entityTypeOptions"
            @update:model-value="onEntityTypeChange"
          />
        </div>

        <div v-else-if="mode === 'back' && back" class="grid-2">
          <label class="control-group">
            <span class="control-label">{{ t('tabletop.width_w') }}</span>
            <input v-model.number="back.aspectW" type="number" min="1" max="10" class="num-input">
          </label>
          <label class="control-group">
            <span class="control-label">{{ t('tabletop.height_h') }}</span>
            <input v-model.number="back.aspectH" type="number" min="1" max="10" class="num-input">
          </label>
        </div>

        <template v-if="mode === 'chip' && chip">
          <div class="grid-2">
            <label class="control-group">
              <span class="control-label">{{ t('tabletop.scale_multiplier') }}</span>
              <input v-model.number="chip.config.scale" type="number" min="1" max="8" class="num-input">
            </label>
            <label class="control-group">
              <span class="control-label">{{ t('tabletop.stack_group_kind') }}</span>
              <input v-model="chip.kind" type="text" class="text-input" placeholder="poker-deck">
            </label>
          </div>

          <div class="section">
            <span class="section-title">{{ t('tabletop.chip_light') }}</span>
            <div v-if="chipLight" class="light-settings">
              <div class="row-between">
                <span class="control-label">{{ t('tabletop.chip_light_enabled') }}</span>
                <UiToggle v-model="chipLight.enabled" theme="tabletop" />
              </div>
              <div class="grid-2">
                <label class="control-group">
                  <span class="control-label">{{ t('tabletop.chip_light_level') }}</span>
                  <select v-model="chipLight.level" class="num-input">
                    <option value="bright">{{ t('tabletop.chip_light_bright') }}</option>
                    <option value="dim">{{ t('tabletop.chip_light_dim') }}</option>
                  </select>
                </label>
                <label class="control-group">
                  <span class="control-label">{{ t('tabletop.chip_light_radius') }}</span>
                  <input v-model.number="chipLight.radius" type="number" min="0" max="200" step="0.5" class="num-input">
                </label>
              </div>
              <label class="control-group">
                <span class="control-label">{{ t('tabletop.chip_light_intensity') }}</span>
                <UiSlider v-model="chipLight.intensity" theme="tabletop" :min="0" :max="100" :step="1" unit="%" />
              </label>
              <label class="control-group">
                <span class="control-label">{{ t('tabletop.chip_light_color') }}</span>
                <input v-model="chipLight.color" type="color" class="color-input">
              </label>
            </div>
          </div>

          <div class="row-between">
            <span class="control-label">{{ t('tabletop.reversible') }}</span>
            <UiToggle v-model="chip.flippable" theme="tabletop" />
          </div>

          <div class="row-between">
            <span class="control-label">{{ t('tabletop.can_be_taken_in_hand') }}</span>
            <UiToggle v-model="chip.canTakeToHand" theme="tabletop" />
          </div>

          <label v-if="chip.canTakeToHand" class="control-group">
            <span class="control-label">{{ t('tabletop.recommended_hand_size') }}</span>
            <input
              :value="chip.recommendedHandSize ?? DEFAULT_RECOMMENDED_HAND_SIZE"
              type="number"
              min="1"
              max="99"
              class="num-input"
              @change="setRecommendedHandSize"
            >
          </label>

          <div v-if="chip.flippable" class="control-group">
            <span class="control-label">{{ t('tabletop.card_back_matching') }}</span>
            <UiSelect v-model="chip.backId" theme="tabletop" :options="compatibleBacks" :placeholder="t('tabletop.choose_a_card_back')" />
          </div>
        </template>
      </div>

      <!-- Базовая форма -->
      <div class="section">
        <span class="section-title">{{ t('tabletop.basic_form') }}</span>

        <UiSelect
          theme="tabletop"
          :model-value="activeSide.base.shapeId"
          :options="baseShapeOptions"
          @update:model-value="onBaseShapeChange"
        />

        <UiSelect
          theme="tabletop"
          :model-value="activeSide.base.pattern"
          :options="patternOptions"
          @update:model-value="(v: string) => updatePattern(activeSide!.base, v)"
        />

        <div class="grid-2">
          <div class="row-between">
            <span class="control-label">{{ t('tabletop.color_1') }}</span>
            <input v-model="activeSide.base.primaryColor" type="color" class="color-picker">
          </div>
          <div v-if="activeSide.base.pattern !== 'solid'" class="row-between">
            <span class="control-label">{{ t('tabletop.color_2') }}</span>
            <input v-model="activeSide.base.secondaryColor" type="color" class="color-picker">
          </div>
        </div>

        <div class="row-between">
          <span class="control-label">{{ t('tabletop.stroke') }}{{ activeSide.base.strokeWidth }}px)</span>
          <input v-model="activeSide.base.strokeColor" type="color" class="color-picker">
        </div>
        <UiSlider v-model="activeSide.base.strokeWidth" theme="tabletop" :min="0" :max="16" :step="1" />

        <div class="row-between">
          <span class="control-label">{{ t('tabletop.double_circuit') }}</span>
          <UiToggle v-model="activeSide.doubleStroke.enabled" theme="tabletop" />
        </div>
        <template v-if="activeSide.doubleStroke.enabled">
          <div class="row-between">
            <span class="control-label">{{ t('tabletop.outer_edge_color') }}</span>
            <input v-model="activeSide.doubleStroke.color" type="color" class="color-picker">
          </div>
          <UiSlider v-model="activeSide.doubleStroke.width" theme="tabletop" :min="1" :max="12" :step="1" />
        </template>
      </div>

      <!-- Якорная рамка -->
      <div class="section">
        <span class="section-title">{{ t('tabletop.anchor_stamp_frame') }}</span>

        <div class="grid-2">
          <UiSelect
            theme="tabletop"
            :model-value="activeSide.anchorBox.type"
            :options="[
              { label: t('tabletop.square'), value: 'quad' },
              { label: t('tabletop.circle'), value: 'circle' },
            ]"
            @update:model-value="(v: string) => (activeSide!.anchorBox.type = v as AnchorBoxType)"
          />
          <div class="row-between">
            <span class="control-label">Lock W=H</span>
            <UiToggle v-model="activeSide.anchorBox.lock" theme="tabletop" />
          </div>
        </div>

        <div class="control-group">
          <span class="control-label">{{ t('tabletop.width_w_2') }} {{ activeSide.anchorBox.w }}</span>
          <UiSlider v-model="activeSide.anchorBox.w" theme="tabletop" :min="20" :max="200" :step="2" />
        </div>

        <div v-if="!activeSide.anchorBox.lock" class="control-group">
          <span class="control-label">{{ t('tabletop.height_h_2') }} {{ activeSide.anchorBox.h }}</span>
          <UiSlider v-model="activeSide.anchorBox.h" theme="tabletop" :min="20" :max="200" :step="2" />
        </div>

        <div class="control-group">
          <span class="control-label">{{ t('tabletop.frame_rotation') }} {{ activeSide.anchorBox.rot }}°</span>
          <UiSlider v-model="activeSide.anchorBox.rot" theme="tabletop" :min="0" :max="360" :step="5" />
        </div>
      </div>

      <!-- Штампы -->
      <div class="section">
        <div class="row-between">
          <span class="section-title">{{ t('tabletop.stamps') }}{{ activeSide.stamps.length }})</span>
          <UiButton theme="tabletop" class="icon-button" @click="addStamp">
            <AppIcon name="plus" />
          </UiButton>
        </div>

        <div v-if="activeSide.stamps.length > 0" class="stamps-list">
          <div
            v-for="(st, i) in activeSide.stamps"
            :key="st.id"
            class="stamp-item"
            :class="{ active: st.id === selectedStampId }"
            @click="selectedStampId = st.id"
          >
            <span>#{{ i + 1 }} {{ st.slot }} {{ st.text ? `(${st.text})` : '' }}</span>
            <button class="delete-btn" @click.stop="removeStamp(st.id)">
              ×
            </button>
          </div>
        </div>

        <div v-if="selectedStamp" class="sub-box">
          <div class="control-group">
            <span class="control-label">{{ t('tabletop.position_slot') }}</span>
            <UiSelect v-model="selectedStamp.slot" theme="tabletop" :options="slotOptions" />
          </div>

          <div class="control-group">
            <span class="control-label">{{ t('tabletop.stamp_icon') }}</span>
            <UiSelect v-model="selectedStamp.shapeId" theme="tabletop" :options="shapeOptions" />
          </div>

          <div class="grid-2">
            <label class="control-group">
              <span class="control-label">{{ t('tabletop.text_number') }}</span>
              <input v-model="selectedStamp.text" type="text" class="text-input" placeholder="A, 10, +2">
            </label>
            <label class="control-group">
              <span class="control-label">{{ t('tabletop.font_px') }}</span>
              <input v-model.number="selectedStamp.fontSize" type="number" min="10" max="96" class="num-input">
            </label>
          </div>

          <div class="grid-2">
            <div class="row-between">
              <span class="control-label">{{ t('tabletop.icon_color') }}</span>
              <input v-model="selectedStamp.primaryColor" type="color" class="color-picker">
            </div>
            <div class="row-between">
              <span class="control-label">{{ t('tabletop.text_color') }}</span>
              <input v-model="selectedStamp.textColor" type="color" class="color-picker">
            </div>
          </div>

          <div class="control-group">
            <span class="control-label">{{ t('tabletop.scale') }} {{ selectedStamp.scale }}</span>
            <UiSlider v-model="selectedStamp.scale" theme="tabletop" :min="0.1" :max="1.5" :step="0.05" />
          </div>

          <div class="control-group">
            <span class="control-label">{{ t('tabletop.rotation_2') }} {{ selectedStamp.rotation }}°</span>
            <UiSlider v-model="selectedStamp.rotation" theme="tabletop" :min="0" :max="360" :step="5" />
          </div>
        </div>
      </div>

      <!-- Карточный текст (только для лицевой стороны фишки) -->
      <div v-if="mode === 'chip' && activeSide.cardLayout" class="section">
        <div class="row-between">
          <span class="section-title">{{ t('tabletop.card_text_cci') }}</span>
          <UiToggle v-model="activeSide.cardLayout.enabled" theme="tabletop" />
        </div>

        <template v-if="activeSide.cardLayout.enabled">
          <input v-model="activeSide.cardLayout.header" type="text" class="text-input" :placeholder="t('tabletop.card_title')">
          <input v-model="activeSide.cardLayout.tags" type="text" class="text-input" :placeholder="t('tabletop.type_tags')">
          <textarea v-model="activeSide.cardLayout.body" rows="3" class="text-input" :placeholder="t('tabletop.description_of_the_effect')" />
          <input v-model="activeSide.cardLayout.footer" type="text" class="text-input" :placeholder="t('tabletop.bottom_atk_def')">
          <div class="grid-2">
            <div class="row-between">
              <span class="control-label">{{ t('tabletop.text_color') }}</span>
              <input v-model="activeSide.cardLayout.textColor" type="color" class="color-picker">
            </div>
            <div class="row-between">
              <span class="control-label">{{ t('tabletop.text_background') }}</span>
              <input v-model="activeSide.cardLayout.boxBgColor" type="color" class="color-picker">
            </div>
          </div>
          <div class="control-group">
            <span class="control-label">{{ t('tabletop.background_transparency') }} {{ activeSide.cardLayout.boxOpacity }}%</span>
            <UiSlider v-model="activeSide.cardLayout.boxOpacity" theme="tabletop" :min="0" :max="100" :step="5" />
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chip-editor {
  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background-color: var(--tt-bg);
}

.preview-pane {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: var(--space-md);
  gap: var(--space-md);
}

.preview-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-sm) var(--space-md);
  background-color: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
}

.badge-label {
  font-size: var(--text-xs);
  font-family: var(--font-mono);
  color: var(--tt-text-secondary);
}

.guide-toggle {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.svg-stage {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-lg);
  padding: var(--space-xl);
}

.svg-stage :deep(svg) {
  max-width: 100%;
  max-height: 360px;
  width: auto;
  height: auto;
  filter: var(--tt-shadow-chip);
}

.controls-pane {
  width: 320px;
  flex-shrink: 0;
  background-color: var(--tt-surface);
  border-left: 1px solid var(--tt-border);
  padding: var(--space-md);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.section {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding-bottom: var(--space-md);
  border-bottom: 1px solid var(--tt-border);
}

.section-title {
  font-size: var(--text-xs);
  font-weight: 600;
  text-transform: uppercase;
  color: var(--tt-text-secondary);
}

.control-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.control-label {
  font-size: var(--text-xs);
  color: var(--tt-text-secondary);
}

.row-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
}

.text-input,
.num-input {
  width: 100%;
  padding: var(--space-xs) var(--space-sm);
  font-size: var(--text-xs);
  color: var(--tt-text);
  background-color: var(--tt-input);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.color-picker {
  width: 26px;
  height: 26px;
  padding: 0;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  background: var(--tt-input);
  cursor: pointer;
}

.stamps-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.stamp-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-xs) var(--space-sm);
  font-size: var(--text-xs);
  border-radius: var(--tt-radius-sm);
  border: 1px solid var(--tt-border);
  cursor: pointer;
}

.stamp-item.active {
  background-color: var(--tt-accent-soft);
  border-color: var(--tt-accent);
  color: var(--tt-accent);
}

.sub-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-sm);
  background-color: var(--tt-bg);
  border-radius: var(--tt-radius-sm);
  border: 1px solid var(--tt-border);
}

.delete-btn {
  background: transparent;
  border: none;
  color: var(--tt-danger);
  cursor: pointer;
  font-size: var(--text-md);
}
</style>
