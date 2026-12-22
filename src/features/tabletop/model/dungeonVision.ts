import type { ChipLightSettings } from '@/features/tabletop/types/chipEditor'
import type { PlacedChip, TabletopDungeon, TabletopSession } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { getPointsBounds, isPointInDungeonBounds } from '@/features/tabletop/model/dungeon'
import { getHeroChipValues } from '@/features/tabletop/model/heroChips'

export const VISION_CELL_SIZE = 0.5

export interface DungeonGrid {
  cols: number
  rows: number
  cell: number
}

export interface LocalVisionMask extends DungeonGrid {
  key: string
  sig: string
  visible: Uint8Array
  explored: Uint8Array
}

interface VisionContext {
  sig: string
  lights: Array<{ x: number, y: number, radius: number, level: 0 | 1 | 2 }>
  edges: Array<[Vec2, Vec2]>
}

const contextCache = new Map<string, VisionContext>()
const visionCache = new Map<string, LocalVisionMask>()
const exploredCache = new Map<string, Uint8Array>()

function segmentsIntersect(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const cross = (p: Vec2, q: Vec2, r: Vec2) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
  const d1 = cross(a, b, c)
  const d2 = cross(a, b, d)
  const d3 = cross(c, d, a)
  const d4 = cross(c, d, b)
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0))
    && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
}

export function getChipLight(chip: PlacedChip): ChipLightSettings | null {
  const configured = chip.config.light
  if (configured?.enabled && configured.radius > 0)
    return configured
  // Старое поле фонаря героя: мигрируем на лету.
  if (chip.isHeroChip && chip.heroFlashlightEnabled) {
    const brightness = chip.heroFlashlightBrightness ?? 50
    return {
      enabled: true,
      level: 'bright',
      radius: Math.max(2, brightness / 5),
      intensity: brightness,
      color: '#ffb36b',
    }
  }
  return null
}

function getVisionContext(session: TabletopSession): VisionContext {
  const sig = JSON.stringify([
    session.id,
    (session.dungeons ?? []).map(dungeon => [dungeon.id, dungeon.bounds, dungeon.walls]),
    session.chips.map(chip => [
      chip.instanceId,
      chip.worldPos,
      chip.config.light,
      chip.isHeroChip,
      chip.heroFlashlightEnabled,
      chip.heroFlashlightBrightness,
    ]),
  ])
  const key = session.id
  const cached = contextCache.get(key)
  if (cached && cached.sig === sig)
    return cached
  const edges: Array<[Vec2, Vec2]> = []
  for (const dungeon of session.dungeons ?? []) {
    for (const polygon of dungeon.walls) {
      for (const ring of [polygon.outer, ...polygon.holes]) {
        for (let i = 0; i < ring.length; i++) {
          edges.push([ring[i]!, ring[(i + 1) % ring.length]!])
        }
      }
    }
  }
  const lights: VisionContext['lights'] = []
  for (const chip of session.chips) {
    const light = getChipLight(chip)
    if (!light)
      continue
    lights.push({
      x: chip.worldPos.x,
      y: chip.worldPos.y,
      radius: light.radius,
      level: light.level === 'bright'
        ? 2
        : 1,
    })
  }
  const next: VisionContext = { sig, lights, edges }
  contextCache.set(key, next)
  return next
}

function hasLineOfSight(ctx: VisionContext, from: Vec2, to: Vec2): boolean {
  for (const [a, b] of ctx.edges) {
    if (segmentsIntersect(from, to, a, b))
      return false
  }
  return true
}

function lightLevelOfContextAt(ctx: VisionContext, dungeon: TabletopDungeon, point: Vec2): 0 | 1 | 2 {
  let level: 0 | 1 | 2 = dungeon.baseLight
  for (const light of ctx.lights) {
    if (light.level <= level)
      continue
    if (!isPointInDungeonBounds(dungeon, light))
      continue
    const dist = Math.hypot(point.x - light.x, point.y - light.y)
    if (dist > light.radius)
      continue
    const candidate = light.level - (dist > light.radius * 0.5
      ? 1
      : 0)
    if (candidate <= level)
      continue
    // Луч от источника к точке: свет тоже блокируется стенами.
    if (!hasLineOfSight(ctx, { x: light.x, y: light.y }, point))
      continue
    level = Math.min(2, Math.max(0, candidate)) as 0 | 1 | 2
    if (level === 2)
      break
  }
  return level
}

