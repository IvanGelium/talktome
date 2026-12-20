import type { EntitySoundType } from '@/features/tabletop/audio/tabletopSounds'
import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type { ChipStackItem, HandItem, PlacedChip, PlacedStack, TabletopSession } from '@/features/tabletop/types/session'
import {
  playTabletopEntityLandingSound,
  playTabletopFrameFlipSound,
  playTabletopTakeToHandSound,
} from '@/features/tabletop/audio/tabletopSounds'

export interface TabletopVisualTransform {
  x?: number
  y?: number
  rotation?: number
  scale?: number
  scaleX?: number
  scaleY?: number
  z?: number
  isFlipped?: boolean
}

export interface TabletopAnimationGhost {
  kind: 'chip' | 'stack'
  entity: PlacedChip | PlacedStack
  transform: TabletopVisualTransform
}

export interface TabletopAnimationContext {
  localSlotId?: string | null
  playerTarget?: (slotId: string) => { x: number, y: number } | null
}

export interface TabletopAnimationFrame {
  transforms: Map<string, TabletopVisualTransform>
  ghosts: TabletopAnimationGhost[]
  hiddenIds: Set<string>
}

interface GhostBody {
  kind: 'chip' | 'stack'
  entity: PlacedChip | PlacedStack
}

type MoveEase = 'chip' | 'throw' | 'field' | 'hand'

interface MoveEntry {
  kind: 'move'
  id: string
  startTime: number
  duration: number
  startX: number
  startY: number
  endX: number
  endY: number
  startRotation: number
  endRotation: number
  ease: MoveEase
  lift: number
  scaleBump: number
}

interface GhostEntry {
  kind: 'ghost'
  ghost: GhostBody
  startTime: number
  duration: number
  startX: number
  startY: number
  endX: number
  endY: number
  startRotation: number
  endRotation: number
  ease: MoveEase
}

interface FlipEntry {
  kind: 'flip'
  id: string
  startTime: number
  duration: number
  startFlipped: boolean
  endFlipped: boolean
  axis: 'x' | 'y'
  baseY: number
  lift: number
}

interface ShuffleEntry {
  kind: 'shuffle'
  id: string
  startTime: number
  duration: number
  baseX: number
  baseY: number
  baseRotation: number
  amplitude: number
  angle: number
}

interface HiddenEntry {
  id: string
  until: number
}

type AnimationEntry = MoveEntry | GhostEntry | FlipEntry | ShuffleEntry

const CHIP_MOVE_DURATION = 160
const CARD_THROW_DURATION = 190
const FIELD_MOVE_DURATION = 200
const CHIP_MULTI_DELAY_MS = 70
const FLIP_DURATION = 160
const HAND_FLY_DURATION = 220

function easeInOutCubic(t: number): number {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - ((-2 * t + 2) ** 3) / 2
}

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3
}

function easeInQuad(t: number): number {
  return t * t
}

function easeFor(type: EntitySoundType): MoveEase {
  if (type === 'card')
    return 'throw'
  if (type === 'field')
    return 'field'
  return 'chip'
}

function easeValue(ease: MoveEase, t: number): number {
  if (ease === 'hand')
    return easeInQuad(t)
  return ease === 'throw'
    ? easeOutCubic(t)
    : easeInOutCubic(t)
}

function flipAxisFor(aspectW: number, aspectH: number): 'x' | 'y' {
  // Длинная сторона портретной карты вертикальна: сжимаем по X.
  return aspectH > aspectW
    ? 'x'
    : 'y'
}

function hashUnit(value: string): number {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0) / 0xFFFFFFFF
}

function lerpAngle(from: number, to: number, t: number): number {
  const delta = ((to - from + 540) % 360) - 180
  return from + delta * t
}

function entitySoundType(value: string | undefined): EntitySoundType {
  if (value === 'card' || value === 'field')
    return value
  return 'chip'
}

function dominantType(types: EntitySoundType[]): EntitySoundType {
  const counts: Record<EntitySoundType, number> = { card: 0, chip: 0, field: 0 }
  for (const type of types)
    counts[type] += 1
  if (counts.field >= counts.card && counts.field >= counts.chip)
    return 'field'
  if (counts.card >= counts.chip)
    return 'card'
  return 'chip'
}

function durationFor(type: EntitySoundType): number {
  if (type === 'card')
    return CARD_THROW_DURATION
  if (type === 'field')
    return FIELD_MOVE_DURATION
  return CHIP_MOVE_DURATION
}

