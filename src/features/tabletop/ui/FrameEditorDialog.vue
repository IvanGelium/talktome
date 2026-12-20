<script setup vapor lang="ts">
import type { TabletopFrameSide } from '@/features/tabletop/types/session'
import { computed, reactive, ref, watch } from 'vue'
import IdbImage from '@/components/ui/IdbImage.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiNumberInput from '@/components/ui/UiNumberInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiToggle from '@/components/ui/UiToggle.vue'
import { useToast } from '@/composables/useToast'
import { TtApp } from '@/features/tabletop/engine/app'
import { createEmptyFrameSide, FRAME_FONT_FAMILIES, isFrameSize } from '@/features/tabletop/model/frame'
import { t } from '@/i18n'

type SideKey = 'front' | 'back'

const toast = useToast()
const activeSide = ref<SideKey>('front')
const fileInput = ref<HTMLInputElement | null>(null)
const imageBusy = ref(false)
const saving = ref(false)
const draft = reactive({
  front: createEmptyFrameSide(),
  back: createEmptyFrameSide(),
  size: { x: 8, y: 11 },
  color: '#f2ead8',
  playersCanControl: false,
  playersCanEdit: false,
})

const frame = computed(() => TtApp.state.session?.frames.find(
  item => item.instanceId === TtApp.state.editingFrameId,
) ?? null)
const isHost = computed(() => Boolean(TtApp.state.session && TtApp.state.session.hostPeerId === TtApp.state.localPeerId))
const open = computed({
  get: () => Boolean(frame.value),
  set: (value: boolean) => {
    if (!value)
      TtApp.state.editingFrameId = null
  },
})
const side = computed(() => draft[activeSide.value])
const fontOptions = computed(() => FRAME_FONT_FAMILIES.map(font => ({
  label: t(`tabletop.font_${font.id}`),
  value: font.family,
})))
const alignOptions = computed(() => [
  {
    label: t('tabletop.frame_align_left'),
    value: 'left',
  },
  {
    label: t('tabletop.align_center'),
    value: 'center',
  },
  {
    label: t('tabletop.frame_align_right'),
    value: 'right',
  },
])
const contentOptions = computed(() => [
  {
    label: t('tabletop.frame_content_empty'),
    value: 'empty',
  },
  {
    label: t('tabletop.text'),
    value: 'text',
  },
  {
    label: t('tabletop.image'),
    value: 'image',
  },
])

function cloneSide(value: TabletopFrameSide): TabletopFrameSide {
  return JSON.parse(JSON.stringify(value)) as TabletopFrameSide
}

watch(() => TtApp.state.editingFrameId, (id) => {
  if (!id)
    return
  const current = TtApp.state.session?.frames.find(item => item.instanceId === id)
  if (!current)
    return
  draft.front = cloneSide(current.front)
  draft.back = cloneSide(current.back)
  draft.size = { ...current.size }
  draft.color = current.color
  draft.playersCanControl = current.playersCanControl
  draft.playersCanEdit = current.playersCanEdit
  activeSide.value = 'front'
}, { immediate: true })

function setContentType(value: string) {
  side.value.contentType = value === 'text' || value === 'image'
    ? value
    : 'empty'
}

function onFontFamilyChange(value: string) {
  side.value.textStyle.fontFamily = value
}

function onFontSizeInput(value: number) {
  if (Number.isFinite(value))
    side.value.textStyle.fontSize = Math.max(4, Math.min(96, Math.round(value)))
}

function onTextColorInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  if (/^#[0-9a-f]{6}$/i.test(value))
    side.value.textStyle.color = value
}

function onAlignChange(value: string) {
  side.value.textStyle.align = value === 'center' || value === 'right'
    ? value
    : 'left'
}

function chooseImage() {
  fileInput.value?.click()
}

async function onImageFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !frame.value)
    return
  imageBusy.value = true
  try {
    const assetKey = await TtApp.createFrameImageAsset(file, frame.value.name)
    side.value.contentType = 'image'
    side.value.imageAssetKey = assetKey
    side.value.text = ''
  }
  catch (error) {
    toast.show(error instanceof Error
      ? error.message
      : t('tabletop.failed_to_insert_image'), 'error')
  }
  finally {
    imageBusy.value = false
  }
}

