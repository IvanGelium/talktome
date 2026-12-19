<script setup vapor lang="ts">
import type { HandItem, PlayerSlot, TabletopPeekPair } from '@/features/tabletop/types/session'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import IdbImage from '@/components/ui/IdbImage.vue'
import { playTabletopAttentionSound } from '@/features/tabletop/audio/tabletopSounds'
import { TtApp } from '@/features/tabletop/engine/app'
import { buildChipSideSvg } from '@/features/tabletop/engine/chipBaker'
import {
  requestTabletopAsset,
  requestTabletopPeek,
  stopTabletopPeek,
} from '@/features/tabletop/net/session'
import { t } from '@/i18n'
import { mediaDbService } from '@/services/db/mediaDb'
import { isDefaultAvatar } from '@/utils/defaultUser'

const SEAT_LAYOUT: Array<number | null> = [9, 7, 5, 3, 1, 0, 2, 4, 6, 8, null]

const slots = computed(() => {
  const session = TtApp.state.session
  if (!session)
    return []
  const bySeat = new Map(session.playerSlots.map(slot => [slot.seatIndex, slot]))
  return SEAT_LAYOUT.map(seatIndex => seatIndex === null
    ? null
    : bySeat.get(seatIndex) ?? null)
})

const filledSlots = computed(() => slots.value
  .filter((slot): slot is PlayerSlot => Boolean(slot && slot.peerId))
  .sort((a, b) => a.seatIndex - b.seatIndex))

const menuSlotId = ref<string | null>(null)

const mySlotId = computed(() => TtApp.state.session
  ? TtApp.getLocalSlotId()
  : null)
const targetSlot = computed(() => {
  const targetId = TtApp.state.peek.targetSlotId
  if (!targetId)
    return null
  return TtApp.state.session?.playerSlots.find(slot => slot.slotId === targetId) ?? null
})

const actorSlotIds = computed(() => {
  const ids = new Set(TtApp.state.peek.active.map(pair => pair.actorSlotId))
  if (TtApp.state.peek.targetSlotId && mySlotId.value)
    ids.add(mySlotId.value)
  return ids
})

const targetSlotIds = computed(() => {
  const ids = new Set(TtApp.state.peek.active.map(pair => pair.targetSlotId))
  if (TtApp.state.peek.targetSlotId)
    ids.add(TtApp.state.peek.targetSlotId)
  return ids
})

const peekPairs = computed(() => {
  const session = TtApp.state.session
  if (!session)
    return []
  return TtApp.state.peek.active
    .map(pair => pairView(pair))
    .filter((pair): pair is NonNullable<typeof pair> => pair !== null)
})

interface PeekDisplayItem {
  item: HandItem
  index: number
  isCard: boolean
  svg: string
  isOpen: boolean
}

function isPeekItemOpen(item: HandItem): boolean {
  return !item.flippable
    || item.isFlipped === true
    || TtApp.state.peek.revealedItemIds.includes(item.id)
}

const peekItems = computed<PeekDisplayItem[]>(() => (TtApp.state.peek.hand ?? []).map((item, index) => {
  const isOpen = isPeekItemOpen(item)
  const side = isOpen
    ? item.config.front
    : (item.backConfig ?? item.config.front)
  return {
    item,
    index,
    isCard: item.entityType === 'card',
    svg: buildChipSideSvg(side, item.config.aspectW, item.config.aspectH, false),
    isOpen,
  }
}))

const visiblePeekItems = computed(() => {
  if (TtApp.state.peek.mode === 'random') {
    const index = TtApp.state.peek.randomIndex
    return index === null
      ? []
      : peekItems.value.filter(entry => entry.index === index)
  }
  return peekItems.value
})

watch(
  () => TtApp.state.session?.playerSlots.map(slot => slot.avatarId || '').join('|') ?? '',
  async () => {
    for (const slot of TtApp.state.session?.playerSlots ?? []) {
      const avatarId = slot.avatarId
      if (!avatarId || isDefaultAvatar(avatarId))
        continue
      if (await mediaDbService.getAssetBlob(avatarId))
        continue
      requestTabletopAsset(avatarId)
    }
  },
  { immediate: true },
)

function pairView(pair: TabletopPeekPair) {
  const session = TtApp.state.session
  if (!session)
    return null
  const actor = session.playerSlots.find(slot => slot.slotId === pair.actorSlotId)
  const target = session.playerSlots.find(slot => slot.slotId === pair.targetSlotId)
  if (!actor || !target)
    return null
  return {
    key: `${pair.actorSlotId}:${pair.targetSlotId}`,
    actorName: actor.nickname || t('call.player'),
    targetName: target.nickname || t('call.player'),
  }
}

function onPlayerClick(slot: PlayerSlot) {
  if (!slot.peerId || slot.slotId === mySlotId.value)
    return
  menuSlotId.value = menuSlotId.value === slot.slotId
    ? null
    : slot.slotId
}

