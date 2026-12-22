<script setup vapor lang="ts">
import type { HandItem, TabletopPeekPair } from '@/features/tabletop/types/session'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useCallStore } from '@/features/call/store'
import { TtApp } from '@/features/tabletop/engine/app'
import { buildChipSideSvg } from '@/features/tabletop/engine/chipBaker'
import {
  notifyTabletopPeekReveal,
  requestTabletopAsset,
  stopTabletopPeek,
} from '@/features/tabletop/net/session'
import { t } from '@/i18n'
import { mediaDbService } from '@/services/db/mediaDb'
import { isDefaultAvatar } from '@/utils/defaultUser'

const callStore = useCallStore()
const peekPanel = ref<HTMLElement | null>(null)
const targetSlot = computed(() => {
  const targetId = TtApp.state.peek.targetSlotId
  if (!targetId)
    return null
  return TtApp.state.session?.playerSlots.find(slot => slot.slotId === targetId) ?? null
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

function onOutsidePointerDown(e: PointerEvent) {
  if (!TtApp.state.peek.targetSlotId)
    return
  const panel = peekPanel.value
  if (panel?.contains(e.target as Node))
    return
  // Клики по canvas (включая клик по другому аватару) обрабатывает input controller.
  if (e.target instanceof HTMLCanvasElement)
    return
  stopTabletopPeek()
}

const panelAnchor = ref<{ x: number, y: number, radius: number, viewportWidth: number, viewportHeight: number } | null>(null)
let anchorFrame = 0
let anchorRunning = false

function tickPanelAnchor() {
  const targetId = TtApp.state.peek.targetSlotId
  if (!targetId) {
    anchorRunning = false
    anchorFrame = 0
    panelAnchor.value = null
    return
  }
  panelAnchor.value = TtApp.getPlayerTokenScreenState(targetId) ?? panelAnchor.value
  anchorFrame = requestAnimationFrame(tickPanelAnchor)
}

function startPanelAnchor() {
  if (anchorRunning)
    return
  anchorRunning = true
  tickPanelAnchor()
}

const peekPanelStyle = computed(() => {
  const a = panelAnchor.value
  if (!a)
    return {}
  const halfWidth = Math.min(540, Math.max(80, a.viewportWidth / 2 - 12))
  const left = Math.max(halfWidth + 8, Math.min(a.viewportWidth - halfWidth - 8, a.x))
  const above = a.y - a.radius - 12
  const placeBelow = above < 430
  return {
    left: `${left}px`,
    top: `${placeBelow
      ? a.y + a.radius + 12
      : above}px`,
    transform: placeBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
  }
})

watch(
  () => TtApp.state.peek.targetSlotId,
  (targetId) => {
    if (targetId)
      startPanelAnchor()
  },
  { immediate: true },
)

interface PlayerSpeechRing {
  slotId: string
  x: number
  y: number
  size: number
}

const speechRings = ref<PlayerSpeechRing[]>([])
let speechFrame = 0
let speechSignature = ''

function tickSpeechRings() {
  speechFrame = requestAnimationFrame(tickSpeechRings)
  const session = TtApp.state.session
  if (!session) {
    if (speechRings.value.length)
      speechRings.value = []
    speechSignature = ''
    return
  }
  const speakingPeerIds = new Set<string>()
  for (const participant of callStore.allParticipants.value) {
    if (!participant.isSpeaking || participant.isMuted)
      continue
    speakingPeerIds.add(participant.isLocal
      ? TtApp.state.localPeerId
      : participant.peerId)
  }
  const rings: PlayerSpeechRing[] = []
  for (const slot of session.playerSlots) {
    if (!slot.peerId || !slot.worldPos || !speakingPeerIds.has(slot.peerId))
      continue
    const anchor = TtApp.getPlayerTokenScreenState(slot.slotId)
    if (!anchor)
      continue
    rings.push({
      slotId: slot.slotId,
      x: anchor.x,
      y: anchor.y,
      size: Math.round(anchor.radius * 2 * 1.24),
    })
  }
  const signature = rings
    .map(ring => `${ring.slotId}:${ring.x}:${ring.y}:${ring.size}`)
    .join('|')
  if (signature !== speechSignature) {
    speechSignature = signature
    speechRings.value = rings
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onOutsidePointerDown, true)
  if (TtApp.state.peek.targetSlotId)
    startPanelAnchor()
  speechFrame = requestAnimationFrame(tickSpeechRings)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', onOutsidePointerDown, true)
  if (anchorFrame)
    cancelAnimationFrame(anchorFrame)
  if (speechFrame)
    cancelAnimationFrame(speechFrame)
  anchorRunning = false
})

function onPeekItemClick(entry: PeekDisplayItem) {
  const targetSlotId = TtApp.state.peek.targetSlotId
  if (!targetSlotId)
    return
  if (!entry.isOpen) {
    if (!TtApp.state.peek.revealedItemIds.includes(entry.item.id))
      TtApp.state.peek.revealedItemIds.push(entry.item.id)
    notifyTabletopPeekReveal(targetSlotId)
    return
  }
  void TtApp.stealHandItem(targetSlotId, entry.item.id)
}
</script>

<template>
  <div class="player-dock" @pointerdown.stop>
    <div
      v-for="ring in speechRings"
      :key="ring.slotId"
      class="player-speech-ring"
      :style="{
        left: `${ring.x}px`,
        top: `${ring.y}px`,
        width: `${ring.size}px`,
        height: `${ring.size}px`,
      }"
    />
    <div v-if="targetSlot" ref="peekPanel" class="peek-panel" :style="peekPanelStyle">
      <div class="peek-panel__header">
        <span>{{ t('tabletop.hand') }} · {{ targetSlot.nickname || t('call.player') }} · {{ peekItems.length }}</span>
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
      <div v-else-if="peekItems.length === 0" class="peek-panel__empty">
        {{ t('tabletop.the_hand_is_empty') }}
      </div>
      <div v-else class="peek-panel__hand">
        <button
          v-for="entry in peekItems"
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
  </div>
</template>

<style scoped>
.player-dock {
  position: absolute;
  inset: 0;
  z-index: 22;
  pointer-events: none;
  user-select: none;
}

.player-speech-ring {
  position: absolute;
  box-sizing: border-box;
  border: 2px solid var(--status-success);
  border-radius: 50%;
  opacity: 0.55;
  pointer-events: none;
  transform: translate(-50%, -50%);
  box-shadow:
    0 0 0 2px color-mix(in srgb, var(--status-success) 25%, transparent),
    0 0 16px color-mix(in srgb, var(--status-success) 45%, transparent);
}

.peek-panel {
  position: absolute;
  pointer-events: auto;
}

.peek-indicator {
  position: absolute;
  bottom: 34px;
  left: 50%;
  display: flex;
  transform: translateX(-50%);
  pointer-events: none;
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
  width: min(1080px, 100%);
  max-width: calc(100% - 24px);
  padding: 12px 14px 14px;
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
  margin-bottom: 6px;
  color: var(--tt-text-secondary);
  font-size: var(--text-sm);
  font-weight: 600;
}

.peek-panel__close {
  width: 28px;
  height: 28px;
  padding: 0;
  color: var(--tt-text-secondary);
  font-size: 22px;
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
  padding: 12px 6px;
  color: var(--tt-text-muted);
  font-size: var(--text-sm);
}

.peek-panel__hand {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 12px;
  max-height: 372px;
  overflow-y: auto;
}

.peek-panel__item {
  height: 168px;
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
  height: 96px;
}

.peek-panel__item :deep(svg) {
  display: block;
  width: auto;
  height: 100%;
}
</style>
