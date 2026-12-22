<script setup vapor lang="ts">
import type { RulerShape } from '@/features/tabletop/model/ruler'
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { TtApp } from '@/features/tabletop/engine/app'
import { dungeonEditor } from '@/features/tabletop/model/dungeonEditor'
import { RULER_CONE_ANGLES } from '@/features/tabletop/model/ruler'
import { t } from '@/i18n'

const shapeOptions = computed<Array<{ shape: RulerShape, label: string, isAngle: boolean }>>(() => [
  {
    shape: 'line',
    label: t('tabletop.line_beam'),
    isAngle: false,
  },
  {
    shape: 'circle',
    label: t('tabletop.circle_radius'),
    isAngle: false,
  },
  ...RULER_CONE_ANGLES.map(angle => ({
    shape: `cone${angle}` as RulerShape,
    label: `${angle}°`,
    isAngle: true,
  })),
])

function isShapeActive(shape: RulerShape): boolean {
  return TtApp.state.activeTool === 'ruler' && TtApp.state.ruler.shape === shape
}

function toggleShape(shape: RulerShape) {
  TtApp.setRulerShape(shape)
}

function toggleFrameCreateMode() {
  TtApp.toggleFrameCreateMode()
}

function toggleDungeonEdit() {
  TtApp.setDungeonEditActive(!dungeonEditor.active)
}
</script>

<template>
  <div
    class="ruler-toolbar"
    role="toolbar"
    :aria-label="t('tabletop.ruler')"
    :class="{ 'has-battle': Boolean(TtApp.state.session?.battle) }"
    @pointerdown.stop
  >
    <template v-if="TtApp.state.tabletopMode === 'rpg'">
      <span class="ruler-toolbar__title">{{ t('tabletop.ruler') }}</span>
      <div class="ruler-toolbar__group" role="radiogroup" :aria-label="t('tabletop.ruler')">
        <button
          v-for="option in shapeOptions"
          :key="option.shape"
          type="button"
          role="radio"
          class="ruler-toolbar__button"
          :class="{ 'is-active': isShapeActive(option.shape), 'ruler-toolbar__angle': option.isAngle }"
          :aria-checked="isShapeActive(option.shape)"
          @click="toggleShape(option.shape)"
        >
          {{ option.label }}
        </button>
      </div>
    </template>
    <button
      type="button"
      class="ruler-toolbar__button ruler-toolbar__frame-button"
      :class="{ 'is-active': TtApp.state.frameCreateMode }"
      :aria-pressed="TtApp.state.frameCreateMode"
      :title="t('tabletop.frame_create_drag_hint')"
      @click="toggleFrameCreateMode"
    >
      <AppIcon name="plus" :size="13" />
      {{ t('tabletop.frame_create_tool') }}
    </button>
    <span v-if="TtApp.state.frameCreateMode" class="ruler-toolbar__hint">
      {{ t('tabletop.frame_create_drag_hint') }}
    </span>
    <button
      v-if="TtApp.state.tabletopMode === 'rpg'"
      type="button"
      class="ruler-toolbar__button ruler-toolbar__frame-button"
      :class="{ 'is-active': dungeonEditor.active }"
      :aria-pressed="dungeonEditor.active"
      @click="toggleDungeonEdit"
    >
      {{ t('tabletop.dungeon') }}
    </button>
  </div>
</template>

<style scoped>
.ruler-toolbar {
  position: absolute;
  top: 48px;
  left: 14px;
  z-index: 28;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  /* справа оставляем колонку под таймеры и кубики */
  max-width: calc(100% - 500px);
  padding: 7px 10px;
  color: var(--tt-text-secondary);
  font-size: var(--text-xs);
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-sm);
  opacity: 0.58;
  transition:
    opacity 150ms ease,
    border-color 150ms ease;
}

.ruler-toolbar.has-battle {
  top: 100px;
}

.ruler-toolbar:hover,
.ruler-toolbar:focus-within {
  border-color: var(--tt-accent);
  opacity: 0.95;
}

.ruler-toolbar__title {
  color: var(--tt-text);
  font-weight: 700;
  white-space: nowrap;
}

.ruler-toolbar__group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.ruler-toolbar__button {
  min-height: 25px;
  padding: 3px 8px;
  color: var(--tt-text-secondary);
  font: inherit;
  font-size: 11px;
  line-height: 1.1;
  white-space: nowrap;
  background: transparent;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.ruler-toolbar__button:hover {
  color: var(--tt-text);
  background: var(--tt-surface-hover);
  border-color: var(--tt-text-secondary);
}

.ruler-toolbar__button.is-active {
  color: var(--tt-on-accent);
  background: var(--tt-accent);
  border-color: var(--tt-accent);
}

.ruler-toolbar__angle {
  min-width: 34px;
  padding: 3px 5px;
  font-variant-numeric: tabular-nums;
}

.ruler-toolbar__frame-button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 600;
}

.ruler-toolbar__hint {
  color: var(--tt-text-secondary);
  font-size: 11px;
  white-space: nowrap;
}
</style>
