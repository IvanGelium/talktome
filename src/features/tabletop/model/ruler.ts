import type { GhostPathPreview } from '@/features/tabletop/engine/ghostMove'
import type { TabletopGrid } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { computeGhostPath } from '@/features/tabletop/engine/ghostMove'

export type RulerShape = 'line' | 'circle' | 'cone' | 'cube'

export interface RulerState {
  active: boolean
  shape: RulerShape
  startWorld: Vec2
  endWorld: Vec2
  screenX: number
  screenY: number
  path: GhostPathPreview | null
}

export function computeRulerArea(
  shape: RulerShape,
  startWorld: Vec2,
  endWorld: Vec2,
  grid: TabletopGrid,
): GhostPathPreview {
  const basePath = computeGhostPath(startWorld, endWorld, grid)
  if (shape === 'line') {
    return basePath
  }

  const unit = Math.max(0.5, grid.cellUnits)
  const ox = grid.offset.x
  const oy = grid.offset.y
  const radius = Math.hypot(endWorld.x - startWorld.x, endWorld.y - startWorld.y)

  if (radius < 0.05) {
    return { ...basePath, cells: [] }
  }

  const dirAngle = Math.atan2(endWorld.y - startWorld.y, endWorld.x - startWorld.x)
  const cells: Vec2[] = []

  // Перебираем ограничивающий квадрат вокруг зоны действия с шагом сетки
  const minCol = Math.floor((startWorld.x - radius - ox) / unit)
  const maxCol = Math.ceil((startWorld.x + radius - ox) / unit)
  const minRow = Math.floor((startWorld.y - radius - oy) / unit)
  const maxRow = Math.ceil((startWorld.y + radius - oy) / unit)

  const isHex = grid.gridType === 'hex'
  const hexRowStep = unit * 0.8660254 // sqrt(3)/2 для pointy-top гексов

  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      // Координаты центра клетки или гекса
      let cx: number
      let cy: number
      if (isHex) {
        const rowShift = Math.abs(r % 2) === 1
          ? unit * 0.5
          : 0
        cx = ox + c * unit + rowShift
        cy = oy + r * hexRowStep
      }
      else {
        cx = ox + (c + 0.5) * unit
        cy = oy + (r + 0.5) * unit
      }

      const dx = cx - startWorld.x
      const dy = cy - startWorld.y
      const dist = Math.hypot(dx, dy)

      let inside = false
      if (shape === 'circle') {
        inside = dist <= radius + unit * 0.1
      }
      else if (shape === 'cone') {
        if (dist <= radius + unit * 0.1) {
          const cellAngle = Math.atan2(dy, dx)
          let diff = Math.abs(cellAngle - dirAngle)
          if (diff > Math.PI)
            diff = 2 * Math.PI - diff
          // Конус 60 градусов (по 30 градусов в каждую сторону от оси)
          inside = diff <= Math.PI / 6 + 0.05
        }
      }
      else if (shape === 'cube') {
        const minX = Math.min(startWorld.x, endWorld.x)
        const maxX = Math.max(startWorld.x, endWorld.x)
        const minY = Math.min(startWorld.y, endWorld.y)
        const maxY = Math.max(startWorld.y, endWorld.y)
        inside = cx >= minX && cx <= maxX && cy >= minY && cy <= maxY
      }

      if (inside) {
        cells.push(isHex
          ? { x: cx, y: cy }
          : { x: ox + c * unit, y: oy + r * unit })
      }
    }
  }

  return {
    gridType: grid.gridType,
    cells,
    directCells: basePath.directCells,
    stepCells: basePath.stepCells,
  }
}
