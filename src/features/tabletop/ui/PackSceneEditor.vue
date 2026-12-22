<script setup vapor lang="ts">
import type { PackChipPlacement, PackFieldPlacement, TabletopGamepack } from '@/features/tabletop/types/gamepack'
import type { PlacedChip, PlacedField } from '@/features/tabletop/types/session'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { Camera2D } from '@/features/tabletop/engine/camera2d'
import { GraphicsContext } from '@/features/tabletop/engine/renderer'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'
import { getPackSpawnableTemplates, resolvePackTemplateForSpawn } from '@/features/tabletop/model/packTemplates'
import { t } from '@/i18n'

const pack = defineModel<TabletopGamepack>('pack', { required: true })

const canvasRef = ref<HTMLCanvasElement | null>(null)
const fieldToAdd = ref('')
const chipToAdd = ref('')
const selectedId = ref<string | null>(null)

const fieldTemplates = computed(() => pack.value.fieldTemplates ?? [])
const spawnable = computed(() => getPackSpawnableTemplates(pack.value))
const selectedChip = computed(() => pack.value.sceneChips.find(item => item.instanceId === selectedId.value) ?? null)
const selectedField = computed(() => pack.value.sceneFields.find(item => item.instanceId === selectedId.value) ?? null)

let gfx: GraphicsContext | null = null
let rafId = 0
let previewDirty = true
let previewSession = createDefaultSession('pack-scene-preview', 'pack', 'pack-scene-preview')
let previewWorld = { x: 24, y: 24 }
const camera = new Camera2D()

let draggingChip: PackChipPlacement | null = null
let draggingField: PackFieldPlacement | null = null
let dragOffset = { x: 0, y: 0 }
let isPanning = false
let lastPointer = { x: 0, y: 0 }

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function buildPreviewSession(): { session: typeof previewSession, world: { x: number, y: number } } {
  const currentPack = pack.value
  const fields: PlacedField[] = []
  let maxX = 0
  let maxY = 0
  for (const placement of currentPack.sceneFields ?? []) {
    const template = currentPack.fieldTemplates.find(item => item.id === placement.templateId)
    if (!template)
      continue
    maxX = Math.max(maxX, placement.worldPos.x + placement.size.x)
    maxY = Math.max(maxY, placement.worldPos.y + placement.size.y)
    fields.push({
      instanceId: placement.instanceId,
      name: template.name,
      packInstanceId: '',
      fieldAssetKey: template.fieldAssetKey,
      patternType: template.patternType,
      worldPos: { ...placement.worldPos },
      size: { ...placement.size },
      tileScale: template.tileScale,
      rotation: placement.rotation,
      zIndex: placement.zIndex,
      locked: false,
    })
  }
  const chips: PlacedChip[] = []
  currentPack.sceneChips.forEach((placement, index) => {
    const template = resolvePackTemplateForSpawn(currentPack, placement.templateId)
    if (!template)
      return
    maxX = Math.max(maxX, placement.worldPos.x + template.config.aspectW * template.config.scale * 0.5)
    maxY = Math.max(maxY, placement.worldPos.y + template.config.aspectH * template.config.scale * 0.5)
    chips.push({
      instanceId: placement.instanceId,
      name: template.name,
      packInstanceId: '',
      entityType: template.entityType,
      kind: template.kind,
      config: clone(template.config),
      backConfig: template.backConfig
        ? clone(template.backConfig)
        : undefined,
      flippable: template.isTwoSided,
      isFlipped: placement.isFlipped ?? false,
      gmOnly: placement.gmOnly ?? false,
      canTakeToHand: placement.canTakeToHand ?? template.canTakeToHand,
      recommendedHandSize: template.recommendedHandSize,
      worldPos: { ...placement.worldPos },
      rotation: placement.rotation,
      zIndex: index,
      teamId: placement.teamId ?? null,
      label: placement.label,
    })
  })
  if (maxX <= 0 || maxY <= 0) {
    maxX = 24
    maxY = 15
  }
  const session = createDefaultSession('pack-scene-preview', currentPack.name || 'pack', 'pack-scene-preview')
  session.name = currentPack.name || 'pack-scene-preview'
  session.worldSize = { x: maxX, y: maxY }
  session.baseColor = '#ffffff'
  session.outColor = '#e8dfd1'
  session.playerSlots = []
  session.teams = []
  session.fields = fields
  session.chips = chips
  session.stacks = []
  session.frames = []
  session.hands = {}
  session.spawnedPacks = []
  session.dungeons = []
  session.lighting = { ...session.lighting, enabled: false }
  return {
    session,
    world: { x: maxX, y: maxY },
  }
}

function invalidatePreview() {
  previewDirty = true
}

function findSceneChipAt(world: { x: number, y: number }): PackChipPlacement | null {
  for (let i = pack.value.sceneChips.length - 1; i >= 0; i--) {
    const placement = pack.value.sceneChips[i]!
    const template = resolvePackTemplateForSpawn(pack.value, placement.templateId)
    if (!template)
      continue
    const halfW = template.config.aspectW * template.config.scale * 0.5
    const halfH = template.config.aspectH * template.config.scale * 0.5
    if (Math.abs(world.x - placement.worldPos.x) <= halfW && Math.abs(world.y - placement.worldPos.y) <= halfH)
      return placement
  }
  return null
}