function sequenceSpreadSec(type: EntitySoundType, count: number): number {
  if (count <= 1)
    return 0
  if (type === 'card') {
    const total = Math.min(2, Math.max(0.16, count * 0.0385))
    return Math.max(0, total - 0.06)
  }
  const total = Math.min(0.2, Math.max(0.12, count * 0.02))
  return Math.max(0, total - 0.06)
}

function cloneChip(chip: PlacedChip): PlacedChip {
  return JSON.parse(JSON.stringify(chip)) as PlacedChip
}

function cloneStack(stack: PlacedStack): PlacedStack {
  return JSON.parse(JSON.stringify(stack)) as PlacedStack
}

function chipGhostFromStackItem(stack: PlacedStack, item: ChipStackItem, index: number): PlacedChip {
  return {
    instanceId: `split-ghost-${stack.instanceId}-${index}`,
    packInstanceId: item.packInstanceId ?? stack.packInstanceId,
    name: item.name,
    entityType: item.entityType,
    kind: stack.kind,
    config: JSON.parse(JSON.stringify(item.config)),
    backConfig: item.backConfig
      ? JSON.parse(JSON.stringify(item.backConfig))
      : undefined,
    flippable: item.flippable,
    canTakeToHand: item.canTakeToHand,
    recommendedHandSize: item.recommendedHandSize,
    isFlipped: stack.isFlipped,
    gmOnly: item.gmOnly,
    worldPos: { ...stack.worldPos },
    rotation: stack.rotation,
    zIndex: stack.zIndex,
    teamId: item.teamId,
    label: item.label,
  }
}

function chipGhostFromHandItem(item: HandItem): PlacedChip {
  return {
    instanceId: `steal-ghost-${item.id}`,
    packInstanceId: item.packInstanceId ?? '',
    name: item.name,
    entityType: item.entityType,
    kind: item.kind,
    config: JSON.parse(JSON.stringify(item.config)),
    backConfig: item.backConfig
      ? JSON.parse(JSON.stringify(item.backConfig))
      : undefined,
    flippable: item.flippable,
    canTakeToHand: item.canTakeToHand,
    recommendedHandSize: item.recommendedHandSize,
    isFlipped: item.isFlipped === true && item.flippable,
    gmOnly: item.gmOnly,
    worldPos: { x: 0, y: 0 },
    rotation: 0,
    zIndex: 0,
    teamId: item.teamId,
    label: item.label,
  }
}

export class TabletopAnimationDirector {
  private entries: AnimationEntry[] = []
  private hidden: HiddenEntry[] = []

  enqueueCommand(
    cmd: TabletopCommand,
    sessionBefore: TabletopSession,
    context?: TabletopAnimationContext,
  ): boolean {
    if (cmd.type === 'move_entities') {
      if (cmd.lineOrder && cmd.lineOrder.length > 1)
        return this.enqueueLineMove(cmd, sessionBefore)
      return this.enqueueMove(cmd, sessionBefore)
    }
    if (cmd.type === 'flip_chips') {
      return this.enqueueFlip(cmd, sessionBefore)
    }
    if (cmd.type === 'group_into_stack') {
      return this.enqueueGroupMove(cmd, sessionBefore)
    }
    if (cmd.type === 'merge_into_stack') {
      return this.enqueueMergeMove(cmd, sessionBefore)
    }
    if (cmd.type === 'steal_from_hand')
      return this.enqueueStealFromHand(cmd, context)
    if (cmd.type === 'take_to_hand') {
      const target = context?.playerTarget?.(cmd.slotId)
      if (!target)
        return false
      return this.enqueueTakeToHand(cmd, sessionBefore, target)
    }
    if (cmd.type === 'play_from_hand')
      return this.enqueuePlayFromHand(cmd, context)
    if (cmd.type === 'update_stack_items') {
      if (cmd.isFlipped !== undefined)
        return this.enqueueStackFlip(cmd, sessionBefore)
      if (cmd.spawnedStacks?.length)
        return this.enqueueSplit(cmd, sessionBefore)
      if (cmd.spawnedHandItems?.length)
        return this.enqueueStackDrawToHand(cmd, sessionBefore, context)
      if (this.isShuffleCommand(cmd))
        this.enqueueShuffle(cmd.stackId, cmd.items.length, sessionBefore)
    }
    if (cmd.type === 'update_frame' && typeof cmd.patch.isFlipped === 'boolean')
      return this.enqueueFrameFlip(cmd, sessionBefore)
    return false
  }

  clear(): void {
    this.entries = []
    this.hidden = []
  }

  hasActive(): boolean {
    return this.entries.length > 0
  }

