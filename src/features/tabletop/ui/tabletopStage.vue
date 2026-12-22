<script setup vapor lang="ts">
import type { PlacedField, TabletopFrame, TabletopGrid, TabletopLightingConfig, TabletopLightSettings, TabletopSession, TabletopStagingConfig } from '@/features/tabletop/types/session'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiNumberInput from '@/components/ui/UiNumberInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import UiToggle from '@/components/ui/UiToggle.vue'
import { useToast } from '@/composables/useToast'
import { useCallStore } from '@/features/call/store'
import { DRAWING_MAX_LAYERS_LIMIT, MAX_DRAWING_BRUSH_SIZE, MIN_DRAWING_BRUSH_SIZE } from '@/features/drawing/model/drawing'
import { TtApp } from '@/features/tabletop/engine/app'
import { isTypingTarget } from '@/features/tabletop/engine/hotkeys'
import { ensureReferenceGamepacks } from '@/features/tabletop/engine/referencePacks'
import { dungeonEditor } from '@/features/tabletop/model/dungeonEditor'
import { DEFAULT_SHADOW_SAMPLES, LIGHT_FLICKER_OPTIONS, SHADOW_SAMPLES_MAX, SHADOW_SAMPLES_MIN } from '@/features/tabletop/model/lighting'
import { notifyTabletopSessionReloaded } from '@/features/tabletop/net/session'
import ChipBattleInspector from '@/features/tabletop/ui/ChipBattleInspector.vue'
import DicePanel from '@/features/tabletop/ui/DicePanel.vue'
import { drawDungeonOverlay } from '@/features/tabletop/ui/dungeonOverlay'
import FrameContentDialog from '@/features/tabletop/ui/FrameContentDialog.vue'
import FrameEditorDialog from '@/features/tabletop/ui/FrameEditorDialog.vue'
import HandTray from '@/features/tabletop/ui/HandTray.vue'
import TabletopAddEntitiesDialog from '@/features/tabletop/ui/TabletopAddEntitiesDialog.vue'
import TabletopBattleDrawer from '@/features/tabletop/ui/TabletopBattleDrawer.vue'
import TabletopBattleHud from '@/features/tabletop/ui/TabletopBattleHud.vue'
import TabletopBattleTop from '@/features/tabletop/ui/TabletopBattleTop.vue'
import TabletopChipKitsDialog from '@/features/tabletop/ui/TabletopChipKitsDialog.vue'
import TabletopContextMenu from '@/features/tabletop/ui/TabletopContextMenu.vue'
import TabletopDungeonPanel from '@/features/tabletop/ui/TabletopDungeonPanel.vue'
import TabletopHelpPanel from '@/features/tabletop/ui/TabletopHelpPanel.vue'
import TabletopHeroChipDialog from '@/features/tabletop/ui/TabletopHeroChipDialog.vue'
import TabletopModeSwitch from '@/features/tabletop/ui/TabletopModeSwitch.vue'
import TabletopPingLayer from '@/features/tabletop/ui/TabletopPingLayer.vue'
import TabletopPlayerStrip from '@/features/tabletop/ui/TabletopPlayerStrip.vue'
import TabletopRulerToolbar from '@/features/tabletop/ui/TabletopRulerToolbar.vue'
import TabletopTimerDock from '@/features/tabletop/ui/TabletopTimerDock.vue'
import { localeState, t } from '@/i18n'
import { tabletopDbService } from '@/services/db/apps/tabletopDb'
import { useUserStore } from '@/store/useUserStore'

const viewportRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const dungeonOverlayRef = ref<HTMLCanvasElement | null>(null)
let dungeonOverlayFrame = 0
const showSettings = ref(false)
const showAddEntitiesDialog = ref(false)
const showKitsDialog = ref(false)
const framePasteBusy = ref(false)
const showLoadSessions = ref(false)
const savedSessions = ref<TabletopSession[]>([])
const selectedFieldId = ref<string | null>(null)
const sessionBusy = ref(false)
const loadConfirmOpen = ref(false)
const pendingSessionLoad = ref<TabletopSession | null>(null)
const callStore = useCallStore()
const userStore = useUserStore()
const toast = useToast()
const gameInterfaceVisible = computed(() => TtApp.state.activeTool !== 'paint')
const artInterfaceVisible = computed(() => TtApp.state.activeTool === 'paint')
const artLayers = computed(() => [
  ...(TtApp.state.session?.drawing.layers ?? []),
].reverse())
const artistUsesColor = computed(() => ['pencil', 'fill'].includes(TtApp.state.drawingTool))
const artistUsesBrushSize = computed(() => ['pencil', 'eraser', 'smudge'].includes(TtApp.state.drawingTool))
const artistUsesOpacity = computed(() => ['pencil', 'eraser', 'smudge', 'fill'].includes(TtApp.state.drawingTool))
const artistUsesStabilization = computed(() => ['pencil', 'eraser', 'smudge'].includes(TtApp.state.drawingTool))
const artistUsesPenPressure = computed(() => ['pencil', 'eraser', 'smudge'].includes(TtApp.state.drawingTool))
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
function frameSideSummary(frame: TabletopFrame): string {
  const side = frame.isFlipped ? frame.back : frame.front
  if (side.contentType === 'text') {
    return side.text
      ? t('tabletop.text')
      : t('tabletop.empty')
  }
  if (side.contentType === 'image')
    return t('tabletop.image')
  return t('tabletop.empty')
}

