<script setup vapor lang="ts">
import type { DiceDieType, DiceGroup, DiceRollPreset } from '@/features/tabletop/types/dice'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiToggle from '@/components/ui/UiToggle.vue'
import { TtApp } from '@/features/tabletop/engine/app'
import { STANDARD_DICE_TYPES } from '@/features/tabletop/types/dice'
import { t } from '@/i18n'

const isOpen = ref(false)
const diceWidget = ref<HTMLElement | null>(null)
const pool = ref<DiceGroup[]>([])
const modifier = ref(0)
const presetNameInput = ref('')
const showSavePreset = ref(false)
const hiddenRolls = ref(false)

const isGameMaster = computed(() => {
  const session = TtApp.state.session
  return Boolean(session && session.hostPeerId === TtApp.state.localPeerId)
})
const hiddenModeActive = computed(() => isGameMaster.value && hiddenRolls.value)
const presets = computed(() => TtApp.state.session?.dicePresets ?? [])
const history = computed(() => {
  const session = TtApp.state.session
  if (!session)
    return []
  return hiddenModeActive.value
    ? (session.gmDiceHistory ?? [])
    : session.diceHistory
})
const historyTitle = computed(() => t(hiddenModeActive.value ? 'tabletop.gm_roll_history' : 'tabletop.history_2'))
const latestRoll = computed(() => history.value[0] ?? null)

watch(isGameMaster, (value) => {
  if (!value)
    hiddenRolls.value = false
})

function onOutsidePointerDown(e: PointerEvent) {
  if (isOpen.value && diceWidget.value && !diceWidget.value.contains(e.target as Node))
    isOpen.value = false
}

onMounted(() => document.addEventListener('pointerdown', onOutsidePointerDown, true))
onUnmounted(() => document.removeEventListener('pointerdown', onOutsidePointerDown, true))

function formatDieLabel(die: DiceDieType): string {
  return `d${die}`
}

function formatFormula(groups: DiceGroup[], mod = 0): string {
  const base = groups.map(g => `${g.count}d${g.die}`).join(' + ')
  if (!mod)
    return base
  return mod > 0
    ? `${base} + ${mod}`
    : `${base} - ${Math.abs(mod)}`
}

function addDieToPool(die: DiceDieType) {
  const existing = pool.value.find(g => g.die === die)
  if (existing) {
    existing.count += 1
  }
  else {
    pool.value.push({ count: 1, die })
  }
}

function decrementDieInPool(die: DiceDieType) {
  const idx = pool.value.findIndex(g => g.die === die)
  if (idx === -1)
    return
  if (pool.value[idx]!.count > 1) {
    pool.value[idx]!.count -= 1
  }
  else {
    pool.value.splice(idx, 1)
  }
}

function clearPool() {
  pool.value = []
  modifier.value = 0
}

function handleRollPool() {
  if (pool.value.length === 0)
    return
  const formula = formatFormula(pool.value, modifier.value)
  TtApp.rollDice(pool.value, modifier.value, formula, hiddenModeActive.value)
}

function handleRollPreset(preset: DiceRollPreset) {
  TtApp.rollDice(preset.groups, preset.modifier ?? 0, preset.name, hiddenModeActive.value)
}

function handleSaveAsPreset() {
  if (pool.value.length === 0)
    return
  const name = presetNameInput.value.trim() || formatFormula(pool.value, modifier.value)
  TtApp.addDicePreset(name, pool.value, modifier.value)
  presetNameInput.value = ''
  showSavePreset.value = false
}
</script>

