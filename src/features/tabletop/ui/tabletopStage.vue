<script setup vapor lang="ts">
import type { TabletopGamepack } from '@/features/tabletop/types/gamepack'
import { onMounted, onUnmounted, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import UiToggle from '@/components/ui/UiToggle.vue'
import { TtApp } from '@/features/tabletop/engine/app'
import { ensureDefaultGamepacks } from '@/features/tabletop/engine/defaultPacks'
import ChipBattleInspector from '@/features/tabletop/ui/ChipBattleInspector.vue'
import DicePanel from '@/features/tabletop/ui/DicePanel.vue'
import HandTray from '@/features/tabletop/ui/HandTray.vue'
import TabletopContextMenu from '@/features/tabletop/ui/TabletopContextMenu.vue'
import { tabletopDbService } from '@/services/db/apps/tabletopDb'

const viewportRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const showSettings = ref(true)
const showPackPicker = ref(false)
const availablePacks = ref<TabletopGamepack[]>([])
const selectedFieldId = ref<string | null>(null)

onMounted(async () => {
  TtApp.setViewportElement(viewportRef.value)
  await ensureDefaultGamepacks()
  if (!TtApp.state.session) {
    TtApp.initNewSession('local-host')
  }
  if (canvasRef.value) {
    TtApp.mount(canvasRef.value)
  }
})

onUnmounted(() => {
  TtApp.unmount()
})

function toggleSettings() {
  showSettings.value = !showSettings.value
}

async function openPackPicker() {
  availablePacks.value = await tabletopDbService.getAllPacks()
  showPackPicker.value = !showPackPicker.value
}

function handleSpawnPack(pack: TabletopGamepack) {
  TtApp.spawnPack(pack)
  showPackPicker.value = false
  // Автоматически выбираем последнее добавленное поле для быстрой настройки
  const fields = TtApp.state.session?.fields
  if (fields && fields.length > 0) {
    selectedFieldId.value = fields[fields.length - 1]!.instanceId
  }
}

function getSelectedField() {
  return TtApp.state.session?.fields.find(f => f.instanceId === selectedFieldId.value) ?? null
}
</script>

<template>
  <div ref="viewportRef" class="tabletop-viewport">
    <canvas ref="canvasRef" class="tabletop-canvas" />

    <div v-if="TtApp.state.session" class="settings-panel">
      <div class="settings-header">
        <span class="settings-title">Настройки стола</span>
        <UiButton theme="tabletop" class="icon-button" @click="toggleSettings">
          <AppIcon :name="showSettings ? 'chevron-up' : 'chevron-down'" />
        </UiButton>
      </div>
      <UiButton theme="tabletop" class="icon-button" @click="TtApp.toggleFullscreen">
        Полный экран<AppIcon name="maximize" />
      </UiButton>
      <div v-if="showSettings" class="settings-body">
        <!-- Размеры и цвета стола -->
        <div class="field-group">
          <span class="field-label">Ширина: {{ TtApp.state.session.worldSize.x }}</span>
          <UiSlider v-model="TtApp.state.session.worldSize.x" theme="tabletop" :min="5" :max="200" :step="1" />
        </div>

        <div class="field-group">
          <span class="field-label">Высота: {{ TtApp.state.session.worldSize.y }}</span>
          <UiSlider v-model="TtApp.state.session.worldSize.y" theme="tabletop" :min="5" :max="200" :step="1" />
        </div>

        <div class="color-row">
          <span class="field-label">Цвет стола</span>
          <input v-model="TtApp.state.session.baseColor" type="color" class="color-picker">
        </div>

        <div class="color-row">
          <span class="field-label">Цвет фона (мир)</span>
          <input v-model="TtApp.state.session.outColor" type="color" class="color-picker">
        </div>

        <!-- Секция игровых полей -->
        <div class="section-divider" />

        <div class="section-header">
          <span class="settings-title">Игровые поля</span>
          <UiButton theme="tabletop" @click="openPackPicker">
            + Пак
          </UiButton>
        </div>

        <!-- Выпадающий список сохраненных паков -->
        <div v-if="showPackPicker" class="pack-picker">
          <div v-if="availablePacks.length === 0" class="empty-hint">
            Нет сохраненных паков
          </div>
          <button
            v-for="pack in availablePacks"
            :key="pack.id"
            class="list-item"
            @click="handleSpawnPack(pack)"
          >
            {{ pack.name }} ({{ pack.sceneFields?.length ?? 0 }} полей, {{ pack.sceneChips?.length ?? 0 }} фишек)
          </button>
        </div>

        <!-- Список полей на столе -->
        <div v-if="TtApp.state.session.fields.length > 0" class="fields-list">
          <div
            v-for="field in TtApp.state.session.fields"
            :key="field.instanceId"
            class="list-item-row"
            :class="{ active: field.instanceId === selectedFieldId }"
            @click="selectedFieldId = field.instanceId"
          >
            <span class="item-name">{{ field.name }} (z: {{ field.zIndex }})</span>
            <button class="delete-btn" @click.stop="TtApp.removeField(field.instanceId)">
              ×
            </button>
          </div>
        </div>

        <!-- Параметры выбранного игрового поля -->
        <div v-if="getSelectedField()" class="selected-field-controls">
          <div class="color-row">
            <span class="field-label">Заблокировать (Lock)</span>
            <UiToggle v-model="getSelectedField()!.locked" theme="tabletop" />
          </div>

          <div class="grid-2">
            <label class="field-group">
              <span class="field-label">X</span>
              <input v-model.number="getSelectedField()!.worldPos.x" type="number" class="num-input">
            </label>
            <label class="field-group">
              <span class="field-label">Y</span>
              <input v-model.number="getSelectedField()!.worldPos.y" type="number" class="num-input">
            </label>
          </div>

          <div class="grid-2">
            <label class="field-group">
              <span class="field-label">Ширина</span>
              <input v-model.number="getSelectedField()!.size.x" type="number" min="1" class="num-input">
            </label>
            <label class="field-group">
              <span class="field-label">Высота</span>
              <input v-model.number="getSelectedField()!.size.y" type="number" min="1" class="num-input">
            </label>
          </div>

          <div class="grid-2">
            <label class="field-group">
              <span class="field-label">Поворот (°)</span>
              <input v-model.number="getSelectedField()!.rotation" type="number" step="15" class="num-input">
            </label>
            <label class="field-group">
              <span class="field-label">Z-слой</span>
              <input v-model.number="getSelectedField()!.zIndex" type="number" class="num-input">
            </label>
          </div>
        </div>

        <div class="section-divider" />

        <div class="color-row">
          <span class="settings-title">Сетка</span>
          <UiToggle v-model="TtApp.state.session.grid.enabled" theme="tabletop" />
        </div>

        <template v-if="TtApp.state.session.grid.enabled">
          <div class="grid-2">
            <div class="field-group">
              <span class="field-label">Форма</span>
              <UiSelect
                v-model="TtApp.state.session.grid.gridType"
                theme="tabletop"
                :options="[
                  { label: 'Квадраты', value: 'quad' },
                  { label: 'Гексы', value: 'hex' },
                ]"
              />
            </div>

            <div class="field-group">
              <span class="field-label">Масштаб (юниты)</span>
              <UiSelect
                v-model="TtApp.state.session.grid.cellUnits"
                theme="tabletop"
                :options="[
                  { label: '1x (1 юнит)', value: 1 },
                  { label: '2x (2 юнита)', value: 2 },
                  { label: '4x (4 юнита)', value: 4 },
                ]"
              />
            </div>
          </div>

          <div class="grid-2">
            <div class="field-group">
              <span class="field-label">Вложенная сетка</span>
              <UiSelect
                v-model="TtApp.state.session.grid.subdivisions"
                theme="tabletop"
                :options="[
                  { label: 'Выкл', value: 1 },
                  { label: '2x (пополам)', value: 2 },
                  { label: '4x (четверти)', value: 4 },
                ]"
              />
            </div>

            <div class="color-row">
              <span class="field-label">Цвет</span>
              <input v-model="TtApp.state.session.grid.color" type="color" class="color-picker">
            </div>
          </div>

          <div class="field-group">
            <span class="field-label">Толщина линий: {{ TtApp.state.session.grid.lineWidth }}px</span>
            <UiSlider v-model="TtApp.state.session.grid.lineWidth" theme="tabletop" :min="1" :max="5" :step="0.5" />
          </div>

          <div class="field-group">
            <span class="field-label">Прозрачность: {{ TtApp.state.session.grid.opacity }}%</span>
            <UiSlider v-model="TtApp.state.session.grid.opacity" theme="tabletop" :min="0" :max="100" :step="5" />
          </div>
        </template>
      </div>
    </div>
    <HandTray />
    <DicePanel />
    <ChipBattleInspector />
    <TabletopContextMenu />
  </div>
