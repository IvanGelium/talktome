import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type { TabletopSession } from '@/features/tabletop/types/session'
import { getAudioContext } from '@/services/audio'
import { useUserStore } from '@/store/useUserStore'

export type EntitySoundType = 'card' | 'chip' | 'field'
type SoundDirection = 'up' | 'down' | 'neutral'
type NoiseFilterType = 'bandpass' | 'highpass' | 'lowpass'

const MAX_MULTI_DURATION = 2
const MULTI_SECONDS_PER_ENTITY = 0.0385
const MAX_MULTI_VOICES = 120

const noiseBuffers = new WeakMap<AudioContext, AudioBuffer>()
const masterGains = new WeakMap<AudioContext, GainNode>()

function getOutput(ctx: AudioContext): GainNode {
  const cached = masterGains.get(ctx)
  if (cached)
    return cached
  const gain = ctx.createGain()
  gain.connect(ctx.destination)
  masterGains.set(ctx, gain)
  return gain
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const cached = noiseBuffers.get(ctx)
  if (cached)
    return cached
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.5), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++)
    data[i] = Math.random() * 2 - 1
  noiseBuffers.set(ctx, buffer)
  return buffer
}

function scheduleNoise(
  ctx: AudioContext,
  start: number,
  duration: number,
  frequency: number,
  q: number,
  gainValue: number,
  filterType: NoiseFilterType = 'bandpass',
) {
  const buffer = getNoiseBuffer(ctx)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = filterType
  filter.frequency.setValueAtTime(frequency, start)
  filter.Q.setValueAtTime(q, start)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue), start + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  source.connect(filter)
  filter.connect(gain)
  gain.connect(getOutput(ctx))
  source.start(start, Math.random() * Math.max(0.01, buffer.duration - duration - 0.02), duration + 0.04)
  source.stop(start + duration + 0.05)
}

function scheduleTone(
  ctx: AudioContext,
  start: number,
  frequency: number,
  duration: number,
  gainValue: number,
  options: {
    endFrequency?: number
    type?: OscillatorType
    attack?: number
  } = {},
) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = options.type ?? 'sine'
  osc.frequency.setValueAtTime(frequency, start)
  if (options.endFrequency)
    osc.frequency.exponentialRampToValueAtTime(options.endFrequency, start + duration)
  const attack = options.attack ?? 0.003
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue), start + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.connect(gain)
  gain.connect(getOutput(ctx))
  osc.start(start)
  osc.stop(start + duration + 0.02)
}

function chipClick(
  ctx: AudioContext,
  start: number,
  pitch = 1,
  level = 0.05,
  stretch = 1,
) {
  scheduleNoise(ctx, start, 0.026 * stretch, 2600 * pitch, 3.2, level)
  scheduleTone(ctx, start, 1450 * pitch, 0.03 * stretch, level * 0.8, {
    endFrequency: 720 * pitch,
    type: 'triangle',
  })
}

function cardRustle(
  ctx: AudioContext,
  start: number,
  pitch = 1,
  level = 0.045,
  stretch = 1,
) {
  scheduleNoise(ctx, start, 0.075 * stretch, 1900 * pitch, 0.8, level)
  scheduleNoise(ctx, start, 0.06 * stretch, 3600 * pitch, 1.2, level * 0.5)
}

function fieldThud(
  ctx: AudioContext,
  start: number,
  pitch = 1,
  level = 0.15,
  stretch = 1,
) {
  scheduleTone(ctx, start, 96 * pitch, 0.17 * stretch, level, {
    endFrequency: 45 * pitch,
    type: 'sine',
  })
  scheduleNoise(ctx, start, 0.13 * stretch, 320 * pitch, 0.6, level * 0.5, 'lowpass')
  scheduleNoise(ctx, start, 0.045 * stretch, 1650 * pitch, 1.6, level * 0.3)
}

function clothRustle(ctx: AudioContext, start: number) {
  scheduleNoise(ctx, start, 0.18, 720, 0.55, 0.038)
  scheduleNoise(ctx, start + 0.025, 0.11, 1550, 0.8, 0.026)
}

