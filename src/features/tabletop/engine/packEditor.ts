import type {
  GamepackFieldTemplate,
  PackChipPlacement,
  PackFieldPlacement,
  TabletopGamepack,
} from '@/features/tabletop/types/gamepack'
import type { PlacedChip, PlacedField, TabletopSession } from '@/features/tabletop/types/session'
import { reactive } from 'vue'
import { createDrawingDocument } from '@/features/drawing/model/drawing'
import { Camera2D } from '@/features/tabletop/engine/camera2d'
import { createDefaultLighting } from '@/features/tabletop/model/lighting'
import { t } from '@/i18n'
import { tabletopDbService } from '@/services/db/apps/tabletopDb'
import { GraphicsContext } from './renderer'

export function createEmptyGamepack(): TabletopGamepack {
  return {
    id: crypto.randomUUID(),
    name: t('tabletop.new_game_pack'),
    description: '',
    coverAssetKey: '',
    version: '1.0.0',
    updatedAt: Date.now(),
    maxActivePlayers: 4,
    restrictToTeams: false,
    fieldTemplates: [],
    chipBacks: [],
    chips: [],
    dicePresets: [],
    teams: [],
    sceneFields: [],
    sceneChips: [],
  }
}

class PackEditorController {
  gfx: GraphicsContext | null = null
  camera = new Camera2D()

  state = reactive<{
    pack: TabletopGamepack | null
    selectedSceneFieldId: string | null
    selectedSceneChipId: string | null
  }>({
    pack: null,
    selectedSceneFieldId: null,
    selectedSceneChipId: null,
  })

  private canvas: HTMLCanvasElement | null = null
  private rafId: number | null = null
  private lastTime = 0
  private isPanning = false
  private draggingChip: PackChipPlacement | null = null
  private draggingField: PackFieldPlacement | null = null
  private dragOffset = { x: 0, y: 0 }
  private lastPointer = { x: 0, y: 0 }

  openNew() {
    this.state.pack = createEmptyGamepack()
    this.state.selectedSceneFieldId = null
    this.state.selectedSceneChipId = null
    this.camera.x = this.camera.targetX = 12
    this.camera.y = this.camera.targetY = 12
  }

  openExisting(pack: TabletopGamepack) {
    const loaded = JSON.parse(JSON.stringify(pack)) as TabletopGamepack
    loaded.fieldTemplates ??= []
    loaded.chipBacks ??= []
    loaded.chips ??= []
    loaded.teams ??= []
    loaded.dicePresets ??= []
    loaded.sceneFields ??= []
    loaded.sceneChips ??= []
    this.state.pack = loaded
    this.state.selectedSceneFieldId = loaded.sceneFields[0]?.instanceId ?? null
    this.state.selectedSceneChipId = null

    let maxX = 24
    let maxY = 24
    for (const field of loaded.sceneFields) {
      maxX = Math.max(maxX, field.worldPos.x + field.size.x)
      maxY = Math.max(maxY, field.worldPos.y + field.size.y)
    }
    for (const chip of loaded.sceneChips) {
      const template = loaded.chips.find(item => item.id === chip.templateId)
      if (!template)
        continue
      maxX = Math.max(maxX, chip.worldPos.x + template.config.aspectW * template.config.scale * 0.5)
      maxY = Math.max(maxY, chip.worldPos.y + template.config.aspectH * template.config.scale * 0.5)
    }
    this.camera.x = this.camera.targetX = Math.round(maxX / 2)
    this.camera.y = this.camera.targetY = Math.round(maxY / 2)
  }

  async saveCurrentPack() {
    if (!this.state.pack)
      return
    await tabletopDbService.savePack(this.state.pack)
  }

  // Загрузить новую текстуру в библиотеку пака и сразу выложить на сцену
  addFieldToScene(assetKey: string, name: string, size: { x: number, y: number }) {
    if (!this.state.pack)
      return
    const tpl: GamepackFieldTemplate = {
      id: crypto.randomUUID(),
      name,
      fieldAssetKey: assetKey,
      patternType: 'stretch',
      defaultSize: { ...size },
      tileScale: { x: 4, y: 4 },
    }
    this.state.pack.fieldTemplates.push(tpl)

    const placement: PackFieldPlacement = {
      instanceId: crypto.randomUUID(),
      templateId: tpl.id,
      worldPos: { x: 0, y: 0 },
      size: { ...size },
      rotation: 0,
      zIndex: this.state.pack.sceneFields.length,
    }
    this.state.pack.sceneFields.push(placement)
    this.state.selectedSceneFieldId = placement.instanceId
    this.state.selectedSceneChipId = null
  }