const connectedPlayers = computed(() => {
  const profile = userStore.profile.value
  const list = profile
    ? [
        { peerId: profile.id, nickname: profile.nickname, avatarId: profile.avatarId },
      ]
    : []
  for (const peer of Object.values(callStore.state.peers)) {
    if (peer.nickname === t('call.connection'))
      continue
    if (!list.some(item => item.peerId === peer.peerId))
      list.push({ peerId: peer.peerId, nickname: peer.nickname, avatarId: peer.avatarId })
  }
  return list
})

function handleMasterPanelKey(e: KeyboardEvent) {
  if (e.code !== 'Tab' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey)
    return
  if (!isHost.value || !TtApp.state.session || !gameInterfaceVisible.value || isTypingTarget(e.target))
    return
  e.preventDefault()
  toggleSettings()
}

function releaseNonTextControlFocus(event: Event) {
  const target = event.target
  if (!(target instanceof HTMLElement))
    return
  if (target instanceof HTMLInputElement) {
    if ([
      'range',
      'checkbox',
      'radio',
      'color',
      'file',
    ].includes(target.type)) {
      target.blur()
    }
  }
  else if (target instanceof HTMLSelectElement) {
    target.blur()
  }
}

function openOwnAvatarVoiceChanger() {
  callStore.openVoiceChangerModal()
}

function drawDungeonOverlayFrame() {
  const canvas = dungeonOverlayRef.value
  if (canvas) {
    const rect = canvas.getBoundingClientRect()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const w = Math.max(1, Math.round(rect.width * dpr))
    const h = Math.max(1, Math.round(rect.height * dpr))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawDungeonOverlay(ctx, rect.width, rect.height)
    }
  }
  dungeonOverlayFrame = requestAnimationFrame(drawDungeonOverlayFrame)
}

onMounted(async () => {
  window.addEventListener('paste', handleFramePaste)
  window.addEventListener('keydown', handleMasterPanelKey)
  document.addEventListener('change', releaseNonTextControlFocus)
  TtApp.onLocalAvatarClick = openOwnAvatarVoiceChanger
  TtApp.setViewportElement(viewportRef.value)
  dungeonOverlayFrame = requestAnimationFrame(drawDungeonOverlayFrame)
  await ensureReferenceGamepacks()
  if (canvasRef.value) {
    TtApp.mount(canvasRef.value)
  }
})

onUnmounted(() => {
  if (dungeonOverlayFrame)
    cancelAnimationFrame(dungeonOverlayFrame)
  dungeonOverlayFrame = 0
  window.removeEventListener('paste', handleFramePaste)
  window.removeEventListener('keydown', handleMasterPanelKey)
  document.removeEventListener('change', releaseNonTextControlFocus)
  if (TtApp.onLocalAvatarClick === openOwnAvatarVoiceChanger)
    TtApp.onLocalAvatarClick = undefined
  TtApp.unmount()
})

function toggleSettings() {
  showSettings.value = !showSettings.value
}

function formatSessionDate(timestamp: number): string {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime()))
    return ''
  return date.toLocaleString(localeState.current, {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function setBrushNumber(field: 'size' | 'hardness' | 'opacity' | 'stabilization' | 'pressure', event: Event) {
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
    toast.show(t('tabletop.session_saved'), 'success')
  }
  catch (error) {
    console.error('[Tabletop] Не удалось сохранить сессию:', error)
    toast.show(t('tabletop.failed_to_save_session'), 'error')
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
    toast.show(t('tabletop.failed_to_open_session_list'), 'error')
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
      userStore.profile.value?.nickname ?? t('call.gm'),
      userStore.profile.value?.avatarId ?? 'dog',
    )) {
      throw new Error(t('tabletop.incorrect_saved_session'))
    }
    notifyTabletopSessionReloaded()
    selectedFieldId.value = null
    showAddEntitiesDialog.value = false
    showLoadSessions.value = false
    showSettings.value = false
    pendingSessionLoad.value = null
    toast.show(t('tabletop.session_loaded'), 'success')
  }
  catch (error) {
    console.error('[Tabletop] Не удалось загрузить сессию:', error)
    toast.show(t('tabletop.failed_to_load_session'), 'error')
  }
  finally {
    sessionBusy.value = false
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

function setFrameSize(axis: 'x' | 'y', value: number) {
  const frame = selectedFrame.value
  if (!frame)
    return
  if (!Number.isInteger(value) || value < 1 || value > 200)
    return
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
  if (event.defaultPrevented || framePasteBusy.value)
    return
  if (TtApp.state.activeTool !== 'hand')
    return
  const frame = selectedFrame.value
  if (!frame || isTextEditingTarget(event.target) || !TtApp.canEditFrame(frame))
    return
  const sideKey: 'front' | 'back' = frame.isFlipped ? 'back' : 'front'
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
      const applied = await TtApp.pasteFrameImage(frame.instanceId, file, sideKey)
      if (applied)
        toast.show(t('tabletop.the_image_is_inserted_into_the_frame'), 'success')
      else
        toast.show(t('tabletop.failed_to_insert_image'), 'error')
    }
    else {
      const applied = await TtApp.pasteFrameText(frame.instanceId, text, sideKey)
      if (applied)
        toast.show(t('tabletop.text_inserted_into_frame'), 'success')
      else
        toast.show(t('tabletop.failed_to_paste_text'), 'error')
    }
  }
  catch (error) {
    console.error('[Tabletop] Не удалось вставить содержимое во фрейм:', error)
    toast.show(error instanceof Error
      ? error.message
      : t('tabletop.failed_to_paste_content'), 'error')
  }
  finally {
    framePasteBusy.value = false
  }
}

