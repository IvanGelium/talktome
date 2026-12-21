<script setup vapor lang="ts">
import type { TabletopTimerKind } from '@/features/tabletop/types/session'
import { computed, ref, watch } from 'vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import { TtApp } from '@/features/tabletop/engine/app'
import {
  createTabletopTimer,
  TIMER_MAX_COUNT,
  TIMER_MAX_DURATION_MS,
  TIMER_MAX_INTERVALS,
} from '@/features/tabletop/model/timers'
import { t } from '@/i18n'

interface TimerRow {
  name: string
  seconds: number
}

const open = defineModel<boolean>({ required: true })
const kind = ref<TabletopTimerKind>('normal')
const rows = ref<TimerRow[]>([])

const kindOptions = computed<Array<{ value: TabletopTimerKind, label: string }>>(() => [
  {
    value: 'normal',
    label: t('tabletop.timer_kind_normal'),
  },
  {
    value: 'hidden',
    label: t('tabletop.timer_kind_hidden'),
  },
  {
    value: 'flip',
    label: t('tabletop.timer_kind_flip'),
  },
  {
    value: 'chess',
    label: t('tabletop.timer_kind_chess'),
  },
  {
    value: 'cyclic',
    label: t('tabletop.timer_kind_cyclic'),
  },
])

const timerCount = computed(() => TtApp.state.session?.timers?.length ?? 0)
const atLimit = computed(() => timerCount.value >= TIMER_MAX_COUNT)
const isCyclic = computed(() => kind.value === 'cyclic')

const maxSeconds = computed(() => Math.floor(TIMER_MAX_DURATION_MS / 1000))

const canSubmit = computed(() => {
  if (atLimit.value || rows.value.length === 0)
    return false
  return rows.value.every((row) => {
    const seconds = Number(row.seconds)
    return Number.isFinite(seconds) && seconds >= 1 && seconds <= maxSeconds.value
  })
})

function makeRow(name: string, seconds: number): TimerRow {
  return { name, seconds }
}

function defaultRowsFor(nextKind: TabletopTimerKind): TimerRow[] {
  if (nextKind === 'chess') {
    return [
      makeRow(t('tabletop.timer_side_n', { n: 1 }), 300),
      makeRow(t('tabletop.timer_side_n', { n: 2 }), 300),
    ]
  }
  if (nextKind === 'cyclic') {
    return [
      makeRow(t('tabletop.timer_interval_n', { n: 1 }), 60),
      makeRow(t('tabletop.timer_interval_n', { n: 2 }), 60),
    ]
  }
  const name = nextKind === 'hidden'
    ? t('tabletop.timer_kind_hidden')
    : nextKind === 'flip'
      ? t('tabletop.timer_kind_flip')
      : t('tabletop.timer_kind_normal')
  return [
    makeRow(name, 300),
  ]
}

function resetRows(nextKind: TabletopTimerKind) {
  rows.value = defaultRowsFor(nextKind)
}

function selectKind(nextKind: TabletopTimerKind) {
  if (kind.value === nextKind)
    return
  kind.value = nextKind
  resetRows(nextKind)
}

function addInterval() {
  if (!isCyclic.value || rows.value.length >= TIMER_MAX_INTERVALS)
    return
  rows.value.push(makeRow(t('tabletop.timer_interval_n', { n: rows.value.length + 1 }), 60))
}

function removeInterval(index: number) {
  if (rows.value.length > 1)
    rows.value.splice(index, 1)
}

function submit() {
  if (!canSubmit.value)
    return
  const timer = createTabletopTimer(
    crypto.randomUUID(),
    kind.value,
    rows.value.map(row => ({
      name: row.name,
      durationMs: Number(row.seconds) * 1000,
    })),
  )
  void TtApp.dispatch({ type: 'timer_create', timer })
  open.value = false
}

watch(open, (isOpen) => {
  if (isOpen) {
    resetRows(kind.value)
  }
})

resetRows('normal')
</script>

