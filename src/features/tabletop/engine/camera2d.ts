import type { Vec2 } from '@/types/basic'

export class Camera2D {
  x = 0
  y = 0
  zoom = 20
  rotation = 0

  targetX = 0
  targetY = 0
  targetZoom = 20
  smooth = true

  minZoom = 2
  maxZoom = 300

  update(dt: number, worldSize?: Vec2, viewportW?: number, viewportH?: number) {
    if (worldSize && viewportW && viewportH) {
      this.applyConstraints(worldSize, viewportW, viewportH)
    }

    if (!this.smooth) {
      this.x = this.targetX
      this.y = this.targetY
      this.zoom = this.targetZoom
      return
    }
    const factor = 1 - Math.exp(-15 * dt)
    this.x += (this.targetX - this.x) * factor
    this.y += (this.targetY - this.y) * factor
    this.zoom += (this.targetZoom - this.zoom) * factor
  }

  applyConstraints(worldSize: Vec2, viewportW: number, viewportH: number) {
    const fitZoom = Math.min(
      viewportW / Math.max(worldSize.x, 1),
      viewportH / Math.max(worldSize.y, 1),
    )

    this.minZoom = Math.max(0.5, fitZoom * 0.1)
    this.maxZoom = Math.max(fitZoom * 5.0, 100)

    this.targetZoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.targetZoom))
    this.targetX = Math.max(0, Math.min(worldSize.x, this.targetX))
    this.targetY = Math.max(0, Math.min(worldSize.y, this.targetY))
  }

  panByScreenDelta(dx: number, dy: number) {
    const cos = Math.cos(-this.rotation)
    const sin = Math.sin(-this.rotation)
    const worldDx = (dx * cos - dy * sin) / this.zoom
    const worldDy = (dx * sin + dy * cos) / this.zoom

    this.targetX -= worldDx
    this.targetY -= worldDy
  }

  zoomAtScreenPoint(zoomFactor: number, screenX: number, screenY: number, viewportW: number, viewportH: number) {
    const before = this.screenToWorld(screenX, screenY, viewportW, viewportH)

    this.targetZoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.targetZoom * zoomFactor))

    const prevZoom = this.zoom
    this.zoom = this.targetZoom
    const after = this.screenToWorld(screenX, screenY, viewportW, viewportH)
    this.zoom = prevZoom

    this.targetX += before.x - after.x
    this.targetY += before.y - after.y
  }

  worldToScreen(worldX: number, worldY: number, viewportW: number, viewportH: number): Vec2 {
    const dx = worldX - this.x
    const dy = worldY - this.y
    const cos = Math.cos(this.rotation)
    const sin = Math.sin(this.rotation)
    return {
      x: viewportW * 0.5 + (dx * cos - dy * sin) * this.zoom,
      y: viewportH * 0.5 + (dx * sin + dy * cos) * this.zoom,
    }
  }

  screenToWorld(screenX: number, screenY: number, viewportW: number, viewportH: number): Vec2 {
    const cx = screenX - viewportW * 0.5
    const cy = screenY - viewportH * 0.5
    const cos = Math.cos(-this.rotation)
    const sin = Math.sin(-this.rotation)

    return {
      x: this.x + (cx * cos - cy * sin) / this.zoom,
      y: this.y + (cx * sin + cy * cos) / this.zoom,
    }
  }
}