export function getGrid(session: TabletopSession): DungeonGrid {
  return {
    cols: Math.max(1, Math.ceil(session.worldSize.x / VISION_CELL_SIZE)),
    rows: Math.max(1, Math.ceil(session.worldSize.y / VISION_CELL_SIZE)),
    cell: VISION_CELL_SIZE,
  }
}

function computeVisible(session: TabletopSession, viewers: PlacedChip[]): Uint8Array {
  const grid = getGrid(session)
  const visible = new Uint8Array(grid.cols * grid.rows)
  if (viewers.length === 0)
    return visible
  const ctx = getVisionContext(session)
  for (const viewer of viewers) {
    const stats = getHeroChipValues(viewer)
    if (stats.blinded)
      continue
    const maxRadius = Math.max(stats.visionBright, stats.visionDim, stats.visionDark)
    if (maxRadius <= 0)
      continue
    for (const dungeon of session.dungeons ?? []) {
      const box = getPointsBounds(dungeon.bounds)
      if (stats.allSeeing) {
        for (let gy = Math.floor(box.minY / grid.cell); gy <= Math.ceil(box.maxY / grid.cell); gy++) {
          for (let gx = Math.floor(box.minX / grid.cell); gx <= Math.ceil(box.maxX / grid.cell); gx++) {
            if (gx < 0 || gy < 0 || gx >= grid.cols || gy >= grid.rows)
              continue
            const point = { x: (gx + 0.5) * grid.cell, y: (gy + 0.5) * grid.cell }
            if (isPointInDungeonBounds(dungeon, point))
              visible[gy * grid.cols + gx] = 1
          }
        }
        continue
      }
      const minGx = Math.max(0, Math.floor((viewer.worldPos.x - maxRadius) / grid.cell))
      const maxGx = Math.min(grid.cols - 1, Math.ceil((viewer.worldPos.x + maxRadius) / grid.cell))
      const minGy = Math.max(0, Math.floor((viewer.worldPos.y - maxRadius) / grid.cell))
      const maxGy = Math.min(grid.rows - 1, Math.ceil((viewer.worldPos.y + maxRadius) / grid.cell))
      for (let gy = minGy; gy <= maxGy; gy++) {
        for (let gx = minGx; gx <= maxGx; gx++) {
          const point = { x: (gx + 0.5) * grid.cell, y: (gy + 0.5) * grid.cell }
          if (!isPointInDungeonBounds(dungeon, point))
            continue
          const dist = Math.hypot(point.x - viewer.worldPos.x, point.y - viewer.worldPos.y)
          if (dist > maxRadius)
            continue
          const level = lightLevelOfContextAt(ctx, dungeon, point)
          const limit = level === 2
            ? stats.visionBright
            : level === 1
              ? stats.visionDim
              : stats.visionDark
          if (dist > limit)
            continue
          if (!hasLineOfSight(ctx, viewer.worldPos, point))
            continue
          visible[gy * grid.cols + gx] = 1
        }
      }
    }
  }
  return visible
}

/**
 * Возвращает маску видимости для текущего пользователя.
 * `null` — туман не нужен (мастер без режима «вид от фишки»).
 */