  /** Убрать активные анимации сущности, не трогая ghost-записи. */
  clearEntity(id: string): void {
    this.removeEntriesFor([id])
    this.hidden = this.hidden.filter(entry => entry.id !== id)
  }

  getFrame(now = performance.now()): TabletopAnimationFrame {
    const transforms = new Map<string, TabletopVisualTransform>()
    const ghosts: TabletopAnimationGhost[] = []
    const remaining: AnimationEntry[] = []

    for (const entry of this.entries) {
      if (now < entry.startTime) {
        remaining.push(entry)
        // У отложенных записей (например, разлёт нескольких фишек) до старта
        // уже применено новое состояние. Показываем стартовый кадр, иначе
        // сущность успеет мигнуть в целевой точке до начала анимации.
        if (entry.kind === 'move' && !transforms.has(entry.id)) {
          const transform = this.entryTransform(entry, 0)
          if (transform)
            transforms.set(entry.id, transform)
        }
        else if (entry.kind === 'ghost') {
          const transform = this.entryTransform(entry, 0)
          if (transform)
            ghosts.push({ ...entry.ghost, transform })
        }
        continue
      }
      const raw = (now - entry.startTime) / entry.duration
      if (raw >= 1)
        continue
      remaining.push(entry)
      const progress = Math.max(0, Math.min(1, raw))
      const transform = this.entryTransform(entry, progress)
      if (!transform)
        continue
      if (entry.kind === 'ghost') {
        ghosts.push({ ...entry.ghost, transform })
      }
      else {
        transforms.set(entry.id, transform)
      }
    }

    this.entries = remaining
    this.hidden = this.hidden.filter(entry => entry.until > now)
    const hiddenIds = new Set(this.hidden.map(entry => entry.id))
    return { transforms, ghosts, hiddenIds }
  }

  private isShuffleCommand(cmd: Extract<TabletopCommand, { type: 'update_stack_items' }>): boolean {
    return !cmd.spawnedChips?.length
      && !cmd.spawnedStacks?.length
      && !cmd.spawnedHandItems?.length
      && !cmd.removedChipIds?.length
      && !cmd.removedStackIds?.length
      && !cmd.removedHandItemIds?.length
      && cmd.isFlipped === undefined
      && cmd.items.length > 1
  }

  private removeEntriesFor(ids: string[]): void {
    if (this.entries.length === 0)
      return
    const idSet = new Set(ids)
    this.entries = this.entries.filter(entry => entry.kind === 'ghost' || !idSet.has(entry.id))
  }

  private hideUntil(id: string, until: number): void {
    const existing = this.hidden.find(entry => entry.id === id)
    if (existing)
      existing.until = Math.max(existing.until, until)
    else
      this.hidden.push({ id, until })
  }

