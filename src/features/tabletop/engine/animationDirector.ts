import type { EntitySoundType } from '@/features/tabletop/audio/tabletopSounds'
import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type { TabletopSession } from '@/features/tabletop/types/session'
import { playTabletopEntityLandingSound } from '@/features/tabletop/audio/tabletopSounds'

export interface TabletopVisualTransform {
  x?: number
  y?: number
  rotation?: number
  scale?: number
  scaleY?: number
  isFlipped?: boolean
}

export interface TabletopAnimationFrame {
  transforms: Map<string, TabletopVisualTransform>
}

type MoveEase = 'chip' | 'throw' | 'field'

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
}

interface FlipEntry {
  kind: 'flip'
  id: string
  startTime: number
  duration: number
  startFlipped: boolean
  endFlipped: boolean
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

type AnimationEntry = MoveEntry | FlipEntry | ShuffleEntry

const CHIP_MOVE_DURATION = 160
const CARD_THROW_DURATION = 190
const FIELD_MOVE_DURATION = 200
const CHIP_MULTI_DELAY_MS = 70
const FLIP_DURATION = 160

function easeInOutCubic(t: number): number {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - ((-2 * t + 2) ** 3) / 2
}

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3
}

function easeFor(type: EntitySoundType, multi: boolean): MoveEase {
  if (type === 'card')
    return 'throw'
  if (type === 'field')
    return 'field'
  return multi ? 'chip' : 'chip'
}

function easeValue(ease: MoveEase, t: number): number {
  return ease === 'throw'
    ? easeOutCubic(t)
    : easeInOutCubic(t)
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

export class TabletopAnimationDirector {
  private entries: AnimationEntry[] = []

  enqueueCommand(cmd: TabletopCommand, sessionBefore: TabletopSession): boolean {
    if (cmd.type === 'move_entities') {
      return this.enqueueMove(cmd, sessionBefore)
    }
    if (cmd.type === 'flip_chips') {
      return this.enqueueFlip(cmd, sessionBefore)
    }
    if (cmd.type === 'update_stack_items' && this.isShuffleCommand(cmd)) {
      this.enqueueShuffle(cmd.stackId, cmd.items.length, sessionBefore)
      return false
    }
    return false
  }

  clear(): void {
    this.entries = []
  }

  getFrame(now = performance.now()): TabletopAnimationFrame {
    const transforms = new Map<string, TabletopVisualTransform>()
    const remaining: AnimationEntry[] = []

    for (const entry of this.entries) {
      if (now < entry.startTime) {
        remaining.push(entry)
        continue
      }
      const raw = (now - entry.startTime) / entry.duration
      if (raw >= 1)
        continue
      remaining.push(entry)
      const progress = Math.max(0, Math.min(1, raw))
      const transform = this.entryTransform(entry, progress)
      if (transform)
        transforms.set(entry.id, transform)
    }

    this.entries = remaining
    return { transforms }
  }

  private isShuffleCommand(cmd: Extract<TabletopCommand, { type: 'update_stack_items' }>): boolean {
    return !cmd.spawnedChips?.length
      && !cmd.spawnedStacks?.length
      && cmd.isFlipped === undefined
      && cmd.items.length > 1
  }

  private removeEntriesFor(ids: string[]): void {
    if (this.entries.length === 0)
      return
    const idSet = new Set(ids)
    this.entries = this.entries.filter(entry => !idSet.has(entry.id))
  }

  private enqueueMove(
    cmd: Extract<TabletopCommand, { type: 'move_entities' }>,
    sessionBefore: TabletopSession,
  ): boolean {
    const now = performance.now()
    const ids = cmd.updates.map(update => update.id)
    this.removeEntriesFor(ids)

    const chipCount = cmd.updates.filter((update) => {
      if (update.kind === 'field')
        return false
      const entity = update.kind === 'chip'
        ? sessionBefore.chips.find(item => item.instanceId === update.id)
        : sessionBefore.stacks.find(item => item.instanceId === update.id)
      return entityTypeOf(entity) === 'chip'
    }).length

    const entries: MoveEntry[] = []
    const cardEndTimes: number[] = []
    const fieldEndTimes: number[] = []

    for (const update of cmd.updates) {
      if (update.kind === 'field') {
        const field = sessionBefore.fields.find(item => item.instanceId === update.id)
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

      const type = entitySoundType(entity.entityType)
      const isMultiChip = type === 'chip' && chipCount > 1
      const delay = isMultiChip
        ? Math.round(hashUnit(update.id) * CHIP_MULTI_DELAY_MS)
        : 0
      const duration = type === 'card'
        ? CARD_THROW_DURATION
        : type === 'field'
          ? FIELD_MOVE_DURATION
          : CHIP_MOVE_DURATION
      const entry: MoveEntry = {
        kind: 'move',
        id: update.id,
        startTime: now + delay,
        duration,
        startX: entity.worldPos.x,
        startY: entity.worldPos.y,
        endX: update.x,
        endY: update.y,
        startRotation: entity.rotation,
        endRotation: update.rotation ?? entity.rotation,
        ease: easeFor(type, isMultiChip),
      }
      entries.push(entry)

      if (type === 'card') {
        cardEndTimes.push(entry.startTime + entry.duration)
      }
      else if (type === 'field') {
        fieldEndTimes.push(entry.startTime + entry.duration)
      }
      else {
        playTabletopEntityLandingSound('chip', (entry.startTime + entry.duration - now) / 1000)
      }
    }

    if (entries.length === 0)
      return false

    this.entries.push(...entries)

    if (cardEndTimes.length > 0) {
      const latest = Math.max(...cardEndTimes)
      playTabletopEntityLandingSound('card', (latest - now) / 1000)
    }
    for (const end of fieldEndTimes)
      playTabletopEntityLandingSound('field', (end - now) / 1000)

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
      })
    }

    if (types.length === 0)
      return false
    playTabletopEntityLandingSound(dominantType(types), FLIP_DURATION / 1000)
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

  private entryTransform(entry: AnimationEntry, progress: number): TabletopVisualTransform | null {
    if (entry.kind === 'move') {
      const eased = easeValue(entry.ease, progress)
      return {
        x: entry.startX + (entry.endX - entry.startX) * eased,
        y: entry.startY + (entry.endY - entry.startY) * eased,
        rotation: lerpAngle(entry.startRotation, entry.endRotation, eased),
      }
    }
    if (entry.kind === 'flip') {
      return {
        scaleY: Math.max(0.01, Math.abs(Math.cos(progress * Math.PI))),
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
