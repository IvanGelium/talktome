<script setup vapor lang="ts">
import type { RulerShape } from '@/features/tabletop/model/ruler'
import { TtApp } from '@/features/tabletop/engine/app'
import { RULER_CONE_ANGLES } from '@/features/tabletop/model/ruler'
import { t } from '@/i18n'

function selectShape(shape: RulerShape) {
  TtApp.state.ruler.shape = shape
  if (TtApp.state.activeTool !== 'ruler')
    TtApp.setActiveTool('ruler')
  TtApp.state.contextMenu.visible = false
}
</script>

<template>
  <div class="ruler-toolbar" role="toolbar" :aria-label="t('tabletop.template_shape')" :class="{ 'has-battle': Boolean(TtApp.state.session?.battle) }" @pointerdown.stop>
    <button
      type="button"
      class="ruler-toolbar__toggle"
      :class="{ 'is-active': TtApp.state.activeTool === 'ruler' }"
      :aria-pressed="TtApp.state.activeTool === 'ruler'"
      @click="TtApp.toggleRulerTool()"
    >
      {{ t('tabletop.ruler') }}
    </button>
    <span class="ruler-toolbar__title">{{ t('tabletop.template_shape') }}</span>
    <div class="ruler-toolbar__group">
      <button
        type="button"
        class="ruler-toolbar__button"
        :class="{ 'is-active': TtApp.state.ruler.shape === 'line' }"
        :aria-pressed="TtApp.state.ruler.shape === 'line'"
        @click="selectShape('line')"
      >
        {{ t('tabletop.line_beam') }}
      </button>
      <button
        type="button"
        class="ruler-toolbar__button"
        :class="{ 'is-active': TtApp.state.ruler.shape === 'circle' }"
        :aria-pressed="TtApp.state.ruler.shape === 'circle'"
        @click="selectShape('circle')"
      >
        {{ t('tabletop.circle_radius') }}
      </button>
    </div>
    <div class="ruler-toolbar__group ruler-toolbar__group--cones">
      <span class="ruler-toolbar__label">{{ t('tabletop.cone_angle') }}</span>
      <button
        v-for="angle in RULER_CONE_ANGLES"
        :key="angle"
        type="button"
        class="ruler-toolbar__button ruler-toolbar__angle"
        :class="{ 'is-active': TtApp.state.ruler.shape === `cone${angle}` }"
        :aria-pressed="TtApp.state.ruler.shape === `cone${angle}`"
        @click="selectShape(`cone${angle}`)"
      >
        {{ angle }}°
      </button>
    </div>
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

.ruler-toolbar__toggle {
  min-height: 27px;
  padding: 4px 10px;
  color: var(--tt-text);
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  background: transparent;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.ruler-toolbar__toggle:hover {
  background: var(--tt-surface-hover);
}

.ruler-toolbar__toggle.is-active {
  color: var(--tt-on-accent);
  background: var(--tt-accent);
  border-color: var(--tt-accent);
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

.ruler-toolbar__group--cones {
  flex-wrap: wrap;
}

.ruler-toolbar__label {
  margin-right: 2px;
  color: var(--tt-text-secondary);
  white-space: nowrap;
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
</style>
