import type { TabletopSession, TabletopStagingConfig } from '@/features/tabletop/types/session'

export const DEFAULT_STAGING_CONFIG: TabletopStagingConfig = {
  enabled: false,
  axis: 'x',
  cells: 4,
  borderWidth: 2,
  borderOpacity: 20,
  borderColor: '#d7a84a',
}

export interface StagingRect {
  x: number
  y: number
  width: number
  height: number
}

export function normalizeStagingConfig(
  config: Partial<TabletopStagingConfig> | null | undefined,
): TabletopStagingConfig {
  const cells = Number(config?.cells)
  const borderWidth = Number(config?.borderWidth)
  const borderColor = typeof config?.borderColor === 'string' && /^#[0-9a-f]{6}$/i.test(config.borderColor)
    ? config.borderColor
    : DEFAULT_STAGING_CONFIG.borderColor
  const borderOpacity = Number(config?.borderOpacity)
  return {
    enabled: config?.enabled === true,
    axis: config?.axis === 'y'
      ? 'y'
      : 'x',
    cells: Number.isFinite(cells)
      ? Math.max(1, Math.round(cells))
      : DEFAULT_STAGING_CONFIG.cells,
    borderWidth: Number.isFinite(borderWidth)
      ? Math.max(0, Math.round(borderWidth))
      : DEFAULT_STAGING_CONFIG.borderWidth,
    borderOpacity: Number.isFinite(borderOpacity)
      ? Math.max(0, Math.min(100, Math.round(borderOpacity)))
      : DEFAULT_STAGING_CONFIG.borderOpacity,
    borderColor,
  }
}

/** Отрезает полосу у правого края для оси X или у нижнего для оси Y. */
export function getStagingRect(
  session: Pick<TabletopSession, 'staging' | 'worldSize' | 'grid'>,
): StagingRect | null {
  const config = normalizeStagingConfig(session.staging)
  if (!config.enabled)
    return null
  const unit = session.grid.cellUnits > 0
    ? session.grid.cellUnits
    : 1
  const along = config.axis === 'y'
    ? session.worldSize.y
    : session.worldSize.x
  const extent = Math.min(along, config.cells * unit)
  if (extent <= 0)
    return null
  if (config.axis === 'y') {
    return {
      x: 0,
      y: session.worldSize.y - extent,
      width: session.worldSize.x,
      height: extent,
    }
  }
  return {
    x: session.worldSize.x - extent,
    y: 0,
    width: extent,
    height: session.worldSize.y,
  }
}

export function isPointInStaging(session: TabletopSession, point: { x: number, y: number }): boolean {
  const rect = getStagingRect(session)
  if (!rect)
    return false
  return point.x >= rect.x && point.x <= rect.x + rect.width
    && point.y >= rect.y && point.y <= rect.y + rect.height
}
