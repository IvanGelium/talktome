<script setup vapor lang="ts">
import type { HandItem } from '@/features/tabletop/types/session'
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { TtApp } from '@/features/tabletop/engine/app'
import { buildChipSideSvg } from '@/features/tabletop/engine/chipBaker'
import { t } from '@/i18n'

interface IndexedHandItem {
  originalIndex: number
  item: HandItem
  svg: string
}

const isHovered = ref(false)
const chipWindowOffset = ref(0)
let pressTimer: number | null = null
let longPressTriggered = false
let justDropped = false

const myHand = computed(() => {
  const session = TtApp.state.session
  if (!session)
    return []
  const slotId = TtApp.getLocalSlotId()
  return slotId
    ? (session.hands[slotId] ?? [])
    : []
})

const isCarrying = computed(() => TtApp.state.ghostMove.active)
const canAcceptDrop = computed(() => TtApp.canTakeAnySelectedToHand())
const isExpanded = computed(() => isHovered.value)

const cardItems = computed<IndexedHandItem[]>(() => {
  return myHand.value
    .map((item, originalIndex) => ({
      originalIndex,
      item,
      svg: buildChipSideSvg(item.config.front, item.config.aspectW, item.config.aspectH, false),
    }))
    .filter(entry => entry.item.entityType === 'card')
})

const chipItems = computed<IndexedHandItem[]>(() => {
  return myHand.value
    .map((item, originalIndex) => ({
      originalIndex,
      item,
      svg: buildChipSideSvg(item.config.front, item.config.aspectW, item.config.aspectH, false),
    }))
    .filter(entry => entry.item.entityType !== 'card')
})

const activeChipIndex = computed(() => {
  const len = chipItems.value.length
  if (len === 0)
    return 0
  return ((chipWindowOffset.value % len) + len) % len
})

const visibleChipWindow = computed<IndexedHandItem[]>(() => {
  const list = chipItems.value
  const len = list.length
  if (len === 0)
    return []
  if (len <= 3)
    return list

  const result: IndexedHandItem[] = []
  for (let i = -1; i <= 1; i++) {
    const idx = (activeChipIndex.value + i + len) % len
    result.push(list[idx]!)
  }
  return result
})

const cardOverlapPx = computed(() => {
  const count = cardItems.value.length
  if (count <= 3)
    return 8
  return Math.max(-48, 8 - count * 3)
})

function onZoneEnter() {
  isHovered.value = true
  TtApp.state.isHoveringHandZone = true
}

function onZoneLeave() {
  isHovered.value = false
  TtApp.state.isHoveringHandZone = false
  justDropped = false
}

function onZonePointerDown(e: PointerEvent) {
  if (e.button === 0 && isCarrying.value) {
    justDropped = true
    TtApp.takeCarriedChipsToHand()
  }
}

function onZonePointerUp() {
  justDropped = false
}

function shiftChipCarousel(delta: number) {
  chipWindowOffset.value += delta
}

function onCarouselWheel(e: WheelEvent) {
  shiftChipCarousel(e.deltaY > 0
    ? 1
    : -1)
}

function onItemPointerDown(e: PointerEvent, originalIndex: number, flippable: boolean) {
  if (isCarrying.value || justDropped)
    return
  longPressTriggered = false
  if (pressTimer !== null)
    clearTimeout(pressTimer)

  if (flippable) {
    const { clientX, clientY } = e
    pressTimer = window.setTimeout(() => {
      pressTimer = null
      longPressTriggered = true
      isHovered.value = false
      TtApp.playHandItemToGhost(originalIndex, true, clientX, clientY)
    }, 250)
  }
}

function onItemPointerUp(e: PointerEvent, originalIndex: number) {
  if (justDropped) {
    justDropped = false
    return
  }
  if (isCarrying.value)
    return
  if (pressTimer !== null) {
    clearTimeout(pressTimer)
    pressTimer = null
  }
  if (!longPressTriggered) {
    isHovered.value = false
    TtApp.playHandItemToGhost(originalIndex, false, e.clientX, e.clientY)
  }
}
</script>