function removeImage() {
  side.value.imageAssetKey = undefined
}

async function save() {
  const current = frame.value
  if (!current)
    return
  if (!isFrameSize(draft.size)) {
    toast.show(t('tabletop.frame_size_must_be_an_integer_number_of_units'), 'error')
    return
  }
  saving.value = true
  try {
    const applied = await TtApp.saveFrameEdit(
      current.instanceId,
      draft.front,
      draft.back,
      { ...draft.size },
      draft.color,
      isHost.value
        ? { playersCanControl: draft.playersCanControl, playersCanEdit: draft.playersCanEdit }
        : undefined,
    )
    if (!applied) {
      toast.show(t('tabletop.failed_to_save_frame'), 'error')
      return
    }
    TtApp.state.editingFrameId = null
    toast.show(t('tabletop.frame_saved'), 'success')
  }
  catch (error) {
    toast.show(error instanceof Error
      ? error.message
      : t('tabletop.failed_to_save_frame'), 'error')
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <UiDialog
    v-model="open"
    theme="tabletop"
    :title="t('tabletop.frame_editor')"
    style="width: min(620px, 94vw)"
  >
    <div v-if="frame" class="frame-editor">
      <div class="frame-editor__tabs">
        <button
          type="button"
          class="frame-editor__tab"
          :class="{ 'is-active': activeSide === 'front' }"
          @click="activeSide = 'front'"
        >
          {{ t('tabletop.frame_front') }}
        </button>
        <button
          type="button"
          class="frame-editor__tab"
          :class="{ 'is-active': activeSide === 'back' }"
          @click="activeSide = 'back'"
        >
          {{ t('tabletop.frame_back') }}
        </button>
      </div>

      <div class="grid-2">
        <div class="field-group">
          <span class="field-label">{{ t('tabletop.frame_width') }}</span>
          <UiNumberInput
            v-model="draft.size.x"
            theme="tabletop"
            :min="1"
            :max="200"
            :step="1"
            :aria-label="t('tabletop.frame_width')"
          />
        </div>
        <div class="field-group">
          <span class="field-label">{{ t('tabletop.frame_height') }}</span>
          <UiNumberInput
            v-model="draft.size.y"
            theme="tabletop"
            :min="1"
            :max="200"
            :step="1"
            :aria-label="t('tabletop.frame_height')"
          />
        </div>
      </div>

      <div v-if="isHost" class="frame-editor__flags">
        <label class="frame-editor__flag">
          <span class="field-label">{{ t('tabletop.frame_players_can_control') }}</span>
          <UiToggle v-model="draft.playersCanControl" theme="tabletop" />
        </label>
        <label class="frame-editor__flag">
          <span class="field-label">{{ t('tabletop.frame_players_can_edit') }}</span>
          <UiToggle v-model="draft.playersCanEdit" theme="tabletop" />
        </label>
        <div class="empty-hint">
          {{ t('tabletop.frame_players_flags_hint') }}
        </div>
      </div>

      <div class="color-row">
        <span class="field-label">{{ t('tabletop.frame_color') }}</span>
        <input v-model="draft.color" type="color" class="color-picker">
      </div>

      <label class="field-group">
        <span class="field-label">{{ t('tabletop.frame_content') }}</span>
        <UiSelect
          :model-value="side.contentType"
          theme="tabletop"
          :options="contentOptions"
          @update:model-value="setContentType"
        />
      </label>

      <template v-if="side.contentType === 'text'">
        <div class="grid-2">
          <label class="field-group">
            <span class="field-label">{{ t('tabletop.frame_font') }}</span>
            <UiSelect
              :model-value="side.textStyle.fontFamily"
              theme="tabletop"
              :options="fontOptions"
              @update:model-value="onFontFamilyChange"
            />
          </label>
          <div class="field-group">
            <span class="field-label">{{ t('tabletop.frame_font_size') }}</span>
            <UiNumberInput
              :model-value="side.textStyle.fontSize"
              theme="tabletop"
              :min="4"
              :max="96"
              :step="1"
              :aria-label="t('tabletop.frame_font_size')"
              @update:model-value="onFontSizeInput"
            />
          </div>
          <label class="field-group">
            <span class="field-label">{{ t('tabletop.text_color') }}</span>
            <input
              :value="side.textStyle.color"
              type="color"
              class="color-picker"
              @input="onTextColorInput"
            >
          </label>
          <label class="field-group">
            <span class="field-label">{{ t('tabletop.frame_align') }}</span>
            <UiSelect
              :model-value="side.textStyle.align"
              theme="tabletop"
              :options="alignOptions"
              @update:model-value="onAlignChange"
            />
          </label>
        </div>
        <div class="empty-hint">
          {{ t('tabletop.frame_text_autoshrink_hint') }}
        </div>
        <div class="frame-editor__quick-hint">
          {{ t('tabletop.frame_text_quick_hint') }}
        </div>
      </template>

      <template v-else-if="side.contentType === 'image'">
        <div class="frame-editor__image-preview">
          <IdbImage
            v-if="side.imageAssetKey"
            :file-key="side.imageAssetKey"
            store-type="assets"
            :alt="t('tabletop.image')"
          />
        </div>
        <input
          ref="fileInput"
          type="file"
          accept="image/*"
          class="frame-editor__file-input"
          @change="onImageFile"
        >
        <div class="frame-editor__image-actions">
          <UiButton theme="tabletop" :disabled="imageBusy" @click="chooseImage">
            {{ t('tabletop.frame_choose_image') }}
          </UiButton>
          <UiButton v-if="side.imageAssetKey" theme="tabletop" @click="removeImage">
            {{ t('tabletop.frame_remove_image') }}
          </UiButton>
        </div>
      </template>

      <div v-else class="empty-hint">
        {{ t('tabletop.frame_side_empty_hint') }}
      </div>

      <div class="frame-editor__footer">
        <UiButton theme="tabletop" @click="open = false">
          {{ t('common.cancel') }}
        </UiButton>
        <UiButton theme="tabletop" variant="primary" :disabled="saving" @click="save">
          {{ t('tabletop.save') }}
        </UiButton>
      </div>
    </div>
  </UiDialog>
</template>

<style scoped>
.frame-editor {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: var(--space-sm);
}

.field-group {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 6px;
}

.field-label {
  color: var(--tt-text-secondary);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 1.2;
}

.color-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}

.color-picker {
  width: 42px;
  height: 28px;
  padding: 2px;
  background: var(--tt-input);
  border: 1px solid var(--tt-border);
  border-radius: var(--radius-sm);
  cursor: pointer;
}

.color-picker::-webkit-color-swatch-wrapper {
  padding: 0;
}

.color-picker::-webkit-color-swatch {
  border: 0;
  border-radius: 2px;
}

.frame-editor__quick-hint {
  padding: 7px 10px;
  color: var(--tt-text-secondary);
  font-size: var(--text-xs);
  line-height: 1.35;
  background-color: color-mix(in srgb, var(--tt-accent) 8%, transparent);
  border: 1px dashed color-mix(in srgb, var(--tt-border) 80%, transparent);
  border-radius: var(--tt-radius-sm);
}

.frame-editor__tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
}

.frame-editor__tab {
  padding: var(--space-xs) var(--space-sm);
  color: var(--tt-text-secondary);
  font-size: var(--text-xs);
  font-weight: 600;
  background-color: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.frame-editor__tab.is-active {
  color: var(--tt-accent);
  border-color: var(--tt-accent);
  background-color: var(--tt-accent-soft);
}

.frame-editor__flags {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-sm);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.frame-editor__flag {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}

.frame-editor__image-preview {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 220px;
  overflow: hidden;
  background-color: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.frame-editor__image-preview :deep(> div) {
  max-width: 100%;
  max-height: 100%;
}

.frame-editor__file-input {
  display: none;
}

.frame-editor__image-actions,
.frame-editor__footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-xs);
}

.frame-editor__footer {
  margin-top: 4px;
  padding-top: var(--space-sm);
  border-top: 1px solid var(--tt-border);
}
</style>