type EnvironmentPatch = Partial<Pick<TabletopSession, 'worldSize' | 'baseColor' | 'outColor' | 'lighting'>> & {
  grid?: Partial<TabletopGrid>
  staging?: Partial<TabletopStagingConfig>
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

function setAmbientLightColor(event: Event) {
  const value = (event.target as HTMLInputElement).value
  if (/^#[0-9a-f]{6}$/i.test(value))
    updateLighting({ ambientColor: value })
}

function setLightFlicker(index: number, value: string | number | undefined) {
  if (typeof value === 'string') {
    updateLight(index, { flicker: value as TabletopLightSettings['flicker'] })
  }
}

const stagingCellLimit = computed(() => {
  const session = TtApp.state.session
  if (!session)
    return 1
  const unit = session.grid.cellUnits > 0
    ? session.grid.cellUnits
    : 1
  const along = session.staging.axis === 'y'
    ? session.worldSize.y
    : session.worldSize.x
  return Math.max(1, Math.floor(along / unit))
})

function updateStaging(patch: Partial<TabletopStagingConfig>) {
  updateEnvironment({ staging: patch })
}

function setStagingCells(value: number) {
  updateStaging({
    cells: Math.max(1, Math.min(stagingCellLimit.value, Math.round(value))),
  })
}

function setStagingBorderColor(event: Event) {
  const value = (event.target as HTMLInputElement).value
  if (/^#[0-9a-f]{6}$/i.test(value))
    updateStaging({ borderColor: value })
}

function setStagingBoxColor(event: Event) {
  const value = (event.target as HTMLInputElement).value
  if (/^#[0-9a-f]{6}$/i.test(value))
    updateStaging({ boxColor: value })
}

function setStagingLabel(event: Event) {
  const value = (event.target as HTMLInputElement).value
  updateStaging({
    label: value.slice(0, 40),
  })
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
      :class="{
        'tabletop-canvas--paint': TtApp.state.activeTool === 'paint',
        'tabletop-canvas--frame-create': TtApp.state.frameCreateMode,
      }"
    />
    <canvas ref="dungeonOverlayRef" class="tabletop-dungeon-overlay" />
    <div v-if="!TtApp.state.session" class="tabletop-waiting">
      {{ t('tabletop.waiting_for_table_status') }}
    </div>
    <TabletopPingLayer v-if="TtApp.state.session" v-show="gameInterfaceVisible" />

    <div v-if="TtApp.state.session" class="tabletop-topbar">
      <button
        v-if="isHost && gameInterfaceVisible"
        type="button"
        class="master-label-button"
        :aria-expanded="showSettings"
        aria-keyshortcuts="Tab"
        :title="t('tabletop.toggle_master_panel')"
        @click="toggleSettings"
      >
        {{ t('call.gm') }}
      </button>
      <TabletopModeSwitch />
      <button
        v-if="isHost && gameInterfaceVisible"
        type="button"
        class="tabletop-kits-button"
        @click="showKitsDialog = true"
      >
        {{ t('tabletop.chip_kits') }}
      </button>
      <button
        type="button"
        class="fullscreen-icon-button"
        :title="t('tabletop.full_screen')"
        :aria-label="t('tabletop.full_screen')"
        @click="TtApp.toggleFullscreen"
      >
        <AppIcon name="maximize" :size="19" />
      </button>
    </div>

    <TabletopBattleTop v-if="TtApp.state.session && gameInterfaceVisible && TtApp.state.tabletopMode === 'rpg'" />
    <TabletopBattleHud v-if="TtApp.state.session && gameInterfaceVisible && TtApp.state.tabletopMode === 'rpg'" />
    <TabletopBattleDrawer v-if="TtApp.state.session && gameInterfaceVisible && TtApp.state.tabletopMode === 'rpg'" />

    <TabletopRulerToolbar v-if="TtApp.state.session && TtApp.state.activeTool !== 'paint' && !dungeonEditor.active" />
    <TabletopDungeonPanel v-if="TtApp.state.session && dungeonEditor.active" />

    <div
      v-if="TtApp.state.session && artInterfaceVisible"
      class="artist-interface"
    >
      <aside class="artist-dock artist-dock--left" @pointerdown.stop>
        <div class="artist-dock__head">
          <strong>{{ t('tabletop.artist') }}</strong>
          <button
            type="button"
            class="artist-exit"
            :title="t('tabletop.to_the_game_table_1')"
            @click="TtApp.setActiveTool('hand')"
          >
            {{ t('tabletop.to_the_table') }}
          </button>
        </div>

        <div class="artist-section-label">
          {{ t('tabletop.tool') }}
        </div>
        <div class="artist-tool-grid" role="group" :aria-label="t('tabletop.drawing_tools')">
          <button
            type="button"
            class="artist-tool"
            :class="{ 'artist-tool--active': TtApp.state.drawingTool === 'pencil' }"
            :title="t('tabletop.pencil_b')"
            @click="TtApp.setDrawingTool('pencil')"
          >
            {{ t('tabletop.pencil') }}
          </button>
          <button
            type="button"
            class="artist-tool"
            :class="{ 'artist-tool--active': TtApp.state.drawingTool === 'eraser' }"
            :title="t('tabletop.eraser_e')"
            @click="TtApp.setDrawingTool('eraser')"
          >
            {{ t('tabletop.eraser') }}
          </button>
          <button
            type="button"
            class="artist-tool"
            :class="{ 'artist-tool--active': TtApp.state.drawingTool === 'smudge' }"
            :title="t('tabletop.smudge_s_mixes_colors_under_the_brush')"
            @click="TtApp.setDrawingTool('smudge')"
          >
            {{ t('tabletop.smudge') }}
          </button>
          <button
            type="button"
            class="artist-tool"
            :class="{ 'artist-tool--active': TtApp.state.drawingTool === 'fill' }"
            :title="t('tabletop.fill_g_closed_area')"
            @click="TtApp.setDrawingTool('fill')"
          >
            {{ t('tabletop.fill') }}
          </button>
          <button
            type="button"
            class="artist-tool"
            :class="{ 'artist-tool--active': TtApp.state.drawingTool === 'lasso' }"
            :title="t('tabletop.lasso_l')"
            @click="TtApp.setDrawingTool('lasso')"
          >
            {{ t('tabletop.lasso') }}
          </button>
          <button
            type="button"
            class="artist-tool"
            :class="{ 'artist-tool--active': TtApp.state.drawingTool === 'eyedropper' }"
            :title="t('tabletop.eyedropper_i_pick_a_color_from_the_drawing')"
            @click="TtApp.setDrawingTool('eyedropper')"
          >
            {{ t('tabletop.eyedropper') }}
          </button>
        </div>
        <div class="artist-note">
          {{ t('tabletop.b_pencil_e_eraser_s_smear_g_fill_l_lasso_i_eyedropper_brush') }}
        </div>

        <div class="artist-section-label">
          {{ t('tabletop.color_and_brush') }}
        </div>
        <label class="artist-field artist-field--color">
          <span>{{ t('tabletop.color') }}</span>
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
          <span>{{ t('tabletop.size') }} <b>{{ Math.round(TtApp.state.drawingBrush.size) }}</b></span>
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
          <span>{{ t('tabletop.hardness') }} <b>{{ Math.round(TtApp.state.drawingBrush.hardness * 100) }}%</b></span>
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
          <span>{{ t('tabletop.opacity') }} <b>{{ Math.round(TtApp.state.drawingBrush.opacity * 100) }}%</b></span>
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
          <span>{{ t('tabletop.stabilization') }} <b>{{ Math.round((TtApp.state.drawingBrush.stabilization ?? 0) * 100) }}%</b></span>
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

        <label class="artist-field">
          <span>{{ t('tabletop.pen_pressure') }} <b>{{ Math.round((TtApp.state.drawingBrush.pressure ?? 1) * 100) }}%</b></span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            :value="TtApp.state.drawingBrush.pressure ?? 1"
            :disabled="!artistUsesPenPressure"
            @input="setBrushNumber('pressure', $event)"
          >
        </label>
        <div v-if="artistUsesPenPressure" class="artist-hint">
          {{ t('tabletop.pen_pressure_hint') }}
        </div>

        <label v-if="TtApp.state.drawingTool === 'fill'" class="artist-field">
          <span>{{ t('tabletop.fill_tolerance') }} <b>{{ Math.round(TtApp.state.drawingFillTolerance * 100) }}%</b></span>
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
          {{ t('tabletop.the_smear_blends_the_colors_of_the_existing_design_opacity') }}
        </div>
        <div v-if="TtApp.state.drawingTool === 'lasso'" class="artist-hint">
          {{ t('tabletop.circle_the_area_then_pull_inside_move_on_the_corner_handles') }}
        </div>
        <button
          type="button"
          class="artist-action artist-clear-selection"
          :title="t('tabletop.deselect_esc')"
          @click="TtApp.clearDrawingSelection()"
        >
          {{ t('tabletop.deselect') }}
        </button>
      </aside>

      <aside class="artist-dock artist-dock--right" @pointerdown.stop>
        <div class="artist-section-label">
          {{ t('tabletop.history') }}
        </div>
        <div class="artist-history">
          <button type="button" class="artist-action" :title="t('tabletop.undo_ctrl_cmd_z')" @click="TtApp.undo()">
            {{ t('tabletop.undo') }}
          </button>
          <button type="button" class="artist-action" :title="t('tabletop.redo_ctrl_cmd_shift_z')" @click="TtApp.redo()">
            {{ t('chat.redo') }}
          </button>
        </div>

        <div class="artist-layers-head">
          <div class="artist-section-label">
            {{ t('tabletop.layers') }}
          </div>
          <span class="artist-layers-count">
            {{ TtApp.state.session.drawing.layers.length }} / {{ TtApp.state.session.drawing.maxLayers }}
          </span>
          <button
            type="button"
            class="artist-plus"
            :disabled="TtApp.state.session.drawing.layers.length >= TtApp.state.session.drawing.maxLayers"
            :title="t('tabletop.new_layer_ctrl_cmd_n_will_be_added_above_the_active_one')"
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
                :title="t('tabletop.layer_visibility')"
                @change="onDrawingLayerVisibilityChange(layer.id, $event)"
              >
              <input
                class="artist-layer__name"
                :value="layer.name"
                maxlength="40"
                :aria-label="t('tabletop.layer_name')"
                @change="renameDrawingLayer(layer.id, $event)"
              >
              <button
                type="button"
                class="artist-layer__icon"
                :title="t('tabletop.move_layer_higher')"
                :disabled="layerIndex === 0"
                @click.stop="TtApp.moveDrawingLayer(layer.id, 'up')"
              >
                ↑
              </button>
              <button
                type="button"
                class="artist-layer__icon"
                :title="t('tabletop.move_layer_below')"
                :disabled="layerIndex === artLayers.length - 1"
                @click.stop="TtApp.moveDrawingLayer(layer.id, 'down')"
              >
                ↓
              </button>
              <button
                type="button"
                class="artist-layer__icon artist-layer__delete"
                :title="t('tabletop.delete_a_layer_the_base_layer_cannot_be_deleted')"
                :disabled="!TtApp.canRemoveDrawingLayer(layer.id)"
                @click.stop="TtApp.removeDrawingLayer(layer.id)"
              >
                ×
              </button>
            </div>
            <label class="artist-layer__opacity">
              <span>{{ t('tabletop.transparency') }}</span>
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
          {{ t('tabletop.the_base_layer_always_remains_the_remaining_layers_can_be') }}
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
              {{ t('tabletop.settings_can_only_be_changed_by_the_table_gm') }}
            </div>

            <details class="drawer-accordion" open>
              <summary class="drawer-accordion__summary">
                <span class="drawer-accordion__label">{{ t('tabletop.session') }}</span>
                <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
              </summary>
              <div class="drawer-accordion__body">
                <div class="session-actions">
                  <UiButton theme="tabletop" :disabled="sessionBusy" @click="saveCurrentSession">
                    <AppIcon name="download" :size="14" />
                    {{ t('tabletop.save_session') }}
                  </UiButton>
                  <UiButton theme="tabletop" :disabled="sessionBusy" @click="toggleSessionLoader">
                    <AppIcon name="upload" :size="14" />
                    {{ t('tabletop.load_session') }}
                  </UiButton>
                </div>
                <div v-if="showLoadSessions" class="saved-sessions">
                  <div v-if="savedSessions.length === 0" class="empty-hint">
                    {{ t('tabletop.there_are_no_saved_sessions') }}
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
                <span class="drawer-accordion__label">{{ t('tabletop.players') }}</span>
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
                          {{ t('tabletop.free') }}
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
                          {{ slot.nickname }} {{ t('tabletop.offline') }}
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
                          {{ t('tabletop.without_a_team') }}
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
                <span class="drawer-accordion__label">{{ t('tabletop.table') }}</span>
                <span class="players-count">
                  {{ TtApp.state.session.worldSize.x }}×{{ TtApp.state.session.worldSize.y }}
                </span>
                <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
              </summary>
              <div class="drawer-accordion__body">
                <!-- Размеры и цвета стола -->
                <div class="field-group">
                  <span class="field-label">{{ t('tabletop.width_2') }} {{ TtApp.state.session.worldSize.x }}</span>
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
                  <span class="field-label">{{ t('tabletop.height_2') }} {{ TtApp.state.session.worldSize.y }}</span>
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
                  <span class="field-label">{{ t('tabletop.table_color') }}</span>
                  <input
                    :value="TtApp.state.session.baseColor"
                    type="color"
                    class="color-picker"
                    @input="setEnvironmentColor('baseColor', $event)"
                  >
                </div>

                <div class="color-row">
                  <span class="field-label">{{ t('tabletop.background_color_world') }}</span>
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
                <span class="drawer-accordion__label">{{ t('tabletop.staging_zone') }}</span>
                <span class="players-count">
                  {{ TtApp.state.session.staging.enabled ? t('tabletop.on') : t('tabletop.off_2') }}
                </span>
                <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
              </summary>
              <div class="drawer-accordion__body">
                <div class="color-row">
                  <span class="field-label">{{ t('tabletop.enable_staging_zone') }}</span>
                  <UiToggle
                    :model-value="TtApp.state.session.staging.enabled"
                    theme="tabletop"
                    @update:model-value="(value: boolean) => updateStaging({ enabled: value })"
                  />
                </div>
                <template v-if="TtApp.state.session.staging.enabled">
                  <div class="grid-2">
                    <div class="field-group">
                      <span class="field-label">{{ t('tabletop.staging_cut_axis') }}</span>
                      <UiSelect
                        :model-value="TtApp.state.session.staging.axis"
                        theme="tabletop"
                        :options="[
                          { label: t('tabletop.staging_axis_x'), value: 'x' },
                          { label: t('tabletop.staging_axis_y'), value: 'y' },
                        ]"
                        @update:model-value="(value: string) => updateStaging({ axis: value === 'y' ? 'y' : 'x' })"
                      />
                    </div>
                    <div class="field-group">
                      <span class="field-label">{{ t('tabletop.staging_cells') }} {{ TtApp.state.session.staging.cells }}</span>
                      <UiSlider
                        :model-value="TtApp.state.session.staging.cells"
                        theme="tabletop"
                        :min="1"
                        :max="stagingCellLimit"
                        :step="1"
                        @update:model-value="(value: number) => setStagingCells(value)"
                      />
                    </div>
                  </div>
                  <div class="grid-2">
                    <div class="field-group">
                      <span class="field-label">
                        {{ t('tabletop.staging_border_width') }} {{ TtApp.state.session.staging.borderWidth }} px
                      </span>
                      <UiSlider
                        :model-value="TtApp.state.session.staging.borderWidth"
                        theme="tabletop"
                        :min="0"
                        :max="12"
                        :step="1"
                        @update:model-value="(value: number) => updateStaging({ borderWidth: value })"
                      />
                    </div>
                    <div class="color-row">
                      <span class="field-label">{{ t('tabletop.staging_border_color') }}</span>
                      <input
                        :value="TtApp.state.session.staging.borderColor"
                        type="color"
                        class="color-picker"
                        @input="setStagingBorderColor"
                      >
                    </div>
                  </div>
                  <div class="field-group">
                    <span class="field-label">
                      {{ t('tabletop.staging_border_opacity') }} {{ TtApp.state.session.staging.borderOpacity }}%
                    </span>
                    <UiSlider
                      :model-value="TtApp.state.session.staging.borderOpacity"
                      theme="tabletop"
                      :min="0"
                      :max="100"
                      :step="1"
                      @update:model-value="(value: number) => updateStaging({ borderOpacity: value })"
                    />
                  </div>
                  <div class="grid-2">
                    <div class="color-row">
                      <span class="field-label">{{ t('tabletop.staging_box_color') }}</span>
                      <input
                        :value="TtApp.state.session.staging.boxColor"
                        type="color"
                        class="color-picker"
                        @input="setStagingBoxColor"
                      >
                    </div>
                    <div class="field-group">
                      <span class="field-label">{{ t('tabletop.staging_label') }}</span>
                      <input
                        :value="TtApp.state.session.staging.label"
                        type="text"
                        class="num-input"
                        maxlength="40"
                        :placeholder="t('tabletop.staging_label')"
                        @input="setStagingLabel"
                      >
                    </div>
                  </div>
                  <div class="empty-hint">
                    {{ t('tabletop.staging_zone_hint') }}
                  </div>
                </template>
              </div>
            </details>

            <details class="drawer-accordion">
              <summary class="drawer-accordion__summary">
                <span class="drawer-accordion__label">{{ t('tabletop.lighting') }}</span>
                <span class="players-count">
                  {{ TtApp.state.session.lighting.enabled
                    ? t('tabletop.lights_on_count', { count: (TtApp.state.session.lighting.lights.filter(light => light.enabled).length) })
                    : t('tabletop.off_3') }}
                </span>
                <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
              </summary>
              <div class="drawer-accordion__body">
                <div class="color-row">
                  <span class="field-label">{{ t('tabletop.turn_on_lighting') }}</span>
                  <UiToggle
                    :model-value="TtApp.state.session.lighting.enabled"
                    theme="tabletop"
                    @update:model-value="(value: boolean) => updateLighting({ enabled: value })"
                  />
                </div>

                <div class="field-group">
                  <UiSlider
                    :label="t('tabletop.base_brightness')"
                    :model-value="TtApp.state.session.lighting.ambient"
                    theme="tabletop"
                    :min="0"
                    :max="100"
                    :step="1"
                    @update:model-value="(value: number) => updateLighting({ ambient: value })"
                  />
                </div>

                <div class="color-row">
                  <span class="field-label">{{ t('tabletop.ambient_light_color') }}</span>
                  <input
                    :value="TtApp.state.session.lighting.ambientColor ?? '#ffffff'"
                    type="color"
                    class="color-picker"
                    @input="setAmbientLightColor"
                  >
                </div>

                <div class="field-group">
                  <UiSlider
                    :label="t('tabletop.samples_on_the_shadow')"
                    :model-value="TtApp.state.session.lighting.shadowSamples ?? DEFAULT_SHADOW_SAMPLES"
                    theme="tabletop"
                    :min="SHADOW_SAMPLES_MIN"
                    :max="SHADOW_SAMPLES_MAX"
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
                      <span class="settings-title">{{ t('tabletop.lamp') }} {{ index + 1 }}</span>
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
                          :label="t('tabletop.height')"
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
                          :label="t('tabletop.the_power_of_light')"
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
                      <span class="field-label">{{ t('tabletop.color_of_light') }}</span>
                      <input
                        :value="light.color"
                        type="color"
                        class="color-picker"
                        @input="setLightColor(index, $event)"
                      >
                    </div>

                    <div class="field-group">
                      <span class="field-label">{{ t('tabletop.flicker') }}</span>
                      <UiSelect
                        :model-value="light.flicker"
                        theme="tabletop"
                        :options="LIGHT_FLICKER_OPTIONS"
                        @update:model-value="(value) => setLightFlicker(index, value)"
                      />
                    </div>

                    <div v-if="light.flicker !== 'steady'" class="field-group">
                      <UiSlider
                        :label="t('tabletop.flicker_speed')"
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
                <span class="drawer-accordion__label">{{ t('tabletop.fields_and_packs') }}</span>
                <span class="players-count">{{ TtApp.state.session.fields.length }} {{ t('tabletop.fields_short') }}</span>
                <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
              </summary>
              <div class="drawer-accordion__body">
                <!-- Секция игровых полей -->
                <div class="section-header">
                  <span class="settings-title">{{ t('tabletop.playing_fields') }}</span>
                  <div class="section-actions">
                    <UiButton theme="tabletop" @click="showAddEntitiesDialog = true">
                      + {{ t('tabletop.add') }}
                    </UiButton>
                  </div>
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
                    <span class="field-label">{{ t('tabletop.lock') }}</span>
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
                      <span class="field-label">{{ t('tabletop.width') }}</span>
                      <input
                        :value="getSelectedField()?.size.x ?? 1"
                        type="number"
                        min="1"
                        class="num-input"
                        @change="setFieldSize('x', $event)"
                      >
                    </label>
                    <label class="field-group">
                      <span class="field-label">{{ t('tabletop.height') }}</span>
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
                      <span class="field-label">{{ t('tabletop.rotation') }}</span>
                      <input
                        :value="getSelectedField()?.rotation ?? 0"
                        type="number"
                        step="15"
                        class="num-input"
                        @change="setFieldNumber('rotation', $event)"
                      >
                    </label>
                    <label class="field-group">
                      <span class="field-label">{{ t('tabletop.z_layer') }}</span>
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
                <span class="drawer-accordion__label">{{ t('tabletop.frames') }}</span>
                <span class="players-count">{{ TtApp.state.session.frames.length }} {{ t('tabletop.frames_short') }}</span>
                <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
              </summary>
              <div class="drawer-accordion__body">
                <div class="section-header">
                  <span class="settings-title">{{ t('tabletop.text_and_images_on_the_table') }}</span>
                  <UiButton theme="tabletop" @click="handleCreateFrame">
                    {{ t('tabletop.frame') }}
                  </UiButton>
                </div>
                <div class="empty-hint">
                  {{ t('tabletop.create_a_frame_select_it_on_the_table_and_press_ctrl_cmd_v_the') }}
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
                      {{ frameSideSummary(frame) }}{{ frame.isFlipped ? ` · ${t('tabletop.back_side')}` : '' }}
                    </span>
                    <button class="delete-btn" @click.stop="TtApp.removeFrame(frame.instanceId)">
                      ×
                    </button>
                  </div>
                </div>
                <div v-if="selectedFrame" class="selected-field-controls">
                  <div class="color-row">
                    <span class="field-label">{{ t('tabletop.frame_color') }}</span>
                    <input
                      type="color"
                      class="color-picker"
                      :value="selectedFrame.color"
                      @input="setFrameColor"
                    >
                  </div>
                  <div class="grid-2">
                    <div class="field-group">
                      <span class="field-label">{{ t('tabletop.width_units') }}</span>
                      <UiNumberInput
                        :model-value="selectedFrame.size.x"
                        theme="tabletop"
                        :min="1"
                        :max="200"
                        :step="1"
                        :aria-label="t('tabletop.width_units')"
                        @update:model-value="setFrameSize('x', $event)"
                      />
                    </div>
                    <div class="field-group">
                      <span class="field-label">{{ t('tabletop.height_units') }}</span>
                      <UiNumberInput
                        :model-value="selectedFrame.size.y"
                        theme="tabletop"
                        :min="1"
                        :max="200"
                        :step="1"
                        :aria-label="t('tabletop.height_units')"
                        @update:model-value="setFrameSize('y', $event)"
                      />
                    </div>
                  </div>
                  <div class="empty-hint">
                    {{ t('tabletop.frame_edit_hint') }}
                  </div>
                </div>
              </div>
            </details>

            <details class="drawer-accordion">
              <summary class="drawer-accordion__summary">
                <span class="drawer-accordion__label">{{ t('tabletop.grid') }}</span>
                <span class="players-count">
                  {{ TtApp.state.session.grid.enabled ? t('tabletop.on') : t('tabletop.off_2') }}
                </span>
                <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
              </summary>
              <div class="drawer-accordion__body">
                <div class="color-row">
                  <span class="field-label">{{ t('tabletop.show_grid') }}</span>
                  <UiToggle
                    :model-value="TtApp.state.session.grid.enabled"
                    theme="tabletop"
                    @update:model-value="(value: boolean) => updateGrid({ enabled: value })"
                  />
                </div>

                <template v-if="TtApp.state.session.grid.enabled">
                  <div class="grid-2">
                    <div class="field-group">
                      <span class="field-label">{{ t('tabletop.form') }}</span>
                      <UiSelect
                        :model-value="TtApp.state.session.grid.gridType"
                        theme="tabletop"
                        :options="[
                          { label: t('tabletop.squares'), value: 'quad' },
                          { label: t('tabletop.hexes'), value: 'hex' },
                        ]"
                        @update:model-value="setGridType"
                      />
                    </div>

                    <div class="field-group">
                      <span class="field-label">{{ t('tabletop.scale_units') }}</span>
                      <UiSelect
                        :model-value="TtApp.state.session.grid.cellUnits"
                        theme="tabletop"
                        :options="[
                          { label: t('tabletop.1x_1_unit'), value: 1 },
                          { label: t('tabletop.2x_2_units'), value: 2 },
                          { label: t('tabletop.4x_4_units'), value: 4 },
                        ]"
                        @update:model-value="(value: number) => setGridUnits('cellUnits', value)"
                      />
                    </div>
                  </div>

                  <div class="grid-2">
                    <div class="field-group">
                      <span class="field-label">{{ t('tabletop.nested_grid') }}</span>
                      <UiSelect
                        :model-value="TtApp.state.session.grid.subdivisions"
                        theme="tabletop"
                        :options="[
                          { label: t('tabletop.off'), value: 1 },
                          { label: t('tabletop.2x_in_half'), value: 2 },
                          { label: t('tabletop.4x_quarters'), value: 4 },
                        ]"
                        @update:model-value="(value: number) => setGridUnits('subdivisions', value)"
                      />
                    </div>

                    <div class="color-row">
                      <span class="field-label">{{ t('tabletop.color') }}</span>
                      <input
                        :value="TtApp.state.session.grid.color"
                        type="color"
                        class="color-picker"
                        @input="setGridColor"
                      >
                    </div>
                  </div>

                  <div class="field-group">
                    <span class="field-label">{{ t('tabletop.line_thickness') }} {{ TtApp.state.session.grid.lineWidth }}px</span>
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
                    <span class="field-label">{{ t('tabletop.transparency_2') }} {{ TtApp.state.session.grid.opacity }}%</span>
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
                  <span class="drawer-accordion__label">{{ t('tabletop.drawing') }}</span>
                  <span class="players-count">
                    {{ TtApp.state.session.drawing.layers.length }} / {{ TtApp.state.session.drawing.maxLayers }} {{ t('tabletop.layers_2') }} </span>
                  <AppIcon class="drawer-accordion__chevron" name="chevron-right" :size="14" />
                </summary>
                <div class="drawer-accordion__body">
                  <div class="field-group">
                    <span class="field-label">
                      {{ t('tabletop.maximum_layers_including_base_1') }}{{ DRAWING_MAX_LAYERS_LIMIT }}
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
                    {{ t('tabletop.the_base_layer_basic_is_indivisible_and_cannot_be_removed_new') }}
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
      :title="t('tabletop.load_session_2')"
    >
      <div class="load-confirm">
        <p>
          {{ t('tabletop.load_2') }}{{ pendingSessionLoad?.name || t('tabletop.untitled') }}{{ t('tabletop.the_current_table_state_will_be_replaced') }}
        </p>
        <div class="load-confirm__actions">
          <UiButton theme="tabletop" @click="loadConfirmOpen = false">
            {{ t('settings.footer.cancel') }}
          </UiButton>
          <UiButton theme="tabletop" variant="primary" @click="confirmSessionLoad">
            {{ t('tabletop.load') }}
          </UiButton>
        </div>
      </div>
    </UiDialog>
    <HandTray v-if="gameInterfaceVisible" />
    <div v-if="TtApp.state.session" v-show="gameInterfaceVisible" class="tabletop-hud-right">
      <TabletopTimerDock />
      <DicePanel v-if="gameInterfaceVisible" />
    </div>
    <TabletopHelpPanel v-if="TtApp.state.session" />
    <ChipBattleInspector v-if="gameInterfaceVisible" />
    <TabletopAddEntitiesDialog v-if="TtApp.state.session" v-model="showAddEntitiesDialog" />
    <FrameEditorDialog v-if="TtApp.state.session" />
    <TabletopHeroChipDialog v-if="TtApp.state.session" />
    <TabletopChipKitsDialog v-if="TtApp.state.session" v-model="showKitsDialog" />
    <FrameContentDialog v-if="TtApp.state.session" />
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
  /* Перо/стилус не должен запускать браузерные жесты прокрутки: иначе Chrome
     присылает pointercancel после первых точек и штрих обрывается. */
  touch-action: none;
  -webkit-touch-callout: none;
}

