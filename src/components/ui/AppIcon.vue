<script setup lang="ts" vapor>
import { computed } from 'vue'

const props = defineProps({
  name: { type: String, required: true },
  size: {
    type: [Number, String],
    default: 20,
  },
})

const icons = import.meta.glob('../../assets/icons/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const svgContent = computed(() => {
  return icons[`../../assets/icons/${props.name}.svg`] || ''
})
</script>

<template>
  <span
    class="app-icon"
    :style="{ width: `${size}px`, height: `${size}px` }"
    v-html="svgContent"
  />
</template>

<style scoped>
.app-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.app-icon :deep(svg) {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
