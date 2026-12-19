<script setup vapor lang="ts">
import type { ParsedVideoInfo } from '@/services/videoProviders'
import { ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import { t } from '@/i18n'
import { preloadYouTubeApi } from '@/services/videoplayers/youtubeAdapter'
import { parseVideoUrl } from '@/services/videoProviders'

const emit = defineEmits<{
  start: [info: ParsedVideoInfo]
}>()

const isOpen = defineModel<boolean>({ required: true })

const isParsing = ref(false)
const errorMsg = ref('')
const parsedVideo = ref<ParsedVideoInfo | null>(null)

async function processUrl(text: string) {
  errorMsg.value = ''
  parsedVideo.value = null
  isParsing.value = true

  try {
    const info = await parseVideoUrl(text)
    if (!info) {
      errorMsg.value = t('call.the_link_is_not_recognized_currently_only_youtube_is_supported')
      return
    }
    parsedVideo.value = info
  }
  finally {
    isParsing.value = false
  }
}

function handlePaste(e: ClipboardEvent) {
  const text = e.clipboardData?.getData('text/plain')
  if (text) {
    processUrl(text)
  }
}

watch(isOpen, (open) => {
  preloadYouTubeApi().catch(() => {})
  if (open) {
    parsedVideo.value = null
    errorMsg.value = ''
    window.addEventListener('paste', handlePaste)
  }
  else {
    window.removeEventListener('paste', handlePaste)
  }
})

function confirmPlay() {
  if (!parsedVideo.value)
    return
  emit('start', parsedVideo.value)
  isOpen.value = false
}
</script>

<template>
  <UiDialog v-model="isOpen" :title="t('call.co_browsing')">
    <div class="add-video">
      <div v-if="!parsedVideo" class="add-video__dropzone">
        <AppIcon name="clipboardPaste" :size="28" />
        <p v-if="isParsing">
          {{ t('call.loading_information_about_the_video') }}
        </p>
        <p v-else>
          {{ t('call.click') }} <strong>Ctrl + V</strong> {{ t('call.or_cmd_v_to_paste_a_link_from_the_clipboard') }}
        </p>
        <span class="add-video__hint">{{ t('call.supported_youtube') }}</span>
      </div>

      <div v-if="errorMsg" class="add-video__error">
        {{ errorMsg }}
      </div>

      <div v-if="parsedVideo" class="add-video__preview">
        <div class="add-video__meta">
          <span class="add-video__badge">{{ parsedVideo.platform.toUpperCase() }}</span>
          <h4 class="add-video__title">
            {{ parsedVideo.title }}
          </h4>
        </div>

        <UiButton variant="primary" block @click="confirmPlay">
          <AppIcon name="play" :size="16" />
          {{ t('call.launch_for_everyone') }}
        </UiButton>
      </div>
    </div>
  </UiDialog>
</template>

<style scoped>
.add-video {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.add-video__dropzone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: var(--space-sm);
  padding: var(--space-xl) var(--space-md);
  border: 2px dashed var(--border-color);
  border-radius: var(--radius-lg);
  background-color: var(--bg-page);
  color: var(--text-secondary);
  font-size: var(--text-sm);
}

.add-video__hint {
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.add-video__error {
  font-size: var(--text-xs);
  color: var(--status-danger);
}

.add-video__preview {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-md);
  border-radius: var(--radius-md);
  background-color: var(--bg-page);
  border: 1px solid var(--border-color);
}

.add-video__badge {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  background-color: var(--primary-subtle);
  color: var(--primary);
}

.add-video__title {
  margin-top: 6px;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-primary);
}
</style>
