<script setup lang="ts" vapor>
import { onUnmounted, ref, watch } from 'vue'
import { dbService } from '@/services/indexDb'
import { getDefaultAvatarUrl, isDefaultAvatar } from '@/utils/defaultUser'

const props = defineProps<{
  fileKey?: string | null
  storeType?: 'media' | 'assets'
  alt?: string
}>()

const src = ref<string | null>(null)
let isObjectUrl = false

function cleanup() {
  if (src.value && isObjectUrl) {
    URL.revokeObjectURL(src.value)
  }
  src.value = null
  isObjectUrl = false
}

watch(
  () => props.fileKey,
  async (newKey) => {
    cleanup()
    if (!newKey)
      return

    if (isDefaultAvatar(newKey)) {
      src.value = getDefaultAvatarUrl(newKey)
      isObjectUrl = false
      return
    }

    const blob
      = props.storeType === 'assets'
        ? await dbService.getAssetBlob(newKey)
        : await dbService.getMediaBlob(newKey)

    if (blob) {
      src.value = URL.createObjectURL(blob)
      isObjectUrl = true
    }
  },
  { immediate: true },
)

onUnmounted(cleanup)
</script>

<template>
  <div class="idb-image-wrapper">
    <img v-if="src" :src="src" :alt="alt ?? ''" class="idb-image" loading="lazy">
  </div>
</template>

<style scoped>
.idb-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
