<script setup vapor lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    title?: string
    mode?: 'modal' | 'popup'
    theme?: 'app' | 'tabletop'
    x?: number
    y?: number
    /** Необязательная ширина модалки (CSS width). */
    width?: string
  }>(),
  {
    mode: 'modal',
    theme: 'app',
  },
)

const isOpen = defineModel<boolean>({ required: true })

const dialogStyle = computed<Record<string, string> | undefined>(() => {
  const style: Record<string, string> = {}
  if (props.mode === 'popup' && props.x !== undefined && props.y !== undefined) {
    style.left = `${props.x}px`
    style.top = `${props.y}px`
  }
  if (props.width)
    style.width = props.width
  return Object.keys(style).length > 0
    ? style
    : undefined
})

const dialogRef = ref<HTMLDialogElement | null>(null)

function handleOutsidePointerDown(e: PointerEvent) {
  if (!isOpen.value || props.mode !== 'popup')
    return
  const el = dialogRef.value
  if (el && !el.contains(e.target as Node)) {
    close()
  }
}

watch(
  isOpen,
  (open) => {
    const el = dialogRef.value
    if (!el)
      return

    if (open) {
      if (!el.open) {
        props.mode === 'modal'
          ? el.showModal()
          : el.show()
      }
      if (props.mode === 'popup') {
        // Вешаем слушатель на следующий кадр, чтобы текущий клик не закрыл попап сразу
        requestAnimationFrame(() => {
          document.addEventListener('pointerdown', handleOutsidePointerDown)
        })
      }
    }
    else {
      document.removeEventListener('pointerdown', handleOutsidePointerDown)
      if (el.open) {
        el.close()
      }
    }
  },
  { flush: 'post' },
)

onUnmounted(() => {
  document.removeEventListener('pointerdown', handleOutsidePointerDown)
})

function close() {
  isOpen.value = false
}

// Закрытие при клике по темному фону вокруг модалки
function onBackdropClick(e: MouseEvent) {
  if (props.mode === 'modal' && e.target === dialogRef.value) {
    close()
  }
}
</script>

<template>
  <dialog
    ref="dialogRef"
    class="ui-dialog"
    :class="[`ui-dialog--${mode}`, { 'ui-dialog--tabletop': props.theme === 'tabletop' }]"
    :style="dialogStyle"
    @close="close"
    @click="onBackdropClick"
  >
    <div class="ui-dialog__inner">
      <header v-if="title" class="ui-dialog__header">
        <h3 class="ui-dialog__title">
          {{ title }}
        </h3>
        <button type="button" class="ui-dialog__close" @click="close">
          ✕
        </button>
      </header>
      <div class="ui-dialog__body">
        <slot />
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.ui-dialog {
  padding: 0;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  background-color: var(--bg-surface);
  color: var(--text-primary);
  box-shadow: var(--shadow-md);
}

.ui-dialog--modal {
  width: min(460px, 92vw);
  margin: auto;
}

.ui-dialog--modal::backdrop {
  background: rgba(15, 23, 36, 0.6);
  backdrop-filter: blur(4px);
}

.ui-dialog--popup {
  position: fixed;
  margin: 0;
  min-width: 220px;
  z-index: 1000;
}

.ui-dialog__inner {
  padding: var(--space-md) var(--space-lg);
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.ui-dialog__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ui-dialog__title {
  margin: 0;
  font-size: var(--text-md);
  font-weight: 600;
  color: var(--text-primary);
}

.ui-dialog__close {
  background: transparent;
  border: none;
  color: var(--text-muted);
  font-size: var(--text-md);
  cursor: pointer;
  padding: var(--space-xs) var(--space-sm);
  border-radius: var(--radius-sm);
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.ui-dialog__close:hover {
  background-color: var(--bg-surface-hover);
  color: var(--text-primary);
}

.ui-dialog__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.ui-dialog--tabletop {
  border-color: var(--tt-border);
  border-radius: var(--tt-radius-lg);
  background-color: var(--tt-surface);
  color: var(--tt-text);
  box-shadow: var(--tt-shadow-md);
}

.ui-dialog--tabletop.ui-dialog--modal::backdrop {
  background: var(--tt-overlay);
}

.ui-dialog--tabletop .ui-dialog__title {
  color: var(--tt-text);
}

.ui-dialog--tabletop .ui-dialog__close {
  color: var(--tt-text-muted);
}

.ui-dialog--tabletop .ui-dialog__close:hover {
  background-color: var(--tt-surface-hover);
  color: var(--tt-text);
}
</style>
