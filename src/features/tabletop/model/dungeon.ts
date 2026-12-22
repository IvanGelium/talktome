import type { ChipLightSettings } from '@/features/tabletop/types/chipEditor'
import type { PlacedChip, PlacedStack, TabletopDungeon, TabletopDungeonLightLevel, TabletopDungeonPolygon } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { clipperBoolean, clipperInflate, clipperSimplify } from '@/features/tabletop/geometry/clipper'

export const DUNGEON_CLEAN_MAX = 4
/** Физический коллайдер фишки — 80% от её визуальных габаритов. */
export const DUNGEON_COLLIDER_SCALE = 0.8
export const CHIP_LIGHT_DEFAULT: ChipLightSettings = {
  enabled: false,
  level: 'bright',
  radius: 8,
  intensity: 70,
  color: '#ffb36b',
}

export function normalizeChipLight(light: Partial<ChipLightSettings> | null | undefined): ChipLightSettings | undefined {
  if (!light || typeof light !== 'object')
    return undefined
  return {
    enabled: light.enabled === true,
    level: light.level === 'dim'
      ? 'dim'
      : 'bright',
    radius: Number.isFinite(light.radius)
      ? Math.max(0, Math.min(200, Number(light.radius)))
      : CHIP_LIGHT_DEFAULT.radius,
    intensity: Number.isFinite(light.intensity)
      ? Math.max(0, Math.min(100, Number(light.intensity)))
      : CHIP_LIGHT_DEFAULT.intensity,
    color: typeof light.color === 'string' && /^#[0-9a-f]{6}$/i.test(light.color)
      ? light.color
      : CHIP_LIGHT_DEFAULT.color,
  }
}

function clonePoints(points: Vec2[]): Vec2[] {
  return points.map(point => ({ x: point.x, y: point.y }))
}

function isFinitePoint(point: Vec2 | undefined | null): point is Vec2 {
  return Boolean(point) && Number.isFinite(point!.x) && Number.isFinite(point!.y)
}

export function normalizeDungeonPolygons(raw: unknown): TabletopDungeonPolygon[] {
  if (!Array.isArray(raw))
    return []
  const result: TabletopDungeonPolygon[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object')
      continue
    const candidate = item as Partial<TabletopDungeonPolygon>
    if (!Array.isArray(candidate.outer))
      continue
    const outer = candidate.outer.filter((p): p is Vec2 => isFinitePoint(p))
    if (outer.length < 3)
      continue
    const holes = Array.isArray(candidate.holes)
      ? candidate.holes
          .filter((hole): hole is Vec2[] => Array.isArray(hole))
          .map(hole => hole.filter((p): p is Vec2 => isFinitePoint(p)))
          .filter(hole => hole.length >= 3)
      : []
    result.push({ outer, holes })
  }
  return result
}

export function normalizeDungeon(raw: unknown): TabletopDungeon | null {
  if (!raw || typeof raw !== 'object')
    return null
  const candidate = raw as Partial<TabletopDungeon>
  const id = typeof candidate.id === 'string' && candidate.id
    ? candidate.id
    : null
  const bounds = Array.isArray(candidate.bounds)
    ? candidate.bounds.filter((p): p is Vec2 => isFinitePoint(p))
    : []
  if (!id || bounds.length < 3)
    return null
  const baseLight = candidate.baseLight === 1 || candidate.baseLight === 2
    ? candidate.baseLight
    : 0
  return {
    id,
    bounds: clonePoints(bounds),
    walls: normalizeDungeonPolygons(candidate.walls),
    baseLight,
    ...(typeof candidate.cleanThreshold === 'number' && Number.isFinite(candidate.cleanThreshold)
      ? {
          cleanThreshold: Math.max(0, Math.min(DUNGEON_CLEAN_MAX, candidate.cleanThreshold)),
        }
      : {}),
    ...(typeof candidate.material === 'string'
      ? { material: candidate.material }
      : {}),
  }
}

export function normalizeDungeons(raw: unknown): TabletopDungeon[] {
  if (!Array.isArray(raw))
    return []
  const seen = new Set<string>()
  const result: TabletopDungeon[] = []
  for (const item of raw) {
    const dungeon = normalizeDungeon(item)
    if (!dungeon || seen.has(dungeon.id))
      continue
    seen.add(dungeon.id)
    result.push(dungeon)
  }
  return result
}

export function makeRectPolygon(a: Vec2, b: Vec2): Vec2[] {
  const left = Math.min(a.x, b.x)
  const right = Math.max(a.x, b.x)
  const top = Math.min(a.y, b.y)
  const bottom = Math.max(a.y, b.y)
  return [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom },
  ]
}

