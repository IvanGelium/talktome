import type { TabletopTimer } from '@/features/tabletop/types/session'
import { describe, expect, it } from 'vitest'
import { validateTabletopCommand } from '@/features/tabletop/engine/authority'
import { applyCommandToSession } from '@/features/tabletop/engine/commands'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'
import {
  applyTabletopTimerAction,
  createTabletopTimer,
  formatTabletopTimerTime,
  isValidTabletopTimer,
  normalizeTabletopTimers,
  tickTabletopTimers,
} from '@/features/tabletop/model/timers'

function tickOne(timers: TabletopTimer[], now: number): TabletopTimer {
  const next = tickTabletopTimers(timers, now)
  if (!next?.[0])
    throw new Error('expected a timer tick')
  return next[0]
}

describe('tabletop timer model', () => {
  it('runs a normal timer, pauses on the current remaining and does not tick while paused', () => {
    const timer = createTabletopTimer('normal', 'normal', [
      { name: 'Раунд', durationMs: 10_000 },
    ])
    expect(timer.running).toBe(false)
    expect(timer.intervals[0]!.remainingMs).toBe(10_000)

    const started = applyTabletopTimerAction(timer, 'toggle', 1_000)
    expect(started.running).toBe(true)
    expect(started.startedAt).toBe(1_000)

    const ticked = tickOne([started], 3_000)
    expect(ticked.intervals[0]!.remainingMs).toBe(8_000)
    expect(ticked.startedAt).toBe(3_000)

    const paused = applyTabletopTimerAction(ticked, 'toggle', 4_000)
    expect(paused.running).toBe(false)
    expect(paused.startedAt).toBeNull()
    expect(paused.intervals[0]!.remainingMs).toBe(7_000)
    expect(tickTabletopTimers([paused], 20_000)).toBeNull()
  })

  it('flips remaining time to total minus remaining and continues counting down', () => {
    const timer = createTabletopTimer('flip', 'flip', [
      { name: 'Флип', durationMs: 60_000 },
    ])
    const started = applyTabletopTimerAction(timer, 'toggle', 0)
    const ticked = tickOne([started], 10_000)
    expect(ticked.intervals[0]!.remainingMs).toBe(50_000)

    const flipped = applyTabletopTimerAction(ticked, 'flip', 10_000)
    expect(flipped.intervals[0]!.remainingMs).toBe(10_000)
    expect(flipped.running).toBe(true)

    const after = tickOne([flipped], 12_000)
    expect(after.intervals[0]!.remainingMs).toBe(8_000)
  })

  it('switches chess sides without losing the parked side time', () => {
    const timer = createTabletopTimer('chess', 'chess', [
      { name: 'Белые', durationMs: 10_000 },
      { name: 'Чёрные', durationMs: 10_000 },
    ])
    const started = applyTabletopTimerAction(timer, 'toggle', 0)
    const ticked = tickOne([started], 2_000)
    expect(ticked.intervals[0]!.remainingMs).toBe(8_000)

    const switched = applyTabletopTimerAction(ticked, 'switch', 2_000)
    expect(switched.activeIntervalIndex).toBe(1)
    expect(switched.intervals[0]!.remainingMs).toBe(8_000)

    const after = tickOne([switched], 5_000)
    expect(after.intervals[1]!.remainingMs).toBe(7_000)
    expect(after.intervals[0]!.remainingMs).toBe(8_000)

    const back = applyTabletopTimerAction(after, 'switch', 5_000)
    expect(back.activeIntervalIndex).toBe(0)
    expect(back.intervals[0]!.remainingMs).toBe(8_000)
    const afterBack = tickOne([back], 6_000)
    expect(afterBack.intervals[0]!.remainingMs).toBe(7_000)
  })

  it('finishes a finite timer with an alarm and does not tick it again', () => {
    const timer = createTabletopTimer('normal', 'normal', [
      { name: 'Финиш', durationMs: 1_000 },
    ])
    const started = applyTabletopTimerAction(timer, 'toggle', 0)
    const finished = tickOne([started], 1_000)

    expect(finished.finished).toBe(true)
    expect(finished.running).toBe(false)
    expect(finished.startedAt).toBeNull()
    expect(finished.intervals[0]!.remainingMs).toBe(0)
    expect(finished.alarmSerial).toBe(1)
    expect(tickTabletopTimers([finished], 2_000)).toBeNull()
    expect(applyTabletopTimerAction(finished, 'toggle', 2_000)).toBe(finished)
  })

  it('advances a cyclic timer to the next named interval and increments the alarm serial', () => {
    const timer = createTabletopTimer('cyclic', 'cyclic', [
      { name: 'Движение', durationMs: 2_000 },
      { name: 'Бой', durationMs: 3_000 },
    ])
    const started = applyTabletopTimerAction(timer, 'toggle', 0)
    const halfway = tickOne([started], 1_000)
    expect(halfway.intervals[0]!.remainingMs).toBe(1_000)
    expect(halfway.alarmSerial).toBe(0)

    const next = tickOne([halfway], 2_000)
    expect(next.activeIntervalIndex).toBe(1)
    expect(next.intervals[1]!.remainingMs).toBe(3_000)
    expect(next.alarmSerial).toBe(1)
    expect(next.running).toBe(true)

    const looped = tickOne([next], 5_000)
    expect(looped.activeIntervalIndex).toBe(0)
    expect(looped.intervals[0]!.remainingMs).toBe(2_000)
    expect(looped.alarmSerial).toBe(2)
  })

  it('resets a timer and formats clock values for the button label', () => {
    const timer = createTabletopTimer('normal', 'normal', [
      { name: 'Сброс', durationMs: 5_000 },
    ])
    const used = tickOne([
      applyTabletopTimerAction(timer, 'toggle', 0),
    ], 2_000)
    const reset = applyTabletopTimerAction(used, 'reset', 3_000)
    expect(reset.running).toBe(false)
    expect(reset.startedAt).toBeNull()
    expect(reset.intervals[0]!.remainingMs).toBe(5_000)
    expect(formatTabletopTimerTime(0)).toBe('0:00')
    expect(formatTabletopTimerTime(9_001)).toBe('0:10')
    expect(formatTabletopTimerTime(61_000)).toBe('1:01')
    expect(formatTabletopTimerTime(3_661_000)).toBe('1:01:01')
  })

  it('normalizes old/missing timer lists and rejects malformed entries', () => {
    expect(normalizeTabletopTimers(undefined)).toEqual([])
    const valid = createTabletopTimer('valid', 'hidden', [
      { name: 'Секрет', durationMs: 5_000 },
    ])
    expect(isValidTabletopTimer(valid)).toBe(true)
    expect(normalizeTabletopTimers([
      valid,
      { ...valid, id: 'bad', kind: 'unknown' },
    ])).toHaveLength(1)
    expect(normalizeTabletopTimers([valid, valid])).toHaveLength(1)
  })
})

