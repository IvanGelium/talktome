<script setup vapor lang="ts">
import type { IVideoPlayerAdapter, WatchPartySyncState } from '@/services/videoProviders'
import { onMounted, onUnmounted, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useCallStore } from '@/features/call/store'
import { t } from '@/i18n'
import { YouTubePlayerAdapter } from '@/services/videoplayers/youtubeAdapter'

const {
  state: callState,
  updateWatchPartyState,
  stopWatchParty,
} = useCallStore()

const containerRef = ref<HTMLElement | null>(null)
const hasJoined = ref(false)
const isPlayerReady = ref(false)

let adapter: IVideoPlayerAdapter | null = null
let isRemoteSyncing = false // Блокирует отправку событий при программной синхронизации

// Вычисляем реальное текущее время видео с учетом прошедших секунд с момента обновления
function getExpectedTime(wp: WatchPartySyncState): number {
  if (!wp.isPlaying)
    return wp.currentTime
  const elapsedSec = (Date.now() - wp.updatedAt) / 1000
  return wp.currentTime + elapsedSec * wp.playbackRate
}

// Применяем входящее состояние к локальному плееру
function applySyncState(wp: WatchPartySyncState) {
  if (!adapter || !isPlayerReady.value || !hasJoined.value)
    return

  isRemoteSyncing = true

  adapter.setPlaybackRate(wp.playbackRate)

  const targetTime = getExpectedTime(wp)
  const localTime = adapter.getCurrentTime()

  if (Math.abs(localTime - targetTime) > 1.5) {
    adapter.seekTo(targetTime)
  }

  if (wp.isPlaying && !wp.bufferingPeerId) {
    adapter.play()
  }
  else {
    adapter.pause()
  }

  setTimeout(() => {
    isRemoteSyncing = false
  }, 350)
}

let bufferingTimer: number | null = null

function clearBufferingTimer() {
  if (bufferingTimer !== null) {
    window.clearTimeout(bufferingTimer)
    bufferingTimer = null
  }
}

async function initPlayer(wp: WatchPartySyncState) {
  if (!containerRef.value)
    return
  adapter?.destroy()
  isPlayerReady.value = false

  // Хост, запустивший видео, присоединяется автоматически; остальным нужен клик
  hasJoined.value = wp.hostPeerId === callState.myPeerId

  // Фабрика адаптеров (сюда потом легко добавить 'vk' | 'rutube')
  adapter = new YouTubePlayerAdapter()

  await adapter.mount(containerRef.value, wp.videoId, {
    onReady: () => {
      isPlayerReady.value = true
      if (hasJoined.value && callState.watchParty) {
        applySyncState(callState.watchParty)
      }
    },
    onPlay: (currentTime) => {
      if (isRemoteSyncing || !hasJoined.value || !callState.watchParty)
        return
      updateWatchPartyState({
        ...callState.watchParty,
        isPlaying: true,
        currentTime,
        bufferingPeerId: undefined,
        updatedAt: Date.now(),
      })
    },
    onPause: (currentTime) => {
      if (isRemoteSyncing || !hasJoined.value || !callState.watchParty)
        return
      updateWatchPartyState({
        ...callState.watchParty,
        isPlaying: false,
        currentTime,
        updatedAt: Date.now(),
      })
    },
    onRateChange: (playbackRate) => {
      if (isRemoteSyncing || !hasJoined.value || !callState.watchParty)
        return
      updateWatchPartyState({
        ...callState.watchParty,
        playbackRate,
        currentTime: adapter?.getCurrentTime() ?? callState.watchParty.currentTime,
        updatedAt: Date.now(),
      })
    },
    onBufferingStart: () => {
      if (isRemoteSyncing || !hasJoined.value || !callState.watchParty)
        return
      clearBufferingTimer()
      bufferingTimer = window.setTimeout(() => {
        if (!callState.watchParty || isRemoteSyncing)
          return
        updateWatchPartyState({
          ...callState.watchParty,
          isPlaying: false,
          currentTime: adapter?.getCurrentTime() ?? callState.watchParty.currentTime,
          bufferingPeerId: callState.myPeerId ?? 'peer',
          updatedAt: Date.now(),
        })
      }, 1500)
    },
    onBufferingEnd: (currentTime) => {
      clearBufferingTimer()
      if (isRemoteSyncing || !hasJoined.value || !callState.watchParty)
        return
      if (callState.watchParty.bufferingPeerId === callState.myPeerId) {
        updateWatchPartyState({
          ...callState.watchParty,
          isPlaying: true,
          currentTime,
          bufferingPeerId: undefined,
          updatedAt: Date.now(),
        })
      }
    },
  })
}

