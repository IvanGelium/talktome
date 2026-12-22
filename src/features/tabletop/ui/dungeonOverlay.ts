import type { TabletopDungeon } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { TtApp } from '@/features/tabletop/engine/app'
import { isPointInDungeonBounds } from '@/features/tabletop/model/dungeon'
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
  drawDungeonFog(ctx, width, height)
}

let fogCanvas: HTMLCanvasElement | null = null
let fogDrawKey = ''

function makeFogCanvas(width: number, height: number): HTMLCanvasElement {
  if (!fogCanvas)
    fogCanvas = document.createElement('canvas')
  if (fogCanvas.width !== width || fogCanvas.height !== height) {
    fogCanvas.width = width
    fogCanvas.height = height
    fogDrawKey = ''
  }
  return fogCanvas
}

function drawDungeonFog(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const session = TtApp.state.session
  if (!session)
    return
  const mask = getLocalVisionMask(session, TtApp.state.localPeerId, TtApp.state.gmVisionChipId ?? null)
  if (!mask)
    return
  const fogScale = 8
  const fogW = Math.max(1, Math.ceil(session.worldSize.x * fogScale))
  const fogH = Math.max(1, Math.ceil(session.worldSize.y * fogScale))
  const canvas = makeFogCanvas(fogW, fogH)
  const key = `${mask.key}:${mask.sig}:${fogW}x${fogH}`
  if (key !== fogDrawKey) {
    fogDrawKey = key
    const fctx = canvas.getContext('2d')
    if (!fctx)
      return
    fctx.clearRect(0, 0, fogW, fogH)
    const dungeons = session.dungeons ?? []
    for (let gy = 0; gy < mask.rows; gy++) {
      for (let gx = 0; gx < mask.cols; gx++) {
        const wx = (gx + 0.5) * mask.cell
        const wy = (gy + 0.5) * mask.cell
        let inside = false
        for (const dungeon of dungeons) {
          if (isPointInDungeonBounds(dungeon, { x: wx, y: wy })) {
            inside = true
            break
          }
        }
        if (!inside)
          continue
        const index = gy * mask.cols + gx
        if (mask.visible[index])
          continue
        fctx.fillStyle = mask.explored[index]
          ? 'rgba(0, 0, 0, 0.45)'
          : 'rgba(0, 0, 0, 0.86)'
        fctx.fillRect(gx * mask.cell * fogScale, gy * mask.cell * fogScale, mask.cell * fogScale + 0.5, mask.cell * fogScale + 0.5)
      }
    }
  }
  ctx.save()
  ctx.translate(width / 2, height / 2)
  ctx.rotate(TtApp.camera.rotation)
  ctx.scale(TtApp.camera.zoom, TtApp.camera.zoom)
  ctx.translate(-TtApp.camera.x, -TtApp.camera.y)
  ctx.imageSmoothingEnabled = true
  ctx.filter = 'blur(1.5px)'
  ctx.drawImage(canvas, 0, 0, session.worldSize.x, session.worldSize.y)
  ctx.restore()
}
