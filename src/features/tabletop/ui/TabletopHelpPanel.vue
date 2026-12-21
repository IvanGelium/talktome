<script setup vapor lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { t } from '@/i18n'

interface HelpRow {
  keys: string
  label: string
}

interface HelpGroup {
  title: string
  rows: HelpRow[]
}

const groups: HelpGroup[] = [
  {
    title: 'tabletop.help_group_tools',
    rows: [
      { keys: '1', label: 'tabletop.help_mode_party' },
      { keys: '2', label: 'tabletop.help_tool_paint' },
      { keys: '3', label: 'tabletop.help_mode_rpg' },
      { keys: 'Ctrl / ⌘ + Z', label: 'tabletop.help_undo' },
      { keys: 'Ctrl / ⌘ + Shift + Z', label: 'tabletop.help_redo' },
      { keys: 'F11', label: 'tabletop.help_fullscreen' },
      { keys: 'Esc', label: 'tabletop.help_cancel' },
    ],
  },
  {
    title: 'tabletop.help_group_ruler',
    rows: [
      { keys: 'Button', label: 'tabletop.help_ruler_toggle' },
      { keys: 'Top-left', label: 'tabletop.help_ruler_shapes' },
      { keys: 'LMB + drag', label: 'tabletop.help_ruler_drag' },
    ],
  },
  {
    title: 'tabletop.help_group_card',
    rows: [
      { keys: 'LMB', label: 'tabletop.help_move' },
      { keys: 'Shift + LMB', label: 'tabletop.help_add_selection' },
      { keys: 'Alt (Opt) + LMB', label: 'tabletop.help_take_hand' },
      { keys: 'Ctrl (⌘) + LMB', label: 'tabletop.help_take_hand_closed' },
      { keys: 'F', label: 'tabletop.help_flip' },
      { keys: 'E / Q', label: 'tabletop.help_rotate' },
      { keys: 'G', label: 'tabletop.help_move_mode' },
      { keys: 'H', label: 'tabletop.help_take_hand' },
      { keys: 'S', label: 'tabletop.help_group_into_stack' },
      { keys: 'RMB', label: 'tabletop.help_context_menu' },
    ],
  },
  {
    title: 'tabletop.help_group_stack',
    rows: [
      { keys: 'LMB', label: 'tabletop.help_take_top_card' },
      { keys: 'Hold LMB', label: 'tabletop.help_hold_count' },
      { keys: 'Alt (Opt) + LMB', label: 'tabletop.help_top_to_hand' },
      { keys: 'Ctrl (⌘) + LMB', label: 'tabletop.help_shuffle' },
      { keys: 'F', label: 'tabletop.help_flip_stack' },
      { keys: 'RMB', label: 'tabletop.help_context_menu' },
    ],
  },
  {
    title: 'tabletop.help_group_transfer',
    rows: [
      { keys: 'LMB', label: 'tabletop.help_transfer_place' },
      { keys: 'Alt (Opt) + LMB', label: 'tabletop.help_transfer_merge' },
      { keys: 'Hold LMB (1 chip)', label: 'tabletop.help_transfer_rotate' },
      { keys: 'Hold LMB (deck)', label: 'tabletop.help_transfer_spread_stack' },
      { keys: 'Hold LMB (multi)', label: 'tabletop.help_transfer_line' },
    ],
  },
  {
    title: 'tabletop.help_group_hand',
    rows: [
      { keys: 'LMB', label: 'tabletop.help_hand_click' },
      { keys: 'Alt (Opt) + LMB', label: 'tabletop.help_hand_alt_click' },
      { keys: 'Hold LMB', label: 'tabletop.help_hand_hold' },
      { keys: 'Alt (Opt) + Hold LMB', label: 'tabletop.help_hand_alt_hold' },
      { keys: 'F', label: 'tabletop.help_hand_flip' },
    ],
  },
  {
    title: 'tabletop.help_group_player',
    rows: [
      { keys: 'LMB + drag', label: 'tabletop.help_player_drag' },
      { keys: 'Hold LMB', label: 'tabletop.help_player_rotate' },
      { keys: 'LMB', label: 'tabletop.help_player_click' },
    ],
  },
  {
    title: 'tabletop.help_group_frame',
    rows: [
      { keys: 'Alt (Opt) + LMB', label: 'tabletop.help_frame_text' },
      { keys: 'Ctrl (⌘) + V', label: 'tabletop.help_frame_paste' },
      { keys: 'RMB', label: 'tabletop.help_frame_settings' },
      { keys: 'F', label: 'tabletop.help_frame_flip' },
      { keys: 'LMB', label: 'tabletop.help_move' },
    ],
  },
  {
    title: 'tabletop.help_group_camera',
    rows: [
      { keys: 'LMB + drag', label: 'tabletop.help_selection_box' },
      { keys: 'Shift + LMB', label: 'tabletop.help_add_selection' },
      { keys: 'Ctrl (⌘) + A', label: 'tabletop.help_select_all' },
      { keys: 'Space + LMB / MMB', label: 'tabletop.help_pan' },
      { keys: 'Wheel', label: 'tabletop.help_zoom' },
      { keys: 'G', label: 'tabletop.help_move_mode' },
      { keys: 'Esc', label: 'tabletop.help_cancel' },
    ],
  },
  {
    title: 'tabletop.help_group_drawing',
    rows: [
      { keys: '2', label: 'tabletop.help_tool_paint' },
      { keys: 'B / E / S / G / L / I', label: 'tabletop.help_draw_tools' },
      { keys: '[ / ]', label: 'tabletop.help_brush_size' },
      { keys: 'Ctrl (⌘) + N', label: 'tabletop.help_new_layer' },
      { keys: '1', label: 'tabletop.help_back_to_hand' },
      { keys: 'Left panel', label: 'tabletop.help_pen_pressure' },
    ],
  },
]

