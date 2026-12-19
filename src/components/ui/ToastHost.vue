<script setup vapor lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import { useToast } from '@/composables/useToast'
import { t } from '@/i18n'

const { toasts, dismiss } = useToast()
</script>

<template>
  <div class="toast-host" aria-live="polite">
    <div
      v-for="toast in toasts"
      :key="toast.id"
      class="toast"
      :class="`toast--${toast.kind}`"
      role="status"
    >
      <AppIcon :name="toast.kind === 'success' ? 'check' : 'circle-question-mark'" :size="16" />
      <span class="toast__text">{{ toast.message }}</span>
      <button class="toast__close" type="button" :aria-label="t('ui.close_notification')" @click="dismiss(toast.id)">
        <AppIcon name="x" :size="14" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.toast-host {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 3000;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: min(380px, calc(100vw - 40px));
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 12px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  color: var(--text-primary);
  box-shadow: var(--shadow-md);
  font-size: var(--text-sm);
  pointer-events: auto;
}

.toast--success {
  border-color: var(--status-success);
}

.toast--error {
  border-color: var(--status-danger);
  color: var(--status-danger);
}

.toast__text {
  flex: 1;
  line-height: var(--leading-tight);
}

.toast__close {
  display: inline-flex;
  padding: 2px;
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  opacity: 0.7;
}

.toast__close:hover {
  opacity: 1;
}
</style>