describe('timer commands', () => {
  it('lets a player create and control a timer but ticks only from the host', () => {
    const session = createDefaultSession('host')
    const guestSlot = session.playerSlots.find(slot => slot.peerId !== 'host')
    expect(guestSlot).toBeTruthy()
    guestSlot!.peerId = 'guest'
    session.timers = []
    const timer = createTabletopTimer('timer-1', 'normal', [
      { name: 'Раунд', durationMs: 5_000 },
    ])

    expect(validateTabletopCommand(session, 'guest', { type: 'timer_create', timer })).toBeNull()
    applyCommandToSession(session, { type: 'timer_create', timer })
    expect(session.timers).toHaveLength(1)

    expect(validateTabletopCommand(session, 'guest', {
      type: 'timer_action',
      id: timer.id,
      action: 'toggle',
      at: 1_000,
    })).toBeNull()
    expect(validateTabletopCommand(session, 'guest', { type: 'timer_tick', at: 1_000 })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', { type: 'timer_tick', at: 1_000 })).toBeNull()

    applyCommandToSession(session, {
      type: 'timer_action',
      id: timer.id,
      action: 'toggle',
      at: 1_000,
    })
    expect(session.timers![0]!.running).toBe(true)
    expect(session.timers![0]!.startedAt).toBe(1_000)
    applyCommandToSession(session, { type: 'timer_delete', id: timer.id })
    expect(session.timers).toHaveLength(0)
  })
})
