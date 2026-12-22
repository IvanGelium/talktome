import type { TabletopDungeon } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { TtApp } from '@/features/tabletop/engine/app'
import { isPointInDungeonBounds, isPointInDungeonWalls } from '@/features/tabletop/model/dungeon'
import { dungeonEditor } from '@/features/tabletop/model/dungeonEditor'
import { getLocalVisionMask } from '@/features/tabletop/model/dungeonVision'

function tracePolygon(ctx: CanvasRenderingContext2D, outer: Vec2[], holes: Vec2[][], toScreen: (p: Vec2) => Vec2): void {
  const add = (ring: Vec2[]) => {
    if (ring.length < 2)
      return
    const first = toScreen(ring[0]!)
    ctx.moveTo(first.x, first.y)
    for (let i = 1; i < ring.length; i++) {
      const p = toScreen(ring[i]!)
      ctx.lineTo(p.x, p.y)
    }
    ctx.closePath()
  }
  add(outer)
  for (const hole of holes)
    add(hole)
}

function drawDungeon(
  ctx: CanvasRenderingContext2D,
  dungeon: TabletopDungeon,
  toScreen: (p: Vec2) => Vec2,
  highlighted: boolean,
  isPreview: boolean,
): void {
  ctx.save()
  ctx.globalAlpha = isPreview ? 0.65 : 1
  ctx.beginPath()
  for (const polygon of dungeon.walls)
    tracePolygon(ctx, polygon.outer, polygon.holes, toScreen)
  ctx.fillStyle = 'rgba(24, 19, 14, 0.82)'
  ctx.fill('evenodd')
  ctx.strokeStyle = 'rgba(218, 197, 154, 0.45)'
  ctx.lineWidth = 1
  ctx.stroke()

  ctx.beginPath()
  const bounds = dungeon.bounds.map(toScreen)
  if (bounds.length > 0) {
    ctx.moveTo(bounds[0]!.x, bounds[0]!.y)
    for (let i = 1; i < bounds.length; i++)
      ctx.lineTo(bounds[i]!.x, bounds[i]!.y)
    ctx.closePath()
  }
  ctx.setLineDash(highlighted
    ? []
    : [6, 4])
  ctx.strokeStyle = highlighted ? '#e4b65c' : 'rgba(228, 182, 92, 0.55)'
  ctx.lineWidth = highlighted ? 2 : 1.5
  ctx.stroke()
  ctx.setLineDash([])

  if (highlighted) {
    for (const point of bounds) {
      ctx.fillStyle = '#ffe6a7'
      ctx.strokeStyle = '#7c5717'
      ctx.lineWidth = 1
      ctx.fillRect(point.x - 4, point.y - 4, 8, 8)
      ctx.strokeRect(point.x - 4, point.y - 4, 8, 8)
    }
  }
  ctx.restore()
}

function drawDungeonCirclePreview(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  if (!dungeonEditor.active || dungeonEditor.tool !== 'circle')
    return
  const box = TtApp.getDungeonDragBox()
  if (!box)
    return
  const a = TtApp.snapDungeonPoint(box.start)
  const b = TtApp.snapDungeonPoint(box.end)
  const dx = Math.abs(a.x - b.x)
  const dy = Math.abs(a.y - b.y)
  if (dx < 0.05 && dy < 0.05)
    return
  const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  const radius = Math.min(dx, dy) / 2
  const screenCenter = TtApp.camera.worldToScreen(center.x, center.y, width, height)
  const screenRadius = radius * TtApp.camera.zoom
  ctx.save()
  ctx.beginPath()
  ctx.arc(screenCenter.x, screenCenter.y, screenRadius, 0, Math.PI * 2)
  ctx.fillStyle = dungeonEditor.mode === 'fill'
    ? 'rgba(143, 211, 163, 0.18)'
    : 'rgba(240, 195, 107, 0.18)'
  ctx.fill()
  ctx.strokeStyle = dungeonEditor.mode === 'fill'
    ? '#8fd3a3'
    : '#f0c36b'
  ctx.lineWidth = 2
  ctx.setLineDash([8, 5])
  ctx.stroke()
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.arc(screenCenter.x, screenCenter.y, 3, 0, Math.PI * 2)
  ctx.fillStyle = '#ffe6a7'
  ctx.fill()
  ctx.font = '600 12px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(255, 240, 200, 0.95)'
  ctx.fillText(`R ${radius.toFixed(1)}`, screenCenter.x, screenCenter.y + screenRadius + 16)
  ctx.restore()
}