</template>

<style scoped>
.tabletop-viewport {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  user-select: none;
  background-color: var(--tt-bg);
}

.tabletop-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
}

.tabletop-canvas:active {
  cursor: grabbing;
}

.settings-panel {
  position: absolute;
  top: var(--space-md);
  left: var(--space-md);
  width: 280px;
  max-height: calc(100% - var(--space-xl));
  overflow-y: auto;
  padding: var(--space-md);
  background-color: var(--tt-surface);
  color: var(--tt-text);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-md);
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.settings-header,
.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.settings-title {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--tt-text);
}

.settings-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding-top: var(--space-xs);
  border-top: 1px solid var(--tt-border);
}

.section-divider {
  height: 1px;
  background-color: var(--tt-border);
  margin: var(--space-xs) 0;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.field-label {
  font-size: var(--text-xs);
  color: var(--tt-text-secondary);
}

.color-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.color-picker {
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  background: var(--tt-input);
  cursor: pointer;
}

.pack-picker,
.fields-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  background-color: var(--tt-bg);
  padding: var(--space-xs);
  border-radius: var(--tt-radius-sm);
  border: 1px solid var(--tt-border);
}

.list-item,
.list-item-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  text-align: left;
  padding: var(--space-xs) var(--space-sm);
  font-size: var(--text-xs);
  color: var(--tt-text);
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.list-item:hover,
.list-item-row:hover {
  background-color: var(--tt-surface-hover);
}

.list-item-row.active {
  background-color: var(--tt-accent-soft);
  border-color: var(--tt-accent);
  color: var(--tt-accent);
}

.item-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.delete-btn {
  background: transparent;
  border: none;
  color: var(--tt-danger);
  font-size: var(--text-md);
  cursor: pointer;
  padding: 0 var(--space-xs);
}

.empty-hint {
  font-size: var(--text-xs);
  color: var(--tt-text-muted);
  text-align: center;
  padding: var(--space-xs);
}

.selected-field-controls {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding-top: var(--space-xs);
}

.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
}

.num-input {
  width: 100%;
  padding: var(--space-xs);
  font-size: var(--text-xs);
  color: var(--tt-text);
  background-color: var(--tt-input);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}
</style>
