/**
 * Возвращает финальный поворот карты так, чтобы к цели броска была обращена
 * короткая сторона. Для квадратной карты длинной стороны нет — поворот не меняем.
 */
export function getCardThrowRotation(
  aspectW: number,
  aspectH: number,
  dx: number,
  dy: number,
  minDistance = 0,
): number | null {
  if (
    !Number.isFinite(aspectW)
    || !Number.isFinite(aspectH)
    || !Number.isFinite(dx)
    || !Number.isFinite(dy)
    || !Number.isFinite(minDistance)
    || Math.hypot(dx, dy) < minDistance
    || aspectW <= 0
    || aspectH <= 0
    || aspectW === aspectH
    || (dx === 0 && dy === 0)
  ) {
    return null
  }

  const direction = Math.atan2(dy, dx) * 180 / Math.PI
  // У портретной карты короткие стороны сверху/снизу (нормаль локальной Y),
  // у альбомной — слева/справа (нормаль локальной X).
  const rotation = aspectH > aspectW
    ? direction - 90
    : direction
  return ((rotation % 360) + 360) % 360
}

export const ROTATION_SNAP_DEG = 15

/** Приводит любой угол к ближайшему кванту 15° в диапазоне 0..360. */
export function snapRotationDeg(deg: number): number {
  if (!Number.isFinite(deg))
    return 0
  const normalized = ((deg % 360) + 360) % 360
  return (Math.round(normalized / ROTATION_SNAP_DEG) * ROTATION_SNAP_DEG) % 360
}
