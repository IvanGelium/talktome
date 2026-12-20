<script setup vapor lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import { useToast } from '@/composables/useToast'
import { TtApp } from '@/features/tabletop/engine/app'
import { FRAME_TEXT_MAX_LENGTH } from '@/features/tabletop/model/frame'
import { t } from '@/i18n'

const toast = useToast()
const textarea = ref<HTMLTextAreaElement | null>(null)
const text = ref('')
const busy = ref(false)

const edit = computed(() => TtApp.state.editingFrameContent)
const frame = computed(() => {
  const current = edit.value
  if (!current)
    return null
  return TtApp.state.session?.frames.find(item => item.instanceId === current.frameId) ?? null
})
const side = computed(() => edit.value
  ? frame.value?.[edit.value.side] ?? null
  : null)
const open = computed({
  get: () => Boolean(edit.value && frame.value),
  set: (value: boolean) => {
    if (!value)
      TtApp.state.editingFrameContent = null
  },
})
const sideLabel = computed(() => edit.value?.side === 'back'
  ? t('tabletop.frame_back')
  : t('tabletop.frame_front'))

watch(edit, async (current) => {
  text.value = current && frame.value
    ? frame.value[current.side].text
    : ''
  if (!current)
    return
  await nextTick()
  textarea.value?.focus()
}, { immediate: true })

function onTextInput(event: Event) {
  text.value = (event.target as HTMLTextAreaElement).value.slice(0, FRAME_TEXT_MAX_LENGTH)
}

async function save() {
  const current = edit.value
  if (!current || busy.value)
    return
  busy.value = true
  try {
    const applied = await TtApp.saveFrameContent(current.frameId, current.side, text.value)
    if (!applied) {
      toast.show(t('tabletop.failed_to_save_frame'), 'error')
      return
    }
    TtApp.state.editingFrameContent = null
    toast.show(t('tabletop.frame_saved'), 'success')
  }
  catch (error) {
    toast.show(error instanceof Error
      ? error.message
      : t('tabletop.failed_to_save_frame'), 'error')
  }
  finally {
    busy.value = false
  }
}

async function clearSide() {
  const current = edit.value
  if (!current || busy.value)
    return
  busy.value = true
  try {
    const applied = await TtApp.saveFrameContent(current.frameId, current.side, '')
    if (!applied) {
      toast.show(t('tabletop.failed_to_save_frame'), 'error')
      return
    }
    TtApp.state.editingFrameContent = null
    toast.show(t('tabletop.frame_side_cleared'), 'success')
  }
  catch (error) {
    toast.show(error instanceof Error
      ? error.message
      : t('tabletop.failed_to_save_frame'), 'error')
  }
  finally {
    busy.value = false
  }
}
</script>

<template>
  <UiDialog
    v-model="open"
    theme="tabletop"
    :title="`${t('tabletop.frame_text_editor')} · ${sideLabel}`"
    style="width: min(520px, 94vw)"
  >
    <div v-if="frame && side" class="frame-content">
      <textarea
        ref="textarea"
        class="frame-content__textarea"
        :value="text"
        :maxlength="FRAME_TEXT_MAX_LENGTH"
        :placeholder="t('tabletop.frame_text_placeholder')"
        :aria-label="t('tabletop.frame_text_editor')"
        @input="onTextInput"
      />
      <div class="frame-content__meta">
        <span>{{ t('tabletop.frame_text_quick_hint') }}</span>
        <span class="frame-content__counter">{{ text.length }} / {{ FRAME_TEXT_MAX_LENGTH }}</span>
      </div>
      <div class="frame-content__footer">
        <UiButton
          theme="tabletop"
          variant="danger"
          :disabled="busy"
          @click="clearSide"
        >
          {{ t('tabletop.frame_clear_side') }}
        </UiButton>
        <span class="frame-content__spacer" />
        <UiButton theme="tabletop" :disabled="busy" @click="open = false">
          {{ t('common.cancel') }}
        </UiButton>
        <UiButton theme="tabletop" variant="primary" :disabled="busy" @click="save">
          {{ t('tabletop.save') }}
        </UiButton>
      </div>
    </div>
  </UiDialog>
</template>

<style scoped>
.frame-content {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.frame-content__textarea {
  width: 100%;
  min-height: 180px;
  max-height: 50vh;
  padding: var(--space-sm);
  resize: vertical;
  color: var(--tt-text);
  font: inherit;
  font-size: var(--text-sm);
  line-height: 1.45;
  background-color: var(--tt-input);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  outline: none;
}

.frame-content__textarea::placeholder {
  color: var(--tt-text-muted);
}

.frame-content__textarea:focus {
  border-color: var(--tt-accent);
}

.frame-content__meta {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-sm);
  color: var(--tt-text-secondary);
  font-size: var(--text-xs);
  line-height: 1.35;
}

.frame-content__counter {
  flex: 0 0 auto;
  color: var(--tt-text-muted);
  font-family: var(--font-mono);
}

.frame-content__footer {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  padding-top: var(--space-sm);
  border-top: 1px solid var(--tt-border);
}

.frame-content__spacer {
  flex: 1;
}
</style>