  // Выложить фишку из библиотеки пака на сцену
  addChipToScene(templateId: string) {
    if (!this.state.pack)
      return
    const tpl = this.state.pack.chips.find(c => c.id === templateId)
    if (!tpl)
      return

    const placement: PackChipPlacement = {
      instanceId: crypto.randomUUID(),
      templateId: tpl.id,
      worldPos: { x: Math.round(this.camera.x * 2) / 2, y: Math.round(this.camera.y * 2) / 2 },
      rotation: 0,
      isFlipped: false,
      gmOnly: false,
    }
    this.state.pack.sceneChips.push(placement)
    this.state.selectedSceneChipId = placement.instanceId
    this.state.selectedSceneFieldId = null
  }

  addTeam(name = t('tabletop.new_team'), color = '#3b6ea5') {
    if (!this.state.pack)
      return
    this.state.pack.teams.push({
      id: crypto.randomUUID(),
      name,
      color,
      canDraw: true,
    })
  }

  mount = (canvas: HTMLCanvasElement) => {
    this.canvas = canvas
    this.gfx = new GraphicsContext(canvas)
    this.bindEvents(canvas)

    this.lastTime = performance.now()
    const loop = (now: number) => {
      const dt = Math.min((now - this.lastTime) / 1000, 0.1)
      this.lastTime = now
      this.camera.update(dt, { x: 100, y: 100 }, canvas.clientWidth, canvas.clientHeight)
      this.render()
      this.rafId = requestAnimationFrame(loop)
    }
    this.rafId = requestAnimationFrame(loop)
  }

  unmount = () => {
    if (this.rafId !== null)
      cancelAnimationFrame(this.rafId)
    this.rafId = null
    if (this.canvas)
      this.unbindEvents(this.canvas)
    this.gfx?.destroy()
    this.gfx = null
    this.canvas = null
  }

  private buildPreviewSession(): TabletopSession | null {
    const { pack } = this.state
    if (!pack)
      return null

    const fields: PlacedField[] = []
    let worldW = 24
    let worldH = 24

    for (const pf of pack.sceneFields) {
      const tpl = pack.fieldTemplates.find(f => f.id === pf.templateId)
      if (!tpl)
        continue
      worldW = Math.max(worldW, pf.worldPos.x + pf.size.x)
      worldH = Math.max(worldH, pf.worldPos.y + pf.size.y)
      fields.push({
        instanceId: pf.instanceId,
        name: tpl.name,
        packInstanceId: '',
        fieldAssetKey: tpl.fieldAssetKey,
        patternType: tpl.patternType,
        worldPos: { ...pf.worldPos },
        size: { ...pf.size },
        tileScale: tpl.tileScale,
        rotation: pf.rotation,
        zIndex: pf.zIndex,
        locked: false,
      })
    }

    const chips: PlacedChip[] = []
    pack.sceneChips.forEach((pc, idx) => {
      const tpl = pack.chips.find(c => c.id === pc.templateId)
      if (!tpl)
        return
      const backTpl = tpl.flippable && tpl.backId
        ? pack.chipBacks.find(b => b.id === tpl.backId)
        : undefined

      chips.push({
        instanceId: pc.instanceId,
        name: tpl.name,
        packInstanceId: '',
        entityType: tpl.entityType,
        kind: tpl.kind,
        config: tpl.config,
        backConfig: backTpl?.visual,
        flippable: tpl.flippable,
        isFlipped: pc.isFlipped ?? false,
        gmOnly: pc.gmOnly ?? false,
        canTakeToHand: pc.canTakeToHand ?? false,
        recommendedHandSize: tpl.recommendedHandSize,
        worldPos: { ...pc.worldPos },
        rotation: pc.rotation,
        zIndex: idx,
        teamId: pc.teamId ?? null,
      })
    })

    return {
      id: 'pack-scene-preview',
      name: pack.name,
      updatedAt: pack.updatedAt,
      hostPeerId: 'pack-scene-preview',
      hostEpoch: 1,
      revision: 0,
      worldSize: { x: worldW, y: worldH },
      baseColor: '#ffffff',
      outColor: '#e8dfd1',
      staging: {
        enabled: false,
        axis: 'x',
        cells: 4,
        borderWidth: 2,
        borderOpacity: 20,
        borderColor: '#d7a84a',
        boxColor: '#3b4652',
        label: 'Зона мастера',
      },
      grid: {
        enabled: true,
        gridType: 'quad',
        cellUnits: 1,
        subdivisions: 1,
        lineWidth: 1,
        opacity: 30,
        rotation: 0,
        offset: { x: 0, y: 0 },
        color: '#000000',
      },
      paintConfig: {
        enabled: false,
        allowedTools: [],
        brushes: [],
        palette: [],
        allowCustomColor: false,
      },
      rules: { allowAllToDraw: false, snapChipsToGrid: false },
      lighting: {
        ...createDefaultLighting({ x: worldW, y: worldH }),
        enabled: false,
      },
      drawing: createDrawingDocument(),
      playerSlots: [],
      teams: [],
      diceHistory: [],
      gmDiceHistory: [],
      dicePresets: [],
      spawnedPacks: [],
      dungeons: [],
      fields,
      frames: [],
      chips,
      stacks: [],
      hands: {},
      drawingAssetKey: null,
    }
  }

