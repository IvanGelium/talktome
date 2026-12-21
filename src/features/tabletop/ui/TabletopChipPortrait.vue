<script setup vapor lang="ts">
import type { PlacedChip } from '@/features/tabletop/types/session'
import { computed } from 'vue'
import { buildChipSideSvg } from '@/features/tabletop/engine/chipBaker'

const props = withDefaults(defineProps<{
  chip: PlacedChip
  size?: number
}>(), { size: 40 })

const svg = computed(() => {
  const side = props.chip.isFlipped && props.chip.backConfig
    ? props.chip.backConfig
    : props.chip.config.front
  return buildChipSideSvg(side, props.chip.config.aspectW, props.chip.config.aspectH, false)
})
</script>

<template>
  <div
    class="tabletop-chip-portrait"
    :style="{ width: `${size}px`, height: `${size}px` }"
    aria-hidden="true"
    v-html="svg"
  />
</template>

<style scoped>
.tabletop-chip-portrait {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.tabletop-chip-portrait :deep(svg) {
  display: block;
  max-width: 100%;
  max-height: 100%;
}
</style>
