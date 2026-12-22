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
  const seen = new Set<string>()
  let count = 0
  for (const id of selectedIds) {
    if (seen.has(id))
      continue
    seen.add(id)
    const exists = session.chips.some(item => item.instanceId === id)
      || session.stacks.some(item => item.instanceId === id)
    if (exists)
      count++
  }
  return count >= 2
}

export function canMergeSelectedWithChip(
  session: TabletopSession | null,
  selectedIds: readonly string[],
  targetChip: PlacedChip,
): boolean {
  if (!session || selectedIds.length === 0)
    return false
  return hasSelectedMergeTarget(session, selectedIds, targetChip.instanceId)
}

export function canMergeSelectedIntoStack(
  session: TabletopSession | null,
  selectedIds: readonly string[],
  targetStack: PlacedStack,
): boolean {
  if (!session || selectedIds.length === 0)
    return false
  return hasSelectedMergeTarget(session, selectedIds, targetStack.instanceId)
}

function hasSelectedMergeTarget(
  session: TabletopSession,
  selectedIds: readonly string[],
  targetId: string,
): boolean {
  for (const id of selectedIds) {
    if (id === targetId)
      continue
    if (session.chips.some(item => item.instanceId === id) || session.stacks.some(item => item.instanceId === id))
      return true
  }
  return false
}