  private enqueueMove(
    cmd: Extract<TabletopCommand, { type: 'move_entities' }>,
    sessionBefore: TabletopSession,
  ): boolean {
    const now = performance.now()
    const ids = cmd.updates.map(update => update.id)
    this.removeEntriesFor(ids)

    // Стопки двигаются по chip-анимации, даже если состоят из карт.
    const chipUpdates = cmd.updates.filter((update) => {
      if (update.kind === 'field' || update.kind === 'frame' || update.kind === 'player')
        return false
      if (update.kind === 'stack')
        return true
      const entity = sessionBefore.chips.find(item => item.instanceId === update.id)
      return entityTypeOf(entity) === 'chip'
    })
    const chipCount = chipUpdates.length

    const entries: MoveEntry[] = []
    const cardEndTimes: number[] = []
    const fieldEndTimes: number[] = []
    const chipLandings: number[] = []

    for (const update of cmd.updates) {
      if (update.kind === 'player')
        continue
      if (update.kind === 'field' || update.kind === 'frame') {
        const field = update.kind === 'field'
          ? sessionBefore.fields.find(item => item.instanceId === update.id)
          : sessionBefore.frames.find(item => item.instanceId === update.id)
        if (!field)
          continue
        const entry: MoveEntry = {
          kind: 'move',
          id: update.id,
          startTime: now,
          duration: FIELD_MOVE_DURATION,
          startX: field.worldPos.x,
          startY: field.worldPos.y,
          endX: update.x,
          endY: update.y,
          startRotation: field.rotation,
          endRotation: update.rotation ?? field.rotation,
          ease: 'field',
          lift: 0,
          scaleBump: 0,
        }
        entries.push(entry)
        fieldEndTimes.push(entry.startTime + entry.duration)
        continue
      }

      const entity = update.kind === 'chip'
        ? sessionBefore.chips.find(item => item.instanceId === update.id)
        : sessionBefore.stacks.find(item => item.instanceId === update.id)
      if (!entity)
        continue

      const type = update.kind === 'stack'
        ? 'chip'
        : entitySoundType(entity.entityType)
      const isMultiChip = type === 'chip' && chipCount > 1
      const delay = isMultiChip
        ? Math.round(hashUnit(update.id) * CHIP_MULTI_DELAY_MS)
        : 0
      const animationOrigin = update.kind === 'chip'
        ? cmd.animationOriginWorld
        : undefined
      const entry: MoveEntry = {
        kind: 'move',
        id: update.id,
        startTime: now + delay,
        duration: durationFor(type),
        startX: animationOrigin?.x ?? entity.worldPos.x,
        startY: animationOrigin?.y ?? entity.worldPos.y,
        endX: update.x,
        endY: update.y,
        startRotation: entity.rotation,
        endRotation: update.rotation ?? entity.rotation,
        ease: easeFor(type),
        lift: type === 'field'
          ? 0
          : type === 'card'
            ? 3.2
            : 2.6,
        scaleBump: type === 'field'
          ? 0
          : type === 'card'
            ? 0.08
            : 0.065,
      }
      entries.push(entry)

      if (type === 'card')
        cardEndTimes.push(entry.startTime + entry.duration)
      else if (type === 'field')
        fieldEndTimes.push(entry.startTime + entry.duration)
      else
        chipLandings.push(entry.startTime + entry.duration)
    }

    if (entries.length === 0)
      return false

    this.entries.push(...entries)

    if (chipLandings.length > 0) {
      const sorted = chipLandings.sort((a, b) => a - b)
      const sounds = Math.min(sorted.length, 7)
      for (let i = 0; i < sounds; i++) {
        const index = sounds === 1
          ? 0
          : Math.round(i * (sorted.length - 1) / (sounds - 1))
        playTabletopEntityLandingSound('chip', (sorted[index]! - now) / 1000)
      }
    }
    if (cardEndTimes.length > 0) {
      const latest = Math.max(...cardEndTimes)
      playTabletopEntityLandingSound('card', (latest - now) / 1000)
    }
    for (const end of fieldEndTimes)
      playTabletopEntityLandingSound('field', (end - now) / 1000)

    return true
  }

  private enqueueLineMove(
    cmd: Extract<TabletopCommand, { type: 'move_entities' }>,
    sessionBefore: TabletopSession,
  ): boolean {
    const now = performance.now()
    const byId = new Map(cmd.updates.map(update => [update.id, update]))
    const ordered = [
      ...new Set(cmd.lineOrder ?? []),
    ]
      .map(id => byId.get(id))
      .filter((update): update is Extract<TabletopCommand, { type: 'move_entities' }>['updates'][number] => Boolean(update))
    if (ordered.length < 2)
      return false

    const sources = ordered.map((update) => {
      const source = update.kind === 'chip'
        ? sessionBefore.chips.find(item => item.instanceId === update.id)
        : update.kind === 'stack'
          ? sessionBefore.stacks.find(item => item.instanceId === update.id)
          : undefined
      return source
        ? { update, source }
        : null
    })
    if (sources.some(source => !source))
      return false

    this.removeEntriesFor(ordered.map(update => update.id))
    const first = ordered[0]!
    const entries: MoveEntry[] = []
    const types: EntitySoundType[] = []
    const phaseOneDuration = 200
    const phaseTwoDuration = 200
    const stagger = Math.min(40, 500 / Math.max(1, ordered.length - 1))

    ordered.forEach((update, index) => {
      const source = sources[index]!.source
      const entityType = update.kind === 'stack'
        ? 'chip'
        : entitySoundType(source.entityType)
      types.push(entityType)
      const endRotation = update.rotation ?? source.rotation
      const startX = source.worldPos.x
      const startY = source.worldPos.y
      const compressedX = first.x + index * 0.1
      const compressedY = first.y
      const phaseTwoStart = now + phaseOneDuration + index * stagger

      entries.push({
        kind: 'move',
        id: update.id,
        startTime: now,
        duration: phaseOneDuration,
        startX,
        startY,
        endX: compressedX,
        endY: compressedY,
        startRotation: source.rotation,
        endRotation,
        ease: 'chip',
        lift: 1.5,
        scaleBump: 0.03,
      })

      if (index > 0) {
        entries.push({
          kind: 'move',
          id: update.id,
          startTime: now + phaseOneDuration,
          duration: index * stagger,
          startX: compressedX,
          startY: compressedY,
          endX: compressedX,
          endY: compressedY,
          startRotation: endRotation,
          endRotation,
          ease: 'chip',
          lift: 0,
          scaleBump: 0,
        })
      }

      entries.push({
        kind: 'move',
        id: update.id,
        startTime: phaseTwoStart,
        duration: phaseTwoDuration,
        startX: compressedX,
        startY: compressedY,
        endX: update.x,
        endY: update.y,
        startRotation: endRotation,
        endRotation,
        ease: 'chip',
        lift: 0,
        scaleBump: 0,
      })
    })

    this.entries.push(...entries)
    const lastEnd = now + phaseOneDuration + (ordered.length - 1) * stagger + phaseTwoDuration
    playTabletopEntityLandingSound(dominantType(types), (lastEnd - now) / 1000)
    return true
  }

