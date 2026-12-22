<script setup vapor lang="ts">
import type { HandItem } from '@/features/tabletop/types/session'
import { computed, onUnmounted, ref } from 'vue'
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

function itemSvg(item: HandItem): string {
  const faceDown = item.flippable && item.isFlipped === true
  const side = faceDown
    ? (item.backConfig ?? item.config.front)
    : item.config.front
  return buildChipSideSvg(side, item.config.aspectW, item.config.aspectH, false)
}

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
// Справа внизу/сбоку могут висеть кнопки боя (HUD) или открытая панель
// настройки боя. Сдвигаем и ограничиваем руку, чтобы она их не перекрывала.
const handReserve = computed(() => {
  const session = TtApp.state.session
  if (!session || TtApp.state.tabletopMode !== 'rpg' || !session.battle)
    return '0px'
  const drawerOpen = TtApp.state.battleDrawerOpen && session.hostPeerId === TtApp.state.localPeerId
  return drawerOpen
    ? 'min(406px, 94vw)'
    : '344px'
})
const dockStyle = computed(() => ({ '--hand-reserve': handReserve.value }))

const cardItems = computed<IndexedHandItem[]>(() => {
  return myHand.value
    .map((item, originalIndex) => ({
      originalIndex,
      item,
      svg: itemSvg(item),
    }))
    .filter(entry => entry.item.entityType === 'card')
})

