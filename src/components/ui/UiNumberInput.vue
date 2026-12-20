<script setup vapor lang="ts">
import { ref, watch } from 'vue'
import { t } from '@/i18n'

const props = withDefaults(
  defineProps<{
    min?: number
    max?: number
    step?: number
    theme?: 'app' | 'tabletop'
    ariaLabel?: string
  }>(),
  {
    step: 1,
    theme: 'app',
  },
)

const model = defineModel<number>({ required: true })
const text = ref(String(model.value))

watch(model, (value) => {
  if (Number(text.value) !== value)
    text.value = String(value)
})

function clamp(value: number): number {
  let next = value
  if (props.min !== undefined)
    next = Math.max(props.min, next)
  if (props.max !== undefined)
    next = Math.min(props.max, next)
  return Number.isInteger(props.step)
    ? Math.round(next)
    : next
}

function apply(value: number): void {
  model.value = clamp(value)
  text.value = String(model.value)
}

function onInput(event: Event): void {
  text.value = (event.target as HTMLInputElement).value
  if (text.value.trim() === '')
    return
  const value = Number(text.value.replace(',', '.'))
  if (Number.isFinite(value))
    model.value = clamp(value)
}

function onBlur(): void {
  apply(Number(text.value.replace(',', '.')))
}

function stepBy(direction: -1 | 1): void {
  apply((Number.isFinite(model.value)
    ? model.value
    : 0) + direction * props.step)
}
</script>

<template>
  <div class="ui-number" :class="{ 'ui-number--tabletop': theme === 'tabletop' }">
    <button
      type="button"
      class="ui-number__step"
      :aria-label="t('ui.decrease_value')"
      @click="stepBy(-1)"
    >
      −
    </button>
    <input
      type="number"
      class="ui-number__input"
      :min="min"
      :max="max"
      :step="step"
      :value="text"
      :aria-label="ariaLabel"
      inputmode="decimal"
      @input="onInput"
      @blur="onBlur"
      @keydown.enter.prevent="onBlur"
    >
    <button
      type="button"
      class="ui-number__step"
      :aria-label="t('ui.increase_value')"
      @click="stepBy(1)"
    >
      +
    </button>
  </div>
</template>

<style scoped>
.ui-number {
  display: flex;
  align-items: stretch;
  gap: 4px;
  width: 100%;
}

.ui-number__step {
  display: flex;
  flex: 0 0 30px;
  align-items: center;
  justify-content: center;
  padding: 0;
  color: var(--text-secondary);
  font: inherit;
  font-size: var(--text-md);
  line-height: 1;
  background-color: var(--bg-surface);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.ui-number__step:hover {
  color: var(--text-primary);
  background-color: var(--bg-surface-hover);
  border-color: var(--border-focus);
}

.ui-number__input {
  flex: 1;
  min-width: 0;
  padding: 8px 6px;
  color: var(--text-primary);
  font: inherit;
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
  text-align: center;
  background-color: var(--bg-input);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  outline: none;
  appearance: textfield;
  -moz-appearance: textfield;
}

.ui-number__input::-webkit-outer-spin-button,
.ui-number__input::-webkit-inner-spin-button {
  margin: 0;
  -webkit-appearance: none;
}

.ui-number__input:focus {
  border-color: var(--border-focus);
}

.ui-number--tabletop .ui-number__step {
  color: var(--tt-text-secondary);
  background-color: var(--tt-surface);
  border-color: var(--tt-border);
}

.ui-number--tabletop .ui-number__step:hover {
  color: var(--tt-text);
  background-color: var(--tt-surface-hover);
  border-color: var(--tt-accent);
}

.ui-number--tabletop .ui-number__input {
  color: var(--tt-text);
  background-color: var(--tt-input);
  border-color: var(--tt-border);
}

.ui-number--tabletop .ui-number__input:focus {
  border-color: var(--tt-accent);
}
</style>
