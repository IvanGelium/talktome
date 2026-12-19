<script setup vapor lang="ts">
import type { TabletopGamepack } from '@/features/tabletop/types/gamepack'
import type { PlacedField, TabletopGrid, TabletopLightingConfig, TabletopLightSettings, TabletopSession } from '@/features/tabletop/types/session'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import UiToggle from '@/components/ui/UiToggle.vue'
import { useToast } from '@/composables/useToast'
import { useCallStore } from '@/features/call/store'
import { DRAWING_MAX_LAYERS_LIMIT, MAX_DRAWING_BRUSH_SIZE, MIN_DRAWING_BRUSH_SIZE } from '@/features/drawing/model/drawing'
import { TtApp } from '@/features/tabletop/engine/app'
import { ensureDefaultGamepacks } from '@/features/tabletop/engine/defaultPacks'
import { LIGHT_FLICKER_OPTIONS } from '@/features/tabletop/model/lighting'
import { notifyTabletopSessionReloaded } from '@/features/tabletop/net/session'
import ChipBattleInspector from '@/features/tabletop/ui/ChipBattleInspector.vue'
import DicePanel from '@/features/tabletop/ui/DicePanel.vue'
import HandTray from '@/features/tabletop/ui/HandTray.vue'
import TabletopContextMenu from '@/features/tabletop/ui/TabletopContextMenu.vue'
import TabletopPlayerStrip from '@/features/tabletop/ui/TabletopPlayerStrip.vue'
import { tabletopDbService } from '@/services/db/apps/tabletopDb'
import { useUserStore } from '@/store/useUserStore'

const viewportRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const showSettings = ref(false)
const showPackPicker = ref(false)
const showEntityPicker = ref(false)
const singleEntityChoice = ref('')
const framePasteBusy = ref(false)
const showLoadSessions = ref(false)
const availablePacks = ref<TabletopGamepack[]>([])
const savedSessions = ref<TabletopSession[]>([])
const selectedFieldId = ref<string | null>(null)
const sessionBusy = ref(false)
const loadConfirmOpen = ref(false)
const pendingSessionLoad = ref<TabletopSession | null>(null)
const callStore = useCallStore()
const userStore = useUserStore()
const toast = useToast()
const gameInterfaceVisible = computed(() => TtApp.state.activeTool === 'hand')
const artInterfaceVisible = computed(() => TtApp.state.activeTool === 'paint')
const artLayers = computed(() => [
  ...(TtApp.state.session?.drawing.layers ?? []),
].reverse())
const artistUsesColor = computed(() => ['pencil', 'fill'].includes(TtApp.state.drawingTool))
const artistUsesBrushSize = computed(() => ['pencil', 'eraser', 'smudge'].includes(TtApp.state.drawingTool))
const artistUsesOpacity = computed(() => ['pencil', 'eraser', 'smudge', 'fill'].includes(TtApp.state.drawingTool))
const artistUsesStabilization = computed(() => ['pencil', 'eraser', 'smudge'].includes(TtApp.state.drawingTool))
const isHost = computed(() => {
  const session = TtApp.state.session
  return Boolean(session && session.hostPeerId === userStore.profile.value?.id)
})
const selectedFrame = computed(() => {
  const session = TtApp.state.session
  if (!session || TtApp.state.selectedIds.length !== 1)
    return null
  return session.frames.find(frame => frame.instanceId === TtApp.state.selectedIds[0]) ?? null
})
const singleEntityOptions = computed(() => {
  const options: Array<{ label: string, value: string }> = []
  for (const pack of availablePacks.value) {
    for (const template of pack.fieldTemplates ?? []) {
      options.push({
        label: `${pack.name} → поле «${template.name}»`,
        value: `field|${pack.id}|${template.id}`,
      })
    }
    for (const template of pack.chips ?? []) {
      const kind = template.entityType === 'card'
        ? 'карта'
        : 'фишка'
      options.push({
        label: `${pack.name} → ${kind} «${template.name}»`,
        value: `chip|${pack.id}|${template.id}`,
      })
    }
  }
  return options
})
const connectedPlayers = computed(() => {
  const profile = userStore.profile.value
  const list = profile
    ? [
        { peerId: profile.id, nickname: profile.nickname, avatarId: profile.avatarId },
      ]
    : []
  for (const peer of Object.values(callStore.state.peers)) {
    if (peer.nickname === 'Подключение...')
      continue
    if (!list.some(item => item.peerId === peer.peerId))
      list.push({ peerId: peer.peerId, nickname: peer.nickname, avatarId: peer.avatarId })
  }
  return list
})

onMounted(async () => {
  window.addEventListener('paste', handleFramePaste)
  TtApp.setViewportElement(viewportRef.value)
  await ensureDefaultGamepacks()
  if (canvasRef.value) {
    TtApp.mount(canvasRef.value)
  }
})

onUnmounted(() => {
  window.removeEventListener('paste', handleFramePaste)
  TtApp.unmount()
})

function toggleSettings() {
  showSettings.value = !showSettings.value
}

function formatSessionDate(timestamp: number): string {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime()))
    return ''
  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function setBrushNumber(field: 'size' | 'hardness' | 'opacity' | 'stabilization', event: Event) {
  const input = event.target as HTMLInputElement
  const value = Number(input.value)
  if (!Number.isFinite(value))
    return
  if (field === 'size')
    TtApp.state.drawingBrush.size = Math.min(MAX_DRAWING_BRUSH_SIZE, Math.max(MIN_DRAWING_BRUSH_SIZE, value))
  else
    TtApp.state.drawingBrush[field] = Math.min(1, Math.max(0, value))
}

