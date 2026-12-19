import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type { ChipStackItem, HandItem, PlacedChip, PlacedStack, TabletopSession } from '@/features/tabletop/types/session'
import { t } from '@/i18n'

export interface DrawStackPlan {
  command: TabletopCommand
  stack: PlacedStack
  drawnItems: ChipStackItem[]
  spawnedChips: PlacedChip[]
}

export interface SplitStackPlan {
  command: TabletopCommand
  newStack: PlacedStack
}

export interface MergeSelectedWithChipPlan {
  command: TabletopCommand
  removedStackIds: string[]
}

type GroupSource = {
  type: 'chip'
  chip: PlacedChip
} | {
  type: 'stack'
  stack: PlacedStack
}

function chipToStackItem(chip: PlacedChip): ChipStackItem {
  return {
    name: chip.name,
    entityType: chip.entityType,
    config: JSON.parse(JSON.stringify(chip.config)),
    backConfig: chip.backConfig
      ? JSON.parse(JSON.stringify(chip.backConfig))
      : undefined,
    flippable: chip.flippable,
    canTakeToHand: chip.canTakeToHand,
    recommendedHandSize: chip.recommendedHandSize,
    gmOnly: chip.gmOnly,
    teamId: chip.teamId,
    label: chip.label,
  }
}

/**
 * Собирает выделенные фишки и стопки по kind. Виды, где набралось меньше
 * двух единиц, остаются на месте. Готовые стопки ставятся в ряд по ширине.
 */
export function planGroupSelectedIntoStacks(
  session: TabletopSession,
  selectedIds: readonly string[],
): TabletopCommand[] {
  const groups = new Map<string, GroupSource[]>()
  const seen = new Set<string>()

  for (const id of selectedIds) {
    if (seen.has(id))
      continue
    seen.add(id)
    const chip = session.chips.find(c => c.instanceId === id)
    if (chip) {
      if (!chip.kind)
        continue
      const units = groups.get(chip.kind) ?? []
      units.push({ type: 'chip', chip })
      groups.set(chip.kind, units)
      continue
    }
    const stack = session.stacks.find(s => s.instanceId === id)
    if (stack) {
      if (!stack.kind)
        continue
      const units = groups.get(stack.kind) ?? []
      units.push({ type: 'stack', stack })
      groups.set(stack.kind, units)
    }
  }

  const actionable = [
    ...groups.entries(),
  ].filter(([, units]) => units.length >= 2)
  if (actionable.length === 0)
    return []

  let sumX = 0
  let sumY = 0
  let unitCount = 0
  for (const [, units] of actionable) {
    for (const unit of units) {
      sumX += unit.type === 'chip'
        ? unit.chip.worldPos.x
        : unit.stack.worldPos.x
      sumY += unit.type === 'chip'
        ? unit.chip.worldPos.y
        : unit.stack.worldPos.y
      unitCount += 1
    }
  }
  const center = { x: sumX / unitCount, y: sumY / unitCount }

  let maxZ = session.stacks.reduce((max, stack) => Math.max(max, stack.zIndex), -1)
  const pending: Array<{
    stack: PlacedStack
    removedChipIds: string[]
    removedStackIds: string[]
  }> = []

  for (const [kind, units] of actionable) {
    const items: ChipStackItem[] = []
    const removedChipIds: string[] = []
    const removedStackIds: string[] = []
    let gmOnly = false
    let teamId: string | null = null
    let hasBack = false

    for (const unit of units) {
      if (unit.type === 'chip') {
        const chip = unit.chip
        removedChipIds.push(chip.instanceId)
        items.push(chipToStackItem(chip))
        gmOnly ||= chip.gmOnly
        if (chip.teamId)
          teamId = chip.teamId
        if (chip.flippable && chip.backConfig)
          hasBack = true
      }
      else {
        const stack = unit.stack
        removedStackIds.push(stack.instanceId)
        items.push(...JSON.parse(JSON.stringify(stack.items)) as ChipStackItem[])
        gmOnly ||= stack.gmOnly
        if (stack.teamId)
          teamId = stack.teamId
        if (stack.isFlipped)
          hasBack = true
      }
    }

    const top = items[items.length - 1]
    const aspectW = top?.config.aspectW ?? 1
    const aspectH = top?.config.aspectH ?? 1
    const scale = top?.config.scale ?? 1
    maxZ += 1
    pending.push({
      stack: {
        instanceId: crypto.randomUUID(),
        name: t('tabletop.stack_label', { kind }),
        packInstanceId: '',
        entityType: items[0]?.entityType ?? 'chip',
        kind,
        worldPos: { x: 0, y: 0 },
        aspectW,
        aspectH,
        scale,
        rotation: 0,
        zIndex: maxZ,
        isFlipped: hasBack,
        locked: false,
        gmOnly,
        teamId,
        items,
      },
      removedChipIds,
      removedStackIds,
    })
  }

  const totalWidth = pending.reduce(
    (sum, entry) => sum + Math.max(0.1, entry.stack.aspectW * entry.stack.scale),
    0,
  )
  let cursorX = center.x - totalWidth / 2
  return pending.map((entry) => {
    const width = Math.max(0.1, entry.stack.aspectW * entry.stack.scale)
    entry.stack.worldPos = { x: cursorX + width / 2, y: center.y }
    cursorX += width
    return {
      type: 'group_into_stack',
      removedChipIds: entry.removedChipIds,
      ...(entry.removedStackIds.length
        ? { removedStackIds: entry.removedStackIds }
        : {}),
      stack: entry.stack,
    }
  })
}

