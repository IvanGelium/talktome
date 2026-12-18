<script setup vapor lang="ts">
import type { TabletopGamepack } from '@/features/tabletop/types/gamepack'
import type { PlacedField, TabletopGrid, TabletopSession } from '@/features/tabletop/types/session'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import UiToggle from '@/components/ui/UiToggle.vue'
import { useCallStore } from '@/features/call/store'
import { TtApp } from '@/features/tabletop/engine/app'
import { ensureDefaultGamepacks } from '@/features/tabletop/engine/defaultPacks'
import ChipBattleInspector from '@/features/tabletop/ui/ChipBattleInspector.vue'
import DicePanel from '@/features/tabletop/ui/DicePanel.vue'
import HandTray from '@/features/tabletop/ui/HandTray.vue'
import TabletopContextMenu from '@/features/tabletop/ui/TabletopContextMenu.vue'
import { tabletopDbService } from '@/services/db/apps/tabletopDb'
import { useUserStore } from '@/store/useUserStore'

const viewportRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const showSettings = ref(true)
const showPackPicker = ref(false)
const availablePacks = ref<TabletopGamepack[]>([])
const selectedFieldId = ref<string | null>(null)
const callStore = useCallStore()
const userStore = useUserStore()
const isHost = computed(() => {
  const session = TtApp.state.session
  return Boolean(session && session.hostPeerId === userStore.profile.value?.id)
})
const connectedPlayers = computed(() => {
  const profile = userStore.profile.value
  const list = profile
    ? [
        { peerId: profile.id, nickname: profile.nickname },
      ]
    : []
  for (const peer of Object.values(callStore.state.peers)) {
    if (peer.nickname === 'Подключение...')
      continue
    if (!list.some(item => item.peerId === peer.peerId))
      list.push({ peerId: peer.peerId, nickname: peer.nickname })
  }
  return list
})

