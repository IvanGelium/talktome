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

const props = defineProps<{
  mode: 'chip' | 'back'
  availableBacks?: GamepackChipBackTemplate[]
}>()

const chip = defineModel<GamepackChipTemplate | null>('chip', { default: null })
const back = defineModel<GamepackChipBackTemplate | null>('back', { default: null })

const showGuide = ref(true)
const selectedStampId = ref<string | null>(null)

const shapeOptions = computed(() => [
  { label: 'Без иконки (только текст)', value: 'none' },
  ...getAllShapes().map(s => ({ label: s.name, value: s.id })),
])

const baseShapeOptions = computed(() =>
  getAllShapes().map(s => ({ label: s.name, value: s.id })),
)

const entityTypeOptions = [
  { label: 'Фишка', value: 'chip' },
  { label: 'Карта', value: 'card' },
]

const patternOptions = [
  { label: 'Сплошной', value: 'solid' },
  { label: 'Полосы', value: 'striped' },
  { label: 'Диагональ', value: 'diagonal' },
  { label: 'Клетка', value: 'checkered' },
  { label: 'Точки', value: 'dots' },
]

const slotOptions: Array<{ label: string, value: AnchorSlot }> = [
  { label: 'Центр', value: 'center' },
  { label: 'Верх-Лево', value: 'top-left' },
  { label: 'Верх', value: 'top' },
  { label: 'Верх-Право', value: 'top-right' },
  { label: 'Право', value: 'right' },
  { label: 'Низ-Право', value: 'bottom-right' },
  { label: 'Низ', value: 'bottom' },
  { label: 'Низ-Лево', value: 'bottom-left' },
  { label: 'Лево', value: 'left' },
]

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
        <span class="badge-label">Пропорции: {{ aspectW }}×{{ aspectH }} юн.</span>
        <div class="guide-toggle">
          <span class="control-label">Рамка якорей</span>
          <UiToggle v-model="showGuide" theme="tabletop" />
        </div>
      </div>

      <div class="svg-stage" v-html="previewSvg" />
    </div>

    <div class="controls-pane">
      <!-- Метаданные -->
      <div class="section">
        <span class="section-title">
          {{ mode === 'chip' ? 'Параметры фишки / карты' : 'Параметры рубашки' }}
        </span>

        <input
          v-if="mode === 'chip' && chip"
          v-model="chip.name"
          type="text"
          class="text-input"
          placeholder="Название (например, Туз Пик)"
        >
        <input
          v-else-if="mode === 'back' && back"
          v-model="back.name"
          type="text"
          class="text-input"
          placeholder="Название рубашки"
        >

        <div v-if="mode === 'chip' && chip" class="grid-2">
          <label class="control-group">
            <span class="control-label">Ширина (W)</span>
            <input v-model.number="chip.config.aspectW" type="number" min="1" max="10" class="num-input">
          </label>
          <label class="control-group">
            <span class="control-label">Высота (H)</span>
            <input v-model.number="chip.config.aspectH" type="number" min="1" max="10" class="num-input">
          </label>
        </div>

        <div v-if="mode === 'chip' && chip" class="control-group">
          <span class="control-label">Тип сущности</span>
          <UiSelect
            :model-value="chip.entityType"
            theme="tabletop"
            :options="entityTypeOptions"
            @update:model-value="onEntityTypeChange"
          />
        </div>

        <div v-else-if="mode === 'back' && back" class="grid-2">
          <label class="control-group">
            <span class="control-label">Ширина (W)</span>
            <input v-model.number="back.aspectW" type="number" min="1" max="10" class="num-input">
          </label>
          <label class="control-group">
            <span class="control-label">Высота (H)</span>
            <input v-model.number="back.aspectH" type="number" min="1" max="10" class="num-input">
          </label>
        </div>

        <template v-if="mode === 'chip' && chip">
          <div class="grid-2">
            <label class="control-group">
              <span class="control-label">Множитель Scale</span>
              <input v-model.number="chip.config.scale" type="number" min="1" max="8" class="num-input">
            </label>
            <label class="control-group">
              <span class="control-label">Группа стопки (kind)</span>
              <input v-model="chip.kind" type="text" class="text-input" placeholder="poker-deck">
            </label>
          </div>

          <div class="row-between">
            <span class="control-label">Переворачиваемая</span>
            <UiToggle v-model="chip.flippable" theme="tabletop" />
          </div>

          <div class="row-between">
            <span class="control-label">Можно брать в руку</span>
            <UiToggle v-model="chip.canTakeToHand" theme="tabletop" />
          </div>

          <div v-if="chip.flippable" class="control-group">
            <span class="control-label">Рубашка (совпадающие)</span>
            <UiSelect v-model="chip.backId" theme="tabletop" :options="compatibleBacks" placeholder="Выберите рубашку" />
          </div>
        </template>
      </div>

      <!-- Базовая форма -->
      <div class="section">
        <span class="section-title">Базовая форма</span>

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
            <span class="control-label">Цвет 1</span>
            <input v-model="activeSide.base.primaryColor" type="color" class="color-picker">
          </div>
          <div v-if="activeSide.base.pattern !== 'solid'" class="row-between">
            <span class="control-label">Цвет 2</span>
            <input v-model="activeSide.base.secondaryColor" type="color" class="color-picker">
          </div>
        </div>

        <div class="row-between">
          <span class="control-label">Обводка ({{ activeSide.base.strokeWidth }}px)</span>
          <input v-model="activeSide.base.strokeColor" type="color" class="color-picker">
        </div>
        <UiSlider v-model="activeSide.base.strokeWidth" theme="tabletop" :min="0" :max="16" :step="1" />

        <div class="row-between">
          <span class="control-label">Двойной контур</span>
          <UiToggle v-model="activeSide.doubleStroke.enabled" theme="tabletop" />
        </div>
        <template v-if="activeSide.doubleStroke.enabled">
          <div class="row-between">
            <span class="control-label">Цвет внешнего контура</span>
            <input v-model="activeSide.doubleStroke.color" type="color" class="color-picker">
          </div>
          <UiSlider v-model="activeSide.doubleStroke.width" theme="tabletop" :min="1" :max="12" :step="1" />
        </template>
      </div>

      <!-- Якорная рамка -->
      <div class="section">
        <span class="section-title">Якорная рамка штампов</span>

        <div class="grid-2">
          <UiSelect
            theme="tabletop"
            :model-value="activeSide.anchorBox.type"
            :options="[
              { label: 'Квадрат (Quad)', value: 'quad' },
              { label: 'Круг (Circle)', value: 'circle' },
            ]"
            @update:model-value="(v: string) => (activeSide!.anchorBox.type = v as AnchorBoxType)"
          />
          <div class="row-between">
            <span class="control-label">Lock W=H</span>
            <UiToggle v-model="activeSide.anchorBox.lock" theme="tabletop" />
          </div>
        </div>

        <div class="control-group">
          <span class="control-label">Ширина W: {{ activeSide.anchorBox.w }}</span>
          <UiSlider v-model="activeSide.anchorBox.w" theme="tabletop" :min="20" :max="200" :step="2" />
        </div>

        <div v-if="!activeSide.anchorBox.lock" class="control-group">
          <span class="control-label">Высота H: {{ activeSide.anchorBox.h }}</span>
          <UiSlider v-model="activeSide.anchorBox.h" theme="tabletop" :min="20" :max="200" :step="2" />
        </div>

        <div class="control-group">
          <span class="control-label">Поворот рамки: {{ activeSide.anchorBox.rot }}°</span>
          <UiSlider v-model="activeSide.anchorBox.rot" theme="tabletop" :min="0" :max="360" :step="5" />
        </div>
      </div>

      <!-- Штампы -->
      <div class="section">
        <div class="row-between">
          <span class="section-title">Штампы ({{ activeSide.stamps.length }})</span>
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
            <span class="control-label">Позиция (Слот)</span>
            <UiSelect v-model="selectedStamp.slot" theme="tabletop" :options="slotOptions" />
          </div>

          <div class="control-group">
            <span class="control-label">Иконка штампа</span>
            <UiSelect v-model="selectedStamp.shapeId" theme="tabletop" :options="shapeOptions" />
          </div>

          <div class="grid-2">
            <label class="control-group">
              <span class="control-label">Текст / цифра</span>
              <input v-model="selectedStamp.text" type="text" class="text-input" placeholder="A, 10, +2">
            </label>
            <label class="control-group">
              <span class="control-label">Шрифт (px)</span>
              <input v-model.number="selectedStamp.fontSize" type="number" min="10" max="96" class="num-input">
            </label>
          </div>

          <div class="grid-2">
            <div class="row-between">
              <span class="control-label">Цвет иконки</span>
              <input v-model="selectedStamp.primaryColor" type="color" class="color-picker">
            </div>
            <div class="row-between">
              <span class="control-label">Цвет текста</span>
              <input v-model="selectedStamp.textColor" type="color" class="color-picker">
            </div>
          </div>

          <div class="control-group">
            <span class="control-label">Масштаб: {{ selectedStamp.scale }}</span>
            <UiSlider v-model="selectedStamp.scale" theme="tabletop" :min="0.1" :max="1.5" :step="0.05" />
          </div>

          <div class="control-group">
            <span class="control-label">Поворот: {{ selectedStamp.rotation }}°</span>
            <UiSlider v-model="selectedStamp.rotation" theme="tabletop" :min="0" :max="360" :step="5" />
          </div>
        </div>
      </div>

      <!-- Карточный текст (только для лицевой стороны фишки) -->
      <div v-if="mode === 'chip' && activeSide.cardLayout" class="section">
        <div class="row-between">
          <span class="section-title">Карточный текст (ККИ)</span>
          <UiToggle v-model="activeSide.cardLayout.enabled" theme="tabletop" />
        </div>

        <template v-if="activeSide.cardLayout.enabled">
          <input v-model="activeSide.cardLayout.header" type="text" class="text-input" placeholder="Заголовок карты">
          <input v-model="activeSide.cardLayout.tags" type="text" class="text-input" placeholder="[Тип / Теги]">
          <textarea v-model="activeSide.cardLayout.body" rows="3" class="text-input" placeholder="Описание эффекта" />
          <input v-model="activeSide.cardLayout.footer" type="text" class="text-input" placeholder="Низ (ATK / DEF)">
          <div class="grid-2">
            <div class="row-between">
              <span class="control-label">Цвет текста</span>
              <input v-model="activeSide.cardLayout.textColor" type="color" class="color-picker">
            </div>
            <div class="row-between">
              <span class="control-label">Фон текста</span>
              <input v-model="activeSide.cardLayout.boxBgColor" type="color" class="color-picker">
            </div>
          </div>
          <div class="control-group">
            <span class="control-label">Прозрачность фона: {{ activeSide.cardLayout.boxOpacity }}%</span>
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