function findSceneFieldAt(world: { x: number, y: number }): PackFieldPlacement | null {
  for (let i = pack.value.sceneFields.length - 1; i >= 0; i--) {
    const placement = pack.value.sceneFields[i]!
    if (world.x >= placement.worldPos.x && world.x <= placement.worldPos.x + placement.size.x
      && world.y >= placement.worldPos.y && world.y <= placement.worldPos.y + placement.size.y) {
      return placement
    }
  }
  return null
}

function onPointerDown(event: PointerEvent) {
  if (!canvasRef.value)
    return
  const rect = canvasRef.value.getBoundingClientRect()
  const world = camera.screenToWorld(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height)
  if (event.button === 0 || event.button === 1) {
    if (event.button === 0) {
      const chip = findSceneChipAt(world)
      if (chip) {
        draggingChip = chip
        selectedId.value = chip.instanceId
        canvasRef.value.setPointerCapture(event.pointerId)
        return
      }
      const field = findSceneFieldAt(world)
      if (field) {
        draggingField = field
        dragOffset = { x: world.x - field.worldPos.x, y: world.y - field.worldPos.y }
        selectedId.value = field.instanceId
        canvasRef.value.setPointerCapture(event.pointerId)
        return
      }
    }
    isPanning = true
    lastPointer = { x: event.clientX, y: event.clientY }
    canvasRef.value.setPointerCapture(event.pointerId)
  }
}

function onPointerMove(event: PointerEvent) {
  if (!canvasRef.value)
    return
  const rect = canvasRef.value.getBoundingClientRect()
  if (draggingChip) {
    const world = camera.screenToWorld(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height)
    draggingChip.worldPos = { x: Math.round(world.x * 2) / 2, y: Math.round(world.y * 2) / 2 }
    invalidatePreview()
    return
  }
  if (draggingField) {
    const world = camera.screenToWorld(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height)
    draggingField.worldPos = {
      x: Math.round((world.x - dragOffset.x) * 2) / 2,
      y: Math.round((world.y - dragOffset.y) * 2) / 2,
    }
    invalidatePreview()
    return
  }
  if (isPanning) {
    camera.panByScreenDelta(event.clientX - lastPointer.x, event.clientY - lastPointer.y)
    lastPointer = { x: event.clientX, y: event.clientY }
  }
}

function onPointerUp(event: PointerEvent) {
  if (draggingChip || draggingField || isPanning) {
    draggingChip = null
    draggingField = null
    isPanning = false
    canvasRef.value?.releasePointerCapture(event.pointerId)
  }
}

function onWheel(event: WheelEvent) {
  event.preventDefault()
  if (!canvasRef.value)
    return
  const rect = canvasRef.value.getBoundingClientRect()
  camera.zoomAtScreenPoint(event.deltaY < 0
    ? 1.15
    : 1 / 1.15, event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height)
}

function addField() {
  const template = fieldTemplates.value.find(item => item.id === fieldToAdd.value) ?? fieldTemplates.value[0]
  if (!template)
    return
  const placement: PackFieldPlacement = {
    instanceId: crypto.randomUUID(),
    templateId: template.id,
    worldPos: { x: Math.round(camera.x * 2) / 2, y: Math.round(camera.y * 2) / 2 },
    size: { ...template.defaultSize },
    rotation: 0,
    zIndex: pack.value.sceneFields.length,
  }
  pack.value.sceneFields.push(placement)
  selectedId.value = placement.instanceId
  invalidatePreview()
}

function addChip() {
  const id = chipToAdd.value || spawnable.value[0]?.id
  if (!id)
    return
  const placement: PackChipPlacement = {
    instanceId: crypto.randomUUID(),
    templateId: id,
    worldPos: { x: Math.round(camera.x * 2) / 2, y: Math.round(camera.y * 2) / 2 },
    rotation: 0,
    isFlipped: false,
    gmOnly: false,
  }
  pack.value.sceneChips.push(placement)
  selectedId.value = placement.instanceId
  invalidatePreview()
}

function removeSelected() {
  if (selectedChip.value) {
    pack.value.sceneChips = pack.value.sceneChips.filter(item => item.instanceId !== selectedId.value)
    selectedId.value = null
    invalidatePreview()
    return
  }
  if (selectedField.value) {
    pack.value.sceneFields = pack.value.sceneFields.filter(item => item.instanceId !== selectedId.value)
    selectedId.value = null
    invalidatePreview()
  }
}

function renderLoop() {
  const canvas = canvasRef.value
  if (canvas) {
    const rect = canvas.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) {
      if (!gfx)
        gfx = new GraphicsContext(canvas)
      if (previewDirty) {
        const next = buildPreviewSession()
        previewSession = next.session
        previewWorld = next.world
        previewDirty = false
      }
      gfx.resize(rect.width, rect.height, window.devicePixelRatio || 1)
      gfx.renderScene(previewSession, camera, rect.width, rect.height)
    }
  }
  rafId = requestAnimationFrame(renderLoop)
}

