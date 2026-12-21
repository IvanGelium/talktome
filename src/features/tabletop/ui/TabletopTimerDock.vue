<script setup vapor lang="ts">
import type { TabletopTimer } from '@/features/tabletop/types/session'
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { playTabletopTimerSound } from '@/features/tabletop/audio/tabletopSounds'
import { TtApp } from '@/features/tabletop/engine/app'
import {
  formatTabletopTimerTime,
  tabletopTimerDisplaySignature,
  tickTabletopTimers,
  TIMER_ALARM_MS,
  TIMER_MAX_COUNT,
  TIMER_TICK_MS,
} from '@/features/tabletop/model/timers'
import TabletopTimerCreateDialog from '@/features/tabletop/ui/TabletopTimerCreateDialog.vue'
import { t } from '@/i18n'

const timers = computed(() => TtApp.state.session?.timers ?? [])
const isMaster = computed(() => {
  const session = TtApp.state.session
  return Boolean(session && session.hostPeerId === TtApp.state.localPeerId)
})
const createOpen = ref(false)
const nowMs = ref(Date.now())
const alarmUntil = reactive<Record<string, number>>({})
const seenAlarm = new Map<string, number>()

const canAdd = computed(() => timers.value.length < TIMER_MAX_COUNT)

function isAlarm(timer: TabletopTimer): boolean {
  return (alarmUntil[timer.id] ?? 0) > nowMs.value
}

function isTimeHidden(timer: TabletopTimer): boolean {
  return timer.kind === 'hidden' && !isMaster.value
}

function timerName(timer: TabletopTimer, index = timer.activeIntervalIndex): string {
  return timer.intervals[index]?.name ?? ''
}

function timerTime(timer: TabletopTimer, index = timer.activeIntervalIndex): string {
  if (isTimeHidden(timer)) {
    return timer.finished
      ? t('tabletop.timer_finished')
      : t('tabletop.timer_hidden_time')
  }
  return formatTabletopTimerTime(timer.intervals[index]?.remainingMs ?? 0)
}

function scanAlarms() {
  const ids = new Set(timers.value.map(timer => timer.id))
  for (const id of Object.keys(alarmUntil)) {
    if (!ids.has(id))
      delete alarmUntil[id]
  }
  for (const id of [
    ...seenAlarm.keys(),
  ]) {
    if (!ids.has(id))
      seenAlarm.delete(id)
  }
  for (const timer of timers.value) {
    const seen = seenAlarm.get(timer.id)
    if (seen === undefined) {
      seenAlarm.set(timer.id, timer.alarmSerial)
      continue
    }
    if (seen === timer.alarmSerial)
      continue
    seenAlarm.set(timer.id, timer.alarmSerial)
    alarmUntil[timer.id] = Date.now() + TIMER_ALARM_MS
    playTabletopTimerSound(timer.kind === 'cyclic')
  }
}

watch(
  () => timers.value.map(timer => `${timer.id}:${timer.alarmSerial}`).join('|'),
  () => scanAlarms(),
  { immediate: true },
)

function dispatchTimerAction(timer: TabletopTimer, action: 'toggle' | 'reset' | 'flip' | 'switch') {
  void TtApp.dispatch({
    type: 'timer_action',
    id: timer.id,
    action,
  })
}

function toggleTimer(timer: TabletopTimer) {
  if (timer.finished)
    return
  dispatchTimerAction(timer, 'toggle')
}

function flipTimer(timer: TabletopTimer) {
  if (timer.finished || timer.kind !== 'flip')
    return
  dispatchTimerAction(timer, 'flip')
}

function switchSide(timer: TabletopTimer) {
  if (timer.finished || timer.kind !== 'chess')
    return
  dispatchTimerAction(timer, 'switch')
}

function resetTimer(timer: TabletopTimer) {
  dispatchTimerAction(timer, 'reset')
}

function deleteTimer(timer: TabletopTimer) {
  void TtApp.dispatch({ type: 'timer_delete', id: timer.id })
}

function primaryAction(timer: TabletopTimer) {
  if (timer.kind === 'chess')
    switchSide(timer)
  else if (timer.kind === 'flip')
    flipTimer(timer)
  else
    toggleTimer(timer)
}

