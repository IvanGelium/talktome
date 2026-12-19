import type { PlacedChip, PlacedStack, TabletopSession } from '@/features/tabletop/types/session'

export function canTakeAnySelectedToHand(
  session: TabletopSession | null,
  selectedIds: readonly string[],
): boolean {
  if (!session || selectedIds.length === 0)
    return false

  return session.chips.some(
    chip => selectedIds.includes(chip.instanceId) && chip.canTakeToHand,
  )
}

export function canGroupSelectedIntoStack(
  session: TabletopSession | null,
  selectedIds: readonly string[],
): boolean {
  if (!session || selectedIds.length < 2)
    return false

  const counts = new Map<string, number>()
  const seen = new Set<string>()
  for (const id of selectedIds) {
    if (seen.has(id))
      continue
    seen.add(id)
    const chip = session.chips.find(item => item.instanceId === id)
    const stack = chip
      ? undefined
      : session.stacks.find(item => item.instanceId === id)
    const kind = chip?.kind ?? stack?.kind
    if (!kind)
      continue
    counts.set(kind, (counts.get(kind) ?? 0) + 1)
  }
  return [
    ...counts.values(),
  ].some(count => count >= 2)
}

export function canMergeSelectedWithChip(
  session: TabletopSession | null,
  selectedIds: readonly string[],
  targetChip: PlacedChip,
): boolean {
  if (!session || !targetChip.kind || selectedIds.length === 0)
    return false

  return hasSelectedKindMatch(session, selectedIds, targetChip.kind, targetChip.instanceId)
}

export function canMergeSelectedIntoStack(
  session: TabletopSession | null,
  selectedIds: readonly string[],
  targetStack: PlacedStack,
): boolean {
  if (!session || !targetStack.kind || selectedIds.length === 0)
    return false

  return hasSelectedKindMatch(session, selectedIds, targetStack.kind, targetStack.instanceId)
}

function hasSelectedKindMatch(
  session: TabletopSession,
  selectedIds: readonly string[],
  kind: string,
  targetId: string,
): boolean {
  for (const id of selectedIds) {
    if (id === targetId)
      continue

    const chip = session.chips.find(item => item.instanceId === id)
    if (chip && chip.kind === kind)
      return true

    const stack = session.stacks.find(item => item.instanceId === id)
    if (stack && stack.kind === kind)
      return true
  }

  return false
}