onMounted(async () => {
  TtApp.setViewportElement(viewportRef.value)
  await ensureDefaultGamepacks()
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
  if (!isHost.value)
    return
  TtApp.spawnPack(pack)
  showPackPicker.value = false
  // Автоматически выбираем последнее добавленное поле для быстрой настройки
  const fields = TtApp.state.session?.fields
  if (fields && fields.length > 0) {
    selectedFieldId.value = fields[fields.length - 1]!.instanceId
  }
}

function assignSlot(slotId: string, event: Event) {
  const peerId = (event.target as HTMLSelectElement).value || null
  const player = connectedPlayers.value.find(item => item.peerId === peerId)
  void TtApp.dispatch({
    type: 'assign_slot',
    slotId,
    peerId,
    nickname: player?.nickname ?? '',
  })
}

function setSlotTeam(slotId: string, event: Event) {
  const teamId = (event.target as HTMLSelectElement).value || null
  void TtApp.dispatch({ type: 'set_slot_team', slotId, teamId })
}

function isPlayerConnected(peerId: string | null): boolean {
  return Boolean(peerId && connectedPlayers.value.some(item => item.peerId === peerId))
}

function getSelectedField() {
  return TtApp.state.session?.fields.find(f => f.instanceId === selectedFieldId.value) ?? null
}

type EnvironmentPatch = Partial<Pick<TabletopSession, 'worldSize' | 'baseColor' | 'outColor'>> & {
  grid?: Partial<TabletopGrid>
}

function updateEnvironment(patch: EnvironmentPatch) {
  void TtApp.dispatch({ type: 'update_environment', patch })
}

function setWorldSize(axis: 'x' | 'y', value: number) {
  const session = TtApp.state.session
  if (!session || !Number.isFinite(value))
    return
  updateEnvironment({
    worldSize: {
      ...session.worldSize,
      [axis]: Math.max(1, value),
    },
  })
}

function setEnvironmentColor(field: 'baseColor' | 'outColor', event: Event) {
  const value = (event.target as HTMLInputElement).value
  if (field === 'baseColor')
    updateEnvironment({ baseColor: value })
  else
    updateEnvironment({ outColor: value })
}

function updateGrid(patch: Partial<TabletopGrid>) {
  updateEnvironment({ grid: patch })
}

function setGridType(value: string) {
  updateGrid({ gridType: value as TabletopGrid['gridType'] })
}

function setGridUnits<K extends 'cellUnits' | 'subdivisions'>(field: K, value: number) {
  updateGrid({
    [field]: Number(value),
  } as Pick<TabletopGrid, K>)
}

function setGridColor(event: Event) {
  updateGrid({ color: (event.target as HTMLInputElement).value })
}

function updateSelectedField(
  patch: Partial<Pick<PlacedField, 'worldPos' | 'size' | 'rotation' | 'zIndex' | 'locked' | 'patternType'>>,
) {
  const field = getSelectedField()
  if (!field)
    return
  void TtApp.dispatch({ type: 'update_field', id: field.instanceId, patch })
}

function setFieldPosition(axis: 'x' | 'y', event: Event) {
  const field = getSelectedField()
  const value = Number((event.target as HTMLInputElement).value)
  if (!field || !Number.isFinite(value))
    return
  updateSelectedField({
    worldPos: { ...field.worldPos, [axis]: value },
  })
}

function setFieldSize(axis: 'x' | 'y', event: Event) {
  const field = getSelectedField()
  const value = Number((event.target as HTMLInputElement).value)
  if (!field || !Number.isFinite(value))
    return
  updateSelectedField({
    size: {
      ...field.size,
      [axis]: Math.max(1, value),
    },
  })
}

function setFieldNumber(field: 'rotation' | 'zIndex', event: Event) {
  const value = Number((event.target as HTMLInputElement).value)
  if (!Number.isFinite(value))
    return
  if (field === 'rotation')
    updateSelectedField({ rotation: value })
  else
    updateSelectedField({ zIndex: value })
}
</script>

<template>
  <div ref="viewportRef" class="tabletop-viewport">
    <canvas ref="canvasRef" class="tabletop-canvas" />
    <div v-if="!TtApp.state.session" class="tabletop-waiting">
      Ожидание состояния стола…
    </div>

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
      <fieldset
        v-if="showSettings"
        class="settings-body"
        :class="{ 'settings-body--readonly': !isHost }"
        :disabled="!isHost"
      >
        <div v-if="!isHost" class="readonly-hint">
          Настройки изменяет только мастер стола
        </div>

        <div class="players-panel">
          <div class="section-header">
            <span class="settings-title">Игроки</span>
            <span class="players-count">
              {{ TtApp.state.session.playerSlots.filter(slot => slot.peerId).length }} / 10
            </span>
          </div>
          <div class="players-list">
            <div
              v-for="slot in TtApp.state.session.playerSlots"
              :key="slot.slotId"
              class="player-slot-row"
            >
              <span
                class="player-slot-color"
                :style="{ backgroundColor: slot.color }"
              />
              <span class="player-slot-seat">{{ slot.seatIndex + 1 }}</span>
              <select
                class="slot-select"
                :value="slot.peerId ?? ''"
                :disabled="!isHost"
                @change="assignSlot(slot.slotId, $event)"
              >
                <option value="">
                  — свободно —
                </option>
                <option
                  v-for="player in connectedPlayers"
                  :key="player.peerId"
                  :value="player.peerId"
                >
                  {{ player.nickname }}
                </option>
                <option
                  v-if="slot.peerId && !isPlayerConnected(slot.peerId)"
                  :value="slot.peerId"
                >
                  {{ slot.nickname }} (нет на связи)
                </option>
              </select>
              <select
                v-if="TtApp.state.session.teams.length"
                class="slot-select slot-select--team"
                :value="slot.teamId ?? ''"
                :disabled="!isHost"
                @change="setSlotTeam(slot.slotId, $event)"
              >
                <option value="">
                  Без команды
                </option>
                <option
                  v-for="team in TtApp.state.session.teams"
                  :key="team.id"
                  :value="team.id"
                >
                  {{ team.name }}
                </option>
              </select>
            </div>
          </div>
        </div>

        <div class="section-divider" />

        <!-- Размеры и цвета стола -->
        <div class="field-group">
          <span class="field-label">Ширина: {{ TtApp.state.session.worldSize.x }}</span>
          <UiSlider
            :model-value="TtApp.state.session.worldSize.x"
            theme="tabletop"
            :min="5"
            :max="200"
            :step="1"
            @update:model-value="(value: number) => setWorldSize('x', value)"
          />
        </div>

        <div class="field-group">
          <span class="field-label">Высота: {{ TtApp.state.session.worldSize.y }}</span>
          <UiSlider
            :model-value="TtApp.state.session.worldSize.y"
            theme="tabletop"
            :min="5"
            :max="200"
            :step="1"
            @update:model-value="(value: number) => setWorldSize('y', value)"
          />
        </div>

        <div class="color-row">
          <span class="field-label">Цвет стола</span>
          <input
            :value="TtApp.state.session.baseColor"
            type="color"
            class="color-picker"
            @input="setEnvironmentColor('baseColor', $event)"
          >
        </div>

        <div class="color-row">
          <span class="field-label">Цвет фона (мир)</span>
          <input
            :value="TtApp.state.session.outColor"
            type="color"
            class="color-picker"
            @input="setEnvironmentColor('outColor', $event)"
          >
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
            <UiToggle
              :model-value="getSelectedField()?.locked ?? false"
              theme="tabletop"
              @update:model-value="(value: boolean) => updateSelectedField({ locked: value })"
            />
          </div>

          <div class="grid-2">
            <label class="field-group">
              <span class="field-label">X</span>
              <input
                :value="getSelectedField()?.worldPos.x ?? 0"
                type="number"
                class="num-input"
                @change="setFieldPosition('x', $event)"
              >
            </label>
            <label class="field-group">
              <span class="field-label">Y</span>
              <input
                :value="getSelectedField()?.worldPos.y ?? 0"
                type="number"
                class="num-input"
                @change="setFieldPosition('y', $event)"
              >
            </label>
          </div>

          <div class="grid-2">
            <label class="field-group">
              <span class="field-label">Ширина</span>
              <input
                :value="getSelectedField()?.size.x ?? 1"
                type="number"
                min="1"
                class="num-input"
                @change="setFieldSize('x', $event)"
              >
            </label>
            <label class="field-group">
              <span class="field-label">Высота</span>
              <input
                :value="getSelectedField()?.size.y ?? 1"
                type="number"
                min="1"
                class="num-input"
                @change="setFieldSize('y', $event)"
              >
            </label>
          </div>

          <div class="grid-2">
            <label class="field-group">
              <span class="field-label">Поворот (°)</span>
              <input
                :value="getSelectedField()?.rotation ?? 0"
                type="number"
                step="15"
                class="num-input"
                @change="setFieldNumber('rotation', $event)"
              >
            </label>
            <label class="field-group">
              <span class="field-label">Z-слой</span>
              <input
                :value="getSelectedField()?.zIndex ?? 0"
                type="number"
                class="num-input"
                @change="setFieldNumber('zIndex', $event)"
              >
            </label>
          </div>
        </div>

        <div class="section-divider" />

        <div class="color-row">
          <span class="settings-title">Сетка</span>
          <UiToggle
            :model-value="TtApp.state.session.grid.enabled"
            theme="tabletop"
            @update:model-value="(value: boolean) => updateGrid({ enabled: value })"
          />
        </div>

        <template v-if="TtApp.state.session.grid.enabled">
          <div class="grid-2">
            <div class="field-group">
              <span class="field-label">Форма</span>
              <UiSelect
                :model-value="TtApp.state.session.grid.gridType"
                theme="tabletop"
                :options="[
                  { label: 'Квадраты', value: 'quad' },
                  { label: 'Гексы', value: 'hex' },
                ]"
                @update:model-value="setGridType"
              />
            </div>

            <div class="field-group">
              <span class="field-label">Масштаб (юниты)</span>
              <UiSelect
                :model-value="TtApp.state.session.grid.cellUnits"
                theme="tabletop"
                :options="[
                  { label: '1x (1 юнит)', value: 1 },
                  { label: '2x (2 юнита)', value: 2 },
                  { label: '4x (4 юнита)', value: 4 },
                ]"
                @update:model-value="(value: number) => setGridUnits('cellUnits', value)"
              />
            </div>
          </div>

          <div class="grid-2">
            <div class="field-group">
              <span class="field-label">Вложенная сетка</span>
              <UiSelect
                :model-value="TtApp.state.session.grid.subdivisions"
                theme="tabletop"
                :options="[
                  { label: 'Выкл', value: 1 },
                  { label: '2x (пополам)', value: 2 },
                  { label: '4x (четверти)', value: 4 },
                ]"
                @update:model-value="(value: number) => setGridUnits('subdivisions', value)"
              />
            </div>

            <div class="color-row">
              <span class="field-label">Цвет</span>
              <input
                :value="TtApp.state.session.grid.color"
                type="color"
                class="color-picker"
                @input="setGridColor"
              >
            </div>
          </div>

          <div class="field-group">
            <span class="field-label">Толщина линий: {{ TtApp.state.session.grid.lineWidth }}px</span>
            <UiSlider
              :model-value="TtApp.state.session.grid.lineWidth"
              theme="tabletop"
              :min="1"
              :max="5"
              :step="0.5"
              @update:model-value="(value: number) => updateGrid({ lineWidth: value })"
            />
          </div>

          <div class="field-group">
            <span class="field-label">Прозрачность: {{ TtApp.state.session.grid.opacity }}%</span>
            <UiSlider
              :model-value="TtApp.state.session.grid.opacity"
              theme="tabletop"
              :min="0"
              :max="100"
              :step="5"
              @update:model-value="(value: number) => updateGrid({ opacity: value })"
            />
          </div>
        </template>
      </fieldset>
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
  margin: 0;
  min-width: 0;
  padding: var(--space-xs) 0 0;
  border-top: 1px solid var(--tt-border);
  border-right: 0;
  border-bottom: 0;
  border-left: 0;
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

.tabletop-waiting {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--tt-text-secondary);
  font-size: var(--text-sm);
  pointer-events: none;
}

.settings-body--readonly {
  opacity: 0.72;
  pointer-events: none;
}

.readonly-hint {
  font-size: var(--text-xs);
  color: var(--tt-text-secondary);
  padding: var(--space-xs) var(--space-sm);
  border: 1px dashed var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.players-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.players-count {
  font-size: var(--text-xs);
  color: var(--tt-text-muted);
}

.players-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 190px;
  overflow-y: auto;
}

.player-slot-row {
  display: flex;
  align-items: center;
  gap: 5px;
}

.player-slot-color {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  flex-shrink: 0;
}

.player-slot-seat {
  width: 16px;
  color: var(--tt-text-muted);
  font-size: 10px;
  text-align: center;
  flex-shrink: 0;
}

.slot-select {
  flex: 1;
  min-width: 0;
  padding: 4px 5px;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  background-color: var(--tt-input);
  color: var(--tt-text);
  font-size: 11px;
}

.slot-select--team {
  flex: 0 1 32%;
}
</style>