<template>
  <UiDialog
    v-model="open"
    theme="tabletop"
    :title="t('tabletop.new_timer')"
  >
    <div class="timer-form">
      <div class="timer-form__label">
        {{ t('tabletop.timer_kind') }}
      </div>
      <div class="timer-form__kinds" role="group" :aria-label="t('tabletop.timer_kind')">
        <button
          v-for="option in kindOptions"
          :key="option.value"
          type="button"
          class="timer-form__kind"
          :class="{ 'is-active': kind === option.value }"
          :aria-pressed="kind === option.value"
          @click="selectKind(option.value)"
        >
          {{ option.label }}
        </button>
      </div>

      <div class="timer-form__rows">
        <div
          v-for="(row, index) in rows"
          :key="index"
          class="timer-form__row"
        >
          <input
            v-model="row.name"
            type="text"
            class="timer-form__input"
            maxlength="60"
            :aria-label="t('tabletop.timer_name')"
            :placeholder="t('tabletop.timer_name')"
          >
          <label class="timer-form__duration">
            <input
              v-model.number="row.seconds"
              type="number"
              class="timer-form__input timer-form__seconds"
              min="1"
              :max="maxSeconds"
              step="1"
              :aria-label="t('tabletop.timer_seconds')"
            >
            <span>{{ t('tabletop.timer_seconds_short') }}</span>
          </label>
          <button
            v-if="isCyclic && rows.length > 1"
            type="button"
            class="timer-form__remove"
            :title="t('tabletop.timer_remove_interval')"
            :aria-label="t('tabletop.timer_remove_interval')"
            @click="removeInterval(index)"
          >
            ×
          </button>
        </div>
      </div>

      <button
        v-if="isCyclic && rows.length < TIMER_MAX_INTERVALS"
        type="button"
        class="timer-form__add-interval"
        @click="addInterval"
      >
        + {{ t('tabletop.timer_add_interval') }}
      </button>

      <div v-if="atLimit" class="timer-form__hint">
        {{ t('tabletop.timer_limit_reached', { count: TIMER_MAX_COUNT }) }}
      </div>
      <div v-if="!canSubmit && !atLimit" class="timer-form__hint">
        {{ t('tabletop.timer_seconds_hint') }}
      </div>

      <div class="timer-form__actions">
        <UiButton theme="tabletop" @click="open = false">
          {{ t('common.cancel') }}
        </UiButton>
        <UiButton theme="tabletop" variant="primary" :disabled="!canSubmit" @click="submit">
          {{ t('tabletop.timer_create') }}
        </UiButton>
      </div>
    </div>
  </UiDialog>
</template>

<style scoped>
.timer-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.timer-form__label {
  color: var(--tt-text-secondary);
  font-size: var(--text-xs);
  font-weight: 700;
}

.timer-form__kinds {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.timer-form__kind {
  padding: 5px 9px;
  color: var(--tt-text-secondary);
  font: inherit;
  font-size: 12px;
  background: transparent;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.timer-form__kind:hover {
  color: var(--tt-text);
  background: var(--tt-surface-hover);
}

.timer-form__kind.is-active {
  color: var(--tt-on-accent);
  background: var(--tt-accent);
  border-color: var(--tt-accent);
}

.timer-form__rows {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.timer-form__row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.timer-form__input {
  min-width: 0;
  height: 30px;
  padding: 4px 7px;
  color: var(--tt-text);
  font: inherit;
  font-size: 12px;
  background: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.timer-form__row > .timer-form__input {
  flex: 1 1 auto;
}

.timer-form__duration {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  flex: 0 0 auto;
  color: var(--tt-text-secondary);
  font-size: 11px;
}

.timer-form__seconds {
  width: 75px;
  text-align: right;
}

.timer-form__remove {
  width: 25px;
  height: 25px;
  padding: 0;
  color: var(--tt-text-secondary);
  font-size: 16px;
  line-height: 1;
  background: transparent;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.timer-form__remove:hover {
  color: var(--tt-text);
  background: var(--tt-surface-hover);
}

.timer-form__add-interval {
  align-self: flex-start;
  padding: 4px 8px;
  color: var(--tt-text-secondary);
  font: inherit;
  font-size: 11px;
  background: transparent;
  border: 1px dashed var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.timer-form__hint {
  color: var(--tt-text-secondary);
  font-size: 11px;
}

.timer-form__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}
</style>
