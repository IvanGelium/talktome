<script setup vapor lang="ts">
import type { UnlistenFn } from '@tauri-apps/api/event'
import type { ScreenAnnotationPacket } from '@/types/call'
import { listen } from '@tauri-apps/api/event'
import { onMounted, onUnmounted } from 'vue'
import { injectScreenAnnotation } from '@/features/call/screenAnnotations'
import ScreenAnnotationCanvas from './ScreenAnnotationCanvas.vue'

let unlisten: UnlistenFn | null = null

onMounted(async () => {
  unlisten = await listen<ScreenAnnotationPacket>('screen-annotation', (event) => {
    injectScreenAnnotation(event.payload)
  })
})

onUnmounted(() => {
  unlisten?.()
  unlisten = null
})
</script>

<template>
  <ScreenAnnotationCanvas readonly />
</template>

<style>
html,
body,
#app {
  width: 100%;
  height: 100%;
  margin: 0;
  overflow: hidden;
  background: transparent !important;
}

body {
  pointer-events: none;
}
</style>