function joinWatching() {
  hasJoined.value = true
  if (callState.watchParty) {
    applySyncState(callState.watchParty)
  }
}

// Следим за сменой видео (videoId)
watch(
  () => callState.watchParty?.videoId,
  (newId) => {
    if (newId && callState.watchParty) {
      initPlayer(callState.watchParty)
    }
  },
)

// Следим за изменениями состояния (пауза, перемотка, скорость, буферизация)
watch(
  () => callState.watchParty,
  (wp) => {
    if (wp && isPlayerReady.value) {
      applySyncState(wp)
    }
  },
  { deep: true },
)

onMounted(() => {
  if (callState.watchParty) {
    initPlayer(callState.watchParty)
  }
})

onUnmounted(() => {
  adapter?.destroy()
})
</script>

<template>
  <div v-if="callState.watchParty" class="wp-player">
    <div class="wp-player__bar">
      <div class="wp-player__info">
        <AppIcon name="tv" :size="15" />
        <span class="wp-player__title">{{ callState.watchParty.title }}</span>
        <span
          v-if="callState.watchParty.bufferingPeerId"
          class="wp-player__buffering"
          :title="t('call.click_to_force_unpause')"
          @click="updateWatchPartyState({ ...callState.watchParty, isPlaying: true, bufferingPeerId: undefined, updatedAt: Date.now() })"
        >
          {{ t('call.buffering_reset') }} </span>
      </div>

      <div class="wp-player__actions">
        <slot name="controls" />
        <UiButton size="sm" variant="danger" @click="stopWatchParty">
          <AppIcon name="x" :size="14" />
          {{ t('common.close') }}
        </UiButton>
      </div>
    </div>

    <div class="wp-player__stage">
      <div ref="containerRef" class="wp-player__iframe-host" />

      <!-- Оверлей присоединения для гостей (разблокирует звук в браузере) -->
      <div v-if="!hasJoined" class="wp-player__join-overlay">
        <h3>{{ t('call.co_browsing') }}</h3>
        <p>{{ callState.watchParty.title }}</p>
        <UiButton variant="primary" @click="joinWatching">
          <AppIcon name="play" :size="16" />
          {{ t('call.join_viewing') }}
        </UiButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wp-player {
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: #000;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  overflow: hidden;
  min-height: 0;
}

.wp-player__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  padding: 6px 12px;
  background-color: var(--bg-surface);
  border-bottom: 1px solid var(--border-color);
  font-size: var(--text-xs);
}

.wp-player__info {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  min-width: 0;
}

.wp-player__title {
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wp-player__buffering {
  color: var(--status-warning);
  white-space: nowrap;
}

.wp-player__actions {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  flex-shrink: 0;
}

.wp-player__stage {
  position: relative;
  flex: 1;
  width: 100%;
  height: 100%;
  min-height: 0;
}

.wp-player__iframe-host {
  width: 100%;
  height: 100%;
}

.wp-player__iframe-host :deep(iframe) {
  display: block;
  width: 100%;
  height: 100%;
  border: none;
}

.wp-player__join-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-sm);
  background-color: rgba(15, 23, 36, 0.88);
  backdrop-filter: blur(8px);
  color: #ffffff;
  text-align: center;
  padding: var(--space-lg);
  z-index: 5;
}
</style>