export function drawDungeonOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.clearRect(0, 0, width, height)
  const session = TtApp.state.session
  if (!session)
    return
  const toScreen = (p: Vec2): Vec2 => {
    const world = TtApp.camera.worldToScreen(p.x, p.y, width, height)
    return world
  }
  const preview = dungeonEditor.preview
  const dungeons = session.dungeons ?? []
  for (const dungeon of dungeons) {
    const drawThis = preview && preview.id === dungeon.id
      ? preview
      : dungeon
    drawDungeon(ctx, drawThis, toScreen, dungeonEditor.active && dungeonEditor.targetId === dungeon.id, false)
  }
  if (preview && !dungeons.some(item => item.id === preview.id))
    drawDungeon(ctx, preview, toScreen, true, true)

  if (dungeonEditor.active && dungeonEditor.draft.length > 0) {
    const points = dungeonEditor.draft.map(toScreen)
    const pointer = toScreen(TtApp.pointerWorld)
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(points[0]!.x, points[0]!.y)
    for (let i = 1; i < points.length; i++)
      ctx.lineTo(points[i]!.x, points[i]!.y)
    ctx.lineTo(pointer.x, pointer.y)
    ctx.strokeStyle = dungeonEditor.mode === 'fill'
      ? '#8fd3a3'
      : '#f0c36b'
    ctx.lineWidth = 2
    ctx.stroke()
    for (const point of points) {
      ctx.fillStyle = '#ffe6a7'
      ctx.fillRect(point.x - 3, point.y - 3, 6, 6)
    }
    ctx.restore()
  }
  drawDungeonCirclePreview(ctx, width, height)
  drawDungeonFog(ctx, width, height)
}

let fogCanvas: HTMLCanvasElement | null = null
let fogMemoCanvas: HTMLCanvasElement | null = null
let fogVisibilityCanvas: HTMLCanvasElement | null = null
let fogDrawKey = ''
// «Слепок» исследованного: для каждой клетки храним, что там было видно (0 — пусто, 1 — пол, 2 — стена).
const exploredTerrain = new Map<string, Uint8Array>()

const FOG_SCALE = 12

function ensureFogCanvas(current: HTMLCanvasElement | null, width: number, height: number): HTMLCanvasElement {
  if (!current)
    current = document.createElement('canvas')
  if (current.width !== width || current.height !== height) {
    current.width = width
    current.height = height
  }
  return current
}

function traceDungeonBoundsPath(ctx: CanvasRenderingContext2D, dungeons: readonly TabletopDungeon[]): void {
  ctx.beginPath()
  for (const dungeon of dungeons) {
    if (dungeon.bounds.length < 3)
      continue
    ctx.moveTo(dungeon.bounds[0]!.x * FOG_SCALE, dungeon.bounds[0]!.y * FOG_SCALE)
    for (let i = 1; i < dungeon.bounds.length; i++)
      ctx.lineTo(dungeon.bounds[i]!.x * FOG_SCALE, dungeon.bounds[i]!.y * FOG_SCALE)
    ctx.closePath()
  }
}