export function makeCirclePolygon(center: Vec2, radius: number, sides = 20): Vec2[] {
  const points: Vec2[] = []
  for (let i = 0; i < sides; i++) {
    const angle = (i / sides) * Math.PI * 2
    points.push({
      x: center.x + Math.cos(angle) * radius,
      y: center.y + Math.sin(angle) * radius,
    })
  }
  return points
}

export function polygonArea(points: readonly Vec2[]): number {
  let sum = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!
    const b = points[(i + 1) % points.length]!
    sum += a.x * b.y - b.x * a.y
  }
  return Math.abs(sum) / 2
}

/** Even-odd point-in-polygon по всем кольцам (outer + holes). */
export function isPointInRings(point: Vec2, rings: readonly (readonly Vec2[])[]): boolean {
  let inside = false
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i]!
      const b = ring[j]!
      if ((a.y > point.y) !== (b.y > point.y)
        && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) {
        inside = !inside
      }
    }
  }
  return inside
}

export function isPointInDungeonPolygons(point: Vec2, polygons: readonly TabletopDungeonPolygon[]): boolean {
  const rings: Vec2[][] = []
  for (const polygon of polygons) {
    rings.push(polygon.outer)
    rings.push(...polygon.holes)
  }
  return isPointInRings(point, rings)
}

export function isPointInDungeonBounds(dungeon: TabletopDungeon, point: Vec2): boolean {
  return isPointInRings(point, [dungeon.bounds])
}

export function isPointInDungeonWalls(dungeon: TabletopDungeon, point: Vec2): boolean {
  return isPointInDungeonPolygons(point, dungeon.walls)
}

export function isPointInDungeonFloor(dungeon: TabletopDungeon, point: Vec2): boolean {
  return isPointInDungeonBounds(dungeon, point) && !isPointInDungeonWalls(dungeon, point)
}

export function getPointsBounds(points: readonly Vec2[]) {
  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  let maxX = Number.NEGATIVE_INFINITY
  let maxY = Number.NEGATIVE_INFINITY
  for (const point of points) {
    minX = Math.min(minX, point.x)
    minY = Math.min(minY, point.y)
    maxX = Math.max(maxX, point.x)
    maxY = Math.max(maxY, point.y)
  }
  return { minX, minY, maxX, maxY }
}

export function createDungeonFromBounds(bounds: Vec2[], id: string, baseLight: TabletopDungeonLightLevel = 0): TabletopDungeon {
  return {
    id,
    bounds: clonePoints(bounds),
    walls: [
      {
        outer: clonePoints(bounds),
        holes: [],
      },
    ],
    baseLight,
  }
}

/** Авто-очистка: морфологическое открытие (удаляет тонкие перегородки и микростровки). */
export async function cleanDungeonWalls(walls: TabletopDungeonPolygon[], threshold: number): Promise<TabletopDungeonPolygon[]> {
  if (!(threshold > 0))
    return walls
  // Для твёрдого монолита стен открытие = Inflate(-T) -> Inflate(+T):
  // эрозия разрывает перемычки тоньше 2T и убирает мелкие островки,
  // дилатация возвращает толщину оставшихся стен.
  const eroded = await clipperInflate(walls, -threshold, 'round')
  if (eroded.length === 0)
    return []
  const opened = await clipperInflate(eroded, threshold, 'round')
  return clipperSimplify(opened, Math.max(0.01, threshold * 0.02))
}

export async function applyDungeonShape(
  dungeon: TabletopDungeon,
  shape: Vec2[],
  mode: 'carve' | 'fill',
): Promise<TabletopDungeon> {
  const boundsPoly: TabletopDungeonPolygon = { outer: dungeon.bounds, holes: [] }
  const clipped = await clipperBoolean('intersection', [shape], [boundsPoly])
  if (clipped.length === 0)
    return dungeon
  const nextWalls = mode === 'carve'
    ? await clipperBoolean('difference', dungeon.walls, clipped)
    : await clipperBoolean('union', dungeon.walls, clipped)
  const threshold = dungeon.cleanThreshold ?? 0
  const walls = threshold > 0
    ? await cleanDungeonWalls(nextWalls, threshold)
    : nextWalls
  return { ...dungeon, walls }
}

export async function clipDungeonWallsToBounds(dungeon: TabletopDungeon): Promise<TabletopDungeon> {
  const boundsPoly: TabletopDungeonPolygon = { outer: dungeon.bounds, holes: [] }
  const walls = await clipperBoolean('intersection', dungeon.walls, [boundsPoly])
  return { ...dungeon, walls }
}

export function translateDungeon(dungeon: TabletopDungeon, dx: number, dy: number): TabletopDungeon {
  const move = (p: Vec2): Vec2 => ({ x: p.x + dx, y: p.y + dy })
  return {
    ...dungeon,
    bounds: dungeon.bounds.map(move),
    walls: dungeon.walls.map(polygon => ({
      outer: polygon.outer.map(move),
      holes: polygon.holes.map(hole => hole.map(move)),
    })),
  }
}

