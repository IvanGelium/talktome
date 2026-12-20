import type { TabletopGrid } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'

export interface GhostPathPreview {
  gridType: 'quad' | 'hex'
  /** Поворот сетки в градусах; клетки нарисованы с учётом него. */
  rotation: number
  cells: Vec2[] // для quad: левый верхний угол клетки; для hex: центр гекса
  directCells: number // прямая дистанция в клетках (float, 1 знак)
  stepCells: number // дистанция по правилам сетки (целое число: D&D 5-10-5 для quad, гексы для hex)
}

const SQRT3 = Math.sqrt(3)

function gridRotationRadians(grid: TabletopGrid): number {
  return ((grid.rotation ?? 0) * Math.PI) / 180
}

/** Мир → координаты сетки без offset/rotation (как uv в GRID_FS). */
export function worldToGridLocal(world: Vec2, grid: TabletopGrid): Vec2 {
  const x = world.x - grid.offset.x
  const y = world.y - grid.offset.y
  const angle = -gridRotationRadians(grid)
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return { x: x * cos - y * sin, y: x * sin + y * cos }
}

/** Локальные координаты сетки → мир. */
export function gridLocalToWorld(local: Vec2, grid: TabletopGrid): Vec2 {
  const angle = gridRotationRadians(grid)
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return {
    x: grid.offset.x + local.x * cos - local.y * sin,
    y: grid.offset.y + local.x * sin + local.y * cos,
  }
}

/** Шаги по 5-10-5 для квадратной сетки. */
export function squareGridSteps(dx: number, dy: number): number {
  const diagonal = Math.min(Math.abs(dx), Math.abs(dy))
  const straight = Math.abs(Math.abs(dx) - Math.abs(dy))
  return straight + diagonal + Math.floor(diagonal / 2)
}

/** Шаги по гексагональной сетке (аксиальные координаты). */
export function hexGridSteps(dq: number, dr: number): number {
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr))
}

// Перевод мировых координат в аксиальные координаты гекса (pointy-top, ширина гекса = unit)
/** Локальные координаты сетки → аксиальные координаты гекса. */
export function worldToAxialHex(wx: number, wy: number, unit: number): { q: number, r: number } {
  // В нашем шейдере r_shader = vec2(1.0, 1.7320508), ширина гекса = 1.0, радиус = 1 / sqrt(3)
  const size = unit / SQRT3
  const qFrac = ((SQRT3 / 3) * wx - (1 / 3) * wy) / size
  const rFrac = ((2 / 3) * wy) / size

  // Кубическое округление до ближайшего гекса
  const x = qFrac
  const z = rFrac
  const y = -x - z

  let rx = Math.round(x)
  let ry = Math.round(y)
  let rz = Math.round(z)

  const xDiff = Math.abs(rx - x)
  const yDiff = Math.abs(ry - y)
  const zDiff = Math.abs(rz - z)

  if (xDiff > yDiff && xDiff > zDiff)
    rx = -ry - rz
  else if (yDiff > zDiff)
    ry = -rx - rz
  else rz = -rx - ry

  return { q: rx, r: rz }
}

/** Аксиальные координаты гекса → локальные координаты сетки. */
export function axialHexToWorld(q: number, r: number, unit: number): Vec2 {
  const size = unit / SQRT3
  return {
    x: size * SQRT3 * (q + r * 0.5),
    y: size * 1.5 * r,
  }
}

export function computeGhostPath(
  startWorld: Vec2,
  endWorld: Vec2,
  grid: TabletopGrid,
): GhostPathPreview {
  const unit = Math.max(0.5, grid.cellUnits)
  const startLocal = worldToGridLocal(startWorld, grid)
  const endLocal = worldToGridLocal(endWorld, grid)

  // Прямая дистанция в клетках (округленная до десятых)
  const rawDist = Math.hypot(endWorld.x - startWorld.x, endWorld.y - startWorld.y) / unit
  const directCells = Math.round(rawDist * 10) / 10

  // --- РЕЖИМ ГЕКСОВ ---
  if (grid.gridType === 'hex') {
    const startHex = worldToAxialHex(startLocal.x, startLocal.y, unit)
    const endHex = worldToAxialHex(endLocal.x, endLocal.y, unit)

    const dq = endHex.q - startHex.q
    const dr = endHex.r - startHex.r
    const ds = -dq - dr
    const stepCells = Math.max(Math.abs(dq), Math.abs(dr), Math.abs(ds))

    // Линейная интерполяция в кубических координатах гекса для подсветки пути
    const cells: Vec2[] = []
    const N = Math.max(1, stepCells)
    for (let i = 0; i <= stepCells; i++) {
      const t = stepCells === 0
        ? 0
        : i / N
      const fq = startHex.q + dq * t + 1e-6
      const fr = startHex.r + dr * t + 1e-6
      const fs = -fq - fr

      let rq = Math.round(fq)
      let rr = Math.round(fr)
      const rs = Math.round(fs)

      const qd = Math.abs(rq - fq)
      const rd = Math.abs(rr - fr)
      const sd = Math.abs(rs - fs)

      if (qd > rd && qd > sd)
        rq = -rr - rs
      else if (rd > sd)
        rr = -rq - rs

      const center = gridLocalToWorld(axialHexToWorld(rq, rr, unit), grid)
      cells.push(center)
    }

    return {
      gridType: 'hex',
      rotation: grid.rotation ?? 0,
      cells,
      directCells,
      stepCells,
    }
  }

  // --- РЕЖИМ КВАДРАТОВ (D&D 5-10-5) ---
  const c0x = Math.floor(startLocal.x / unit)
  const c0y = Math.floor(startLocal.y / unit)
  const c1x = Math.floor(endLocal.x / unit)
  const c1y = Math.floor(endLocal.y / unit)

  const dx = Math.abs(c1x - c0x)
  const dy = Math.abs(c1y - c0y)

  // Каждая вторая диагональ стоит 2 клетки: (diag * 1.5 с округлением вниз) + прямые шаги
  const diagSteps = Math.min(dx, dy)
  const straightSteps = Math.abs(dx - dy)
  const stepCells = straightSteps + diagSteps + Math.floor(diagSteps / 2)

  const cells: Vec2[] = []
  let x = c0x
  let y = c0y
  const sx = c0x < c1x
    ? 1
    : -1
  const sy = c0y < c1y
    ? 1
    : -1
  let err = dx - dy

  let safety = 0
  while (safety < 500) {
    safety += 1
    const center = gridLocalToWorld({ x: (x + 0.5) * unit, y: (y + 0.5) * unit }, grid)
    cells.push({ x: center.x - unit * 0.5, y: center.y - unit * 0.5 })
    if (x === c1x && y === c1y)
      break
    const e2 = 2 * err
    if (e2 > -dy) {
      err -= dy
      x += sx
    }
    if (e2 < dx) {
      err += dx
      y += sy
    }
  }

  return {
    gridType: 'quad',
    rotation: grid.rotation ?? 0,
    cells,
    directCells,
    stepCells,
  }
}