  private render = () => {
    if (!this.gfx || !this.canvas)
      return
    const session = this.buildPreviewSession()
    if (!session)
      return

    const rect = this.canvas.getBoundingClientRect()
    this.gfx.resize(rect.width, rect.height, window.devicePixelRatio || 1)
    this.gfx.renderScene(session, this.camera, rect.width, rect.height)
  }

  private onPointerDown = (e: PointerEvent) => {
    if (!this.canvas || !this.state.pack)
      return
    const rect = this.canvas.getBoundingClientRect()

    if (e.button === 0) {
      const world = this.camera.screenToWorld(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height)

      // 1. Проверяем попадание в фишку на сцене (сверху вниз)
      for (let i = this.state.pack.sceneChips.length - 1; i >= 0; i--) {
        const pc = this.state.pack.sceneChips[i]!
        const tpl = this.state.pack.chips.find(c => c.id === pc.templateId)
        if (!tpl)
          continue
        const hw = (tpl.config.aspectW * tpl.config.scale) * 0.5
        const hh = (tpl.config.aspectH * tpl.config.scale) * 0.5
        if (Math.abs(world.x - pc.worldPos.x) <= hw && Math.abs(world.y - pc.worldPos.y) <= hh) {
          this.draggingChip = pc
          this.state.selectedSceneChipId = pc.instanceId
          this.state.selectedSceneFieldId = null
          this.canvas.setPointerCapture(e.pointerId)
          return
        }
      }

      // 2. Проверяем попадание в поле на сцене
      for (let i = this.state.pack.sceneFields.length - 1; i >= 0; i--) {
        const pf = this.state.pack.sceneFields[i]!
        if (
          world.x >= pf.worldPos.x
          && world.x <= pf.worldPos.x + pf.size.x
          && world.y >= pf.worldPos.y
          && world.y <= pf.worldPos.y + pf.size.y
        ) {
          this.draggingField = pf
          this.dragOffset = { x: world.x - pf.worldPos.x, y: world.y - pf.worldPos.y }
          this.state.selectedSceneFieldId = pf.instanceId
          this.state.selectedSceneChipId = null
          this.canvas.setPointerCapture(e.pointerId)
          return
        }
      }
    }

    if (e.button === 1 || e.button === 0) {
      this.isPanning = true
      this.lastPointer = { x: e.clientX, y: e.clientY }
      this.canvas.setPointerCapture(e.pointerId)
    }
  }

  private onPointerMove = (e: PointerEvent) => {
    if (!this.canvas)
      return
    const rect = this.canvas.getBoundingClientRect()

    if (this.draggingChip) {
      const world = this.camera.screenToWorld(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height)
      this.draggingChip.worldPos.x = Math.round(world.x * 2) / 2
      this.draggingChip.worldPos.y = Math.round(world.y * 2) / 2
      return
    }

    if (this.draggingField) {
      const world = this.camera.screenToWorld(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height)
      this.draggingField.worldPos.x = Math.round((world.x - this.dragOffset.x) * 2) / 2
      this.draggingField.worldPos.y = Math.round((world.y - this.dragOffset.y) * 2) / 2
      return
    }

    if (this.isPanning) {
      const dx = e.clientX - this.lastPointer.x
      const dy = e.clientY - this.lastPointer.y
      this.lastPointer = { x: e.clientX, y: e.clientY }
      this.camera.panByScreenDelta(dx, dy)
    }
  }

  private onPointerUp = (e: PointerEvent) => {
    if (this.draggingChip || this.draggingField || this.isPanning) {
      this.draggingChip = null
      this.draggingField = null
      this.isPanning = false
      this.canvas?.releasePointerCapture(e.pointerId)
    }
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault()
    if (!this.canvas)
      return
    const rect = this.canvas.getBoundingClientRect()
    const zoomFactor = e.deltaY < 0
      ? 1.15
      : 1 / 1.15
    this.camera.zoomAtScreenPoint(zoomFactor, e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height)
  }

  private bindEvents(canvas: HTMLCanvasElement) {
    canvas.addEventListener('pointerdown', this.onPointerDown)
    canvas.addEventListener('pointermove', this.onPointerMove)
    canvas.addEventListener('pointerup', this.onPointerUp)
    canvas.addEventListener('wheel', this.onWheel, { passive: false })
  }

  private unbindEvents(canvas: HTMLCanvasElement) {
    canvas.removeEventListener('pointerdown', this.onPointerDown)
    canvas.removeEventListener('pointermove', this.onPointerMove)
    canvas.removeEventListener('pointerup', this.onPointerUp)
    canvas.removeEventListener('wheel', this.onWheel)
  }
}
export const PackEditorApp = new PackEditorController()