  private enqueueFlip(
    cmd: Extract<TabletopCommand, { type: 'flip_chips' }>,
    sessionBefore: TabletopSession,
  ): boolean {
    const now = performance.now()
    const ids = cmd.updates.map(update => update.id)
    this.removeEntriesFor(ids)
    const types: EntitySoundType[] = []

    for (const update of cmd.updates) {
      const chip = sessionBefore.chips.find(item => item.instanceId === update.id)
      if (!chip)
        continue
      types.push(entitySoundType(chip.entityType))
      this.entries.push({
        kind: 'flip',
        id: update.id,
        startTime: now,
        duration: FLIP_DURATION,
        startFlipped: chip.isFlipped,
        endFlipped: update.isFlipped,
        axis: flipAxisFor(chip.config.aspectW, chip.config.aspectH),
        baseY: chip.worldPos.y,
        lift: 0,
      })
    }

    if (types.length === 0)
      return false
    playTabletopEntityLandingSound(dominantType(types), FLIP_DURATION / 1000)
    return true
  }

  private enqueueFrameFlip(
    cmd: Extract<TabletopCommand, { type: 'update_frame' }>,
    sessionBefore: TabletopSession,
  ): boolean {
    const frame = sessionBefore.frames.find(item => item.instanceId === cmd.id)
    if (!frame || typeof cmd.patch.isFlipped !== 'boolean' || frame.isFlipped === cmd.patch.isFlipped)
      return false
    this.removeEntriesFor([cmd.id])
    this.entries.push({
      kind: 'flip',
      id: cmd.id,
      startTime: performance.now(),
      duration: FLIP_DURATION,
      startFlipped: frame.isFlipped,
      endFlipped: cmd.patch.isFlipped,
      axis: flipAxisFor(frame.size.x, frame.size.y),
      baseY: frame.worldPos.y,
      lift: 0.08,
    })
    playTabletopFrameFlipSound(FLIP_DURATION / 1000)
    return true
  }

  private enqueueStackFlip(
    cmd: Extract<TabletopCommand, { type: 'update_stack_items' }>,
    sessionBefore: TabletopSession,
  ): boolean {
    const stack = sessionBefore.stacks.find(item => item.instanceId === cmd.stackId)
    if (!stack || cmd.isFlipped === undefined)
      return false
    const now = performance.now()
    this.removeEntriesFor([cmd.stackId])
    this.entries.push({
      kind: 'flip',
      id: cmd.stackId,
      startTime: now,
      duration: FLIP_DURATION,
      startFlipped: stack.isFlipped,
      endFlipped: cmd.isFlipped,
      axis: flipAxisFor(stack.aspectW, stack.aspectH),
      baseY: stack.worldPos.y,
      lift: 0.12,
    })
    playTabletopEntityLandingSound(
      entitySoundType(stack.entityType),
      FLIP_DURATION / 1000,
    )
    return true
  }

  private enqueueShuffle(stackId: string, itemCount: number, sessionBefore: TabletopSession): void {
    const stack = sessionBefore.stacks.find(item => item.instanceId === stackId)
    if (!stack)
      return
    this.removeEntriesFor([stackId])
    const angle = hashUnit(stackId) * Math.PI * 2
    this.entries.push({
      kind: 'shuffle',
      id: stackId,
      startTime: performance.now(),
      duration: Math.min(420, Math.max(180, itemCount * 5)),
      baseX: stack.worldPos.x,
      baseY: stack.worldPos.y,
      baseRotation: stack.rotation,
      amplitude: Math.min(0.32, Math.max(0.16, stack.aspectW * stack.scale * 0.12)),
      angle,
    })
  }

