<script setup vapor lang="ts">
defineProps<{
  label?: string
  description?: string
  theme?: 'app' | 'tabletop'
  modelValue?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()
</script>

<template>
  <label class="ui-toggle" :class="{ 'ui-toggle--tabletop': theme === 'tabletop' }">
    <div v-if="label || description" class="ui-toggle__text">
      <span v-if="label" class="ui-toggle__label">{{ label }}</span>
      <span v-if="description" class="ui-toggle__desc">{{ description }}</span>
    </div>
    <input
      :checked="Boolean(modelValue)"
      type="checkbox"
      class="ui-toggle__native"
      @change="emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
    >
    <span class="ui-toggle__track">
      <span class="ui-toggle__thumb" />
    </span>
  </label>
</template>

<style scoped>
.ui-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  cursor: pointer;
  user-select: none;
}

.ui-toggle__text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ui-toggle__label {
  font-size: var(--text-sm);
  color: var(--text-primary);
}

.ui-toggle__desc {
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.ui-toggle__native {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

.ui-toggle__track {
  position: relative;
  width: 42px;
  height: 24px;
  background: var(--border-color);
  border-radius: var(--radius-full);
  flex-shrink: 0;
  transition: background-color var(--transition-fast);
}

.ui-toggle__thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: var(--radius-full);
  background: #ffffff;
  box-shadow: var(--shadow-sm);
  transition: transform var(--transition-fast);
}

.ui-toggle__native:checked + .ui-toggle__track {
  background: var(--status-success);
}

.ui-toggle__native:checked + .ui-toggle__track .ui-toggle__thumb {
  transform: translateX(18px);
}

.ui-toggle--tabletop .ui-toggle__label {
  color: var(--tt-text);
}

.ui-toggle--tabletop .ui-toggle__desc {
  color: var(--tt-text-secondary);
}

.ui-toggle--tabletop .ui-toggle__track {
  background: var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.ui-toggle--tabletop .ui-toggle__thumb {
  background: var(--tt-input);
  box-shadow: var(--tt-shadow-sm);
  border-radius: var(--tt-radius-sm);
}

.ui-toggle--tabletop .ui-toggle__native:checked + .ui-toggle__track {
  background: var(--tt-accent);
}

.ui-toggle--tabletop .ui-toggle__native:checked + .ui-toggle__track .ui-toggle__thumb {
  background: var(--tt-on-accent);
}
</style>