/** Совместимый одиночный план для сценариев, где получилась одна стопка. */
export function planGroupSelectedIntoStack(
  session: TabletopSession,
  selectedIds: readonly string[],
): TabletopCommand | null {
  const commands = planGroupSelectedIntoStacks(session, selectedIds)
  return commands.length === 1
    ? commands[0]!
    : null
}

export function planDrawFromStack(
  session: TabletopSession,
  stackId: string,
  count: number,
  from: 'top' | 'bottom' | 'random',
): DrawStackPlan | null {
  const stack = session.stacks.find(s => s.instanceId === stackId)
  if (!stack || stack.items.length === 0)
    return null

  const itemsCopy = [...stack.items]
  const drawnItems: ChipStackItem[] = []
  const actualCount = Math.min(count, itemsCopy.length)

  for (let i = 0; i < actualCount; i++) {
    if (from === 'top') {
      drawnItems.push(itemsCopy.pop()!)
    }
    else if (from === 'bottom') {
      drawnItems.push(itemsCopy.shift()!)
    }
    else {
      const idx = Math.floor(Math.random() * itemsCopy.length)
      drawnItems.push(itemsCopy.splice(idx, 1)[0]!)
    }
  }
  const spawnedChips = createDrawnChips(
    stack,
    drawnItems,
    session.chips.reduce((maxZ, chip) => Math.max(maxZ, chip.zIndex), -1),
  )

  // Если в колоде осталась 1 карта — превращаем её обратно в одиночный PlacedChip
  if (itemsCopy.length <= 1) {
    const lastItem = itemsCopy[0]
    const restoredChips: PlacedChip[] = lastItem
      ? [
          {
            instanceId: crypto.randomUUID(),
            packInstanceId: stack.packInstanceId,
            name: lastItem.name,
            entityType: lastItem.entityType,
            kind: stack.kind,
            config: lastItem.config,
            backConfig: lastItem.backConfig,
            flippable: lastItem.flippable,
            canTakeToHand: lastItem.canTakeToHand,
            recommendedHandSize: lastItem.recommendedHandSize,
            isFlipped: stack.isFlipped,
            gmOnly: lastItem.gmOnly,
            worldPos: { ...stack.worldPos },
            rotation: stack.rotation,
            zIndex: stack.zIndex,
            teamId: lastItem.teamId,
            label: lastItem.label,
          },
        ]
      : []
    return {
      command: {
        type: 'ungroup_stack',
        stackId: stack.instanceId,
        chips: restoredChips,
        spawnedChips,
      },
      stack,
      drawnItems,
      spawnedChips,
    }
  }

  return {
    command: {
      type: 'update_stack_items',
      stackId: stack.instanceId,
      items: itemsCopy,
      spawnedChips,
    },
    stack,
    drawnItems,
    spawnedChips,
  }
}

/**
 * Добрать верхнюю карту колоды сразу в руку (без промежуточной карты на столе).
 * Состояние колоды меняется той же командой, чтобы undo восстанавливал и руку, и стопку.
 */