function primaryTitle(timer: TabletopTimer): string {
  if (timer.kind === 'chess')
    return t('tabletop.timer_switch_side')
  if (timer.kind === 'flip')
    return t('tabletop.timer_flip')
  return timer.running
    ? t('tabletop.timer_pause')
    : t('tabletop.timer_start')
}

let clockHandle = 0
let lastHostTick = 0
let tickBusy = false

async function tickHost(now: number) {
  if (tickBusy || !isMaster.value)
    return
  if (!timers.value.some(timer => timer.running && !timer.finished)) {
    lastHostTick = 0
    return
  }
  if (now - lastHostTick < TIMER_TICK_MS)
    return
  lastHostTick = now
  const current = timers.value
  const next = tickTabletopTimers(current, now)
  if (!next || tabletopTimerDisplaySignature(next) === tabletopTimerDisplaySignature(current))
    return
  tickBusy = true
  try {
    await TtApp.dispatch({ type: 'timer_tick', at: now }, { skipUndo: true })
  }
  finally {
    tickBusy = false
  }
}

function runClock() {
  const now = Date.now()
  nowMs.value = now
  void tickHost(now)
}

onMounted(() => {
  clockHandle = window.setInterval(runClock, 100)
  runClock()
})

onUnmounted(() => {
  window.clearInterval(clockHandle)
})

watch(
  () => TtApp.state.activeTool,
  (tool) => {
    if (tool === 'paint')
      createOpen.value = false
  },
)
</script>

<template>
  <div class="timer-dock" @pointerdown.stop>
    <div class="timer-dock__bar">
      <span class="timer-dock__title">{{ t('tabletop.timers') }}</span>
      <button
        type="button"
        class="timer-dock__add"
        :disabled="!canAdd"
        :title="canAdd ? t('tabletop.timer_add') : t('tabletop.timer_limit_reached', { count: TIMER_MAX_COUNT })"
        @click="createOpen = true"
      >
        + {{ t('tabletop.timer_add') }}
      </button>
    </div>

    <div v-if="timers.length > 0" class="timer-dock__list">
      <div
        v-for="timer in timers"
        :key="timer.id"
        class="timer-card"
        :class="{
          'is-running': timer.running,
          'is-finished': timer.finished,
          'is-alarm': isAlarm(timer),
          'is-chess': timer.kind === 'chess',
        }"
      >
        <button
          type="button"
          class="timer-card__display"
          :disabled="timer.finished"
          :title="timer.finished ? t('tabletop.timer_finished') : primaryTitle(timer)"
          @click="primaryAction(timer)"
        >
          <template v-if="timer.kind === 'chess'">
            <span
              v-for="(interval, index) in timer.intervals"
              :key="index"
              class="timer-side"
              :class="{ 'is-active': index === timer.activeIntervalIndex }"
            >
              <span class="timer-side__name">{{ interval.name }}</span>
              <span class="timer-side__time">{{ timerTime(timer, index) }}</span>
            </span>
          </template>
          <template v-else>
            <span class="timer-card__name">{{ timerName(timer) }}</span>
            <span class="timer-card__time" :class="{ 'is-masked': isTimeHidden(timer) }">
              {{ timerTime(timer) }}
            </span>
            <span v-if="timer.kind === 'cyclic'" class="timer-card__counter">
              {{ timer.activeIntervalIndex + 1 }}/{{ timer.intervals.length }}
            </span>
          </template>
        </button>

        <div class="timer-card__actions">
          <button
            type="button"
            class="timer-action"
            :disabled="timer.finished"
            :title="timer.running ? t('tabletop.timer_pause') : t('tabletop.timer_start')"
            :aria-label="timer.running ? t('tabletop.timer_pause') : t('tabletop.timer_start')"
            @click="toggleTimer(timer)"
          >
            {{ timer.running ? '⏸' : '▶' }}
          </button>
          <button
            v-if="timer.kind === 'flip'"
            type="button"
            class="timer-action timer-action--text"
            :disabled="timer.finished"
            :title="t('tabletop.timer_flip')"
            @click="flipTimer(timer)"
          >
            Flip
          </button>
          <button
            v-if="timer.kind === 'chess'"
            type="button"
            class="timer-action"
            :disabled="timer.finished"
            :title="t('tabletop.timer_switch_side')"
            :aria-label="t('tabletop.timer_switch_side')"
            @click="switchSide(timer)"
          >
            ⇄
          </button>
          <button
            type="button"
            class="timer-action"
            :title="t('tabletop.timer_reset')"
            :aria-label="t('tabletop.timer_reset')"
            @click="resetTimer(timer)"
          >
            ↺
          </button>
          <button
            type="button"
            class="timer-action"
            :title="t('tabletop.timer_delete')"
            :aria-label="t('tabletop.timer_delete')"
            @click="deleteTimer(timer)"
          >
            ×
          </button>
        </div>
      </div>
    </div>

    <TabletopTimerCreateDialog v-model="createOpen" />
  </div>
