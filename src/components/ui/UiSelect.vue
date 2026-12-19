<script setup vapor lang="ts" generic="T extends string | number | undefined">
import { t } from '@/i18n'

export interface SelectOption<V extends string | number = string | number> {
  value: V
  label: string
}

defineProps<{
  label?: string
  placeholder?: string
  theme?: 'app' | 'tabletop'
  options: readonly SelectOption[]
}>()

const model = defineModel<T>({ required: true })
</script>

<template>
  <label class="ui-select" :class="{ 'ui-select--tabletop': theme === 'tabletop' }">
    <span v-if="label" class="ui-select__label">{{ label }}</span>
    <div class="ui-select__wrapper">
      <select
        v-model="model"
        class="ui-select__field"
        :class="{ 'ui-select__field--placeholder': model === undefined }"
      >
        <option v-if="placeholder !== undefined || model === undefined" :value="undefined" disabled>
          {{ placeholder ?? t('ui.select_value') }}
        </option>
        <option v-for="opt in options" :key="opt.value" :value="opt.value">
          {{ opt.label }}
        </option>
      </select>
    </div>
  </label>
</template>

<style scoped>
.ui-select {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}

.ui-select__label {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.ui-select__wrapper {
  position: relative;
}

.ui-select__field {
  width: 100%;
  padding: 9px 32px 9px 12px;
  background-color: var(--bg-input);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  outline: none;
  cursor: pointer;
  appearance: none;
  transition: border-color var(--transition-fast);
}

.ui-select__field--placeholder {
  color: var(--text-muted);
}

.ui-select__field:focus {
  border-color: var(--border-focus);
}

.ui-select__field option {
  background-color: var(--bg-surface);
  color: var(--text-primary);
}

.ui-select__wrapper::after {
  content: '▾';
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
  font-size: var(--text-xs);
}

.ui-select--tabletop .ui-select__label {
  color: var(--tt-text-secondary);
}

.ui-select--tabletop .ui-select__field {
  background-color: var(--tt-input);
  border-color: var(--tt-border);
  border-radius: var(--tt-radius-sm);
  color: var(--tt-text);
}

.ui-select--tabletop .ui-select__field:focus {
  border-color: var(--tt-accent);
}

.ui-select--tabletop .ui-select__field--placeholder {
  color: var(--tt-text-muted);
}

.ui-select--tabletop .ui-select__field option {
  background-color: var(--tt-surface);
  color: var(--tt-text);
}

.ui-select--tabletop .ui-select__wrapper::after {
  color: var(--tt-text-secondary);
}
</style>