export function planDrawTopToHand(
  session: TabletopSession,
  stackId: string,
  slotId: string,
  isFlipped = false,
): TabletopCommand | null {
  const stack = session.stacks.find(s => s.instanceId === stackId)
  const top = stack?.items[stack.items.length - 1]
  if (!stack || !top || !top.canTakeToHand)
    return null

  const handItem: HandItem = {
    id: crypto.randomUUID(),
    packInstanceId: stack.packInstanceId,
    name: top.name,
    entityType: top.entityType,
    kind: stack.kind,
    config: JSON.parse(JSON.stringify(top.config)),
    backConfig: top.backConfig
      ? JSON.parse(JSON.stringify(top.backConfig))
      : undefined,
    flippable: top.flippable,
    canTakeToHand: top.canTakeToHand,
    recommendedHandSize: top.recommendedHandSize,
    isFlipped: isFlipped && top.flippable,
    gmOnly: top.gmOnly,
    teamId: top.teamId,
    label: top.label,
  }

  return {
    type: 'update_stack_items',
    stackId,
    items: stack.items.slice(0, -1),
    spawnedHandItems: [
      { slotId, item: handItem },
    ],
  }
}

export function createDrawnChips(
  stack: PlacedStack,
  drawnItems: readonly ChipStackItem[],
  initialMaxZ: number,
): PlacedChip[] {
  let maxZ = initialMaxZ
  return drawnItems.map((item, idx) => {
    maxZ += 1
    return {
      instanceId: crypto.randomUUID(),
      packInstanceId: stack.packInstanceId,
      entityType: stack.entityType,
      name: item.name,
      kind: stack.kind,
      config: item.config,
      backConfig: item.backConfig,
      flippable: item.flippable,
      canTakeToHand: item.canTakeToHand,
      recommendedHandSize: item.recommendedHandSize,
      isFlipped: stack.isFlipped, // наследуем ориентацию колоды
      gmOnly: item.gmOnly,
      worldPos: {
        x: stack.worldPos.x + idx * 0.1,
        y: stack.worldPos.y + idx * 0.05,
      },
      rotation: stack.rotation,
      zIndex: maxZ,
      teamId: item.teamId,
      label: item.label,
    }
  })
}

export function planMergeSelectedIntoStack(
  session: TabletopSession,
  selectedIds: readonly string[],
  targetStackId: string,
  mode: 'top' | 'bottom' | 'random',
): TabletopCommand | null {
  const target = session.stacks.find(s => s.instanceId === targetStackId)
  if (!target)
    return null

  const incomingItems: ChipStackItem[] = []
  const removedChipIds: string[] = []
  const removedStackIds: string[] = []

  for (const id of selectedIds) {
    if (id === targetStackId)
      continue
    const chip = session.chips.find(c => c.instanceId === id)
    if (chip && chip.kind === target.kind) {
      removedChipIds.push(chip.instanceId)
      incomingItems.push({
        name: chip.name,
        config: chip.config,
        entityType: chip.entityType,
        backConfig: chip.backConfig,
        flippable: chip.flippable,
        canTakeToHand: chip.canTakeToHand,
        recommendedHandSize: chip.recommendedHandSize,
        gmOnly: chip.gmOnly,
        teamId: chip.teamId,
        label: chip.label,
      })
      continue
    }
    const stack = session.stacks.find(s => s.instanceId === id)
    if (stack && stack.kind === target.kind) {
      removedStackIds.push(stack.instanceId)
      // Если подмешиваемая стопка лежала другой стороной — разворачиваем порядок её карт
      const itemsToAdd = stack.isFlipped !== target.isFlipped
        ? [...stack.items].reverse()
        : [...stack.items]
      incomingItems.push(...itemsToAdd)
    }
  }

  if (incomingItems.length === 0)
    return null

  const merged = [...target.items]
  if (mode === 'top') {
    merged.push(...incomingItems)
  }
  else if (mode === 'bottom') {
    merged.unshift(...incomingItems)
  }
  else {
    for (const item of incomingItems) {
      const randIdx = Math.floor(Math.random() * (merged.length + 1))
      merged.splice(randIdx, 0, item)
    }
  }

  return {
    type: 'merge_into_stack',
    targetStackId,
    removedChipIds,
    removedStackIds,
    newItems: merged,
  }
}

