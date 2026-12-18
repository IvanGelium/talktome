import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type { TabletopSession } from '@/features/tabletop/types/session'
import { getAudioContext } from '@/services/audio'

type Surface = 'card' | 'chip'
type NoiseFilterType = 'bandpass' | 'highpass' | 'lowpass'

const noiseBuffers = new WeakMap<AudioContext, AudioBuffer>()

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
  gain.connect(ctx.destination)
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
  gain.connect(ctx.destination)
  osc.start(start)
  osc.stop(start + duration + 0.02)
}

function chipClick(ctx: AudioContext, start: number, pitch = 1, level = 0.05) {
  scheduleNoise(ctx, start, 0.026, 2600 * pitch, 3.2, level)
  scheduleTone(ctx, start, 1450 * pitch, 0.03, level * 0.8, {
    endFrequency: 720 * pitch,
    type: 'triangle',
  })
}

function cardRustle(ctx: AudioContext, start: number, pitch = 1, level = 0.045) {
  scheduleNoise(ctx, start, 0.075, 1900 * pitch, 0.8, level)
  scheduleNoise(ctx, start, 0.06, 3600 * pitch, 1.2, level * 0.5)
}

function fieldThud(ctx: AudioContext, start: number, level = 0.15) {
  scheduleTone(ctx, start, 96, 0.17, level, {
    endFrequency: 45,
    type: 'sine',
  })
  scheduleNoise(ctx, start, 0.13, 320, 0.6, level * 0.5, 'lowpass')
  scheduleNoise(ctx, start, 0.045, 1650, 1.6, level * 0.3)
}

function clothRustle(ctx: AudioContext, start: number) {
  scheduleNoise(ctx, start, 0.18, 720, 0.55, 0.038)
  scheduleNoise(ctx, start + 0.025, 0.11, 1550, 0.8, 0.026)
}

function collectStack(ctx: AudioContext, surface: Surface, count: number) {
  const sounds = Math.max(1, Math.min(count, 20))
  const interval = Math.min(0.04, 0.45 / sounds)
  for (let i = 0; i < sounds; i++) {
    const start = ctx.currentTime + 0.012 + i * interval
    const pitch = 1 + i * 0.045
    if (surface === 'card')
      cardRustle(ctx, start, pitch, 0.032)
    else
      chipClick(ctx, start, pitch, 0.04)
  }
}

function splitStack(ctx: AudioContext, surface: Surface, count: number) {
  const sounds = Math.max(1, Math.min(count, 20))
  const interval = Math.min(0.036, 0.42 / sounds)
  for (let i = 0; i < sounds; i++) {
    const start = ctx.currentTime + 0.012 + i * interval
    const pitch = Math.max(0.7, 1.35 - i * 0.04)
    if (surface === 'card')
      cardRustle(ctx, start, pitch, 0.032)
    else
      chipClick(ctx, start, pitch, 0.04)
  }
}

function shuffleStack(ctx: AudioContext, surface: Surface, count: number) {
  const now = ctx.currentTime + 0.01
  if (surface === 'card') {
    const rounds = Math.max(2, Math.min(count, 6))
    for (let i = 0; i < rounds; i++) {
      const start = now + i * 0.045
      scheduleNoise(ctx, start, 0.09, 1500 + i * 260, 0.7, 0.03)
      scheduleNoise(ctx, start + 0.018, 0.06, 3300 + i * 200, 1.1, 0.018)
    }
    return
  }
  const clicks = Math.max(2, Math.min(count, 12))
  for (let i = 0; i < clicks; i++) {
    const start = now + Math.random() * 0.28
    chipClick(ctx, start, 0.88 + Math.random() * 0.38, 0.034)
  }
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

function surfaceOf(entityType: string | undefined): Surface {
  return entityType === 'card'
    ? 'card'
    : 'chip'
}

function withAudio(callback: (ctx: AudioContext) => void) {
  try {
    const ctx = getAudioContext()
    if (ctx.state === 'suspended')
      void ctx.resume()
    callback(ctx)
  }
  catch {
    // Аудиоконтекст может быть ещё заблокирован до жеста пользователя.
  }
}

function moveSoundForCommand(ctx: AudioContext, cmd: TabletopCommand, session: TabletopSession) {
  if (cmd.type !== 'move_entities' && cmd.type !== 'rotate_entities')
    return
  let hasField = false
  let hasCard = false
  for (const update of cmd.updates) {
    if (update.kind === 'field') {
      hasField = true
      continue
    }
    const entity = update.kind === 'chip'
      ? session.chips.find(item => item.instanceId === update.id)
      : session.stacks.find(item => item.instanceId === update.id)
    if (entity?.entityType === 'card')
      hasCard = true
  }
  const start = ctx.currentTime + 0.008
  if (hasField)
    fieldThud(ctx, start)
  else if (hasCard)
    cardRustle(ctx, start)
  else
    chipClick(ctx, start)
}

export function playTabletopCommandSound(cmd: TabletopCommand, sessionBefore: TabletopSession): void {
  withAudio((ctx) => {
    switch (cmd.type) {
      case 'move_entities':
      case 'rotate_entities':
        moveSoundForCommand(ctx, cmd, sessionBefore)
        break

      case 'group_into_stack': {
        const surface = surfaceOf(cmd.stack.entityType)
        collectStack(ctx, surface, cmd.stack.items.length)
        break
      }

      case 'merge_into_stack': {
        const target = sessionBefore.stacks.find(item => item.instanceId === cmd.targetStackId)
        const incoming = Math.max(1, cmd.newItems.length - (target?.items.length ?? 0))
        collectStack(ctx, surfaceOf(target?.entityType), incoming)
        break
      }

      case 'update_stack_items': {
        const stack = sessionBefore.stacks.find(item => item.instanceId === cmd.stackId)
        const surface = surfaceOf(stack?.entityType)
        if (cmd.spawnedStacks?.length) {
          splitStack(ctx, surface, cmd.spawnedStacks[0]?.items.length ?? 1)
        }
        else if (cmd.spawnedChips?.length) {
          moveSoundForCommand(ctx, {
            type: 'move_entities',
            updates: cmd.spawnedChips.map(chip => ({
              id: chip.instanceId,
              kind: 'chip',
              x: chip.worldPos.x,
              y: chip.worldPos.y,
            })),
          }, {
            ...sessionBefore,
            chips: cmd.spawnedChips,
          })
        }
        else if (cmd.isFlipped === undefined) {
          shuffleStack(ctx, surface, Math.max(1, cmd.items.length))
        }
        break
      }

      case 'ungroup_stack': {
        const stack = sessionBefore.stacks.find(item => item.instanceId === cmd.stackId)
        if (cmd.spawnedChips?.length) {
          moveSoundForCommand(ctx, {
            type: 'move_entities',
            updates: cmd.spawnedChips.map(chip => ({
              id: chip.instanceId,
              kind: 'chip',
              x: chip.worldPos.x,
              y: chip.worldPos.y,
            })),
          }, {
            ...sessionBefore,
            chips: cmd.spawnedChips,
          })
        }
        else if (stack) {
          splitStack(ctx, surfaceOf(stack.entityType), Math.max(1, cmd.chips.length))
        }
        break
      }

      case 'take_to_hand':
        clothRustle(ctx, ctx.currentTime + 0.008)
        break

      case 'dice_roll':
        diceRoll(ctx, cmd.record.rolls.length)
        break

      default:
        break
    }
  })
}

export function playTabletopAttentionSound(): void {
  withAudio(attentionSound)
}
