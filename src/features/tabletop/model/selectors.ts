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

  const kinds = new Set<string>()
  let validCount = 0

  for (const id of selectedIds) {
    const chip = session.chips.find(c => c.instanceId === id)
    if (chip) {
      if (!chip.kind)
        return false
      kinds.add(chip.kind)
      validCount += 1
      continue
    }

    const stack = session.stacks.find(s => s.instanceId === id)
    if (stack) {
      if (!stack.kind)
        return false
      kinds.add(stack.kind)
      validCount += 1
    }
  }

  return validCount >= 2 && kinds.size === 1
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