<template>
  <div ref="diceWidget" class="dice-widget" @pointerdown.stop>
    <!-- Кнопка переключения панели + превью последнего броска -->
    <div class="dice-header-bar">
      <button class="toggle-btn" @click="isOpen = !isOpen">
        <AppIcon name="dices" />
        <span>{{ t('tabletop.dice') }}</span>
      </button>

      <div v-if="latestRoll && !isOpen" class="last-roll-pill" @click="isOpen = true">
        <span class="pill-author">{{ latestRoll.peerName }}:</span>
        <span class="pill-total">{{ latestRoll.total }}</span>
      </div>
    </div>

    <!-- Основное окно модуля кубиков -->
    <div v-if="isOpen" class="dice-popover">
      <!-- Скрытый режим мастера -->
      <div v-if="isGameMaster" class="gm-roll-row">
        <UiToggle
          v-model="hiddenRolls"
          theme="tabletop"
          :label="t('tabletop.gm_rolls')"
        />
      </div>

      <!-- 1. Быстрые пресеты стола -->
      <div v-if="presets.length > 0" class="section">
        <span class="section-title">{{ t('tabletop.roll_presets') }}</span>
        <div class="presets-list">
          <div v-for="pr in presets" :key="pr.id" class="preset-chip">
            <button class="preset-run-btn" @click="handleRollPreset(pr)">
              {{ pr.name }}
            </button>
            <button class="preset-del-btn" @click="TtApp.removeDicePreset(pr.id)">
              ×
            </button>
          </div>
        </div>
      </div>

      <!-- 2. Выбор кубиков -->
      <div class="section">
        <span class="section-title">{{ t('tabletop.add_die') }}</span>
        <div class="dice-grid">
          <button
            v-for="die in STANDARD_DICE_TYPES"
            :key="String(die)"
            class="die-btn"
            @click="addDieToPool(die)"
          >
            {{ formatDieLabel(die) }}
          </button>
        </div>

        <!-- Текущий пул броска -->
        <div v-if="pool.length > 0" class="pool-box">
          <div class="pool-tags">
            <button
              v-for="g in pool"
              :key="String(g.die)"
              class="pool-tag"
              :title="t('tabletop.click_to_remove_1_die')"
              @click="decrementDieInPool(g.die)"
            >
              {{ g.count }}d{{ g.die }}
            </button>
          </div>

          <div class="pool-controls">
            <label class="mod-label">
              <span>{{ t('tabletop.mod') }}</span>
              <input v-model.number="modifier" type="number" class="mod-input">
            </label>

            <button class="text-btn" @click="showSavePreset = !showSavePreset">
              {{ t('tabletop.preset') }}
            </button>
            <button class="text-btn danger" @click="clearPool">
              {{ t('tabletop.clear') }}
            </button>
          </div>

          <div v-if="showSavePreset" class="save-preset-row">
            <input
              v-model="presetNameInput"
              type="text"
              class="preset-input"
              :placeholder="t('tabletop.preset_name_eg_5d6')"
            >
            <UiButton theme="tabletop" @click="handleSaveAsPreset">
              {{ t('tabletop.ok') }}
            </UiButton>
          </div>

          <UiButton theme="tabletop" class="roll-submit-btn" @click="handleRollPool">
            {{ t('tabletop.roll') }}{{ formatFormula(pool, modifier) }})
          </UiButton>
        </div>
      </div>

      <!-- 3. История бросков -->
      <div class="section history-section">
        <span class="section-title">{{ historyTitle }}{{ history.length }})</span>

        <div v-if="history.length === 0" class="empty-hint">
          {{ hiddenModeActive ? t('tabletop.no_gm_rolls_yet') : t('tabletop.no_rolls_yet') }}
        </div>

        <div v-else class="history-list">
          <div v-for="rec in history" :key="rec.id" class="history-item">
            <div class="history-top">
              <span class="rec-author">{{ rec.peerName }}</span>
              <span v-if="rec.presetName" class="rec-formula">{{ rec.presetName }}</span>
            </div>

            <div class="history-bottom">
              <span class="rec-breakdown">
                [{{ rec.rolls.map(r => (r.die === 'F' && r.value > 0 ? `+${r.value}` : r.value)).join(', ') }}]
                <template v-if="rec.modifier !== 0">
                  {{ rec.modifier > 0 ? ` + ${rec.modifier}` : ` - ${Math.abs(rec.modifier)}` }}
                </template>
              </span>
              <span class="rec-total">= {{ rec.total }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dice-widget {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-xs);
}