const open = ref(false)
const root = ref<HTMLElement | null>(null)

function close() {
  open.value = false
}

function onDocumentPointerDown(event: PointerEvent) {
  if (root.value && !root.value.contains(event.target as Node))
    close()
}

function onWindowKeyDown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !open.value)
    return
  event.preventDefault()
  event.stopPropagation()
  close()
}

function onMountedListeners(enabled: boolean) {
  if (enabled) {
    document.addEventListener('pointerdown', onDocumentPointerDown, true)
    window.addEventListener('keydown', onWindowKeyDown, true)
  }
  else {
    document.removeEventListener('pointerdown', onDocumentPointerDown, true)
    window.removeEventListener('keydown', onWindowKeyDown, true)
  }
}

watch(open, onMountedListeners)
onUnmounted(() => onMountedListeners(false))
</script>

<template>
  <div ref="root" class="help-dock">
    <section
      v-if="open"
      class="help-panel"
      role="dialog"
      :aria-label="t('tabletop.help_title')"
    >
      <header class="help-panel__header">
        <strong>{{ t('tabletop.help_title') }}</strong>
        <button
          type="button"
          class="help-panel__close"
          :aria-label="t('tabletop.help_close')"
          :title="t('common.close')"
          @click="close"
        >
          ×
        </button>
      </header>
      <div class="help-panel__body">
        <section v-for="group in groups" :key="group.title" class="help-group">
          <h3 class="help-group__title">
            {{ t(group.title) }}
          </h3>
          <div class="help-group__rows">
            <template v-for="row in group.rows" :key="`${group.title}:${row.keys}:${row.label}`">
              <kbd class="help-key">{{ row.keys }}</kbd>
              <span class="help-label">{{ t(row.label) }}</span>
            </template>
          </div>
        </section>
      </div>
    </section>
    <button
      type="button"
      class="help-button"
      :class="{ 'is-open': open }"
      :aria-expanded="open"
      :aria-label="t('tabletop.help_button')"
      :title="t('tabletop.help_button')"
      @click="open = !open"
    >
      <AppIcon name="circle-question-mark" :size="19" />
    </button>
  </div>
</template>

<style scoped>
.help-dock {
  position: absolute;
  left: 12px;
  bottom: 12px;
  z-index: 38;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  pointer-events: none;
  user-select: none;
}

.help-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  color: var(--tt-text-secondary);
  background: color-mix(in srgb, var(--tt-surface) 50%, transparent);
  border: 1px solid color-mix(in srgb, var(--tt-border) 85%, transparent);
  border-radius: 50%;
  opacity: 0.55;
  cursor: pointer;
  pointer-events: auto;
  backdrop-filter: blur(6px);
  transition:
    opacity var(--transition-fast),
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.help-button:hover,
.help-button.is-open {
  color: var(--tt-text);
  background: color-mix(in srgb, var(--tt-surface) 80%, transparent);
  opacity: 0.95;
}

.help-panel {
  width: min(390px, calc(100vw - 24px));
  max-height: min(72vh, 620px);
  overflow: auto;
  padding: 10px 14px 12px;
  color: var(--tt-text);
  font-size: var(--text-xs);
  line-height: 1.35;
  background: color-mix(in srgb, var(--tt-surface) 86%, transparent);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-md);
  pointer-events: auto;
  backdrop-filter: blur(12px);
}

.help-panel__header {
  position: sticky;
  top: -10px;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: -10px -14px 8px;
  padding: 10px 14px 8px;
  background: color-mix(in srgb, var(--tt-surface) 94%, transparent);
  border-bottom: 1px solid var(--tt-border);
  font-size: var(--text-sm);
}

.help-panel__close {
  width: 24px;
  height: 24px;
  padding: 0;
  color: var(--tt-text-secondary);
  font-size: 18px;
  line-height: 1;
  background: transparent;
  border: 0;
  border-radius: 50%;
  cursor: pointer;
}

.help-panel__close:hover {
  color: var(--tt-text);
  background-color: var(--tt-surface-hover);
}

.help-panel__body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.help-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.help-group__title {
  margin: 0;
  color: var(--tt-accent);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.02em;
}

.help-group__rows {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  align-items: baseline;
  gap: 4px 10px;
}

.help-key {
  padding: 1px 5px;
  color: var(--tt-text);
  font-family: var(--font-mono);
  font-size: 10px;
  white-space: nowrap;
  background: color-mix(in srgb, var(--tt-input) 80%, transparent);
  border: 1px solid var(--tt-border);
  border-radius: 4px;
}

.help-label {
  color: var(--tt-text-secondary);
}
</style>