  private collectRemovedSources(
    chipIds: readonly string[],
    stackIds: readonly string[],
    sessionBefore: TabletopSession,
  ) {
    const sources: Array<{ ghost: GhostBody, type: EntitySoundType, x: number, y: number, rotation: number }> = []
    for (const id of chipIds) {
      const chip = sessionBefore.chips.find(item => item.instanceId === id)
      if (!chip)
        continue
      sources.push({
        ghost: {
          kind: 'chip',
          entity: cloneChip(chip),
        },
        type: entitySoundType(chip.entityType),
        x: chip.worldPos.x,
        y: chip.worldPos.y,
        rotation: chip.rotation,
      })
    }
    for (const id of stackIds) {
      const stack = sessionBefore.stacks.find(item => item.instanceId === id)
      if (!stack)
        continue
      sources.push({
        ghost: {
          kind: 'stack',
          entity: cloneStack(stack),
        },
        type: 'chip',
        x: stack.worldPos.x,
        y: stack.worldPos.y,
        rotation: stack.rotation,
      })
    }
    return sources
  }

  private scheduleSequentialLandings(
    landings: Array<{ end: number, progress: number }>,
    type: EntitySoundType,
    direction: 'up' | 'down',
    now: number,
  ): void {
    if (landings.length === 0)
      return
    const sounds = type === 'chip'
      ? Math.min(landings.length, 7)
      : landings.length
    const levelScale = Math.min(1, 1.4 / Math.sqrt(sounds))
    for (let i = 0; i < sounds; i++) {
      const index = type === 'chip' && sounds > 1
        ? Math.round(i * (landings.length - 1) / (sounds - 1))
        : i
      const landing = landings[index]!
      const progress = type === 'chip'
        ? (sounds > 1
            ? i / (sounds - 1)
            : landing.progress)
        : landing.progress
      const pitch = direction === 'up'
        ? 0.82 + progress * 0.8
        : 1.62 - progress * 0.8
      playTabletopEntityLandingSound(
        type,
        Math.max(0, landing.end - now) / 1000,
        pitch,
        levelScale,
      )
    }
  }

  private addGhostMoveEntries(params: {
    sources: Array<{ ghost: GhostBody, type: EntitySoundType, x: number, y: number, rotation: number }>
    destination: { x: number, y: number }
    now: number
    spreadMs: number
  }): { maxEnd: number, landings: Array<{ end: number, progress: number }> } {
    const { sources, destination, now, spreadMs } = params
    let maxEnd = now
    const landings: Array<{ end: number, progress: number }> = []
    for (let i = 0; i < sources.length; i++) {
      const source = sources[i]!
      const type = source.type
      const delay = sources.length <= 1
        ? 0
        : Math.round(i * spreadMs / (sources.length - 1))
      this.entries.push({
        kind: 'ghost',
        ghost: source.ghost,
        startTime: now + delay,
        duration: durationFor(type),
        startX: source.x,
        startY: source.y,
        endX: destination.x,
        endY: destination.y,
        startRotation: source.rotation,
        endRotation: source.rotation,
        ease: easeFor(type),
      })
      const end = now + delay + durationFor(type)
      maxEnd = Math.max(maxEnd, end)
      landings.push({
        end,
        progress: sources.length <= 1
          ? 0.5
          : i / (sources.length - 1),
      })
    }
    return { maxEnd, landings }
  }

  private enqueueGroupMove(
    cmd: Extract<TabletopCommand, { type: 'group_into_stack' }>,
    sessionBefore: TabletopSession,
  ): boolean {
    const now = performance.now()
    const sources = this.collectRemovedSources(
      cmd.removedChipIds,
      cmd.removedStackIds ?? [],
      sessionBefore,
    )
    if (sources.length === 0)
      return false
    const type = dominantType(sources.map(source => source.type))
    const spreadMs = sequenceSpreadSec(type, sources.length) * 1000
    const { maxEnd, landings } = this.addGhostMoveEntries({
      sources,
      destination: cmd.stack.worldPos,
      now,
      spreadMs,
    })
    this.hideUntil(cmd.stack.instanceId, maxEnd)
    this.scheduleSequentialLandings(landings, type, 'up', now)
    return true
  }

