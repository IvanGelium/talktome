import type { TabletopPing } from '@/features/tabletop/types/session'

/** Сколько живёт визуальный пинг и звук-подсказка. */
export const TABLETOP_PING_LIFETIME_MS = 2400
export const TABLETOP_PING_MAX = 24

export function isValidTabletopPing(value: unknown): value is TabletopPing {
  if (!value || typeof value !== 'object')
    return false
  const ping = value as Partial<TabletopPing>
  return typeof ping.id === 'string' && ping.id.length > 0 && ping.id.length <= 100
    && typeof ping.x === 'number' && Number.isFinite(ping.x)
    && typeof ping.y === 'number' && Number.isFinite(ping.y)
    && typeof ping.at === 'number' && Number.isFinite(ping.at)
    && (ping.peerId === null || typeof ping.peerId === 'string')
}

export function normalizeTabletopPings(value: unknown): TabletopPing[] {
  if (!Array.isArray(value))
    return []
  const ids = new Set<string>()
  const result: TabletopPing[] = []
  for (const item of value) {
    if (!isValidTabletopPing(item) || ids.has(item.id))
      continue
    ids.add(item.id)
    result.push({
      id: item.id,
      x: item.x,
      y: item.y,
      at: item.at,
      peerId: item.peerId,
    })
  }
  return result.slice(-TABLETOP_PING_MAX)
}

/** Оставляет только свежие пинги; вызывается при каждом новом пинге. */
export function pruneTabletopPings(pings: readonly TabletopPing[] | undefined, now: number): TabletopPing[] {
  return (pings ?? []).filter(ping => now - ping.at < TABLETOP_PING_LIFETIME_MS + 400)
}
