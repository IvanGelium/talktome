<script setup vapor lang="ts">
import type { CallParticipant } from '@/types/call'
import { computed, onUnmounted, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import { useCallStore } from '@/features/call/store'
import { closeScreenAnnotationOverlay, openScreenAnnotationOverlay } from '@/features/call/tauriScreenOverlay'
import AddVideoModal from '@/features/call/ui/AddVideoModal.vue'
import ParticipantCard from '@/features/call/ui/ParticipantCard.vue'

import ScreenAnnotationCanvas from '@/features/call/ui/ScreenAnnotationCanvas.vue'
import SoundpadModal from '@/features/call/ui/SoundpadModal.vue'
import TableTopMiniCard from '@/features/call/ui/TableTopMiniCard.vue'

import VoiceChangerModal from '@/features/call/ui/VoiceChangerModal.vue'
import WatchPartyMiniCard from '@/features/call/ui/WatchPartyMiniCard.vue'
import WatchPartyPlayer from '@/features/call/ui/WatchPartyPlayer.vue'
import TabletopStage from '@/features/tabletop/ui/tabletopStage.vue'
import { t } from '@/i18n'
import { useUserStore } from '@/store/useUserStore'

const { peers, upsertPeer, profile } = useUserStore()
const {
  state: callState,
  isInCall,
  allParticipants,
  activeSharerName,
  formattedTime,
  toggleMute,
  toggleScreenShare,
  changePeerVolume,
  leaveCall,
  startWatchParty,
  startTabletop,
  toggleWatchPartyMinimized,
  toggleTabletopMinimized,
} = useCallStore()

// const linkCopied = ref(false)
const isCarouselCollapsed = ref(false)
const videoElRef = ref<HTMLVideoElement | null>(null)
const screenPlayerRef = ref<HTMLElement | null>(null)
const soundpadOpen = ref(false)
const voiceChangerOpen = ref(false)
const addVideoOpen = ref(false)
const voiceChangerActive = computed(() => profile.value?.audio.voiceChangerEnabled === true)

// const hasStageMedia = computed(() =>
//   Boolean(
//     callState.activeScreenStream
//     || (callState.watchParty && !callState.isWatchPartyMinimized),
//   ),
// )

const gridClass = computed(() => {
  const extraWp = callState.watchParty && callState.isWatchPartyMinimized
    ? 1
    : 0
  const extraTt = callState.tabletop && callState.isTabletopMinimized
    ? 1
    : 0
  const count = allParticipants.value.length + extraWp + extraTt

  if (count === 1)
    return 'call-grid--1'
  if (count === 2)
    return 'call-grid--2'
  if (count <= 4)
    return 'call-grid--3-4'
  return 'call-grid--5-plus'
})

// --- Контекстное меню по правому клику ---
const contextMenuOpen = ref(false)
const menuPos = ref({ x: 0, y: 0 })
const selectedPeerId = ref<string | null>(null)

const selectedPeer = computed(() => {
  if (!selectedPeerId.value)
    return null
  return allParticipants.value.find(p => p.peerId === selectedPeerId.value) ?? null
})

function handleCardContextMenu(e: MouseEvent, participant: CallParticipant) {
  selectedPeerId.value = participant.peerId
  menuPos.value = {
    x: Math.min(e.clientX, window.innerWidth - 250),
    y: Math.min(e.clientY, window.innerHeight - 180),
  }
  contextMenuOpen.value = true
}

function onVolumeChange(val: number) {
  if (!selectedPeer.value)
    return
  changePeerVolume(selectedPeer.value.peerId, val)
}

const isSelectedPeerSaved = computed(() => {
  if (!selectedPeer.value?.userId)
    return false
  return peers.value.some(p => p.id === selectedPeer.value!.userId)
})

async function rememberPeer() {
  if (!selectedPeer.value?.userId)
    return
  await upsertPeer({
    id: selectedPeer.value.userId,
    nickname: selectedPeer.value.nickname,
    avatarId: selectedPeer.value.avatarId,
    lastSeen: Date.now(),
    customVolume: selectedPeer.value.volume,
  })
}

// async function copyInviteLink() {
//   if (!callState.roomId)
//     return
//   const url = new URL(`${window.location.origin}${window.location.pathname}`)
//   url.searchParams.set('room', callState.roomId)
//   if (callState.roomName) {
//     url.searchParams.set('name', callState.roomName)
//   }
//   await navigator.clipboard.writeText(url.toString())
//   linkCopied.value = true
//   setTimeout(() => (linkCopied.value = false), 2000)
// }

function toggleFullscreen() {
  if (!screenPlayerRef.value)
    return
  if (document.fullscreenElement) {
    document.exitFullscreen()
  }
  else {
    screenPlayerRef.value.requestFullscreen()
  }
}

watch(
  () => callState.isSharingScreen,
  (sharing) => {
    if (sharing)
      void openScreenAnnotationOverlay().catch(error => console.warn('[ScreenAnnotation] Ошибка оверлея:', error))
    else
      void closeScreenAnnotationOverlay()
  },
  { immediate: true },
)

onUnmounted(() => {
  void closeScreenAnnotationOverlay()
})

watch(
  [
    () => callState.activeScreenStream,
    videoElRef,
  ],
  ([stream, el]: any[]) => {
    if (el && el.srcObject !== stream) {
      el.srcObject = stream ?? null
    }
  },
  { immediate: true, flush: 'post' },
)
</script>

<template>
  <div class="call-view">
    <!-- Пустое состояние -->
    <div v-if="!isInCall" class="empty-stage">
      <h2>{{ t('call.no_active_call_or_chat') }}</h2>
      <p>{{ t('call.select_the_room_on_the_left_or_create_a_group_to_invite_your') }}</p>
    </div>

    <!-- Активный звонок -->
    <template v-else>
      <header class="call-topbar">
        <div class="call-topbar__info">
          <h3 class="call-topbar__title">
            {{ callState.roomName }}
          </h3>
          <span class="call-topbar__badge">{{ formattedTime }}</span>
          <span class="call-topbar__badge">{{ allParticipants.length }} {{ t('call.online') }}</span>
        </div>

        <!-- <UiButton size="sm" @click="copyInviteLink">
          <AppIcon v-if="linkCopied" name="check" size="14" />
          <AppIcon v-else name="link" size="14" />
          {{ linkCopied ? 'Ссылка скопирована' : 'Пригласить' }}
        </UiButton> -->
      </header>

      <div v-if="callState.errorMsg" class="call-error">
        {{ callState.errorMsg }}
      </div>

      <div
        v-if="callState.watchParty"
        :class="callState.isWatchPartyMinimized ? 'wp-background-host' : 'screen-stage'"
      >
        <div
          v-if="!callState.isWatchPartyMinimized && !isCarouselCollapsed"
          class="participants-carousel"
        >
          <ParticipantCard
            v-for="person in allParticipants"
            :key="person.peerId"
            :participant="person"
            compact
            @contextmenu="handleCardContextMenu"
          />
        </div>

        <WatchPartyPlayer>
          <template #controls>
            <UiButton size="sm" variant="ghost" @click="isCarouselCollapsed = !isCarouselCollapsed">
              <AppIcon :name="isCarouselCollapsed ? 'chevron-down' : 'chevron-up'" :size="14" />
              {{ isCarouselCollapsed ? t('groups.participants') : t('layout.collapse') }}
            </UiButton>
            <UiButton size="sm" variant="ghost" @click="toggleWatchPartyMinimized">
              <AppIcon name="minimize" :size="14" />
              {{ t('call.to_the_background') }}
            </UiButton>
            <UiButton size="sm" variant="secondary" @click="addVideoOpen = true">
              <AppIcon name="repeat" :size="14" />
              {{ t('call.other_video') }}
            </UiButton>
          </template>
        </WatchPartyPlayer>
      </div>

      <template v-if="!callState.watchParty || callState.isWatchPartyMinimized">
        <div v-if="callState.activeScreenStream" class="screen-stage">
          <div v-if="!isCarouselCollapsed" class="participants-carousel">
            <ParticipantCard
              v-for="person in allParticipants"
              :key="person.peerId"
              :participant="person"
              compact
              @contextmenu="handleCardContextMenu"
            />
          </div>

          <div ref="screenPlayerRef" class="screen-player">
            <div class="screen-player__bar">
              <span>{{ t('call.stream') }} <strong>{{ activeSharerName }}</strong></span>
              <div class="screen-player__actions">
                <UiButton size="sm" variant="ghost" @click="isCarouselCollapsed = !isCarouselCollapsed">
                  <AppIcon :name="isCarouselCollapsed ? 'chevron-down' : 'chevron-up'" :size="14" />
                  {{ isCarouselCollapsed ? t('call.show_participants') : t('call.collapse_participants') }}
                </UiButton>
                <UiButton size="sm" variant="ghost" @click="toggleFullscreen">
                  <AppIcon name="maximize" :size="14" />
                </UiButton>
              </div>
            </div>

            <div class="screen-player__viewport">
              <video
                ref="videoElRef"
                class="screen-player__video"
                autoplay
                playsinline
                :muted="callState.activeSharerId === callState.myPeerId"
              />
              <ScreenAnnotationCanvas
                :key="callState.activeSharerId ?? 'screen'"
                :sharer-id="callState.activeSharerId"
                :video-element="videoElRef"
              />
            </div>
            <!-- :srcObject.prop="callState.activeScreenStream" -->
          </div>
        </div>
        <template v-if="callState.tabletop && !callState.isTabletopMinimized">
          <div v-if="!isCarouselCollapsed" class="participants-carousel">
            <ParticipantCard
              v-for="person in allParticipants"
              :key="person.peerId"
              :participant="person"
              compact
              @contextmenu="handleCardContextMenu"
            />
          </div>
          <div class="tabletop-screen">
            <TabletopStage />
          </div>
        </template>

        <div v-else-if="!callState.activeScreenStream" class="call-grid" :class="gridClass">
          <ParticipantCard
            v-for="person in allParticipants"
            :key="person.peerId"
            :participant="person"
            @contextmenu="handleCardContextMenu"
          />
          <WatchPartyMiniCard v-if="callState.watchParty && callState.isWatchPartyMinimized" />
          <TableTopMiniCard v-if="callState.tabletop && callState.isTabletopMinimized" />
        </div>
      </template>

      <footer class="call-controls">
        <UiButton
          :variant="callState.isMuted ? 'danger' : 'secondary'"
          @click="toggleMute"
        >
          <AppIcon v-if="callState.isMuted" name="mic-off" size="18" />
          <AppIcon v-else name="mic" size="18" />

          {{ callState.isMuted ? t('call.turn_on_microphone') : t('call.microphone') }}
        </UiButton>

        <UiButton
          :variant="callState.tabletop ? 'primary' : 'secondary'"
          @click="callState.tabletop ? toggleTabletopMinimized() : startTabletop()"
        >
          <AppIcon name="dices" :size="18" />
          {{ t('settings.tabletop.title') }}
        </UiButton>

        <UiButton
          :variant="callState.watchParty ? 'primary' : 'secondary'"
          @click="addVideoOpen = true"
        >
          <AppIcon name="tv" :size="18" />
          {{ t('call.video') }}
        </UiButton>

        <UiButton
          :variant="callState.isSharingScreen ? 'primary' : 'secondary'"
          :disabled="Boolean(callState.activeSharerId && callState.activeSharerId !== callState.myPeerId)"
          @click="toggleScreenShare"
        >
          <AppIcon v-if="callState.isSharingScreen" name="monitor-off" size="18" />
          <AppIcon v-else name="monitor" size="18" />

          {{ callState.isSharingScreen ? t('call.freeze_screen') : t('call.screen') }}
        </UiButton>
        <UiButton
          :variant="voiceChangerActive ? 'primary' : 'secondary'"
          :title="t('call.voice_changer')"
          @click="voiceChangerOpen = true"
        >
          <AppIcon name="audio-lines" :size="18" />
          {{ t('call.voice_changer') }}
        </UiButton>
        <UiButton variant="secondary" @click="soundpadOpen = true">
          <AppIcon name="party-popper" size="18" />
        </UiButton>
        <UiButton variant="danger" @click="leaveCall">
          <AppIcon name="phone-off" size="18" />
          {{ t('call.log_out') }}
        </UiButton>
      </footer>
    </template>

    <UiDialog
      v-model="contextMenuOpen"
      mode="popup"
      :x="menuPos.x"
      :y="menuPos.y"
    >
      <div v-if="selectedPeer" class="peer-popup">
        <div class="peer-popup__name">
          {{ selectedPeer.nickname }}
        </div>

        <UiSlider
          :model-value="selectedPeer.volume"
          :label="t('call.volume')"
          :min="0"
          :max="200"
          @update:model-value="onVolumeChange"
        />

        <UiButton
          size="sm"
          block
          :variant="isSelectedPeerSaved ? 'ghost' : 'primary'"
          :disabled="isSelectedPeerSaved || !selectedPeer.userId"
          @click="rememberPeer"
        >
          <AppIcon v-if="isSelectedPeerSaved" name="check" size="14" />
          <AppIcon v-else name="user-round-plus" size="14" />
          {{ isSelectedPeerSaved ? t('call.on_the_friends_list') : t('call.remember') }}
        </UiButton>
      </div>
    </UiDialog>
    <SoundpadModal v-model="soundpadOpen" />
    <VoiceChangerModal v-model="voiceChangerOpen" />
    <AddVideoModal v-model="addVideoOpen" @start="startWatchParty" />
  </div>
</template>

<style scoped>
.call-view {
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: var(--space-md);
  gap: var(--space-md);
  min-height: 0;
}

.empty-stage {
  margin: auto;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
}

.empty-stage h2 {
  font-size: var(--text-xl);
  color: var(--text-primary);
}

.empty-stage p {
  font-size: var(--text-sm);
  color: var(--text-secondary);
  margin-bottom: var(--space-sm);
}

.call-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: var(--space-sm);
  border-bottom: 1px solid var(--border-color);
}