  private enqueueMergeMove(
    cmd: Extract<TabletopCommand, { type: 'merge_into_stack' }>,
    sessionBefore: TabletopSession,
  ): boolean {
    const now = performance.now()
    const target = sessionBefore.stacks.find(stack => stack.instanceId === cmd.targetStackId)
    const sources = this.collectRemovedSources(cmd.removedChipIds, cmd.removedStackIds, sessionBefore)
    if (!target || sources.length === 0)
      return false
    this.removeEntriesFor([cmd.targetStackId])
    const type = dominantType(sources.map(source => source.type))
    const spreadMs = sequenceSpreadSec(type, sources.length) * 1000
    const { maxEnd, landings } = this.addGhostMoveEntries({
      sources,
      destination: target.worldPos,
      now,
      spreadMs,
    })
    this.entries.push({
      kind: 'ghost',
      ghost: {
        kind: 'stack',
        entity: cloneStack(target),
      },
      startTime: now,
      duration: Math.max(1, maxEnd - now),
      startX: target.worldPos.x,
      startY: target.worldPos.y,
      endX: target.worldPos.x,
      endY: target.worldPos.y,
      startRotation: target.rotation,
      endRotation: target.rotation,
      ease: 'chip',
    })
    this.hideUntil(cmd.targetStackId, maxEnd)
    this.scheduleSequentialLandings(landings, type, 'up', now)
    return true
  }

  private enqueueSplit(
    cmd: Extract<TabletopCommand, { type: 'update_stack_items' }>,
    sessionBefore: TabletopSession,
  ): boolean {
    const spawnedStack = cmd.spawnedStacks?.[0]
    const sourceStack = sessionBefore.stacks.find(stack => stack.instanceId === cmd.stackId)
    if (!spawnedStack || !sourceStack || spawnedStack.items.length === 0)
      return false
    const now = performance.now()
    const type = entitySoundType(spawnedStack.entityType)
    const count = spawnedStack.items.length
    const spreadMs = sequenceSpreadSec(type, count) * 1000
    const landings: Array<{ end: number, progress: number }> = []
    for (let i = 0; i < count; i++) {
      const item = spawnedStack.items[i]!
      const delay = count <= 1
        ? 0
        : Math.round(i * spreadMs / (count - 1))
      this.entries.push({
        kind: 'ghost',
        ghost: {
          kind: 'chip',
          entity: chipGhostFromStackItem(spawnedStack, item, i),
        },
        startTime: now + delay,
        duration: durationFor(type),
        startX: sourceStack.worldPos.x,
        startY: sourceStack.worldPos.y,
        endX: spawnedStack.worldPos.x,
        endY: spawnedStack.worldPos.y,
        startRotation: sourceStack.rotation,
        endRotation: spawnedStack.rotation,
        ease: easeFor(type),
      })
      landings.push({
        end: now + delay + durationFor(type),
        progress: count <= 1
          ? 0.5
          : i / (count - 1),
      })
    }
    const maxEnd = now + spreadMs + durationFor(type)
    this.hideUntil(spawnedStack.instanceId, maxEnd)
    this.scheduleSequentialLandings(landings, type, 'down', now)
    return true
  }

  private enqueueStealFromHand(
    cmd: Extract<TabletopCommand, { type: 'steal_from_hand' }>,
    context: TabletopAnimationContext | undefined,
  ): boolean {
    const source = context?.playerTarget?.(cmd.fromSlotId)
    const target = context?.playerTarget?.(cmd.toSlotId)
    if (!source || !target)
      return false

    const now = performance.now()
    this.entries.push({
      kind: 'ghost',
      ghost: {
        kind: 'chip',
        entity: chipGhostFromHandItem(cmd.item),
      },
      startTime: now,
      duration: HAND_FLY_DURATION,
      startX: source.x,
      startY: source.y,
      endX: target.x,
      endY: target.y,
      startRotation: 0,
      endRotation: 0,
      ease: 'hand',
    })
    playTabletopTakeToHandSound(HAND_FLY_DURATION / 1000)
    return true
  }

  private enqueueTakeToHand(
    cmd: Extract<TabletopCommand, { type: 'take_to_hand' }>,
    sessionBefore: TabletopSession,
    target: { x: number, y: number },
  ): boolean {
    const now = performance.now()
    const sources = cmd.chipIds
      .map(id => sessionBefore.chips.find(chip => chip.instanceId === id))
      .filter((chip): chip is PlacedChip => Boolean(chip))
    if (sources.length === 0)
      return false

    for (const chip of sources) {
      this.entries.push({
        kind: 'ghost',
        ghost: {
          kind: 'chip',
          entity: cloneChip(chip),
        },
        startTime: now,
        duration: HAND_FLY_DURATION,
        startX: chip.worldPos.x,
        startY: chip.worldPos.y,
        endX: target.x,
        endY: target.y,
        startRotation: chip.rotation,
        endRotation: chip.rotation,
        ease: 'hand',
      })
    }
    playTabletopTakeToHandSound(HAND_FLY_DURATION / 1000)
    return true
  }