function entitySoundType(value: string | undefined): EntitySoundType {
  if (value === 'card' || value === 'field')
    return value
  return 'chip'
}

function playEntityVoice(
  ctx: AudioContext,
  type: EntitySoundType,
  start: number,
  pitch = 1,
  levelScale = 1,
  stretch = 1,
) {
  if (type === 'card') {
    cardRustle(ctx, start, pitch, 0.045 * levelScale, stretch)
  }
  else if (type === 'field') {
    fieldThud(ctx, start, pitch, 0.15 * levelScale, stretch)
  }
  else {
    chipClick(ctx, start, pitch, 0.05 * levelScale, stretch)
  }
}

function playEntitySingle(ctx: AudioContext, type: EntitySoundType) {
  playEntityVoice(ctx, type, ctx.currentTime + 0.008)
}

function playEntitySequence(
  ctx: AudioContext,
  type: EntitySoundType,
  direction: SoundDirection,
  count: number,
) {
  const isChipGroup = type === 'chip' && count > 1
  const voices = isChipGroup
    ? Math.min(count, 7)
    : Math.max(2, Math.min(count, MAX_MULTI_VOICES))
  const totalDuration = isChipGroup
    ? 0.2
    : Math.min(
        MAX_MULTI_DURATION,
        Math.max(0.16, count * MULTI_SECONDS_PER_ENTITY),
      )
  const levelScale = Math.min(1, 1.4 / Math.sqrt(voices))
  const now = ctx.currentTime + 0.012
  const span = Math.max(0, totalDuration - 0.06)

  for (let i = 0; i < voices; i++) {
    const progress = voices > 1
      ? i / (voices - 1)
      : 0
    let pitch = 1
    if (direction === 'up')
      pitch = 0.82 + progress * 0.8
    else if (direction === 'down')
      pitch = 1.62 - progress * 0.8
    else
      pitch = 0.92 + Math.random() * 0.16

    const jitter = direction === 'neutral'
      ? (Math.random() - 0.5) / voices
      : 0
    const position = Math.max(0, Math.min(1, progress + jitter))
    playEntityVoice(
      ctx,
      type,
      now + position * span,
      pitch,
      levelScale,
      1.45,
    )
  }
}

/** Короткий шафл: фиксированное число голосов, не зависит от размера колоды. */
function playShuffleDeckSound(ctx: AudioContext, type: EntitySoundType) {
  const start = ctx.currentTime + 0.008
  const voices = 5
  for (let i = 0; i < voices; i++) {
    const progress = i / (voices - 1)
    playEntityVoice(
      ctx,
      type,
      start + progress * 0.12,
      0.92 + progress * 0.12,
      0.85,
      0.8,
    )
  }
}

function playEntityAction(
  ctx: AudioContext,
  type: EntitySoundType,
  count: number,
  direction: SoundDirection,
) {
  if (count <= 1) {
    playEntitySingle(ctx, type)
    return
  }
  playEntitySequence(ctx, type, direction, count)
}

function dominantEntityType(counts: Record<EntitySoundType, number>): EntitySoundType | null {
  let result: EntitySoundType | null = null
  let maxCount = 0
  for (const type of ['field', 'card', 'chip'] as const) {
    if (counts[type] > maxCount) {
      result = type
      maxCount = counts[type]
    }
  }
  return result
}

function attentionSound(ctx: AudioContext) {
  const start = ctx.currentTime + 0.01
  scheduleTone(ctx, start, 1480, 0.1, 0.06, {
    endFrequency: 1660,
    type: 'triangle',
  })
  scheduleTone(ctx, start, 2960, 0.075, 0.018, {
    endFrequency: 3320,
    type: 'sine',
  })
  scheduleTone(ctx, start + 0.075, 1960, 0.14, 0.052, {
    type: 'triangle',
  })
  scheduleNoise(ctx, start + 0.075, 0.035, 4200, 0.9, 0.016, 'highpass')
}

