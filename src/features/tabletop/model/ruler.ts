import type { GhostPathPreview } from '@/features/tabletop/engine/ghostMove'
import type { TabletopGrid } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import {
  axialHexToWorld,
  computeGhostPath,
  gridLocalToWorld,
  hexGridSteps,
  squareGridSteps,
  worldToAxialHex,
  worldToGridLocal,
} from '@/features/tabletop/engine/ghostMove'

export const RULER_CONE_ANGLES = [30, 45, 60, 90, 120] as const
export type RulerConeAngle = (typeof RULER_CONE_ANGLES)[number]
export type RulerShape = 'line' | 'circle' | `cone${RulerConeAngle}`

export interface RulerLineSegment {
  startWorld: Vec2
  endWorld: Vec2
  path: GhostPathPreview
}

export interface RulerState {
  active: boolean
  shape: RulerShape
  startWorld: Vec2
  endWorld: Vec2
  screenX: number
  screenY: number
  path: GhostPathPreview | null
  /** Зафиксированные Shift+click сегменты линии (для общего расстояния). */
  lineSegments?: RulerLineSegment[]
}

export interface RulerLineTotals {
  directCells: number
  stepCells: number
}

/** Текущий сегмент + зафиксированные сегменты, в клетках. */
export function getRulerLineTotals(ruler: Pick<RulerState, 'path' | 'lineSegments'>): RulerLineTotals {
  const paths = (ruler.lineSegments ?? []).map(segment => segment.path)
  if (ruler.path)
    paths.push(ruler.path)
  const directCells = paths.reduce((sum, path) => sum + path.directCells, 0)
  const stepCells = paths.reduce((sum, path) => sum + path.stepCells, 0)
  return {
    directCells: Math.round(directCells * 10) / 10,
    stepCells: Math.round(stepCells),
  }
}

export function getRulerConeAngle(shape: RulerShape): number | null {
  if (!shape.startsWith('cone'))
    return null
  const angle = Number(shape.slice(4))
  return Number.isFinite(angle) && angle > 0
    ? angle
    : null
}

function isInsideCone(
  point: Vec2,
  origin: Vec2,
  direction: number,
  angleDeg: number,
): boolean {
  const dx = point.x - origin.x
  const dy = point.y - origin.y
  if (dx === 0 && dy === 0)
    return true
  let difference = Math.abs(Math.atan2(dy, dx) - direction)
  if (difference > Math.PI)
    difference = Math.PI * 2 - difference
  return difference <= (angleDeg * Math.PI) / 360 + 1e-9
}

/**
 * Область действия по правилам клеточной сетки:
 * - линия — путь клеток (5-10-5 / hex);
 * - круг — клетки, чья дистанция в шагах от исходной клетки ≤ радиуса;
 * - конус — те же клетки в пределах угла относительно направления протяжки.
 *
 * Для квадратов используется 5-10-5, для гексов — cube-distance.
 */
export function computeRulerArea(
  shape: RulerShape,
  startWorld: Vec2,
  endWorld: Vec2,
  grid: TabletopGrid,
): GhostPathPreview {
  const basePath = computeGhostPath(startWorld, endWorld, grid)
  if (shape === 'line')
    return basePath

  const unit = Math.max(0.5, grid.cellUnits)
  const radius = basePath.stepCells
  if (radius <= 0)
    return { ...basePath, cells: [] }

  const coneAngle = getRulerConeAngle(shape)
  const direction = Math.atan2(endWorld.y - startWorld.y, endWorld.x - startWorld.x)
  const cells: Vec2[] = []

  if (grid.gridType === 'hex') {
    const originLocal = worldToGridLocal(startWorld, grid)
    const originHex = worldToAxialHex(originLocal.x, originLocal.y, unit)
    for (let dq = -radius; dq <= radius; dq++) {
      for (let dr = -radius; dr <= radius; dr++) {
        if (hexGridSteps(dq, dr) > radius)
          continue
        const center = gridLocalToWorld(
          axialHexToWorld(originHex.q + dq, originHex.r + dr, unit),
          grid,
        )
        const isOrigin = dq === 0 && dr === 0
        if (shape === 'circle' || isOrigin || (coneAngle !== null && isInsideCone(center, startWorld, direction, coneAngle)))
          cells.push(center)
      }
    }
  }
  else {
    const originLocal = worldToGridLocal(startWorld, grid)
    const originX = Math.floor(originLocal.x / unit)
    const originY = Math.floor(originLocal.y / unit)
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        if (squareGridSteps(dx, dy) > radius)
          continue
        const center = gridLocalToWorld({
          x: (originX + dx + 0.5) * unit,
          y: (originY + dy + 0.5) * unit,
        }, grid)
        const isOrigin = dx === 0 && dy === 0
        if (shape === 'circle' || isOrigin || (coneAngle !== null && isInsideCone(center, startWorld, direction, coneAngle)))
          cells.push({ x: center.x - unit * 0.5, y: center.y - unit * 0.5 })
      }
    }
  }

  return { ...basePath, cells }
}
