<script setup vapor lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { t } from '@/i18n'

type AppWindow = Awaited<ReturnType<typeof import('@tauri-apps/api/window')['getCurrentWindow']>>

const isMaximized = ref(false)
let appWindow: AppWindow | null = null
let unlistenResize: (() => void) | null = null

async function getWindow(): Promise<AppWindow> {
  if (!appWindow) {
    const { getCurrentWindow } = await import('@tauri-apps/api/window')
    appWindow = getCurrentWindow()
  }
  return appWindow
}

async function minimizeWindow() {
  await (await getWindow()).minimize()
}

async function toggleMaximizeWindow() {
  const window = await getWindow()
  await window.toggleMaximize()
  isMaximized.value = await window.isMaximized()
}

async function closeWindow() {
  await (await getWindow()).close()
}

onMounted(async () => {
  if (!('__TAURI_INTERNALS__' in window))
    return

  const desktopWindow = await getWindow()
  isMaximized.value = await desktopWindow.isMaximized()
  unlistenResize = await desktopWindow.onResized(async () => {
    isMaximized.value = await desktopWindow.isMaximized()
  })
})

onUnmounted(() => {
  unlistenResize?.()
})
</script>

<template>
  <div class="window-controls">
    <button
      type="button"
      class="window-control"
      :aria-label="t('layout.collapse')"
      :title="t('layout.collapse')"
      @click="minimizeWindow"
    >
      <AppIcon name="window-minimize" :size="16" />
    </button>
    <button
      type="button"
      class="window-control"
      :aria-label="isMaximized ? t('layout.restore_window') : t('layout.expand')"
      :title="isMaximized ? t('layout.restore_window') : t('layout.expand')"
      @click="toggleMaximizeWindow"
    >
      <AppIcon :name="isMaximized ? 'window-restore' : 'window-maximize'" :size="15" />
    </button>
    <button
      type="button"
      class="window-control window-control--close"
      :aria-label="t('layout.hide_to_tray')"
      :title="t('layout.hide_to_tray')"
      @click="closeWindow"
    >
      <AppIcon name="x" :size="16" />
    </button>
  </div>
</template>

<style scoped>
.window-controls {
  display: flex;
  align-self: stretch;
  align-items: stretch;
  margin-left: 8px;
}

.window-control {
  display: inline-flex;
  width: 46px;
  min-width: 46px;
  align-items: center;
  justify-content: center;
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  cursor: default;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.window-control:hover {
  background-color: var(--bg-surface-hover);
  color: var(--text-primary);
}

.window-control--close:hover {
  background-color: var(--status-danger);
  color: #fff;
}

.window-control:focus-visible {
  outline: 2px solid var(--border-focus);
  outline-offset: -2px;
}
</style>
