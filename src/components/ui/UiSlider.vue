<script setup vapor lang="ts">
withDefaults(
  defineProps<{
    label?: string
    min?: number
    max?: number
    step?: number
    unit?: string
    theme?: 'app' | 'tabletop'
  }>(),
  {
    min: 0,
    max: 200,
    step: 1,
    unit: '%',
    theme: 'app',
  },
)

const model = defineModel<number>({ required: true })
</script>

<template>
  <label class="ui-slider" :class="{ 'ui-slider--tabletop': theme === 'tabletop' }">
    <div v-if="label" class="ui-slider__header">
      <span class="ui-slider__label">{{ label }}</span>
      <span class="ui-slider__value">{{ model }}{{ unit }}</span>
    </div>
    <input
      v-model.number="model"
      type="range"
      :min="min"
      :max="max"
      :step="step"
      class="ui-slider__input"
    >
  </label>
</template>

<style scoped>
.ui-slider {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  width: 100%;
  cursor: pointer;
}

.ui-slider__header {
  display: flex;
  justify-content: space-between;
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.ui-slider__value {
  font-variant-numeric: tabular-nums;
  color: var(--text-primary);
  font-weight: 500;
}

.ui-slider__input {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 6px;
  background: var(--border-color);
  border-radius: var(--radius-full);
  outline: none;
}

.ui-slider__input::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  border-radius: var(--radius-full);
  background: var(--primary);
  cursor: pointer;
  transition:
    transform var(--transition-fast),
    background-color var(--transition-fast);
}

.ui-slider__input::-webkit-slider-thumb:hover {
  background: var(--primary-hover);
  transform: scale(1.15);
}

.ui-slider--tabletop .ui-slider__header {
  color: var(--tt-text-secondary);
}

.ui-slider--tabletop .ui-slider__value {
  color: var(--tt-text);
}

.ui-slider--tabletop .ui-slider__input {
  background: var(--tt-border);
}

.ui-slider--tabletop .ui-slider__input::-webkit-slider-thumb {
  background: var(--tt-accent);
}

.ui-slider--tabletop .ui-slider__input::-webkit-slider-thumb:hover {
  background: color-mix(in srgb, var(--tt-accent) 86%, white);
}
</style>