export function getLocalVisionMask(
  session: TabletopSession,
  localPeerId: string,
  gmViewChipId: string | null,
): LocalVisionMask | null {
  const isHost = session.hostPeerId === localPeerId
  if (isHost && !gmViewChipId)
    return null

  const viewerChips: PlacedChip[] = []
  let slotId: string | null = null
  if (gmViewChipId) {
    const chip = session.chips.find(item => item.instanceId === gmViewChipId)
    if (chip) {
      viewerChips.push(chip)
      slotId = chip.heroPlayerSlotId ?? null
    }
  }
  else {
    slotId = session.playerSlots.find(slot => slot.peerId === localPeerId)?.slotId ?? null
    if (slotId) {
      for (const chip of session.chips) {
        if (chip.isHeroChip && chip.heroPlayerSlotId === slotId)
          viewerChips.push(chip)
      }
    }
  }

  const grid = getGrid(session)
  const memoryKey = `${session.id}:${slotId ?? gmViewChipId ?? localPeerId}`
  const sig = JSON.stringify([
    session.revision,
    memoryKey,
    viewerChips.map(chip => [
      chip.instanceId,
      chip.worldPos,
      chip.rotation,
      chip.heroVisionBright,
      chip.heroVisionDim,
      chip.heroVisionDark,
      chip.heroAllSeeing,
      chip.heroBlinded,
    ]),
    (session.dungeons ?? []).map(dungeon => [dungeon.id, dungeon.baseLight]),
  ])
  const cacheKey = `${memoryKey}:${grid.cols}x${grid.rows}`
  const cached = visionCache.get(cacheKey)
  if (cached && cached.sig === sig)
    return cached

  const visible = computeVisible(session, viewerChips)
  let explored = exploredCache.get(memoryKey)
  if (!explored || explored.length !== visible.length)
    explored = new Uint8Array(visible.length)
  for (let i = 0; i < visible.length; i++) {
    if (visible[i])
      explored[i] = 1
  }
  exploredCache.set(memoryKey, explored)
  const mask: LocalVisionMask = {
    ...grid,
    key: memoryKey,
    sig,
    visible,
    explored,
  }
  visionCache.set(cacheKey, mask)
  return mask
}

export function clearDungeonVisionCache(): void {
  contextCache.clear()
  visionCache.clear()
  exploredCache.clear()
}

function raySegmentDistance(origin: Vec2, dir: Vec2, a: Vec2, b: Vec2): number | null {
  const vx = b.x - a.x
  const vy = b.y - a.y
  const denom = dir.x * vy - dir.y * vx
  if (Math.abs(denom) < 1e-9)
    return null
  const t = ((a.x - origin.x) * vy - (a.y - origin.y) * vx) / denom
  const u = ((a.x - origin.x) * dir.y - (a.y - origin.y) * dir.x) / denom
  if (t < 0 || u < 0 || u > 1)
    return null
  return t
}

/** Visibility-полигон источника света (raycast к вершинам стен + сэмплы по окружности). */
export function getChipLightVisibilityPolygon(session: TabletopSession, chip: PlacedChip): Vec2[] {
  const light = getChipLight(chip)
  if (!light || light.radius <= 0)
    return []
  const dungeon = (session.dungeons ?? []).find(item => isPointInDungeonBounds(item, chip.worldPos))
  if (!dungeon)
    return []
  const edges: Array<[Vec2, Vec2]> = []
  for (const polygon of dungeon.walls) {
    for (const ring of [polygon.outer, ...polygon.holes]) {
      for (let i = 0; i < ring.length; i++)
        edges.push([ring[i]!, ring[(i + 1) % ring.length]!])
    }
  }
  const origin = chip.worldPos
  const radius = light.radius
  const angles: number[] = []
  for (let i = 0; i < 48; i++)
    angles.push((i / 48) * Math.PI * 2)
  for (const [a, b] of edges) {
    for (const point of [a, b]) {
      const angle = Math.atan2(point.y - origin.y, point.x - origin.x)
      angles.push(angle - 1e-4, angle + 1e-4)
    }
  }
  angles.sort((x, y) => x - y)
  const polygon: Vec2[] = []
  for (const angle of angles) {
    const dir = {
      x: Math.cos(angle),
      y: Math.sin(angle),
    }
    let distance = radius
    for (const [a, b] of edges) {
      const t = raySegmentDistance(origin, dir, a, b)
      if (t !== null && t > 1e-4 && t < distance)
        distance = t
    }
    const point = { x: origin.x + dir.x * distance, y: origin.y + dir.y * distance }
    const last = polygon[polygon.length - 1]
    if (!last || Math.hypot(last.x - point.x, last.y - point.y) > 1e-4)
      polygon.push(point)
  }
  return polygon
}