function fitCamera() {
  const canvas = canvasRef.value
  if (!canvas)
    return
  const rect = canvas.getBoundingClientRect()
  camera.x = camera.targetX = Math.round(previewWorld.x / 2)
  camera.y = camera.targetY = Math.round(previewWorld.y / 2)
  camera.zoom = camera.targetZoom = Math.min(rect.width / previewWorld.x, rect.height / previewWorld.y) * 0.86
}

watch(() => pack.value, () => {
  invalidatePreview()
}, { deep: true })

onMounted(() => {
  fieldToAdd.value = fieldTemplates.value[0]?.id ?? ''
  chipToAdd.value = spawnable.value[0]?.id ?? ''
  const canvas = canvasRef.value
  if (canvas) {
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('wheel', onWheel, { passive: false })
  }
  const next = buildPreviewSession()
  previewSession = next.session
  previewWorld = next.world
  previewDirty = false
  requestAnimationFrame(() => {
    fitCamera()
    rafId = requestAnimationFrame(renderLoop)
  })
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  canvasRef.value?.removeEventListener('pointerdown', onPointerDown)
  canvasRef.value?.removeEventListener('pointermove', onPointerMove)
  canvasRef.value?.removeEventListener('pointerup', onPointerUp)
  canvasRef.value?.removeEventListener('wheel', onWheel)
  gfx?.destroy()
  gfx = null
})
</script>

<template>
  <div class="scene-editor">
    <div class="scene-toolbar">
      <select v-model="fieldToAdd">
        <option value="" disabled>
          {{ t('tabletop.pack_scene_field') }}
        </option>
        <option v-for="template in fieldTemplates" :key="template.id" :value="template.id">
          {{ template.name }}
        </option>
      </select>
      <button type="button" class="ghost-btn" :disabled="fieldTemplates.length === 0" @click="addField">
        + {{ t('tabletop.pack_scene_add_field') }}
      </button>
      <select v-model="chipToAdd">
        <option value="" disabled>
          {{ t('tabletop.pack_scene_chip') }}
        </option>
        <option v-for="template in spawnable" :key="template.id" :value="template.id">
          {{ template.name }}
        </option>
      </select>
      <button type="button" class="ghost-btn" :disabled="spawnable.length === 0" @click="addChip">
        + {{ t('tabletop.pack_scene_add_chip') }}
      </button>
      <button v-if="selectedChip || selectedField" type="button" class="ghost-btn" @click="removeSelected">
        {{ t('tabletop.delete') }}
      </button>
    </div>

    <div class="scene-canvas-wrap">
      <canvas ref="canvasRef" class="scene-canvas" />
    </div>

    <div v-if="selectedChip" class="scene-props">
      <strong>{{ selectedChip.templateId }}</strong>
      <label class="field">
        <span>X</span>
        <input v-model.number="selectedChip.worldPos.x" type="number" step="0.5">
      </label>
      <label class="field">
        <span>Y</span>
        <input v-model.number="selectedChip.worldPos.y" type="number" step="0.5">
      </label>
      <label class="field">
        <span>{{ t('tabletop.rotation') }}</span>
        <input v-model.number="selectedChip.rotation" type="number" step="5">
      </label>
      <label class="check-row">
        <input v-model="selectedChip.isFlipped" type="checkbox">
        {{ t('tabletop.help_flip') }}
      </label>
    </div>

    <div v-if="selectedField" class="scene-props">
      <strong>{{ selectedField.templateId }}</strong>
      <label class="field">
        <span>X</span>
        <input v-model.number="selectedField.worldPos.x" type="number" step="0.5">
      </label>
      <label class="field">
        <span>Y</span>
        <input v-model.number="selectedField.worldPos.y" type="number" step="0.5">
      </label>
      <label class="field">
        <span>{{ t('tabletop.width_w') }}</span>
        <input v-model.number="selectedField.size.x" type="number" min="1" step="1">
      </label>
      <label class="field">
        <span>{{ t('tabletop.height_h') }}</span>
        <input v-model.number="selectedField.size.y" type="number" min="1" step="1">
      </label>
    </div>

    <p class="hint">
      {{ t('tabletop.pack_scene_hint') }} · {{ pack.sceneFields.length }} / {{ pack.sceneChips.length }}
    </p>
  </div>
</template>

<style scoped>
.scene-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.scene-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.scene-toolbar select {
  min-width: 180px;
  padding: 3px 5px;
  color: var(--tt-text);
  font: inherit;
  font-size: 12px;
  background: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.scene-canvas-wrap {
  width: 100%;
  height: min(56vh, 560px);
  overflow: hidden;
  background: #e8dfd1;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
}

.scene-canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
}

.scene-props {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 10px;
  font-size: 12px;
}

.scene-props .field {
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: 90px;
}

.scene-props input[type='number'] {
  padding: 3px 5px;
  color: var(--tt-text);
  font: inherit;
  background: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}
</style>
