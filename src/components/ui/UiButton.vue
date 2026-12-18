<script setup vapor lang="ts">
withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
    theme?: 'app' | 'tabletop'
    size?: 'sm' | 'md'
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    block?: boolean
  }>(),
  {
    variant: 'secondary',
    theme: 'app',
    size: 'md',
    type: 'button',
    disabled: false,
    block: false,
  },
)
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    class="ui-button"
    :class="[
      `ui-button--${variant}`,
      `ui-button--${size}`,
      { 'ui-button--tabletop': theme === 'tabletop' },
      { 'ui-button--block': block },
    ]"
  >
    <slot />
  </button>
</template>

<style scoped>
.ui-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-sm);
  font-family: var(--font-sans);
  font-weight: 500;
  line-height: var(--leading-tight);
  border-radius: var(--radius-md);
  border: 1px solid transparent;
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast),
    transform var(--transition-fast);
}

.ui-button:active:not(:disabled) {
  transform: scale(0.98);
}

.ui-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Размеры */
.ui-button--sm {
  padding: 6px 12px;
  font-size: var(--text-xs);
  border-radius: var(--radius-sm);
}

.ui-button--md {
  padding: 9px 16px;
  font-size: var(--text-sm);
}

.ui-button--block {
  width: 100%;
}

/* Варианты */
.ui-button--primary {
  background-color: var(--primary);
  color: var(--text-inverse);
  box-shadow: var(--shadow-sm);
}

.ui-button--primary:hover:not(:disabled) {
  background-color: var(--primary-hover);
}

.ui-button--secondary {
  background-color: var(--bg-surface);
  color: var(--text-primary);
  border-color: var(--border-color);
  box-shadow: var(--shadow-sm);
}

.ui-button--secondary:hover:not(:disabled) {
  background-color: var(--bg-surface-hover);
}

.ui-button--ghost {
  background-color: transparent;
  color: var(--text-secondary);
}

.ui-button--ghost:hover:not(:disabled) {
  background-color: var(--bg-surface-hover);
  color: var(--text-primary);
}

.ui-button--danger {
  background-color: var(--status-danger);
  color: #ffffff;
}

.ui-button--danger:hover:not(:disabled) {
  filter: brightness(1.1);
}

/* Настольная тема */
.ui-button--tabletop {
  font-weight: 600;
  letter-spacing: 0.01em;
  border-radius: var(--tt-radius-md);
}

.ui-button--tabletop.ui-button--sm {
  border-radius: var(--tt-radius-sm);
}

.ui-button--tabletop.ui-button--primary {
  background-color: var(--tt-accent);
  color: var(--tt-on-accent);
  box-shadow: var(--tt-shadow-sm);
}

.ui-button--tabletop.ui-button--primary:hover:not(:disabled) {
  background-color: color-mix(in srgb, var(--tt-accent) 86%, white);
}

.ui-button--tabletop.ui-button--secondary {
  background-color: var(--tt-surface);
  color: var(--tt-text);
  border-color: var(--tt-border);
  box-shadow: var(--tt-shadow-sm);
}

.ui-button--tabletop.ui-button--secondary:hover:not(:disabled) {
  background-color: var(--tt-surface-hover);
}

.ui-button--tabletop.ui-button--ghost {
  color: var(--tt-text-secondary);
}

.ui-button--tabletop.ui-button--ghost:hover:not(:disabled) {
  background-color: var(--tt-surface-hover);
  color: var(--tt-text);
}

.ui-button--tabletop.ui-button--danger {
  background-color: var(--tt-danger);
  color: var(--tt-on-danger);
}
</style>