export function planSplitStack(
  session: TabletopSession,
  stackId: string,
): SplitStackPlan | null {
  const stack = session.stacks.find(s => s.instanceId === stackId)
  if (!stack || stack.items.length < 2)
    return null

  const mid = Math.floor(stack.items.length / 2)
  const bottomHalf = stack.items.slice(0, mid)
  const topHalf = stack.items.slice(mid)

  const newStack: PlacedStack = {
    ...JSON.parse(JSON.stringify(stack)) as PlacedStack,
    instanceId: crypto.randomUUID(),
    worldPos: {
      x: stack.worldPos.x + stack.aspectW * stack.scale + 0.5,
      y: stack.worldPos.y,
    },
    items: topHalf,
  }

  return {
    command: {
      type: 'update_stack_items',
      stackId,
      items: bottomHalf,
      spawnedStacks: [newStack],
    },
    newStack,
  }
}

export function planShuffleStack(
  session: TabletopSession,
  stackId: string,
): TabletopCommand | null {
  const stack = session.stacks.find(s => s.instanceId === stackId)
  if (!stack)
    return null

  const items = [...stack.items]
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[items[i], items[j]] = [items[j]!, items[i]!]
  }
  return { type: 'update_stack_items', stackId, items }
}

export function planFlipStack(
  session: TabletopSession,
  stackId: string,
): TabletopCommand | null {
  const stack = session.stacks.find(s => s.instanceId === stackId)
  if (!stack)
    return null

  return {
    type: 'update_stack_items',
    stackId,
    items: [...stack.items].reverse(),
    isFlipped: !stack.isFlipped,
  }
}

export function planMergeSelectedWithChip(
  session: TabletopSession,
  selectedIds: readonly string[],
  targetChip: PlacedChip,
): MergeSelectedWithChipPlan | null {
  if (!targetChip.kind)
    return null

  // Сначала кладем целевую фишку (она оказывается снизу), затем все несомые сверху
  const items: ChipStackItem[] = [
    {
      name: targetChip.name,
      entityType: targetChip.entityType,
      config: JSON.parse(JSON.stringify(targetChip.config)),
      backConfig: targetChip.backConfig
        ? JSON.parse(JSON.stringify(targetChip.backConfig))
        : undefined,
      flippable: targetChip.flippable,
      canTakeToHand: targetChip.canTakeToHand,
      recommendedHandSize: targetChip.recommendedHandSize,
      gmOnly: targetChip.gmOnly,
      teamId: targetChip.teamId,
      label: targetChip.label,
    },
  ]

  const removedChipIds: string[] = [targetChip.instanceId]
  const removedStackIds: string[] = []

  for (const id of selectedIds) {
    if (id === targetChip.instanceId)
      continue

    const chip = session.chips.find(c => c.instanceId === id)
    if (chip && chip.kind === targetChip.kind) {
      removedChipIds.push(chip.instanceId)
      items.push({
        name: chip.name,
        entityType: chip.entityType,
        config: JSON.parse(JSON.stringify(chip.config)),
        backConfig: chip.backConfig
          ? JSON.parse(JSON.stringify(chip.backConfig))
          : undefined,
        flippable: chip.flippable,
        canTakeToHand: chip.canTakeToHand,
        recommendedHandSize: chip.recommendedHandSize,
        gmOnly: chip.gmOnly,
        teamId: chip.teamId,
        label: chip.label,
      })
      continue
    }

    const stack = session.stacks.find(s => s.instanceId === id)
    if (stack && stack.kind === targetChip.kind) {
      removedStackIds.push(stack.instanceId)
      items.push(...JSON.parse(JSON.stringify(stack.items)))
    }
  }

  if (items.length < 2)
    return null

  const hasBack = targetChip.flippable && Boolean(targetChip.backConfig)
  const maxZ = session.stacks.reduce((max, s) => Math.max(max, s.zIndex), -1)

  const newStack: PlacedStack = {
    instanceId: crypto.randomUUID(),
    entityType: targetChip.entityType,
    name: t('tabletop.stack_label', { kind: (targetChip.kind) }),
    packInstanceId: targetChip.packInstanceId,
    kind: targetChip.kind,
    worldPos: { ...targetChip.worldPos },
    aspectW: targetChip.config.aspectW,
    aspectH: targetChip.config.aspectH,
    scale: targetChip.config.scale,
    rotation: targetChip.rotation,
    zIndex: maxZ + 1,
    isFlipped: hasBack,
    locked: false,
    gmOnly: targetChip.gmOnly,
    teamId: targetChip.teamId,
    items,
  }

  return {
    command: {
      type: 'group_into_stack',
      removedChipIds,
      removedStackIds,
      stack: newStack,
    },
    removedStackIds,
  }
}
