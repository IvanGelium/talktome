<script setup vapor lang="ts">
import { computed } from 'vue'
import { TtApp } from '@/features/tabletop/engine/app'
import { dungeonEditor, resetDungeonDraft } from '@/features/tabletop/model/dungeonEditor'
import { t } from '@/i18n'

const dungeons = computed(() => TtApp.state.session?.dungeons ?? [])
const current = computed(() => dungeons.value.find(item => item.id === dungeonEditor.targetId) ?? null)
const tools = computed(() => [
  {
    value: 'rect' as const,
    label: t('tabletop.dungeon_tool_rect'),
  },
  {
    value: 'circle' as const,
    label: t('tabletop.dungeon_tool_circle'),
  },
  {
    value: 'polygon' as const,
    label: t('tabletop.dungeon_tool_polygon'),
  },
  {
    value: 'move' as const,
    label: t('tabletop.dungeon_tool_move'),
  },
])

function startNew() {
  TtApp.selectDungeon(null)
  TtApp.setDungeonTool('rect')
}

function setBaseLight(event: Event) {
  const value = Number((event.target as HTMLSelectElement).value)
  if (value === 0 || value === 1 || value === 2)
    void TtApp.updateDungeonBaseLight(value)
}

function setThreshold(event: Event) {
  TtApp.setDungeonCleanThreshold(Number((event.target as HTMLInputElement).value))
}
</script>

<template>
  <aside class="dungeon-panel" @pointerdown.stop>
    <div class="dungeon-panel__head">
      <strong>{{ t('tabletop.dungeon') }}</strong>
      <button type="button" class="dungeon-panel__close" @click="TtApp.setDungeonEditActive(false)">
        ×
      </button>
    </div>

    <div class="dungeon-panel__row">
      <button
        v-for="(dungeon, index) in dungeons"
        :key="dungeon.id"
        type="button"
        class="dungeon-panel__chip"
        :class="{ 'is-active': dungeonEditor.targetId === dungeon.id }"
        @click="TtApp.selectDungeon(dungeon.id)"
      >
        {{ index + 1 }}
      </button>
      <button
        type="button"
        class="dungeon-panel__chip"
        :class="{ 'is-active': !dungeonEditor.targetId }"
        @click="startNew"
      >
        {{ t('tabletop.dungeon_new') }}
      </button>
    </div>

    <div class="dungeon-panel__row">
      <button
        v-for="tool in tools"
        :key="tool.value"
        type="button"
        class="dungeon-panel__btn"
        :class="{ 'is-active': dungeonEditor.tool === tool.value }"
        @click="TtApp.setDungeonTool(tool.value)"
      >
        {{ tool.label }}
      </button>
    </div>

    <div class="dungeon-panel__row">
      <button
        type="button"
        class="dungeon-panel__btn"
        :class="{ 'is-active': dungeonEditor.mode === 'carve' }"
        @click="TtApp.setDungeonMode('carve')"
      >
        {{ t('tabletop.dungeon_mode_carve') }}
      </button>
      <button
        type="button"
        class="dungeon-panel__btn"
        :class="{ 'is-active': dungeonEditor.mode === 'fill' }"
        @click="TtApp.setDungeonMode('fill')"
      >
        {{ t('tabletop.dungeon_mode_fill') }}
      </button>
    </div>

    <label class="dungeon-panel__check">
      <input v-model="dungeonEditor.snap" type="checkbox">
      {{ t('tabletop.dungeon_snap') }}
    </label>

    <label class="dungeon-panel__field">
      <span>{{ t('tabletop.dungeon_clean_threshold') }}</span>
      <input
        type="number"
        min="0"
        max="4"
        step="0.25"
        :value="dungeonEditor.cleanThreshold"
        @change="setThreshold"
      >
    </label>

    <label class="dungeon-panel__field">
      <span>{{ t('tabletop.dungeon_base_light') }}</span>
      <select
        :value="current?.baseLight ?? 0"
        :disabled="!current"
        @change="setBaseLight"
      >
        <option value="0">{{ t('tabletop.dungeon_light_dark') }}</option>
        <option value="1">{{ t('tabletop.dungeon_light_dim') }}</option>
        <option value="2">{{ t('tabletop.dungeon_light_bright') }}</option>
      </select>
    </label>

    <div v-if="dungeonEditor.draft.length > 0" class="dungeon-panel__row">
      <button type="button" class="dungeon-panel__btn is-active" @click="TtApp.commitDungeonDraft()">
        {{ t('tabletop.dungeon_close_polygon') }} ({{ dungeonEditor.draft.length }})
      </button>
      <button type="button" class="dungeon-panel__btn" @click="resetDungeonDraft()">
        {{ t('common.cancel') }}
      </button>
    </div>

    <p class="dungeon-panel__hint">
      {{ t('tabletop.dungeon_hint') }}
    </p>

    <button type="button" class="dungeon-panel__done" @click="TtApp.setDungeonEditActive(false)">
      {{ t('tabletop.dungeon_done') }}
    </button>
  </aside>
</template>

<style scoped>
.dungeon-panel {
  position: absolute;
  top: 48px;
  left: 14px;
  z-index: 30;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 270px;
  max-width: calc(100% - 28px);
  padding: 10px;
  color: var(--tt-text);
  font-size: var(--text-xs);
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-md);
}

.dungeon-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.dungeon-panel__close {
  color: var(--tt-text-secondary);
  font-size: 18px;
  line-height: 1;
  background: transparent;
  border: 0;
  cursor: pointer;
}

.dungeon-panel__row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.dungeon-panel__btn,
.dungeon-panel__chip {
  padding: 4px 7px;
  color: var(--tt-text-secondary);
  font: inherit;
  font-size: 11px;
  background: transparent;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.dungeon-panel__btn.is-active,
.dungeon-panel__chip.is-active {
  color: var(--tt-on-accent);
  background: var(--tt-accent);
  border-color: var(--tt-accent);
}

.dungeon-panel__check,
.dungeon-panel__field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.dungeon-panel__field input,
.dungeon-panel__field select {
  width: 110px;
  padding: 2px 4px;
  color: var(--tt-text);
  font: inherit;
  background: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.dungeon-panel__hint {
  margin: 0;
  color: var(--tt-text-muted);
  font-size: 11px;
  line-height: 1.35;
}

.dungeon-panel__done {
  padding: 5px 8px;
  color: var(--tt-text);
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  background: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}
</style>