<template>
  <div
    class="hand-tray-dock"
    :class="{
      'expanded': isExpanded,
      'drop-valid': isExpanded && isCarrying && canAcceptDrop,
      'drop-invalid': isExpanded && isCarrying && !canAcceptDrop,
    }"
    @pointerenter="onZoneEnter"
    @pointerleave="onZoneLeave"
    @pointerdown.stop="onZonePointerDown"
    @pointerup.stop="onZonePointerUp"
  >
    <!-- Основное тело панели руки -->
    <div class="hand-body">
      <!-- Сценарий 1: Игрок несет сущность над рукой -->
      <div v-if="isCarrying" class="drop-banner">
        {{ canAcceptDrop ? t('tabletop.click_lmb_to_put_it_in_your_hand') : t('tabletop.this_entity_cannot_be_put_in_the_hand') }}
      </div>

      <!-- Сценарий 2: Рука пустая -->
      <div v-else-if="myHand.length === 0" class="empty-hand-hint">
        {{ t('tabletop.hand_is_empty_drag_a_card_or_chip_here') }}
      </div>

      <!-- Сценарий 3: В руке есть карты и/или фишки -->
      <div v-else class="hand-contents">
        <div v-if="cardItems.length > 0" class="cards-fan">
          <div
            v-for="(entry, idx) in cardItems"
            :key="entry.item.id"
            class="hand-card"
            :style="{
              marginLeft: idx === 0 ? '0px' : `${cardOverlapPx}px`,
              zIndex: idx + 1,
            }"
            :title="t('tabletop.item_controls_hint', { name: (entry.item.name) })"
            @pointerdown.stop="onItemPointerDown($event, entry.originalIndex, entry.item.flippable)"
            @pointerup.stop="onItemPointerUp($event, entry.originalIndex)"
            v-html="entry.svg"
          />
        </div>

        <div
          v-if="chipItems.length > 0"
          class="chips-carousel-box"
          @wheel.prevent="onCarouselWheel"
        >
          <div class="carousel-counter">
            {{ activeChipIndex + 1 }} / {{ chipItems.length }}
          </div>

          <div class="carousel-row">
            <button
              v-if="chipItems.length > 3"
              class="nav-arrow"
              @click.stop="shiftChipCarousel(-1)"
            >
              <AppIcon name="chevron-left" />
            </button>

            <div class="carousel-slots">
              <div
                v-for="entry in visibleChipWindow"
                :key="entry.item.id"
                class="hand-chip"
                :class="{ center: chipItems.length > 3 && entry.originalIndex === chipItems[activeChipIndex]?.originalIndex }"
                :title="entry.item.name"
                @pointerdown.stop="onItemPointerDown($event, entry.originalIndex, entry.item.flippable)"
                @pointerup.stop="onItemPointerUp($event, entry.originalIndex)"
                v-html="entry.svg"
              />
            </div>

            <button
              v-if="chipItems.length > 3"
              class="nav-arrow"
              @click.stop="shiftChipCarousel(1)"
            >
              <AppIcon name="chevron-right" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Видимый язычок-индикатор сверху экрана -->
    <div class="hand-handle">
      <span>{{ t('tabletop.hand_2') }}{{ myHand.length }})</span>
    </div>
  </div>
</template>

<style scoped>
.hand-tray-dock {
  position: absolute;
  top: 0;
  left: 50%;
  z-index: 35;
  display: flex;
  flex-direction: column;
  align-items: center;
  /* В свернутом виде панель уезжает вверх за край экрана, оставляя только язычок hand-handle */
  transform: translate(-50%, calc(-100% + 26px));
  transition: transform var(--transition-normal);
}

.hand-tray-dock.expanded {
  transform: translate(-50%, 0);
}

.hand-body {
  min-width: 340px;
  max-width: 85vw;
  min-height: 112px;
  padding: var(--space-sm) var(--space-md);
  background-color: var(--tt-bg);
  color: var(--tt-text);
  z-index: 45;
  border: 1px solid var(--tt-border);
  border-top: none;
  border-radius: 0 0 var(--tt-radius-lg) var(--tt-radius-lg);
  box-shadow: var(--tt-shadow-md);
  display: flex;
  align-items: center;
  justify-content: center;
}

.hand-tray-dock.drop-valid .hand-body,
.hand-tray-dock.drop-valid .hand-handle {
  border-color: var(--tt-accent);
  background-color: var(--tt-accent-soft);
}

.hand-tray-dock.drop-invalid .hand-body,
.hand-tray-dock.drop-invalid .hand-handle {
  border-color: var(--tt-danger);
}

.hand-handle {
  padding: 3px var(--space-md);
  background-color: color-mix(in srgb, var(--tt-bg) 74%, transparent);
  color: var(--tt-text);
  z-index: 45;
  border: 1px solid var(--tt-border);
  border-top: none;
  border-radius: 0 0 var(--tt-radius-md) var(--tt-radius-md);
  box-shadow: var(--tt-shadow-sm);
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: pointer;
  opacity: 0.68;
  backdrop-filter: blur(5px);
  transition:
    opacity var(--transition-fast),
    background-color var(--transition-fast);
}

.hand-handle:hover,
.hand-tray-dock.expanded .hand-handle {
  opacity: 0.95;
}

.drop-banner,
.empty-hand-hint {
  font-size: var(--text-xs);
  color: var(--tt-text-secondary);
  padding: var(--space-md);
}

.drop-banner {
  font-weight: 600;
  color: var(--tt-text);
}

.hand-contents {
  display: flex;
  align-items: center;
  gap: var(--space-lg);
}

.cards-fan {
  display: flex;
  align-items: center;
  padding: var(--space-xs) var(--space-sm);
}

.hand-card {
  position: relative;
  height: 96px;
  cursor: pointer;
  transition: transform var(--transition-fast);
}

.hand-card:hover {
  transform: translateY(12px) scale(1.06);
  z-index: 100 !important;
}

.hand-card :deep(svg) {
  height: 100%;
  width: auto;
  display: block;
}

.chips-carousel-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-sm);
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
}

.carousel-counter {
  font-size: var(--text-xs);
  font-family: var(--font-mono);
  color: var(--tt-text-secondary);
}

.carousel-row {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.carousel-slots {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.hand-chip {
  height: 50px;
  opacity: 0.8;
  cursor: pointer;
  transition:
    transform var(--transition-fast),
    opacity var(--transition-fast);
}

.hand-chip.center,
.hand-chip:hover {
  opacity: 1;
  transform: scale(1.1);
}

.hand-chip :deep(svg) {
  height: 100%;
  width: auto;
  display: block;
}

.nav-arrow {
  background: transparent;
  border: none;
  color: var(--tt-text-secondary);
  cursor: pointer;
  padding: 2px;
  display: flex;
  align-items: center;
}

.nav-arrow:hover {
  color: var(--tt-accent);
}
</style>
