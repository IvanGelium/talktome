<script setup lang="ts" vapor>
import { onUnmounted, ref, watch } from 'vue'
import { assetVersions, mediaDbService } from '@/services/db/mediaDb'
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
  [
    () => props.fileKey,
    () => (props.fileKey
      ? assetVersions[props.fileKey] ?? 0
      : 0),
  ],
  async ([newKey]) => {
    cleanup()
    if (!newKey)
      return

    if (isDefaultAvatar(newKey)) {
      src.value = getDefaultAvatarUrl(newKey)
      isObjectUrl = false
      return
    }

    // Если storeType не указан (как в Header.vue), по умолчанию ищем в 'assets'
    const primaryStore = props.storeType ?? 'assets'
    let blob = primaryStore === 'assets'
      ? await mediaDbService.getAssetBlob(newKey)
      : await mediaDbService.getMediaBlob(newKey)

    if (!blob) {
      blob = primaryStore === 'assets'
        ? await mediaDbService.getMediaBlob(newKey)
        : await mediaDbService.getAssetBlob(newKey)
    }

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
.idb-image-wrapper {
  width: 100%;
  height: 100%;
  display: block;
}

.idb-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
