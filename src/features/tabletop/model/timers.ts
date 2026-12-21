import type {
  TabletopTimer,
  TabletopTimerInterval,
  TabletopTimerKind,
} from '@/features/tabletop/types/session'

export const TIMER_MAX_COUNT = 8
export const TIMER_MAX_INTERVALS = 12
export const TIMER_MIN_DURATION_MS = 1000
export const TIMER_MAX_DURATION_MS = 24 * 60 * 60 * 1000
export const TIMER_TICK_MS = 250
export const TIMER_ALARM_MS = 2000

export type TabletopTimerAction = 'toggle' | 'reset' | 'flip' | 'switch'

export interface TabletopTimerIntervalInput {
  name: string
  durationMs: number
}

export const TABLETOP_TIMER_KINDS: readonly TabletopTimerKind[] = [
  'normal',
  'hidden',
  'flip',
  'chess',
  'cyclic',
]

function clampDuration(value: number): number {
  if (!Number.isFinite(value))
    return TIMER_MIN_DURATION_MS
  return Math.min(TIMER_MAX_DURATION_MS, Math.max(TIMER_MIN_DURATION_MS, Math.round(value)))
}

function cleanName(value: string, fallback: string): string {
  return value.trim().slice(0, 60) || fallback
}

function interval(name: string, durationMs: number): TabletopTimerInterval {
  const duration = clampDuration(durationMs)
  return {
    name,
    durationMs: duration,
    remainingMs: duration,
  }
}

/**
 * Собирает новый таймер. Для chess нужно два интервала (две стороны),
 * для cyclic — один или несколько; у normal/hidden/flip используется первый.
 */
export function createTabletopTimer(
  id: string,
  kind: TabletopTimerKind,
  inputs: TabletopTimerIntervalInput[],
): TabletopTimer {
  const count = kind === 'chess'
    ? 2
    : kind === 'cyclic'
      ? Math.max(1, Math.min(TIMER_MAX_INTERVALS, inputs.length))
      : 1
  const intervals: TabletopTimerInterval[] = []
  for (let i = 0; i < count; i++) {
    const input = inputs[i] ?? inputs[0] ?? { name: 'Timer', durationMs: TIMER_MIN_DURATION_MS }
    intervals.push(interval(cleanName(input.name, String(i + 1)), input.durationMs))
  }
  return {
    id,
    kind,
    intervals,
    activeIntervalIndex: 0,
    running: false,
    startedAt: null,
    finished: false,
    alarmSerial: 0,
  }
}

export function cloneTabletopTimer(timer: TabletopTimer): TabletopTimer {
  return {
    ...timer,
    intervals: timer.intervals.map(item => ({ ...item })),
  }
}

export function getActiveTimerInterval(timer: TabletopTimer): TabletopTimerInterval {
  return timer.intervals[timer.activeIntervalIndex] ?? timer.intervals[0]!
}

export function formatTabletopTimerTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil((Number.isFinite(ms)
    ? ms
    : 0) / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (value: number) => String(value).padStart(2, '0')
  if (hours > 0)
    return `${hours}:${pad(minutes)}:${pad(seconds)}`
  return `${minutes}:${pad(seconds)}`
}

/**
 * Материализует прошедшее с startedAt время в remainingMs активного интервала.
 * Не выполняет переход между интервалами — это делает tick.
 */
export function materializeTabletopTimer(timer: TabletopTimer, now: number): TabletopTimer {
  if (!timer.running || timer.startedAt === null)
    return timer
  const elapsed = Math.max(0, now - timer.startedAt)
  if (elapsed <= 0)
    return timer
  const activeIndex = timer.activeIntervalIndex
  const active = timer.intervals[activeIndex]
  if (!active)
    return timer
  const intervals = timer.intervals.slice()
  intervals[activeIndex] = {
    ...active,
    remainingMs: Math.max(0, active.remainingMs - elapsed),
  }
  return {
    ...timer,
    intervals,
    startedAt: now,
  }
}

export function applyTabletopTimerAction(
  timer: TabletopTimer,
  action: TabletopTimerAction,
  now: number,
): TabletopTimer {
  switch (action) {
    case 'toggle': {
      if (timer.finished)
        return timer
      if (timer.running) {
        const materialized = materializeTabletopTimer(timer, now)
        return {
          ...materialized,
          running: false,
          startedAt: null,
        }
      }
      return {
        ...timer,
        running: true,
        startedAt: now,
      }
    }
    case 'reset': {
      return {
        ...timer,
        intervals: timer.intervals.map(item => ({
          ...item,
          remainingMs: item.durationMs,
        })),
        activeIntervalIndex: 0,
        running: false,
        startedAt: null,
        finished: false,
      }
    }
    case 'flip': {
      if (timer.kind !== 'flip' || timer.finished)
        return timer
      const base = timer.running
        ? materializeTabletopTimer(timer, now)
        : timer
      const active = base.intervals[base.activeIntervalIndex]
      if (!active)
        return timer
      const intervals = base.intervals.slice()
      intervals[base.activeIntervalIndex] = {
        ...active,
        remainingMs: Math.max(0, active.durationMs - active.remainingMs),
      }
      return {
        ...base,
        intervals,
        startedAt: base.running ? now : base.startedAt,
      }
    }
    case 'switch': {
      if (timer.kind !== 'chess' || timer.finished || timer.intervals.length < 2)
        return timer
      const base = timer.running
        ? materializeTabletopTimer(timer, now)
        : timer
      return {
        ...base,
        activeIntervalIndex: base.activeIntervalIndex === 0
          ? 1
          : 0,
        startedAt: base.running ? now : base.startedAt,
      }
    }
  }
}