function onPeekItemClick(entry: PeekDisplayItem) {
  const targetSlotId = TtApp.state.peek.targetSlotId
  if (!targetSlotId)
    return
  if (!entry.isOpen) {
    if (!TtApp.state.peek.revealedItemIds.includes(entry.item.id))
      TtApp.state.peek.revealedItemIds.push(entry.item.id)
    playTabletopAttentionSound()
    return
  }
  void TtApp.stealHandItem(targetSlotId, entry.item.id)
}

function showPlayerCards(slot: PlayerSlot) {
  menuSlotId.value = null
  requestTabletopPeek(slot.slotId, 'all')
}

function showRandomCard(slot: PlayerSlot) {
  menuSlotId.value = null
  requestTabletopPeek(slot.slotId, 'random')
}

function closePlayerMenu() {
  menuSlotId.value = null
}

onMounted(() => window.addEventListener('pointerdown', closePlayerMenu))
onUnmounted(() => window.removeEventListener('pointerdown', closePlayerMenu))
</script>

<template>
  <div class="player-dock" @pointerdown.stop>
    <div v-if="targetSlot" class="peek-panel">
      <div class="peek-panel__header">
        <span>{{ TtApp.state.peek.mode === 'random' ? t('tabletop.random_card') : t('tabletop.hand') }} · {{ targetSlot.nickname || t('call.player') }}</span>
        <button
          type="button"
          class="peek-panel__close"
          :aria-label="t('tabletop.close_peek')"
          :title="t('common.close')"
          @click="stopTabletopPeek"
        >
          ×
        </button>
      </div>
      <div v-if="TtApp.state.peek.loading" class="peek-panel__empty">
        {{ t('tabletop.hand_loading') }}
      </div>
      <div v-else-if="visiblePeekItems.length === 0" class="peek-panel__empty">
        {{ t('tabletop.the_hand_is_empty') }}
      </div>
      <div v-else class="peek-panel__hand">
        <button
          v-for="entry in visiblePeekItems"
          :key="entry.item.id"
          type="button"
          class="peek-panel__item"
          :class="{ 'peek-panel__item--chip': !entry.isCard }"
          :title="entry.isOpen ? t('tabletop.steal_card') : t('tabletop.reveal_card')"
          :aria-label="entry.isOpen ? t('tabletop.steal_card') : t('tabletop.reveal_card')"
          @click="onPeekItemClick(entry)"
          v-html="entry.svg"
        />
      </div>
    </div>

    <div v-if="peekPairs.length > 0" class="peek-indicator">
      <span v-for="pair in peekPairs" :key="pair.key" class="peek-indicator__pair">
        <span class="peek-indicator__actor">{{ pair.actorName }}</span>
        {{ t('tabletop.looks_at') }} <span class="peek-indicator__target">{{ pair.targetName }}</span>
      </span>
    </div>

    <div class="player-strip">
      <div v-for="slot in filledSlots" :key="slot.slotId" class="player-slot">
        <button
          type="button"
          class="player-figure"
          :data-tabletop-player-slot="slot.slotId"
          :class="{
            'player-figure--actor': actorSlotIds.has(slot.slotId),
            'player-figure--target': targetSlotIds.has(slot.slotId),
            'player-figure--peeking': TtApp.state.peek.targetSlotId === slot.slotId,
          }"
          :title="t('tabletop.hand_actions_for', { name: (slot.nickname || t('call.player')) })"
          @click="onPlayerClick(slot)"
        >
          <span class="player-figure__avatar">
            <AppIcon class="player-figure__user" name="user" :size="34" />
            <span class="player-figure__avatar-image">
              <IdbImage :file-key="slot.avatarId || 'dog'" store-type="assets" />
            </span>
          </span>
          <span class="player-figure__name">
            {{ slot.nickname || t('call.player') }}
          </span>
        </button>
        <div
          v-if="menuSlotId === slot.slotId"
          class="player-menu"
          role="menu"
          @pointerdown.stop
        >
          <div class="player-menu__title">
            {{ slot.nickname || t('call.player') }}
          </div>
          <button type="button" class="player-menu__action" role="menuitem" @click="showPlayerCards(slot)">
            {{ t('tabletop.show_cards') }}
          </button>
          <button type="button" class="player-menu__action" role="menuitem" @click="showRandomCard(slot)">
            {{ t('tabletop.show_random_card') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.player-dock {
  position: absolute;
  left: 50%;
  bottom: 10px;
  z-index: 22;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  width: min(740px, calc(100vw - 40px));
  max-width: calc(100% - 16px);
  pointer-events: none;
  transform: translateX(-50%);
  user-select: none;
}

.peek-panel,
.peek-indicator {
  pointer-events: auto;
}

.player-strip {
  display: flex;
  align-items: flex-end;
  justify-content: space-evenly;
  gap: 2px;
  width: 100%;
  pointer-events: none;
}

.player-slot {
  position: relative;
  display: flex;
  flex: 0 1 72px;
  align-items: flex-end;
  justify-content: center;
  min-width: 0;
  min-height: 58px;
}

.player-menu {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  z-index: 3;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 176px;
  padding: 4px;
  background-color: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-sm);
  pointer-events: auto;
  transform: translateX(-50%);
}

.player-slot:first-child .player-menu {
  left: 0;
  transform: none;
}

.player-slot:last-child .player-menu {
  right: 0;
  left: auto;
  transform: none;
}

.player-menu__title {
  padding: 4px 8px;
  overflow: hidden;
  color: var(--tt-text-muted);
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.player-menu__action {
  padding: 6px 8px;
  color: var(--tt-text);
  font: inherit;
  font-size: var(--text-xs);
  text-align: left;
  background: transparent;
  border: 0;
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.player-menu__action:hover {
  background-color: var(--tt-surface-hover);
}

.player-figure {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  min-width: 0;
  max-width: 100%;
  padding: 3px 4px 2px;
  color: var(--tt-text);
  font: inherit;
  font-size: 10px;
  line-height: 1.15;
  background-color: color-mix(in srgb, var(--tt-bg) 40%, transparent);
  border: 1px solid transparent;
  border-radius: 10px;
  opacity: 0.58;
  cursor: pointer;
  pointer-events: auto;
  transition:
    opacity 150ms ease,
    border-color 150ms ease,
    background-color 150ms ease,
    transform 150ms ease;
}

.player-figure:hover,
.player-figure--peeking {
  opacity: 0.98;
  background-color: color-mix(in srgb, var(--tt-surface) 72%, transparent);
  transform: translateY(-2px);
}

.player-figure--actor {
  border-color: var(--status-success);
  background-color: color-mix(in srgb, var(--status-success) 16%, transparent);
  opacity: 0.95;
  box-shadow: 0 0 12px color-mix(in srgb, var(--status-success) 45%, transparent);
}

.player-figure--target {
  border-color: var(--tt-danger);
  background-color: color-mix(in srgb, var(--tt-danger) 16%, transparent);
  opacity: 0.95;
  box-shadow: 0 0 12px color-mix(in srgb, var(--tt-danger) 45%, transparent);
}

.player-figure--actor.player-figure--target {
  border-color: var(--tt-danger);
}

.player-figure--actor .player-figure__name {
  color: var(--status-success);
}

.player-figure--target .player-figure__name {
  color: var(--tt-danger);
}

.player-figure__avatar {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  width: 34px;
  height: 34px;
  color: var(--tt-text-secondary);
}

.player-figure__user {
  opacity: 0.7;
}

.player-figure__avatar-image {
  position: absolute;
  top: 1px;
  left: 50%;
  width: 18px;
  height: 18px;
  overflow: hidden;
  border: 1px solid var(--tt-border);
  border-radius: 50%;
  background-color: var(--tt-surface);
  transform: translateX(-50%);
}

.player-figure__name {
  display: block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
  white-space: nowrap;
}

.peek-indicator {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 4px 12px;
  max-width: 100%;
  padding: 4px 12px;
  color: var(--tt-text-secondary);
  font-size: 11px;
  line-height: 1.25;
  background-color: color-mix(in srgb, var(--tt-surface) 68%, transparent);
  border: 1px solid color-mix(in srgb, var(--tt-border) 70%, transparent);
  border-radius: 999px;
  backdrop-filter: blur(5px);
}

.peek-indicator__pair {
  white-space: nowrap;
}

.peek-indicator__actor {
  color: var(--status-success);
  font-weight: 700;
}

.peek-indicator__target {
  color: var(--tt-danger);
  font-weight: 700;
}

.peek-panel {
  width: min(640px, 100%);
  padding: 8px 10px 10px;
  color: var(--tt-text);
  background-color: color-mix(in srgb, var(--tt-surface) 82%, transparent);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-sm);
  backdrop-filter: blur(8px);
}

.peek-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
  color: var(--tt-text-secondary);
  font-size: var(--text-xs);
  font-weight: 600;
}

.peek-panel__close {
  width: 22px;
  height: 22px;
  padding: 0;
  color: var(--tt-text-secondary);
  font-size: 18px;
  line-height: 1;
  background: transparent;
  border: 0;
  border-radius: 50%;
  opacity: 0.55;
  cursor: pointer;
}

.peek-panel__close:hover {
  opacity: 1;
  background-color: var(--tt-surface-hover);
}

.peek-panel__empty {
  padding: 8px 4px;
  color: var(--tt-text-muted);
  font-size: var(--text-xs);
}

.peek-panel__hand {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  max-height: 186px;
  overflow-y: auto;
}

.peek-panel__item {
  height: 84px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.peek-panel__item:hover {
  transform: translateY(-2px);
  filter: brightness(1.15);
}

.peek-panel__item--chip {
  height: 48px;
}

.peek-panel__item :deep(svg) {
  display: block;
  width: auto;
  height: 100%;
}
</style>