.dice-header-bar {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.toggle-btn,
.last-roll-pill {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-sm);
  background-color: var(--tt-bg);
  color: var(--tt-text);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-sm);
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: pointer;
  opacity: 0.58;
  transition:
    opacity 150ms ease,
    border-color 150ms ease;
}

.toggle-btn:hover,
.last-roll-pill:hover {
  border-color: var(--tt-accent);
  opacity: 0.95;
}

.pill-total {
  color: var(--tt-accent);
  font-family: var(--font-mono);
  font-size: var(--text-sm);
}

.gm-roll-row {
  padding: var(--space-xs) var(--space-sm);
  background-color: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.dice-popover {
  position: absolute;
  top: calc(100% + var(--space-xs));
  right: 0;
  z-index: 1;
  width: 300px;
  max-height: 75vh;
  overflow-y: auto;
  padding: var(--space-md);
  background-color: var(--tt-bg);
  color: var(--tt-text);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-md);
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.section {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.section-title {
  font-size: var(--text-xs);
  font-weight: 600;
  text-transform: uppercase;
  color: var(--tt-text-secondary);
}

.presets-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.preset-chip {
  display: flex;
  align-items: center;
  background-color: var(--tt-accent-soft);
  border: 1px solid var(--tt-accent);
  border-radius: var(--tt-radius-sm);
  overflow: hidden;
}

.preset-run-btn {
  padding: 2px var(--space-sm);
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--tt-accent);
  background: transparent;
  border: none;
  cursor: pointer;
}

.preset-del-btn {
  padding: 2px 6px;
  font-size: var(--text-xs);
  color: var(--tt-text-secondary);
  background: transparent;
  border: none;
  cursor: pointer;
}

.dice-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-xs);
}

.die-btn {
  padding: var(--space-xs);
  font-size: var(--text-xs);
  font-family: var(--font-mono);
  font-weight: 600;
  color: var(--tt-text);
  background-color: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.die-btn:hover {
  border-color: var(--tt-accent);
  color: var(--tt-accent);
}

.pool-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-sm);
  background-color: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.pool-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.pool-tag {
  padding: 2px var(--space-sm);
  font-size: var(--text-xs);
  font-family: var(--font-mono);
  background-color: var(--tt-bg);
  color: var(--tt-text);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.pool-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-xs);
}

.mod-label {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: var(--text-xs);
  color: var(--tt-text-secondary);
}

.mod-input {
  width: 52px;
  padding: 2px 4px;
  font-size: var(--text-xs);
  color: var(--tt-text);
  background-color: var(--tt-input);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.text-btn {
  background: transparent;
  border: none;
  font-size: var(--text-xs);
  color: var(--tt-accent);
  cursor: pointer;
}

.text-btn.danger {
  color: var(--tt-danger);
}

.save-preset-row {
  display: flex;
  gap: var(--space-xs);
}

.preset-input {
  flex: 1;
  padding: 2px var(--space-xs);
  font-size: var(--text-xs);
  color: var(--tt-text);
  background-color: var(--tt-input);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.roll-submit-btn {
  width: 100%;
  justify-content: center;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  max-height: 220px;
  overflow-y: auto;
}

.history-item {
  padding: var(--space-xs) var(--space-sm);
  background-color: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.history-top,
.history-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--text-xs);
}

.rec-author {
  font-weight: 600;
}

.rec-formula,
.rec-breakdown {
  color: var(--tt-text-secondary);
  font-family: var(--font-mono);
}

.rec-total {
  font-weight: 700;
  font-family: var(--font-mono);
  color: var(--tt-accent);
  font-size: var(--text-sm);
}

.empty-hint {
  font-size: var(--text-xs);
  color: var(--tt-text-muted);
  text-align: center;
  padding: var(--space-sm);
}
</style>