function finishTimer(timer: TabletopTimer, activeIndex: number): TabletopTimer {
  const intervals = timer.intervals.slice()
  const active = intervals[activeIndex]
  if (active)
    intervals[activeIndex] = { ...active, remainingMs: 0 }
  return {
    ...timer,
    intervals,
    running: false,
    startedAt: null,
    finished: true,
    alarmSerial: timer.alarmSerial + 1,
  }
}

/**
 * Тик хоста. Возвращает новый массив, только если состояние изменилось:
 * у running-таймеров обновляется remainingMs; при нуле новый цикл переходит
 * к следующему интервалу (с alarmSerial++), а конечный таймер завершается.
 */
export function tickTabletopTimers(timers: TabletopTimer[], now: number): TabletopTimer[] | null {
  let changed = false
  const next = timers.map((timer) => {
    if (!timer.running || timer.finished || timer.startedAt === null)
      return timer
    const elapsed = now - timer.startedAt
    if (elapsed <= 0)
      return timer
    const activeIndex = timer.activeIntervalIndex
    const active = timer.intervals[activeIndex]
    if (!active)
      return timer

    const remaining = active.remainingMs - elapsed
    if (remaining > 0) {
      changed = true
      const intervals = timer.intervals.slice()
      intervals[activeIndex] = { ...active, remainingMs: remaining }
      return {
        ...timer,
        intervals,
        startedAt: now,
      }
    }

    changed = true
    if (timer.kind !== 'cyclic')
      return finishTimer(timer, activeIndex)

    const intervals = timer.intervals.map(item => ({ ...item }))
    let index = activeIndex
    let overdue = -remaining
    let serial = timer.alarmSerial
    let guard = 0
    while (guard < TIMER_MAX_INTERVALS * 20) {
      intervals[index]!.remainingMs = intervals[index]!.durationMs
      index = (index + 1) % intervals.length
      serial += 1
      const duration = intervals[index]!.durationMs
      if (overdue < duration) {
        intervals[index]!.remainingMs = duration - overdue
        break
      }
      overdue -= duration
      guard += 1
    }
    if (guard >= TIMER_MAX_INTERVALS * 20) {
      // Экстремальный пропуск (уснувший хост): не даём циклу зависнуть.
      const first = intervals[0]!
      intervals[0] = { ...first, remainingMs: first.durationMs }
      index = 0
    }
    return {
      ...timer,
      intervals,
      activeIntervalIndex: index,
      startedAt: now,
      alarmSerial: serial,
    }
  })
  return changed ? next : null
}

/** Дешёвый отпечаток того, что реально видно на кнопках (секунды, active index, alarm). */
export function tabletopTimerDisplaySignature(timers: TabletopTimer[]): string {
  return timers.map(timer => [
    timer.id,
    timer.running ? 1 : 0,
    timer.finished ? 1 : 0,
    timer.activeIntervalIndex,
    timer.alarmSerial,
    timer.intervals.map(item => Math.ceil(item.remainingMs / 1000)).join(','),
  ].join(':')).join('|')
}

export function isValidTabletopTimer(value: unknown): value is TabletopTimer {
  if (!value || typeof value !== 'object')
    return false
  const timer = value as Partial<TabletopTimer>
  if (typeof timer.id !== 'string' || !timer.id || timer.id.length > 100)
    return false
  if (!TABLETOP_TIMER_KINDS.includes(timer.kind as TabletopTimerKind))
    return false
  if (!Array.isArray(timer.intervals))
    return false
  if (timer.kind === 'chess' && timer.intervals.length !== 2)
    return false
  if (timer.kind === 'cyclic') {
    if (timer.intervals.length < 1 || timer.intervals.length > TIMER_MAX_INTERVALS)
      return false
  }
  else if (timer.kind !== 'chess' && timer.intervals.length !== 1) {
    return false
  }
  for (const item of timer.intervals) {
    if (!item || typeof item.name !== 'string' || item.name.length > 60)
      return false
    if (!Number.isFinite(item.durationMs) || item.durationMs < TIMER_MIN_DURATION_MS || item.durationMs > TIMER_MAX_DURATION_MS)
      return false
    if (!Number.isFinite(item.remainingMs) || item.remainingMs < 0 || item.remainingMs > item.durationMs)
      return false
  }
  if (!Number.isInteger(timer.activeIntervalIndex)
    || timer.activeIntervalIndex! < 0
    || timer.activeIntervalIndex! >= timer.intervals.length) {
    return false
  }
  if (typeof timer.running !== 'boolean' || typeof timer.finished !== 'boolean')
    return false
  if (timer.running && (typeof timer.startedAt !== 'number' || !Number.isFinite(timer.startedAt)))
    return false
  if (!timer.running && timer.startedAt !== null)
    return false
  if (!Number.isInteger(timer.alarmSerial) || (timer.alarmSerial ?? -1) < 0)
    return false
  if (timer.kind === 'cyclic' && timer.finished)
    return false
  return true
}

export function normalizeTabletopTimers(value: unknown): TabletopTimer[] {
  if (!Array.isArray(value))
    return []
  const result: TabletopTimer[] = []
  const ids = new Set<string>()
  for (const item of value) {
    if (result.length >= TIMER_MAX_COUNT)
      break
    if (!isValidTabletopTimer(item) || ids.has(item.id))
      continue
    ids.add(item.id)
    result.push(cloneTabletopTimer(item))
  }
  return result
}