function timerShortSound(ctx: AudioContext) {
  const start = ctx.currentTime + 0.01
  scheduleTone(ctx, start, 880, 0.12, 0.065, {
    endFrequency: 990,
    type: 'triangle',
  })
  scheduleTone(ctx, start + 0.14, 1175, 0.2, 0.065, {
    type: 'triangle',
  })
}

function timerLongSound(ctx: AudioContext) {
  const start = ctx.currentTime + 0.01
  for (let i = 0; i < 4; i++) {
    scheduleTone(ctx, start + i * 0.38, i % 2 === 0
      ? 784
      : 1046, 0.29, 0.07, {
      type: 'triangle',
    })
  }
}

function pingSound(ctx: AudioContext) {
  const start = ctx.currentTime + 0.008
  scheduleTone(ctx, start, 1568, 0.12, 0.055, {
    endFrequency: 1760,
    type: 'sine',
  })
  scheduleTone(ctx, start + 0.08, 2093, 0.18, 0.045, {
    type: 'sine',
  })
}

function diceRoll(ctx: AudioContext, count: number) {
  const sounds = Math.max(1, Math.min(count, 20))
  const interval = Math.min(0.06, 0.46 / sounds)
  for (let i = 0; i < sounds; i++) {
    const start = ctx.currentTime + 0.015 + i * interval
    const pitch = 0.88 + Math.random() * 0.32
    scheduleNoise(ctx, start, 0.04, 1350 * pitch, 4.4, 0.04)
    scheduleTone(ctx, start, 560 * pitch, 0.045, 0.025, {
      endFrequency: 360 * pitch,
      type: 'triangle',
    })
  }
}

function withAudio(callback: (ctx: AudioContext) => void) {
  try {
    const ctx = getAudioContext()
    if (ctx.state === 'suspended')
      void ctx.resume()
    const volume = (useUserStore().profile.value?.audio.sfxVolume ?? 80) / 100
    getOutput(ctx).gain.value = Math.max(0, Math.min(1, volume))
    if (volume <= 0)
      return
    callback(ctx)
  }
  catch {
    // Аудиоконтекст может быть ещё заблокирован до жеста пользователя.
  }
}

export function playTabletopEntityLandingSound(
  type: EntitySoundType,
  delaySeconds = 0,
  pitch = 1,
  levelScale = 1,
): void {
  withAudio((ctx) => {
    playEntityVoice(
      ctx,
      type,
      ctx.currentTime + 0.008 + Math.max(0, delaySeconds),
      pitch,
      levelScale,
      1.45,
    )
  })
}

export function playTabletopTakeToHandSound(delaySeconds = 0): void {
  withAudio((ctx) => {
    clothRustle(ctx, ctx.currentTime + 0.008 + Math.max(0, delaySeconds))
  })
}

export function playTabletopFrameFlipSound(delaySeconds = 0): void {
  withAudio((ctx) => {
    const start = ctx.currentTime + 0.008 + Math.max(0, delaySeconds)
    cardRustle(ctx, start, 0.82, 0.05, 1.8)
    cardRustle(ctx, start + 0.045, 1.1, 0.03, 1.4)
    scheduleNoise(ctx, start + 0.01, 0.11, 1100, 0.55, 0.018)
  })
}

function playMoveEntitiesSound(
  ctx: AudioContext,
  cmd: Extract<TabletopCommand, { type: 'move_entities' | 'rotate_entities' }>,
  session: TabletopSession,
) {
  const counts: Record<EntitySoundType, number> = { card: 0, chip: 0, field: 0 }
  for (const update of cmd.updates) {
    if (update.kind === 'player')
      continue
    if (update.kind === 'field' || update.kind === 'frame') {
      counts.field += 1
      continue
    }
    const entity = update.kind === 'chip'
      ? session.chips.find(item => item.instanceId === update.id)
      : session.stacks.find(item => item.instanceId === update.id)
    counts[entitySoundType(entity?.entityType)] += 1
  }
  const type = dominantEntityType(counts)
  if (type)
    playEntitySingle(ctx, type)
}

