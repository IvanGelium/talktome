import type { TabletopGrid } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'

export interface GhostPathPreview {
  gridType: 'quad' | 'hex'
  cells: Vec2[] // для quad: левый верхний угол клетки; для hex: центр гекса
  directCells: number // прямая дистанция в клетках (float, 1 знак)
  stepCells: number // дистанция по правилам сетки (целое число: D&D 5-10-5 для quad, гексы для hex)
}

const SQRT3 = Math.sqrt(3)

// Перевод мировых координат в аксиальные координаты гекса (pointy-top, ширина гекса = unit)
function worldToAxialHex(wx: number, wy: number, unit: number): { q: number, r: number } {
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

function axialHexToWorld(q: number, r: number, unit: number): Vec2 {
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
  const ox = grid.offset.x
  const oy = grid.offset.y

  // Прямая дистанция в клетках (округленная до десятых)
  const rawDist = Math.hypot(endWorld.x - startWorld.x, endWorld.y - startWorld.y) / unit
  const directCells = Math.round(rawDist * 10) / 10

  // --- РЕЖИМ ГЕКСОВ ---
  if (grid.gridType === 'hex') {
    const startHex = worldToAxialHex(startWorld.x - ox, startWorld.y - oy, unit)
    const endHex = worldToAxialHex(endWorld.x - ox, endWorld.y - oy, unit)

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

      const center = axialHexToWorld(rq, rr, unit)
      cells.push({ x: ox + center.x, y: oy + center.y })
    }

    return {
      gridType: 'hex',
      cells,
      directCells,
      stepCells,
    }
  }

  // --- РЕЖИМ КВАДРАТОВ (D&D 5-10-5) ---
  const c0x = Math.floor((startWorld.x - ox) / unit)
  const c0y = Math.floor((startWorld.y - oy) / unit)
  const c1x = Math.floor((endWorld.x - ox) / unit)
  const c1y = Math.floor((endWorld.y - oy) / unit)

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
    cells.push({ x: ox + x * unit, y: oy + y * unit })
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
    cells,
    directCells,
    stepCells,
  }
}