.call-topbar__info {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.call-topbar__title {
  font-size: var(--text-md);
  font-weight: 600;
}

.call-topbar__badge {
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
  color: var(--text-secondary);
  background-color: var(--bg-surface);
  padding: 2px 8px;
  border-radius: var(--radius-full);
  border: 1px solid var(--border-color);
}

.call-error {
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  background-color: color-mix(in srgb, var(--status-danger) 15%, transparent);
  color: var(--status-danger);
  font-size: var(--text-sm);
}

/* Режим стрима */
.screen-stage {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  min-height: 0;
}

.participants-carousel {
  display: flex;
  gap: var(--space-sm);
  overflow-x: auto;
  padding-bottom: 4px;
  flex-shrink: 0;
}

.screen-player {
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: #000;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  overflow: hidden;
  min-height: 0;
}

.screen-player__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 12px;
  background-color: var(--bg-surface);
  border-bottom: 1px solid var(--border-color);
  font-size: var(--text-xs);
}

.screen-player__actions {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.screen-player:fullscreen {
  width: 100vw;
  height: 100vh;
  border: 0;
  border-radius: 0;
}

.screen-player__viewport {
  position: relative;
  display: flex;
  flex: 1;
  min-height: 0;
  background-color: #000;
}

.screen-player__video {
  flex: 1;
  width: 100%;
  height: 100%;
  object-fit: contain;
  min-height: 0;
}
/* Адаптивная сетка */
.call-grid {
  flex: 1;
  display: grid;
  gap: var(--space-md);
  min-height: 0;
}
.call-grid--1 {
  grid-template-columns: 1fr;
}
.call-grid--2 {
  grid-template-columns: repeat(2, 1fr);
}
.call-grid--3-4 {
  grid-template-columns: repeat(2, 1fr);
  grid-auto-rows: 1fr;
}
.call-grid--5-plus {
  grid-template-columns: repeat(6, 1fr);
  grid-auto-rows: minmax(140px, 1fr);
}
.call-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-md);
  padding-top: var(--space-sm);
}
.peer-popup {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}
.peer-popup__name {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--text-primary);
  border-bottom: 1px solid var(--border-color);
  padding-bottom: 6px;
}
.wp-background-host {
  position: fixed;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: -1;
}

.tabletop-screen {
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: #000;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  overflow: hidden;
  min-height: 0;
}
</style>