const chipItems = computed<IndexedHandItem[]>(() => {
  return myHand.value
    .map((item, originalIndex) => ({
      originalIndex,
      item,
      svg: itemSvg(item),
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
    return 16
  return Math.max(-96, 16 - count * 6)
})

function onZoneEnter() {
  isHovered.value = true
  TtApp.state.isHoveringHandZone = true
}

function onZoneLeave() {
  isHovered.value = false
  TtApp.state.isHoveringHandZone = false
  TtApp.state.hoveredHandItemId = null
}

function takeCarriedToHand(faceDown: boolean) {
  TtApp.takeCarriedChipsToHand(faceDown)
}

function onItemHover(itemId: string) {
  if (!isCarrying.value)
    TtApp.state.hoveredHandItemId = itemId
}

function onItemUnhover(itemId: string) {
  if (TtApp.state.hoveredHandItemId === itemId)
    TtApp.state.hoveredHandItemId = null
}

const LONG_PRESS_MS = 360

interface PendingItemPress {
  pointerId: number
  itemId: string
  originalIndex: number
  altKey: boolean
  clientX: number
  clientY: number
  timer: number
}
let pendingItemPress: PendingItemPress | null = null

function cancelPendingItemPress() {
  if (!pendingItemPress)
    return
  window.clearTimeout(pendingItemPress.timer)
  pendingItemPress = null
}

function playHandItem(
  originalIndex: number,
  options: { faceDown?: boolean, quick?: boolean, clientX?: number, clientY?: number } = {},
) {
  if (isCarrying.value)
    return
  TtApp.state.hoveredHandItemId = null
  void TtApp.playHandItemToTable(originalIndex, options)
}

function onItemPointerDown(entry: IndexedHandItem, event: PointerEvent) {
  if (isCarrying.value || event.button !== 0)
    return
  cancelPendingItemPress()
  const pointerId = event.pointerId
  const itemId = entry.item.id
  const originalIndex = entry.originalIndex
  pendingItemPress = {
    pointerId,
    itemId,
    originalIndex,
    altKey: event.altKey,
    clientX: event.clientX,
    clientY: event.clientY,
    timer: window.setTimeout(() => {
      const pending = pendingItemPress
      if (!pending || pending.pointerId !== pointerId || pending.itemId !== itemId)
        return
      pendingItemPress = null
      playHandItem(originalIndex, {
        faceDown: true,
        quick: pending.altKey,
        clientX: pending.clientX,
        clientY: pending.clientY,
      })
    }, LONG_PRESS_MS),
  }
}

function onItemPointerUp(entry: IndexedHandItem, event: PointerEvent) {
  const pending = pendingItemPress
  if (!pending || pending.pointerId !== event.pointerId || pending.itemId !== entry.item.id)
    return
  cancelPendingItemPress()
  playHandItem(entry.originalIndex, {
    quick: pending.altKey,
    clientX: event.clientX,
    clientY: event.clientY,
  })
}

function onItemPointerLeave(itemId: string) {
  if (pendingItemPress?.itemId === itemId)
    cancelPendingItemPress()
  onItemUnhover(itemId)
}

onUnmounted(() => {
  cancelPendingItemPress()
  TtApp.state.hoveredHandItemId = null
})

function shiftChipCarousel(delta: number) {
  chipWindowOffset.value += delta
}

function onCarouselWheel(e: WheelEvent) {
  shiftChipCarousel(e.deltaY > 0
    ? 1
    : -1)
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
    :style="dockStyle"
    @pointerenter="onZoneEnter"
    @pointerleave="onZoneLeave"
    @pointerdown.stop
  >
    <!-- Видимый язычок-индикатор снизу экрана -->
    <div class="hand-handle">
      <span>{{ t('tabletop.hand_2') }}{{ myHand.length }})</span>
    </div>
    <!-- Основное тело панели руки -->
    <div class="hand-body">
      <!-- Сценарий 1: Игрок несет сущность над рукой -->
      <div v-if="isCarrying" class="drop-split">
        <template v-if="canAcceptDrop">
          <div
            role="button"
            tabindex="0"
            class="drop-half drop-half--open"
            @click.stop="takeCarriedToHand(false)"
            @keydown.enter.prevent="takeCarriedToHand(false)"
            @keydown.space.prevent="takeCarriedToHand(false)"
          >
            {{ t('tabletop.take_to_hand_open') }}
          </div>
          <div
            role="button"
            tabindex="0"
            class="drop-half drop-half--closed"
            @click.stop="takeCarriedToHand(true)"
            @keydown.enter.prevent="takeCarriedToHand(true)"
            @keydown.space.prevent="takeCarriedToHand(true)"
          >
            {{ t('tabletop.take_to_hand_closed') }}
          </div>
        </template>
        <div v-else class="drop-banner">
          {{ t('tabletop.this_entity_cannot_be_put_in_the_hand') }}
        </div>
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
            @pointerenter="onItemHover(entry.item.id)"
            @pointerleave="onItemPointerLeave(entry.item.id)"
            @pointerdown.stop="onItemPointerDown(entry, $event)"
            @pointerup.stop="onItemPointerUp(entry, $event)"
            @pointercancel="cancelPendingItemPress"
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
                @pointerenter="onItemHover(entry.item.id)"
                @pointerleave="onItemPointerLeave(entry.item.id)"
                @pointerdown.stop="onItemPointerDown(entry, $event)"
                @pointerup.stop="onItemPointerUp(entry, $event)"
                @pointercancel="cancelPendingItemPress"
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
  </div>
</template>

<style scoped>
.hand-tray-dock {
  position: absolute;
  bottom: 0;
  left: calc((100% - var(--hand-reserve, 0px)) / 2);
  z-index: 35;
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: calc(100% - var(--hand-reserve, 0px) - 24px);
  /* В свернутом виде панель уезжает вниз за край экрана, оставляя только язычок hand-handle */
  transform: translate(-50%, calc(100% - 26px));
  transition: transform var(--transition-normal);
}

.hand-tray-dock.expanded {
  transform: translate(-50%, 0);
}

.hand-body {
  min-width: min(680px, calc(100vw - var(--hand-reserve, 0px) - 24px));
  max-width: calc(100vw - var(--hand-reserve, 0px) - 24px);
  min-height: 220px;
  padding: var(--space-md) var(--space-lg);
  background-color: var(--tt-bg);
  color: var(--tt-text);
  z-index: 45;
  border: 1px solid var(--tt-border);
  border-bottom: none;
  border-radius: var(--tt-radius-lg) var(--tt-radius-lg) 0 0;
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
  padding: 4px var(--space-lg);
  background-color: color-mix(in srgb, var(--tt-bg) 74%, transparent);
  color: var(--tt-text);
  z-index: 45;
  border: 1px solid var(--tt-border);
  border-bottom: none;
  border-radius: var(--tt-radius-md) var(--tt-radius-md) 0 0;
  box-shadow: var(--tt-shadow-sm);
  font-size: var(--text-sm);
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
  font-size: var(--text-sm);
  color: var(--tt-text-secondary);
  padding: var(--space-md);
}

.drop-banner {
  font-weight: 600;
  color: var(--tt-text);
}

.drop-split {
  display: flex;
  width: 100%;
  min-height: 104px;
  background-color: transparent;
  border-radius: var(--tt-radius-sm);
  overflow: hidden;
}

.drop-half {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 104px;
  padding: var(--space-xs) var(--space-sm);
  border: 1px solid transparent;
  background-color: transparent;
  color: var(--tt-text);
  font-size: var(--text-sm);
  font-weight: 600;
  text-align: center;
  cursor: pointer;
  user-select: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.drop-half + .drop-half {
  border-left-color: var(--tt-border);
}

.drop-half:hover,
.drop-half:focus-visible {
  border-color: var(--tt-accent);
  background-color: color-mix(in srgb, var(--tt-accent) 24%, transparent);
  color: var(--tt-accent);
  outline: none;
}

.hand-contents {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-lg);
  max-width: 100%;
  min-width: 0;
}

.cards-fan {
  display: flex;
  align-items: center;
  padding: var(--space-xs) var(--space-sm) calc(var(--space-xs) + 18px);
  max-width: 100%;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
}

.hand-card {
  position: relative;
  height: 192px;
  cursor: pointer;
  user-select: none;
  touch-action: none;
  transition: transform var(--transition-fast);
}

.hand-card:hover {
  transform: translateY(18px) scale(1.06);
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
  padding: var(--space-sm) var(--space-md);
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
}

.carousel-counter {
  font-size: var(--text-sm);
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
  height: 100px;
  opacity: 0.8;
  cursor: pointer;
  user-select: none;
  touch-action: none;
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