</template>

<style scoped>
.timer-dock {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
  width: max-content;
  max-width: min(34vw, 380px);
  pointer-events: none;
}

.timer-dock > * {
  pointer-events: auto;
}

.timer-dock__bar {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 2px 4px 2px 8px;
  color: var(--tt-text-secondary);
  font-size: var(--text-xs);
  font-weight: 600;
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-sm);
  opacity: 0.58;
  transition:
    opacity 150ms ease,
    border-color 150ms ease;
}

.timer-dock__bar:hover,
.timer-dock__bar:focus-within {
  border-color: var(--tt-accent);
  opacity: 0.95;
}

.timer-dock__title {
  white-space: nowrap;
}

.timer-dock__add {
  padding: 3px 7px;
  color: var(--tt-text-secondary);
  font: inherit;
  font-size: 11px;
  white-space: nowrap;
  background: transparent;
  border: 0;
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.timer-dock__add:hover:not(:disabled) {
  color: var(--tt-text);
  background: var(--tt-surface-hover);
}

.timer-dock__add:disabled {
  opacity: 0.4;
  cursor: default;
}

.timer-dock__list {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 5px;
  max-width: 100%;
  max-height: 42vh;
  overflow-y: auto;
}

.timer-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-sm);
  opacity: 0.58;
  transition:
    opacity 150ms ease,
    border-color 150ms ease;
}

.timer-card:hover,
.timer-card:focus-within,
.timer-card.is-alarm {
  border-color: var(--tt-accent);
  opacity: 0.95;
}

.timer-card.is-running {
  border-color: color-mix(in srgb, var(--tt-accent) 62%, var(--tt-border));
}

.timer-card.is-finished {
  opacity: 0.56;
}

.timer-card__display {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: center;
  gap: 2px 8px;
  min-width: 132px;
  padding: 5px 9px 3px;
  color: var(--tt-text);
  font: inherit;
  background: transparent;
  border: 0;
  cursor: pointer;
}

.timer-card__display:hover:not(:disabled) {
  background: var(--tt-surface-hover);
}

.timer-card__display:disabled {
  cursor: default;
}

.timer-card__name {
  max-width: 150px;
  overflow: hidden;
  font-size: 12px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.timer-card__time {
  color: var(--tt-text);
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.timer-card__time.is-masked {
  letter-spacing: 0.08em;
}

.timer-card__counter {
  color: var(--tt-text-secondary);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}

.timer-side {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  padding: 2px 4px;
  color: var(--tt-text-secondary);
  font-size: 11px;
}

.timer-side.is-active {
  color: var(--tt-text);
  background: color-mix(in srgb, var(--tt-accent) 18%, transparent);
  border-radius: 3px;
}

.timer-side__name {
  max-width: 70px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.timer-side__time {
  font-family: var(--font-mono);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.timer-card__actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 0 4px 4px;
}

.timer-action {
  min-width: 23px;
  height: 22px;
  padding: 0 5px;
  color: var(--tt-text-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 1;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 3px;
  cursor: pointer;
}

.timer-action:hover:not(:disabled) {
  color: var(--tt-text);
  background: var(--tt-surface-hover);
  border-color: var(--tt-border);
}

.timer-action:disabled {
  opacity: 0.35;
  cursor: default;
}

.timer-action--text {
  font-size: 10px;
  font-weight: 700;
}

.timer-card.is-alarm .timer-card__display {
  animation: timer-card-blink 320ms steps(2, jump-none) infinite;
}

@keyframes timer-card-blink {
  0%,
  100% {
    color: var(--tt-text);
    background: color-mix(in srgb, var(--tt-accent) 18%, transparent);
  }

  50% {
    color: var(--tt-on-accent);
    background: var(--tt-accent);
  }
}
</style>