.tabletop-canvas:active {
  cursor: grabbing;
}

.tabletop-canvas--paint,
.tabletop-canvas--paint:active {
  cursor: crosshair;
}

.tabletop-canvas--frame-create,
.tabletop-canvas--frame-create:active {
  cursor: crosshair;
}

.tabletop-dungeon-overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 4;
}

.artist-interface {
  position: absolute;
  inset: 0;
  z-index: 27;
  pointer-events: none;
}

.artist-dock {
  position: absolute;
  top: 56px;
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

.tabletop-hud-right {
  position: absolute;
  top: var(--space-md);
  right: var(--space-md);
  z-index: 35;
  display: flex;
  align-items: flex-start;
  gap: var(--space-xs);
  pointer-events: none;
}

.tabletop-hud-right > * {
  pointer-events: auto;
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

.tabletop-kits-button {
  align-self: center;
  padding: 5px 9px;
  color: var(--tt-text);
  font: inherit;
  font-size: var(--text-xs);
  font-weight: 600;
  white-space: nowrap;
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-sm);
  cursor: pointer;
  opacity: 0.58;
  transition:
    opacity 150ms ease,
    border-color 150ms ease;
}

.tabletop-kits-button:hover {
  border-color: var(--tt-accent);
  opacity: 0.95;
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
