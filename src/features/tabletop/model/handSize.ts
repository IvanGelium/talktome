import type { PlacedStack } from '@/features/tabletop/types/session'

export const DEFAULT_RECOMMENDED_HAND_SIZE = 6
export const MAX_RECOMMENDED_HAND_SIZE = 99

export function normalizeRecommendedHandSize(value: unknown): number {
  const numeric = typeof value === 'number'
    ? value
    : typeof value === 'string' && value.trim() !== ''
      ? Number(value)
      : Number.NaN
  if (!Number.isFinite(numeric))
    return DEFAULT_RECOMMENDED_HAND_SIZE
  return Math.max(1, Math.min(MAX_RECOMMENDED_HAND_SIZE, Math.round(numeric)))
}

export function recommendedHandSizeOf(item: { recommendedHandSize?: number } | null | undefined): number {
  return normalizeRecommendedHandSize(item?.recommendedHandSize)
}

/** Для стопки ориентируемся на верхнюю карту: именно она задаёт рекомендуемый добор. */
export function recommendedHandSizeOfStack(stack: PlacedStack | null | undefined): number {
  return recommendedHandSizeOf(stack?.items[stack.items.length - 1])
}