  private enqueuePlayFromHand(
    cmd: Extract<TabletopCommand, { type: 'play_from_hand' }>,
    context: TabletopAnimationContext | undefined,
  ): boolean {
    const source = context?.playerTarget?.(cmd.slotId)
    if (!source)
      return false
    this.removeEntriesFor([cmd.chip.instanceId])
    this.entries.push({
      kind: 'move',
      id: cmd.chip.instanceId,
      startTime: performance.now(),
      duration: HAND_FLY_DURATION,
      startX: source.x,
      startY: source.y,
      endX: cmd.chip.worldPos.x,
      endY: cmd.chip.worldPos.y,
      startRotation: cmd.chip.rotation,
      endRotation: cmd.chip.rotation,
      ease: 'hand',
      lift: 0,
      scaleBump: 0.06,
    })
    playTabletopEntityLandingSound(
      entitySoundType(cmd.chip.entityType),
      HAND_FLY_DURATION / 1000,
    )
    return true
  }

  private enqueueStackDrawToHand(
    cmd: Extract<TabletopCommand, { type: 'update_stack_items' }>,
    sessionBefore: TabletopSession,
    context: TabletopAnimationContext | undefined,
  ): boolean {
    const entries = cmd.spawnedHandItems ?? []
    const stack = sessionBefore.stacks.find(item => item.instanceId === cmd.stackId)
    if (!stack || entries.length === 0)
      return false
    const targets = entries.map(entry => context?.playerTarget?.(entry.slotId))
    if (targets.some(target => !target))
      return false
    const now = performance.now()
    for (let index = 0; index < entries.length; index++) {
      const itemIndex = Math.max(0, stack.items.length - entries.length + index)
      const item = stack.items[itemIndex] ?? stack.items[stack.items.length - 1]
      if (!item)
        continue
      const target = targets[index]!
      this.entries.push({
        kind: 'ghost',
        ghost: {
          kind: 'chip',
          entity: chipGhostFromStackItem(stack, item, index),
        },
        startTime: now,
        duration: HAND_FLY_DURATION,
        startX: stack.worldPos.x,
        startY: stack.worldPos.y,
        endX: target.x,
        endY: target.y,
        startRotation: stack.rotation,
        endRotation: stack.rotation,
        ease: 'hand',
      })
    }
    playTabletopTakeToHandSound(HAND_FLY_DURATION / 1000)
    return true
  }

  private entryTransform(entry: AnimationEntry, progress: number): TabletopVisualTransform | null {
    if (entry.kind === 'move' || entry.kind === 'ghost') {
      const eased = easeValue(entry.ease, progress)
      const lift = entry.kind === 'move'
        ? Math.sin(progress * Math.PI) * entry.lift
        : 0
      const scale = entry.kind === 'move'
        ? 1 + Math.sin(progress * Math.PI) * entry.scaleBump
        : 1
      return {
        x: entry.startX + (entry.endX - entry.startX) * eased,
        y: entry.startY + (entry.endY - entry.startY) * eased,
        rotation: lerpAngle(entry.startRotation, entry.endRotation, eased),
        ...(lift > 0
          ? { z: lift }
          : {}),
        ...(entry.kind === 'move' && entry.scaleBump > 0
          ? { scale }
          : {}),
      }
    }
    if (entry.kind === 'flip') {
      const squeezed = Math.max(0.01, Math.abs(Math.cos(progress * Math.PI)))
      return {
        ...(entry.axis === 'x'
          ? { scaleX: squeezed }
          : { scaleY: squeezed }),
        ...(entry.lift > 0
          ? { y: entry.baseY - Math.sin(progress * Math.PI) * entry.lift }
          : {}),
        isFlipped: progress < 0.5
          ? entry.startFlipped
          : entry.endFlipped,
      }
    }
    if (entry.kind === 'shuffle') {
      const out = Math.sin(progress * Math.PI)
      return {
        x: entry.baseX + Math.cos(entry.angle) * entry.amplitude * out,
        y: entry.baseY + Math.sin(entry.angle) * entry.amplitude * out,
        rotation: entry.baseRotation + Math.sin(progress * Math.PI * 2) * 3,
        scale: 1 + out * 0.035,
      }
    }
    return null
  }
}

function entityTypeOf(entity: { entityType?: string } | undefined): EntitySoundType | undefined {
  if (!entity)
    return undefined
  return entitySoundType(entity.entityType)
}