export function playTabletopCommandSound(cmd: TabletopCommand, sessionBefore: TabletopSession): void {
  withAudio((ctx) => {
    switch (cmd.type) {
      case 'move_entities':
      case 'rotate_entities':
        playMoveEntitiesSound(ctx, cmd, sessionBefore)
        break

      case 'play_from_hand':
        playEntitySingle(ctx, entitySoundType(cmd.chip.entityType))
        break

      case 'flip_chips': {
        const counts: Record<EntitySoundType, number> = { card: 0, chip: 0, field: 0 }
        for (const update of cmd.updates) {
          const chip = sessionBefore.chips.find(item => item.instanceId === update.id)
          if (chip)
            counts[entitySoundType(chip.entityType)] += 1
        }
        const type = dominantEntityType(counts)
        if (type)
          playEntitySingle(ctx, type)
        break
      }

      case 'group_into_stack':
        playEntityAction(
          ctx,
          entitySoundType(cmd.stack.entityType),
          cmd.stack.items.length,
          'up',
        )
        break

      case 'merge_into_stack': {
        const target = sessionBefore.stacks.find(item => item.instanceId === cmd.targetStackId)
        const incoming = Math.max(1, cmd.newItems.length - (target?.items.length ?? 0))
        playEntityAction(
          ctx,
          entitySoundType(target?.entityType),
          incoming,
          'up',
        )
        break
      }

      case 'update_stack_items': {
        const stack = sessionBefore.stacks.find(item => item.instanceId === cmd.stackId)
        const type = entitySoundType(stack?.entityType)
        if (cmd.spawnedStacks?.length) {
          const splitStack = cmd.spawnedStacks[0]
          playEntityAction(
            ctx,
            entitySoundType(splitStack?.entityType ?? stack?.entityType),
            splitStack?.items.length ?? 1,
            'down',
          )
        }
        else if (cmd.spawnedChips?.length) {
          playEntityAction(
            ctx,
            entitySoundType(cmd.spawnedChips[0]?.entityType ?? stack?.entityType),
            cmd.spawnedChips.length,
            'down',
          )
        }
        else if (
          cmd.isFlipped === undefined
          && cmd.items.length > 1
          && !cmd.spawnedHandItems?.length
          && !cmd.removedChipIds?.length
          && !cmd.removedStackIds?.length
          && !cmd.removedHandItemIds?.length
        ) {
          playShuffleDeckSound(ctx, type)
        }
        else if (cmd.isFlipped !== undefined) {
          playEntitySingle(ctx, type)
        }
        break
      }

      case 'ungroup_stack': {
        const stack = sessionBefore.stacks.find(item => item.instanceId === cmd.stackId)
        const type = entitySoundType(stack?.entityType)
        if (cmd.spawnedChips?.length) {
          playEntityAction(
            ctx,
            entitySoundType(cmd.spawnedChips[0]?.entityType ?? stack?.entityType),
            cmd.spawnedChips.length,
            'down',
          )
        }
        else if (stack) {
          playEntityAction(ctx, type, Math.max(1, cmd.chips.length), 'down')
        }
        break
      }

      case 'unmerge_from_stack': {
        const target = sessionBefore.stacks.find(item => item.instanceId === cmd.targetStackId)
        const removedCount = cmd.restoredChips.length
          + cmd.restoredStacks.reduce((sum, stack) => sum + stack.items.length, 0)
        playEntityAction(
          ctx,
          entitySoundType(target?.entityType),
          Math.max(1, removedCount),
          'down',
        )
        break
      }

      case 'take_to_hand':
        clothRustle(ctx, ctx.currentTime + 0.008)
        break

      case 'dice_roll':
        diceRoll(ctx, cmd.record.rolls.length)
        break

      case 'ping_spot':
        pingSound(ctx)
        break

      default:
        break
    }
  })
}

export function playTabletopAttentionSound(): void {
  withAudio(attentionSound)
}

export function playTabletopTimerSound(short: boolean): void {
  withAudio(ctx => short
    ? timerShortSound(ctx)
    : timerLongSound(ctx))
}