function setMaxDrawingLayers(event: Event) {
  const value = Number((event.target as HTMLInputElement).value)
  if (Number.isFinite(value))
    TtApp.updateDrawingMaxLayers(value)
}

function renameDrawingLayer(id: string, event: Event) {
  const input = event.target as HTMLInputElement
  const name = input.value.trim()
  if (name) {
    TtApp.updateDrawingLayer(id, { name })
  }
  else {
    const layer = TtApp.state.session?.drawing.layers.find(item => item.id === id)
    if (layer)
      input.value = layer.name
  }
}

function toggleDrawingLayerVisibility(id: string, visible: boolean) {
  TtApp.updateDrawingLayer(id, { visible })
}

function onDrawingLayerVisibilityChange(id: string, event: Event) {
  toggleDrawingLayerVisibility(id, (event.target as HTMLInputElement).checked)
}

function setDrawingLayerOpacity(id: string, event: Event) {
  const value = Number((event.target as HTMLInputElement).value)
  if (Number.isFinite(value)) {
    TtApp.updateDrawingLayer(id, {
      opacity: Math.min(1, Math.max(0, value / 100)),
    })
  }
}

function setBrushColor(event: Event) {
  const value = (event.target as HTMLInputElement).value
  if (/^#[0-9a-f]{6}$/i.test(value))
    TtApp.state.drawingBrush.color = value
}

function setFillTolerance(event: Event) {
  const value = Number((event.target as HTMLInputElement).value)
  if (Number.isFinite(value))
    TtApp.state.drawingFillTolerance = Math.min(1, Math.max(0, value))
}

async function saveCurrentSession() {
  const session = TtApp.state.session
  if (!session || !isHost.value || sessionBusy.value)
    return
  sessionBusy.value = true
  try {
    await tabletopDbService.saveSession(session)
    if (showLoadSessions.value)
      savedSessions.value = await tabletopDbService.getAllSessions()
    toast.show('Сессия сохранена', 'success')
  }
  catch (error) {
    console.error('[Tabletop] Не удалось сохранить сессию:', error)
    toast.show('Не удалось сохранить сессию', 'error')
  }
  finally {
    sessionBusy.value = false
  }
}

async function toggleSessionLoader() {
  if (!isHost.value || sessionBusy.value)
    return
  if (showLoadSessions.value) {
    showLoadSessions.value = false
    return
  }
  sessionBusy.value = true
  try {
    savedSessions.value = await tabletopDbService.getAllSessions()
    showLoadSessions.value = true
  }
  catch (error) {
    console.error('[Tabletop] Не удалось прочитать сохранённые сессии:', error)
    toast.show('Не удалось открыть список сессий', 'error')
  }
  finally {
    sessionBusy.value = false
  }
}

function requestSessionLoad(saved: TabletopSession) {
  if (!isHost.value || sessionBusy.value)
    return
  pendingSessionLoad.value = saved
  loadConfirmOpen.value = true
}

async function confirmSessionLoad() {
  const saved = pendingSessionLoad.value
  if (!saved || !isHost.value || sessionBusy.value)
    return
  loadConfirmOpen.value = false
  sessionBusy.value = true
  try {
    if (!TtApp.loadSavedSession(
      saved,
      userStore.profile.value?.nickname ?? 'Мастер',
      userStore.profile.value?.avatarId ?? 'dog',
    )) {
      throw new Error('Некорректная сохранённая сессия')
    }
    notifyTabletopSessionReloaded()
    selectedFieldId.value = null
    showPackPicker.value = false
    showLoadSessions.value = false
    showSettings.value = false
    pendingSessionLoad.value = null
    toast.show('Сессия загружена', 'success')
  }
  catch (error) {
    console.error('[Tabletop] Не удалось загрузить сессию:', error)
    toast.show('Не удалось загрузить сессию', 'error')
  }
  finally {
    sessionBusy.value = false
  }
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
    avatarId: player?.avatarId ?? 'dog',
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

function selectFrame(instanceId: string) {
  selectedFieldId.value = null
  TtApp.state.selectedIds = [instanceId]
}

function handleCreateFrame() {
  if (!isHost.value)
    return
  TtApp.createFrame()
  selectedFieldId.value = null
}

function setFrameColor(event: Event) {
  const frame = selectedFrame.value
  const value = (event.target as HTMLInputElement).value
  if (frame && /^#[0-9a-f]{6}$/i.test(value))
    TtApp.updateFrame(frame.instanceId, { color: value })
}

function setFrameSize(axis: 'x' | 'y', event: Event) {
  const frame = selectedFrame.value
  const input = event.target as HTMLInputElement
  const value = Number(input.value)
  if (!frame)
    return
  if (!Number.isInteger(value) || value < 1 || value > 200) {
    input.value = String(frame.size[axis])
    return
  }
  TtApp.updateFrame(frame.instanceId, {
    size: { ...frame.size, [axis]: value },
  })
}

function isTextEditingTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null
  return Boolean(element && (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA'
    || element.tagName === 'SELECT' || element.isContentEditable))
}

async function handleFramePaste(event: ClipboardEvent) {
  if (event.defaultPrevented || framePasteBusy.value || !isHost.value)
    return
  if (TtApp.state.activeTool !== 'hand')
    return
  const frame = selectedFrame.value
  if (!frame || isTextEditingTarget(event.target))
    return
  const data = event.clipboardData
  if (!data)
    return
  const imageItem = Array.from(data.items ?? [])
    .find(item => item.kind === 'file' && item.type.startsWith('image/'))
  const file = imageItem?.getAsFile()
    ?? Array.from(data.files ?? []).find(item => item.type.startsWith('image/'))
    ?? null
  const text = data.getData('text/plain') ?? ''
  if (!file && !text.trim())
    return
  event.preventDefault()
  framePasteBusy.value = true
  try {
    if (file) {
      const applied = await TtApp.pasteFrameImage(frame.instanceId, file)
      if (applied)
        toast.show('Изображение вставлено во фрейм', 'success')
      else
        toast.show('Не удалось вставить изображение', 'error')
    }
    else {
      const applied = await TtApp.pasteFrameText(frame.instanceId, text)
      if (applied)
        toast.show('Текст вставлен во фрейм', 'success')
      else
        toast.show('Не удалось вставить текст', 'error')
    }
  }
  catch (error) {
    console.error('[Tabletop] Не удалось вставить содержимое во фрейм:', error)
    toast.show(error instanceof Error
      ? error.message
      : 'Не удалось вставить содержимое', 'error')
  }
  finally {
    framePasteBusy.value = false
  }
}

async function openEntityPicker() {
  if (!isHost.value)
    return
  availablePacks.value = await tabletopDbService.getAllPacks()
  showEntityPicker.value = !showEntityPicker.value
  singleEntityChoice.value = ''
}

function handleSpawnSingleEntity() {
  if (!isHost.value || !singleEntityChoice.value)
    return
  const [kind, packId, templateId] = singleEntityChoice.value.split('|')
  const pack = availablePacks.value.find(item => item.id === packId)
  if (!pack || !kind || !templateId)
    return
  if (kind === 'field')
    TtApp.spawnSingleFieldFromPack(pack, templateId)
  else
    TtApp.spawnSingleChipFromPack(pack, templateId)
  showEntityPicker.value = false
  singleEntityChoice.value = ''
}

type EnvironmentPatch = Partial<Pick<TabletopSession, 'worldSize' | 'baseColor' | 'outColor' | 'lighting'>> & {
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

function updateLighting(patch: Partial<TabletopLightingConfig>) {
  const lighting = TtApp.state.session?.lighting
  if (!lighting)
    return
  updateEnvironment({
    lighting: {
      ...lighting,
      ...patch,
    },
  })
}

function updateLight(index: number, patch: Partial<TabletopLightSettings>) {
  const lighting = TtApp.state.session?.lighting
  if (!lighting)
    return
  updateEnvironment({
    lighting: {
      ...lighting,
      lights: lighting.lights.map((light, i) => i === index
        ? {
            ...light,
            ...patch,
          }
        : light),
    },
  })
}

function setLightColor(index: number, event: Event) {
  updateLight(index, { color: (event.target as HTMLInputElement).value })
}

function setLightFlicker(index: number, value: string | number | undefined) {
  if (typeof value === 'string') {
    updateLight(index, { flicker: value as TabletopLightSettings['flicker'] })
  }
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
    <canvas
      ref="canvasRef"
      class="tabletop-canvas"
      :class="{ 'tabletop-canvas--paint': TtApp.state.activeTool === 'paint' }"
    />
    <div v-if="!TtApp.state.session" class="tabletop-waiting">
      Ожидание состояния стола…
    </div>

    <div v-if="TtApp.state.session && gameInterfaceVisible" class="tabletop-topbar">
      <button
        v-if="isHost"
        type="button"
        class="master-label-button"
        :aria-expanded="showSettings"
        @click="toggleSettings"
      >
        Мастер
      </button>
      <button
        type="button"
        class="fullscreen-icon-button"
        title="На весь экран"
        aria-label="На весь экран"
        @click="TtApp.toggleFullscreen"
      >
        <AppIcon name="maximize" :size="19" />
      </button>
    </div>

    <div
      v-if="TtApp.state.session && artInterfaceVisible"
      class="artist-interface"
    >
      <aside class="artist-dock artist-dock--left" @pointerdown.stop>
        <div class="artist-dock__head">
          <strong>Художник</strong>
          <button
            type="button"
            class="artist-exit"
            title="К игровому столу (1)"
            @click="TtApp.setActiveTool('hand')"
          >
            К столу
          </button>
        </div>

        <div class="artist-section-label">
          Инструмент
        </div>
        <div class="artist-tool-grid" role="group" aria-label="Инструменты рисования">
          <button
            type="button"
            class="artist-tool"
            :class="{ 'artist-tool--active': TtApp.state.drawingTool === 'pencil' }"
            title="Карандаш — B"
            @click="TtApp.setDrawingTool('pencil')"
          >
            Карандаш
          </button>
          <button
            type="button"
            class="artist-tool"
            :class="{ 'artist-tool--active': TtApp.state.drawingTool === 'eraser' }"
            title="Ластик — E"
            @click="TtApp.setDrawingTool('eraser')"
          >
            Ластик
          </button>
          <button
            type="button"
            class="artist-tool"
            :class="{ 'artist-tool--active': TtApp.state.drawingTool === 'smudge' }"
            title="Smudge — S; смешивает цвета под кистью"
            @click="TtApp.setDrawingTool('smudge')"
          >
            Смаз
          </button>
          <button
            type="button"
            class="artist-tool"
            :class="{ 'artist-tool--active': TtApp.state.drawingTool === 'fill' }"
            title="Заливка — G; замкнутая область"
            @click="TtApp.setDrawingTool('fill')"
          >
            Заливка
          </button>
          <button
            type="button"
            class="artist-tool"
            :class="{ 'artist-tool--active': TtApp.state.drawingTool === 'lasso' }"
            title="Лассо — L"
            @click="TtApp.setDrawingTool('lasso')"
          >
            Лассо
          </button>
          <button
            type="button"
            class="artist-tool"
            :class="{ 'artist-tool--active': TtApp.state.drawingTool === 'eyedropper' }"
            title="Пипетка — I; взять цвет с рисунка"
            @click="TtApp.setDrawingTool('eyedropper')"
          >
            Пипетка
          </button>
        </div>
        <div class="artist-note">
          B — карандаш, E — ластик, S — смаз, G — заливка, L — лассо, I — пипетка.
          [ / ] — размер кисти, Ctrl/Cmd+N — новый слой.
        </div>

        <div class="artist-section-label">
          Цвет и кисть
        </div>
        <label class="artist-field artist-field--color">
          <span>Цвет</span>
          <span class="artist-color-row">
            <input
              type="color"
              :value="TtApp.state.drawingBrush.color"
              :disabled="!artistUsesColor"
              @input="setBrushColor"
            >
            <code>{{ TtApp.state.drawingBrush.color.toUpperCase() }}</code>
          </span>
        </label>
        <label class="artist-field">
          <span>Размер <b>{{ Math.round(TtApp.state.drawingBrush.size) }}</b></span>
          <input
            type="range"
            :min="MIN_DRAWING_BRUSH_SIZE"
            :max="MAX_DRAWING_BRUSH_SIZE"
            step="1"
            :value="TtApp.state.drawingBrush.size"
            :disabled="!artistUsesBrushSize"
            @input="setBrushNumber('size', $event)"
          >
        </label>
        <label class="artist-field">
          <span>Жёсткость <b>{{ Math.round(TtApp.state.drawingBrush.hardness * 100) }}%</b></span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            :value="TtApp.state.drawingBrush.hardness"
            :disabled="!artistUsesBrushSize"
            @input="setBrushNumber('hardness', $event)"
          >
        </label>
        <label class="artist-field">
          <span>Непрозрачность <b>{{ Math.round(TtApp.state.drawingBrush.opacity * 100) }}%</b></span>
          <input
            type="range"
            min="0.05"
            max="1"
            step="0.05"
            :value="TtApp.state.drawingBrush.opacity"
            :disabled="!artistUsesOpacity"
            @input="setBrushNumber('opacity', $event)"
          >
        </label>
        <label class="artist-field">
          <span>Стабилизация <b>{{ Math.round((TtApp.state.drawingBrush.stabilization ?? 0) * 100) }}%</b></span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            :value="TtApp.state.drawingBrush.stabilization ?? 0"
            :disabled="!artistUsesStabilization"
            @input="setBrushNumber('stabilization', $event)"
          >
        </label>

        <label v-if="TtApp.state.drawingTool === 'fill'" class="artist-field">
          <span>Допуск заливки <b>{{ Math.round(TtApp.state.drawingFillTolerance * 100) }}%</b></span>
          <input
            type="range"
            min="0"
            max="0.5"
            step="0.01"
            :value="TtApp.state.drawingFillTolerance"
            @input="setFillTolerance"
          >
        </label>
        <div v-if="TtApp.state.drawingTool === 'smudge'" class="artist-hint">
          Смаз смешивает цвета существующего рисунка. Непрозрачность управляет силой смешивания.
        </div>
        <div v-if="TtApp.state.drawingTool === 'lasso'" class="artist-hint">
          Обведите область. Затем тяните внутри — перемещение, за угловые ручки — масштаб,
          за оранжевую ручку — поворот. После обводки выделение остаётся активной областью:
          кисти рисуют только внутри неё. Esc снимает выделение.
        </div>
        <button
          type="button"
          class="artist-action artist-clear-selection"
          title="Снять выделение (Esc)"
          @click="TtApp.clearDrawingSelection()"
        >
          Снять выделение
        </button>
      </aside>

      <aside class="artist-dock artist-dock--right" @pointerdown.stop>
        <div class="artist-section-label">
          История
        </div>
        <div class="artist-history">
          <button type="button" class="artist-action" title="Отменить (Ctrl/Cmd+Z)" @click="TtApp.undo()">
            Отменить
          </button>
          <button type="button" class="artist-action" title="Повторить (Ctrl/Cmd+Shift+Z)" @click="TtApp.redo()">
            Повторить
          </button>
        </div>

        <div class="artist-layers-head">
          <div class="artist-section-label">
            Слои
          </div>
          <span class="artist-layers-count">
            {{ TtApp.state.session.drawing.layers.length }} / {{ TtApp.state.session.drawing.maxLayers }}
          </span>
          <button
            type="button"
            class="artist-plus"
            :disabled="TtApp.state.session.drawing.layers.length >= TtApp.state.session.drawing.maxLayers"
            title="Новый слой — Ctrl/Cmd+N (добавится выше активного)"
            @click="TtApp.addDrawingLayer()"
          >
            +
          </button>
        </div>
        <div class="artist-layer-list">
          <div
            v-for="(layer, layerIndex) in artLayers"
            :key="layer.id"
            class="artist-layer"
            :class="{ 'artist-layer--active': layer.id === TtApp.state.activeDrawingLayerId }"
            @pointerdown="TtApp.setActiveDrawingLayer(layer.id)"
          >
            <div class="artist-layer__top">
              <input
                type="checkbox"
                class="artist-layer__visible"
                :checked="layer.visible"
                title="Видимость слоя"
                @change="onDrawingLayerVisibilityChange(layer.id, $event)"
              >
              <input
                class="artist-layer__name"
                :value="layer.name"
                maxlength="40"
                aria-label="Имя слоя"
                @change="renameDrawingLayer(layer.id, $event)"
              >
              <button
                type="button"
                class="artist-layer__icon"
                title="Переместить слой выше"
                :disabled="layerIndex === 0"
                @click.stop="TtApp.moveDrawingLayer(layer.id, 'up')"
              >
                ↑
              </button>
              <button
                type="button"
                class="artist-layer__icon"
                title="Переместить слой ниже"
                :disabled="layerIndex === artLayers.length - 1"
                @click.stop="TtApp.moveDrawingLayer(layer.id, 'down')"
              >
                ↓
              </button>
              <button
                type="button"
                class="artist-layer__icon artist-layer__delete"
                title="Удалить слой (базовый удалить нельзя)"
                :disabled="!TtApp.canRemoveDrawingLayer(layer.id)"
                @click.stop="TtApp.removeDrawingLayer(layer.id)"
              >
                ×
              </button>
            </div>
            <label class="artist-layer__opacity">
              <span>Прозрачность</span>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                :value="Math.round(layer.opacity * 100)"
                @input="setDrawingLayerOpacity(layer.id, $event)"
              >
              <b>{{ Math.round(layer.opacity * 100) }}%</b>
            </label>
          </div>
        </div>
        <div class="artist-note">
          Базовый слой остаётся всегда. Остальные слои можно удалить вместе с содержимым.
        </div>
      </aside>
    </div>

    <aside
      v-if="TtApp.state.session && isHost && gameInterfaceVisible"
      class="master-drawer"
      :class="{ 'master-drawer--open': showSettings }"
    >
      <div class="master-drawer__panel">
        <div class="master-drawer__scroll">
          <fieldset
            class="settings-body"
            :class="{ 'settings-body--readonly': !isHost }"
            :disabled="!isHost"
          >
            <div v-if="!isHost" class="readonly-hint">
              Настройки изменяет только мастер стола
            </div>

            <details class="drawer-accordion" open>
              <summary class="drawer-accordion__summary">
                <span class="drawer-accordion__label">Сессия</span>
                <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
              </summary>
              <div class="drawer-accordion__body">
                <div class="session-actions">
                  <UiButton theme="tabletop" :disabled="sessionBusy" @click="saveCurrentSession">
                    <AppIcon name="download" :size="14" />
                    Сохранить сессию
                  </UiButton>
                  <UiButton theme="tabletop" :disabled="sessionBusy" @click="toggleSessionLoader">
                    <AppIcon name="upload" :size="14" />
                    Загрузить сессию
                  </UiButton>
                </div>
                <div v-if="showLoadSessions" class="saved-sessions">
                  <div v-if="savedSessions.length === 0" class="empty-hint">
                    Сохранённых сессий нет
                  </div>
                  <button
                    v-for="savedSession in savedSessions"
                    :key="savedSession.id"
                    type="button"
                    class="saved-session"
                    @click="requestSessionLoad(savedSession)"
                  >
                    <span class="saved-session__name">{{ savedSession.name }}</span>
                    <span class="saved-session__date">{{ formatSessionDate(savedSession.updatedAt) }}</span>
                  </button>
                </div>
              </div>
            </details>

            <details class="drawer-accordion">
              <summary class="drawer-accordion__summary">
                <span class="drawer-accordion__label">Игроки</span>
                <span class="players-count">
                  {{ TtApp.state.session.playerSlots.filter(slot => slot.peerId).length }} / 10
                </span>
                <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
              </summary>
              <div class="drawer-accordion__body">
                <div class="players-panel">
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
              </div>
            </details>

            <details class="drawer-accordion">
              <summary class="drawer-accordion__summary">
                <span class="drawer-accordion__label">Стол</span>
                <span class="players-count">
                  {{ TtApp.state.session.worldSize.x }}×{{ TtApp.state.session.worldSize.y }}
                </span>
                <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
              </summary>
              <div class="drawer-accordion__body">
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
              </div>
            </details>

            <details class="drawer-accordion">
              <summary class="drawer-accordion__summary">
                <span class="drawer-accordion__label">Освещение</span>
                <span class="players-count">
                  {{ TtApp.state.session.lighting.enabled
                    ? `${TtApp.state.session.lighting.lights.filter(light => light.enabled).length} вкл.`
                    : 'выкл.' }}
                </span>
                <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
              </summary>
              <div class="drawer-accordion__body">
                <div class="color-row">
                  <span class="field-label">Включить освещение</span>
                  <UiToggle
                    :model-value="TtApp.state.session.lighting.enabled"
                    theme="tabletop"
                    @update:model-value="(value: boolean) => updateLighting({ enabled: value })"
                  />
                </div>

                <div class="field-group">
                  <UiSlider
                    label="Базовая яркость"
                    :model-value="TtApp.state.session.lighting.ambient"
                    theme="tabletop"
                    :min="0"
                    :max="100"
                    :step="1"
                    @update:model-value="(value: number) => updateLighting({ ambient: value })"
                  />
                </div>

                <div class="field-group">
                  <UiSlider
                    label="Сэмплов на тень"
                    :model-value="TtApp.state.session.lighting.shadowSamples ?? 64"
                    theme="tabletop"
                    :min="8"
                    :max="160"
                    :step="1"
                    unit=""
                    @update:model-value="(value: number) => updateLighting({ shadowSamples: value })"
                  />
                </div>

                <div v-if="TtApp.state.session.lighting.enabled" class="light-list">
                  <div
                    v-for="(light, index) in TtApp.state.session.lighting.lights"
                    :key="light.id"
                    class="light-card"
                  >
                    <div class="section-header">
                      <span class="settings-title">Лампа {{ index + 1 }}</span>
                      <UiToggle
                        :model-value="light.enabled"
                        theme="tabletop"
                        @update:model-value="(value: boolean) => updateLight(index, { enabled: value })"
                      />
                    </div>

                    <div class="grid-2">
                      <div class="field-group">
                        <UiSlider
                          label="X"
                          :model-value="light.x"
                          theme="tabletop"
                          :min="-TtApp.state.session.worldSize.x * 0.5"
                          :max="TtApp.state.session.worldSize.x * 1.5"
                          :step="0.5"
                          unit=""
                          @update:model-value="(value: number) => updateLight(index, { x: value })"
                        />
                      </div>
                      <div class="field-group">
                        <UiSlider
                          label="Y"
                          :model-value="light.y"
                          theme="tabletop"
                          :min="-TtApp.state.session.worldSize.y * 0.5"
                          :max="TtApp.state.session.worldSize.y * 1.5"
                          :step="0.5"
                          unit=""
                          @update:model-value="(value: number) => updateLight(index, { y: value })"
                        />
                      </div>
                    </div>

                    <div class="grid-2">
                      <div class="field-group">
                        <UiSlider
                          label="Высота"
                          :model-value="light.height"
                          theme="tabletop"
                          :min="4"
                          :max="100"
                          :step="1"
                          unit=""
                          @update:model-value="(value: number) => updateLight(index, { height: value })"
                        />
                      </div>
                      <div class="field-group">
                        <UiSlider
                          label="Сила света"
                          :model-value="light.power"
                          theme="tabletop"
                          :min="0"
                          :max="100"
                          :step="1"
                          @update:model-value="(value: number) => updateLight(index, { power: value })"
                        />
                      </div>
                    </div>

                    <div class="color-row">
                      <span class="field-label">Цвет света</span>
                      <input
                        :value="light.color"
                        type="color"
                        class="color-picker"
                        @input="setLightColor(index, $event)"
                      >
                    </div>

                    <div class="field-group">
                      <span class="field-label">Мерцание</span>
                      <UiSelect
                        :model-value="light.flicker"
                        theme="tabletop"
                        :options="LIGHT_FLICKER_OPTIONS"
                        @update:model-value="(value) => setLightFlicker(index, value)"
                      />
                    </div>

                    <div v-if="light.flicker !== 'steady'" class="field-group">
                      <UiSlider
                        label="Скорость мерцания"
                        :model-value="light.flickerSpeed"
                        theme="tabletop"
                        :min="0"
                        :max="4"
                        :step="0.1"
                        unit="×"
                        @update:model-value="(value: number) => updateLight(index, { flickerSpeed: value })"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </details>

            <details class="drawer-accordion">
              <summary class="drawer-accordion__summary">
                <span class="drawer-accordion__label">Поля и паки</span>
                <span class="players-count">{{ TtApp.state.session.fields.length }} пол.</span>
                <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
              </summary>
              <div class="drawer-accordion__body">
                <!-- Секция игровых полей -->
                <div class="section-header">
                  <span class="settings-title">Игровые поля</span>
                  <div class="section-actions">
                    <UiButton theme="tabletop" @click="openEntityPicker">
                      Показать сущность
                    </UiButton>
                    <UiButton theme="tabletop" @click="openPackPicker">
                      + Пак
                    </UiButton>
                  </div>
                </div>

                <!-- Выбор одиночной сущности из сохранённых паков -->
                <div v-if="showEntityPicker" class="pack-picker entity-picker-row">
                  <UiSelect
                    v-model="singleEntityChoice"
                    theme="tabletop"
                    :options="singleEntityOptions"
                    placeholder="Выберите сущность"
                  />
                  <UiButton
                    theme="tabletop"
                    :disabled="!singleEntityChoice"
                    @click="handleSpawnSingleEntity"
                  >
                    Вывести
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
              </div>
            </details>

            <details class="drawer-accordion">
              <summary class="drawer-accordion__summary">
                <span class="drawer-accordion__label">Фреймы</span>
                <span class="players-count">{{ TtApp.state.session.frames.length }} фр.</span>
                <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
              </summary>
              <div class="drawer-accordion__body">
                <div class="section-header">
                  <span class="settings-title">Текст и изображения на столе</span>
                  <UiButton theme="tabletop" @click="handleCreateFrame">
                    + Фрейм
                  </UiButton>
                </div>
                <div class="empty-hint">
                  Создайте фрейм, выберите его на столе и нажмите Ctrl/Cmd+V.
                  Текст сразу запекается в изображение; заменить содержимое можно только новой вставкой.
                </div>
                <div v-if="TtApp.state.session.frames.length > 0" class="fields-list">
                  <div
                    v-for="frame in TtApp.state.session.frames"
                    :key="frame.instanceId"
                    class="list-item-row"
                    :class="{ active: selectedFrame?.instanceId === frame.instanceId }"
                    @click="selectFrame(frame.instanceId)"
                  >
                    <span class="item-name">
                      {{ frame.name }} · {{ frame.size.x }}×{{ frame.size.y }}
                      {{ frame.contentType === 'text' ? (frame.text ? '· текст' : '· пусто') : '· изображение' }}
                    </span>
                    <button class="delete-btn" @click.stop="TtApp.removeFrame(frame.instanceId)">
                      ×
                    </button>
                  </div>
                </div>
                <div v-if="selectedFrame" class="selected-field-controls">
                  <div class="color-row">
                    <span class="field-label">Цвет фрейма</span>
                    <input
                      type="color"
                      class="color-picker"
                      :value="selectedFrame.color"
                      @input="setFrameColor"
                    >
                  </div>
                  <div class="grid-2">
                    <label class="field-group">
                      <span class="field-label">Ширина (юниты)</span>
                      <input
                        type="number"
                        min="1"
                        max="200"
                        step="1"
                        class="num-input"
                        :value="selectedFrame.size.x"
                        @change="setFrameSize('x', $event)"
                      >
                    </label>
                    <label class="field-group">
                      <span class="field-label">Высота (юниты)</span>
                      <input
                        type="number"
                        min="1"
                        max="200"
                        step="1"
                        class="num-input"
                        :value="selectedFrame.size.y"
                        @change="setFrameSize('y', $event)"
                      >
                    </label>
                  </div>
                  <div class="empty-hint">
                    {{ selectedFrame.contentType === 'text'
                      ? (selectedFrame.text ? 'Текст запечён. Замена — новой вставкой текста.' : 'Пусто. Вставьте изображение или текст через Ctrl/Cmd+V.')
                      : 'Изображение вставлено. Замена — новой вставкой.' }}
                  </div>
                </div>
              </div>
            </details>

            <details class="drawer-accordion">
              <summary class="drawer-accordion__summary">
                <span class="drawer-accordion__label">Сетка</span>
                <span class="players-count">
                  {{ TtApp.state.session.grid.enabled ? 'вкл' : 'выкл' }}
                </span>
                <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
              </summary>
              <div class="drawer-accordion__body">
                <div class="color-row">
                  <span class="field-label">Показывать сетку</span>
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
              </div>
              <details class="drawer-accordion">
                <summary class="drawer-accordion__summary">
                  <span class="drawer-accordion__label">Рисование</span>
                  <span class="players-count">
                    {{ TtApp.state.session.drawing.layers.length }} / {{ TtApp.state.session.drawing.maxLayers }} слоёв
                  </span>
                  <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
                </summary>
                <div class="drawer-accordion__body">
                  <div class="field-group">
                    <span class="field-label">
                      Максимум слоёв (включая базовый): 1–{{ DRAWING_MAX_LAYERS_LIMIT }}
                    </span>
                    <input
                      type="number"
                      min="1"
                      :max="DRAWING_MAX_LAYERS_LIMIT"
                      class="num-input"
                      :value="TtApp.state.session.drawing.maxLayers"
                      @change="setMaxDrawingLayers"
                    >
                  </div>
                  <div class="empty-hint">
                    Базовый слой «Основной» неделимый и не удаляется. Новые слои создаются
                    кнопкой «+» в панели художника; порядок меняется стрелками.
                  </div>
                </div>
              </details>
            </details>
          </fieldset>
        </div>
      </div>
    </aside>
    <TabletopPlayerStrip v-if="TtApp.state.session && gameInterfaceVisible" />
    <UiDialog
      v-model="loadConfirmOpen"
      theme="tabletop"
      title="Загрузить сессию?"
    >
      <div class="load-confirm">
        <p>
          Загрузить «{{ pendingSessionLoad?.name || 'Без названия' }}»?
          Текущее состояние стола будет заменено.
        </p>
        <div class="load-confirm__actions">
          <UiButton theme="tabletop" @click="loadConfirmOpen = false">
            Отмена
          </UiButton>
          <UiButton theme="tabletop" variant="primary" @click="confirmSessionLoad">
            Загрузить
          </UiButton>
        </div>
      </div>
    </UiDialog>
    <HandTray v-if="gameInterfaceVisible" />
    <DicePanel v-if="gameInterfaceVisible" />
    <ChipBattleInspector v-if="gameInterfaceVisible" />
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

.tabletop-canvas--paint,
.tabletop-canvas--paint:active {
  cursor: crosshair;
}

.artist-interface {
  position: absolute;
  inset: 0;
  z-index: 27;
  pointer-events: none;
}

.artist-dock {
  position: absolute;
  top: 12px;
  bottom: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 220px;
  padding: 10px;
  overflow-y: auto;
  pointer-events: auto;
  background-color: color-mix(in srgb, var(--tt-surface) 92%, transparent);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-md);
  backdrop-filter: blur(8px);
  font-size: var(--text-xs);
}

.artist-dock--left {
  left: 12px;
}

.artist-dock--right {
  right: 12px;
}

.artist-dock__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--text-sm);
}

.artist-exit,
.artist-action,
.artist-tool {
  color: var(--tt-text);
  background: transparent;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  font-size: var(--text-xs);
  cursor: pointer;
}

.artist-exit {
  padding: 3px 7px;
}

.artist-exit:hover,
.artist-action:hover,
.artist-tool:hover {
  background: var(--tt-surface-hover);
}

.artist-section-label {
  margin-top: 4px;
  color: var(--tt-text-muted, var(--tt-text));
  font-size: 10px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.artist-tool-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
}

.artist-tool {
  padding: 5px 7px;
}

.artist-tool--active {
  color: var(--tt-surface);
  background: var(--tt-text);
  border-color: var(--tt-text);
}

.artist-tool--active:hover {
  background: var(--tt-text);
}

.artist-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.artist-field > span {
  display: flex;
  justify-content: space-between;
  gap: 6px;
}

.artist-field b {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.artist-field input[type='range'] {
  width: 100%;
  accent-color: var(--tt-accent, #5da7ff);
}

.artist-field input[type='color'] {
  width: 30px;
  height: 24px;
  padding: 0;
  border: 1px solid var(--tt-border);
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
}

.artist-field input:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.artist-color-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.artist-color-row code {
  color: var(--tt-text-muted, var(--tt-text));
  font-size: 11px;
}

.artist-history {
  display: flex;
  gap: 4px;
}

.artist-action {
  flex: 1;
  padding: 5px 4px;
}

.artist-layers-head {
  display: flex;
  align-items: center;
  gap: 5px;
}

.artist-layers-head .artist-section-label {
  flex: 1;
  margin-top: 0;
}

.artist-layers-count {
  color: var(--tt-text-muted, var(--tt-text));
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.artist-plus {
  width: 23px;
  height: 23px;
  padding: 0;
  color: var(--tt-text);
  background: transparent;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}

.artist-plus:hover:not(:disabled) {
  background: var(--tt-surface-hover);
}

.artist-plus:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.artist-layer-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.artist-layer {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 6px;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.artist-layer--active {
  background: color-mix(in srgb, var(--tt-accent, #5da7ff) 20%, transparent);
  border-color: var(--tt-accent, #5da7ff);
}

.artist-layer__top {
  display: flex;
  align-items: center;
  gap: 3px;
}

.artist-layer__visible {
  flex: none;
  accent-color: var(--tt-accent, #5da7ff);
}

.artist-layer__name {
  flex: 1;
  min-width: 0;
  padding: 2px 4px;
  color: var(--tt-text);
  background: transparent;
  border: 1px solid transparent;
  border-radius: 3px;
  font-size: var(--text-xs);
}

.artist-layer__name:focus {
  outline: none;
  background: var(--tt-surface);
  border-color: var(--tt-border);
}

.artist-layer__icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  color: var(--tt-text);
  background: transparent;
  border: 1px solid transparent;
  border-radius: 3px;
  font-size: 12px;
  cursor: pointer;
}

.artist-layer__icon:hover:not(:disabled) {
  background: var(--tt-surface-hover);
}

.artist-layer__icon:disabled {
  opacity: 0.25;
  cursor: not-allowed;
}

.artist-layer__delete:hover:not(:disabled) {
  color: #ff776b;
}

.artist-layer__opacity {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--tt-text-muted, var(--tt-text));
  font-size: 10px;
}

.artist-layer__opacity input {
  flex: 1;
  min-width: 0;
  width: 100%;
  accent-color: var(--tt-accent, #5da7ff);
}

.artist-layer__opacity b {
  min-width: 28px;
  text-align: right;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.artist-clear-selection {
  width: 100%;
  flex: none;
}

.artist-note,
.artist-hint {
  color: var(--tt-text-muted, var(--tt-text));
  font-size: 11px;
  line-height: 1.4;
}

.artist-hint {
  padding: 7px;
  border-left: 2px solid #58aaff;
  background-color: color-mix(in srgb, #58aaff 10%, transparent);
}

.tabletop-topbar {
  position: absolute;
  top: 10px;
  left: 14px;
  z-index: 26;
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.master-label-button {
  padding: 0;
  color: var(--tt-text);
  font: inherit;
  font-size: clamp(22px, 2.1vw, 30px);
  font-weight: 800;
  line-height: 1;
  letter-spacing: 0.03em;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.35);
  background: transparent;
  border: 0;
  opacity: 0.72;
  cursor: pointer;
  transition: opacity 150ms ease;
}

.master-label-button:hover,
.master-label-button[aria-expanded='true'] {
  opacity: 1;
}

.fullscreen-icon-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 27px;
  height: 27px;
  padding: 4px;
  color: var(--tt-text);
  background: transparent;
  border: 0;
  border-radius: var(--tt-radius-sm);
  opacity: 0.38;
  cursor: pointer;
  transition:
    opacity 150ms ease,
    background-color 150ms ease;
}

.fullscreen-icon-button:hover {
  opacity: 0.95;
  background-color: color-mix(in srgb, var(--tt-surface) 55%, transparent);
}

.master-drawer {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 20;
  display: flex;
  width: min(360px, calc(100% - 16px));
  color: var(--tt-text);
  transform: translateX(-100%);
  transition: transform 220ms ease;
}

.master-drawer--open {
  transform: translateX(0);
}

.master-drawer__panel {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background-color: var(--tt-surface);
  border-right: 1px solid var(--tt-border);
  box-shadow: var(--tt-shadow-md);
}

.master-drawer__scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 48px 12px 16px;
}

.drawer-accordion {
  border-bottom: 1px solid var(--tt-border);
}

.drawer-accordion__summary {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 11px 4px;
  color: var(--tt-text);
  font-size: var(--text-sm);
  font-weight: 600;
  list-style: none;
  cursor: pointer;
  user-select: none;
}

.drawer-accordion__summary::-webkit-details-marker {
  display: none;
}

.drawer-accordion__label {
  flex: 1;
}

.drawer-accordion__chevron {
  flex-shrink: 0;
  color: var(--tt-text-muted);
  transition: transform 150ms ease;
}

.drawer-accordion[open] > .drawer-accordion__summary .drawer-accordion__chevron {
  transform: rotate(90deg);
}

.drawer-accordion__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: 2px 2px 14px;
}

.session-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.session-actions > * {
  flex: 1 1 130px;
}

.saved-sessions {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 180px;
  overflow-y: auto;
  padding: 4px;
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.saved-session {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  width: 100%;
  padding: 7px 8px;
  color: var(--tt-text);
  font: inherit;
  text-align: left;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.saved-session:hover {
  background-color: var(--tt-surface-hover);
  border-color: var(--tt-border);
}

.saved-session__name {
  font-size: var(--text-xs);
  font-weight: 600;
}

.saved-session__date {
  font-size: 10px;
  color: var(--tt-text-muted);
}

.load-confirm {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.load-confirm p {
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.45;
  color: var(--tt-text);
}

.load-confirm__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-xs);
}

.section-actions {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.entity-picker-row {
  flex-direction: row;
  align-items: center;
}

.settings-body {
  display: flex;
  flex-direction: column;
  gap: 0;
  min-width: 0;
  min-inline-size: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.section-divider {
  height: 1px;
  background-color: var(--tt-border);
  margin: var(--space-xs) 0;
}

.light-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.light-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-sm);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  background-color: var(--tt-bg);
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