export function translateDungeonClamped(dungeon: TabletopDungeon, dx: number, dy: number, worldSize: Vec2): TabletopDungeon {
  const box = getPointsBounds(dungeon.bounds)
  const minDx = -box.minX
  const maxDx = worldSize.x - box.maxX
  const minDy = -box.minY
  const maxDy = worldSize.y - box.maxY
  const safeDx = Math.max(minDx, Math.min(maxDx, dx))
  const safeDy = Math.max(minDy, Math.min(maxDy, dy))
  return translateDungeon(dungeon, safeDx, safeDy)
}

export function getChipFootprint(chip: Pick<PlacedChip, 'config'>, center: Vec2, rotationDeg: number): Vec2[] {
  const halfW = (chip.config.aspectW * chip.config.scale * DUNGEON_COLLIDER_SCALE) / 2
  const halfH = (chip.config.aspectH * chip.config.scale * DUNGEON_COLLIDER_SCALE) / 2
  const rad = (rotationDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const local: Vec2[] = [
    { x: -halfW, y: -halfH },
    { x: halfW, y: -halfH },
    { x: halfW, y: halfH },
    { x: -halfW, y: halfH },
  ]
  return local.map(point => ({
    x: center.x + point.x * cos - point.y * sin,
    y: center.y + point.x * sin + point.y * cos,
  }))
}

export function getStackFootprint(stack: Pick<PlacedStack, 'aspectW' | 'aspectH' | 'scale'>, center: Vec2, rotationDeg: number): Vec2[] {
  const halfW = (stack.aspectW * stack.scale * DUNGEON_COLLIDER_SCALE) / 2
  const halfH = (stack.aspectH * stack.scale * DUNGEON_COLLIDER_SCALE) / 2
  const rad = (rotationDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const local: Vec2[] = [
    { x: -halfW, y: -halfH },
    { x: halfW, y: -halfH },
    { x: halfW, y: halfH },
    { x: -halfW, y: halfH },
  ]
  return local.map(point => ({
    x: center.x + point.x * cos - point.y * sin,
    y: center.y + point.x * sin + point.y * cos,
  }))
}

function segmentsIntersect(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const cross = (p: Vec2, q: Vec2, r: Vec2) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
  const d1 = cross(a, b, c)
  const d2 = cross(a, b, d)
  const d3 = cross(c, d, a)
  const d4 = cross(c, d, b)
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0))
    && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
    return true
  }
  return false
}

function footprintOverlapsDungeon(dungeon: TabletopDungeon, footprint: Vec2[]): boolean {
  // Любая часть фишки внутри стен → пересечение запрещено.
  for (const point of footprint) {
    if (isPointInDungeonWalls(dungeon, point))
      return true
  }
  for (const polygon of dungeon.walls) {
    const rings = [polygon.outer, ...polygon.holes]
    for (const ring of rings) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i]!
        const b = ring[(i + 1) % ring.length]!
        for (let j = 0; j < footprint.length; j++) {
          const c = footprint[j]!
          const d = footprint[(j + 1) % footprint.length]!
          if (segmentsIntersect(a, b, c, d))
            return true
        }
      }
    }
  }
  // Если фишка полностью накрывает маленький островок стены — проверяем центр.
  return false
}

export function isFootprintPositionValid(dungeons: readonly TabletopDungeon[], footprint: Vec2[]): boolean {
  const center = footprint.reduce((acc, point) => ({ x: acc.x + point.x / footprint.length, y: acc.y + point.y / footprint.length }), { x: 0, y: 0 })
  for (const dungeon of dungeons) {
    if (!isPointInDungeonBounds(dungeon, center))
      continue
    if (footprintOverlapsDungeon(dungeon, footprint))
      return false
  }
  return true
}

/** Находит ближайшую валидную позицию рядом с target (простая сетка направлений). */
export function findNearestFloorPosition(
  dungeons: readonly TabletopDungeon[],
  makeFootprint: (center: Vec2) => Vec2[],
  target: Vec2,
  worldSize?: Vec2,
): Vec2 | null {
  if (isFootprintPositionValid(dungeons, makeFootprint(target)))
    return target
  for (let radius = 0.25; radius <= 20; radius += 0.25) {
    const steps = Math.max(8, Math.ceil(radius * 8))
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2
      const candidate = { x: target.x + Math.cos(angle) * radius, y: target.y + Math.sin(angle) * radius }
      if (worldSize && (candidate.x < 0 || candidate.y < 0 || candidate.x > worldSize.x || candidate.y > worldSize.y))
        continue
      if (isFootprintPositionValid(dungeons, makeFootprint(candidate)))
        return candidate
    }
  }
  return null
}
