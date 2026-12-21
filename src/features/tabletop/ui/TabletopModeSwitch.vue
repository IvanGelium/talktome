<script setup vapor lang="ts">
import { computed } from 'vue'
import { TtApp } from '@/features/tabletop/engine/app'
import { t } from '@/i18n'

type TabletopWorkspaceMode = 'party' | 'paint' | 'rpg'

const activeMode = computed<TabletopWorkspaceMode>(() => {
  if (TtApp.state.activeTool === 'paint')
    return 'paint'
  return TtApp.state.tabletopMode
})

const modes = computed<Array<{ value: TabletopWorkspaceMode, label: string }>>(() => [
  {
    value: 'party',
    label: t('tabletop.mode_party'),
  },
  {
    value: 'paint',
    label: t('tabletop.mode_drawing'),
  },
  {
    value: 'rpg',
    label: t('tabletop.mode_rpg'),
  },
])

function selectMode(mode: TabletopWorkspaceMode) {
  if (mode === 'paint') {
    TtApp.setActiveTool('paint')
    return
  }
  TtApp.setTabletopMode(mode)
}
</script>

<template>
  <div class="tabletop-mode-switch" role="radiogroup" :aria-label="t('tabletop.table_mode')">
    <button
      v-for="mode in modes"
      :key="mode.value"
      type="button"
      role="radio"
      class="tabletop-mode-tab"
      :class="{ 'is-active': activeMode === mode.value }"
      :aria-checked="activeMode === mode.value"
      @click="selectMode(mode.value)"
    >
      {{ mode.label }}
    </button>
  </div>
</template>

<style scoped>
.tabletop-mode-switch {
  display: flex;
  align-items: center;
  align-self: center;
  padding: 2px;
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-sm);
  opacity: 0.58;
  transition:
    opacity 150ms ease,
    border-color 150ms ease;
}

.tabletop-mode-switch:hover,
.tabletop-mode-switch:focus-within {
  border-color: var(--tt-accent);
  opacity: 0.95;
}

.tabletop-mode-tab {
  padding: 4px 8px;
  color: var(--tt-text-secondary);
  font: inherit;
  font-size: var(--text-xs);
  font-weight: 600;
  white-space: nowrap;
  background: transparent;
  border: 0;
  border-radius: calc(var(--tt-radius-md) - 3px);
  cursor: pointer;
}

.tabletop-mode-tab:hover {
  color: var(--tt-text);
}

.tabletop-mode-tab.is-active {
  color: var(--tt-on-accent);
  background: var(--tt-accent);
}
</style>