function drawDungeonFog(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const session = TtApp.state.session
  if (!session)
    return
  const mask = getLocalVisionMask(session, TtApp.state.localPeerId, TtApp.state.gmVisionChipId ?? null)
  if (!mask)
    return
  const fogW = Math.max(1, Math.ceil(session.worldSize.x * FOG_SCALE))
  const fogH = Math.max(1, Math.ceil(session.worldSize.y * FOG_SCALE))
  const canvas = ensureFogCanvas(fogCanvas, fogW, fogH)
  fogCanvas = canvas
  const key = `${mask.key}:${mask.sig}:${fogW}x${fogH}`
  if (key !== fogDrawKey) {
    fogDrawKey = key
    const fctx = canvas.getContext('2d')
    if (!fctx)
      return
    fctx.setTransform(1, 0, 0, 1, 0, 0)
    fctx.globalCompositeOperation = 'source-over'
    fctx.filter = 'none'
    fctx.clearRect(0, 0, fogW, fogH)
    const dungeons = session.dungeons ?? []
    const cellCount = mask.cols * mask.rows
    const cellPx = mask.cell * FOG_SCALE
    let terrain = exploredTerrain.get(mask.key)
    if (!terrain || terrain.length !== cellCount) {
      terrain = new Uint8Array(cellCount)
      exploredTerrain.set(mask.key, terrain)
    }

    // 1. Базовый тёмный туман по всем bounds данжей.
    traceDungeonBoundsPath(fctx, dungeons)
    fctx.fillStyle = 'rgba(4, 5, 8, 1)'
    fctx.fill('evenodd')

    const memo = ensureFogCanvas(fogMemoCanvas, fogW, fogH)
    fogMemoCanvas = memo
    const mctx = memo.getContext('2d')
    const vis = ensureFogCanvas(fogVisibilityCanvas, fogW, fogH)
    fogVisibilityCanvas = vis
    const vctx = vis.getContext('2d')
    if (!mctx || !vctx)
      return
    mctx.clearRect(0, 0, fogW, fogH)
    vctx.clearRect(0, 0, fogW, fogH)
    mctx.fillStyle = 'rgba(215, 210, 200, 0.14)'
    vctx.fillStyle = '#ffffff'

    const cellDungeon = new Int16Array(cellCount).fill(-1)
    for (let gy = 0; gy < mask.rows; gy++) {
      for (let gx = 0; gx < mask.cols; gx++) {
        const wx = (gx + 0.5) * mask.cell
        const wy = (gy + 0.5) * mask.cell
        let dungeonIndex = -1
        for (let i = 0; i < dungeons.length; i++) {
          if (isPointInDungeonBounds(dungeons[i]!, { x: wx, y: wy })) {
            dungeonIndex = i
            break
          }
        }
        if (dungeonIndex < 0)
          continue
        const index = gy * mask.cols + gx
        cellDungeon[index] = dungeonIndex
        if (mask.visible[index]) {
          // Перезаписываем слепок только тем, что реально видно сейчас.
          terrain[index] = isPointInDungeonWalls(dungeons[dungeonIndex]!, { x: wx, y: wy })
            ? 2
            : 1
          continue
        }
        if (terrain[index] === 2) {
          // Исследованная стена — приглушённый Ч/Б слепок (едва светлее тумана).
          mctx.fillStyle = 'rgba(120, 116, 108, 0.12)'
          mctx.fillRect(gx * cellPx, gy * cellPx, cellPx + 0.75, cellPx + 0.75)
        }
        else if (terrain[index] === 1) {
          mctx.fillStyle = 'rgba(215, 210, 200, 0.24)'
          mctx.fillRect(gx * cellPx, gy * cellPx, cellPx + 0.75, cellPx + 0.75)
        }
      }
    }

    // 2. Память: сильно размытый полупрозрачный слепок (без квадратной текстурки).
    fctx.save()
    traceDungeonBoundsPath(fctx, dungeons)
    fctx.clip('evenodd')
    fctx.filter = `blur(${Math.round(cellPx * 2.4)}px)`
    fctx.drawImage(memo, 0, 0)
    fctx.restore()

    // 3. Видимое сейчас: вырезаем из тумана размытой маской (плюс один соседний ряд клеток,
    //    чтобы стены на границе видимой зоны не оставляли зубцов).
    for (let gy = 0; gy < mask.rows; gy++) {
      for (let gx = 0; gx < mask.cols; gx++) {
        const index = gy * mask.cols + gx
        if (!mask.visible[index])
          continue
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = gx + dx
            const ny = gy + dy
            if (nx < 0 || ny < 0 || nx >= mask.cols || ny >= mask.rows)
              continue
            if ((cellDungeon[ny * mask.cols + nx] ?? -1) < 0)
              continue
            vctx.fillRect(nx * cellPx, ny * cellPx, cellPx + 0.75, cellPx + 0.75)
          }
        }
      }
    }
    fctx.save()
    traceDungeonBoundsPath(fctx, dungeons)
    fctx.clip('evenodd')
    fctx.globalCompositeOperation = 'destination-out'
    fctx.filter = `blur(${Math.round(cellPx * 0.8)}px)`
    fctx.drawImage(vis, 0, 0)
    fctx.restore()
  }
  ctx.save()
  ctx.translate(width / 2, height / 2)
  ctx.rotate(TtApp.camera.rotation)
  ctx.scale(TtApp.camera.zoom, TtApp.camera.zoom)
  ctx.translate(-TtApp.camera.x, -TtApp.camera.y)
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(canvas, 0, 0, session.worldSize.x, session.worldSize.y)
  ctx.restore()
}
