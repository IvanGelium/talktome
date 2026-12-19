<script setup vapor lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import { useCallStore } from '@/features/call/store'
import { t } from '@/i18n'

const {
  state: callState,
  updateWatchPartyState,
  toggleWatchPartyMinimized,
} = useCallStore()

function togglePlayPause() {
  const wp = callState.watchParty
  if (!wp)
    return

  // Вычисляем текущую позицию, чтобы не сбить тайминг при паузе/старте из мини-режима
  const elapsedSec = wp.isPlaying
    ? (Date.now() - wp.updatedAt) / 1000
    : 0
  const exactTime = wp.currentTime + elapsedSec * wp.playbackRate

  updateWatchPartyState({
    ...wp,
    isPlaying: !wp.isPlaying,
    currentTime: exactTime,
    bufferingPeerId: undefined,
    updatedAt: Date.now(),
  })
}
</script>

<template>
  <div
    v-if="callState.watchParty"
    class="wp-mini-card"
    :class="{ 'wp-mini-card--playing': callState.watchParty.isPlaying }"
    :title="t('call.click_to_expand_player')"
    @click="toggleWatchPartyMinimized"
  >
    <div class="wp-mini-card__icon-wrap">
      <AppIcon name="eighth-notes" :size="28" />
    </div>

    <div class="wp-mini-card__controls" @click.stop>
      <button
        type="button"
        class="wp-mini-card__btn"
        :title="callState.watchParty.isPlaying ? t('call.pause') : t('call.continue')"
        @click="togglePlayPause"
      >
        <AppIcon :name="callState.watchParty.isPlaying ? 'circle-pause' : 'circle-play'" :size="16" />
      </button>
      <button
        type="button"
        class="wp-mini-card__btn"
        :title="t('call.expand_video')"
        @click="toggleWatchPartyMinimized"
      >
        <AppIcon name="maximize" :size="16" />
      </button>
    </div>

    <div class="wp-mini-card__badge">
      <span class="wp-mini-card__title">{{ callState.watchParty.title }}</span>
    </div>
  </div>
</template>

<style scoped>
.wp-mini-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-sm);
  background-color: var(--bg-surface);
  border: 2px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: var(--space-md);
  min-height: 140px;
  cursor: pointer;
  user-select: none;
  box-shadow: var(--shadow-sm);
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast);
}

.wp-mini-card:hover {
  background-color: var(--bg-surface-hover);
  border-color: var(--primary);
}

.wp-mini-card--playing {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px var(--primary-subtle);
}

.wp-mini-card__icon-wrap {
  width: 64px;
  height: 64px;
  border-radius: var(--radius-full);
  background-color: var(--primary-subtle);
  color: var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.wp-mini-card__controls {
  display: flex;
  gap: var(--space-xs);
  margin-bottom: 20px;
}

.wp-mini-card__btn {
  width: 30px;
  height: 30px;
  border-radius: var(--radius-full);
  border: 1px solid var(--border-color);
  background-color: var(--bg-page);
  color: var(--text-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color var(--transition-fast);
}

.wp-mini-card__btn:hover {
  background-color: var(--primary);
  color: #ffffff;
  border-color: var(--primary);
}

.wp-mini-card__badge {
  position: absolute;
  bottom: var(--space-sm);
  left: var(--space-sm);
  right: var(--space-sm);
  padding: 4px 10px;
  border-radius: var(--radius-md);
  background-color: color-mix(in srgb, var(--bg-page) 85%, transparent);
  backdrop-filter: blur(8px);
  font-size: var(--text-xs);
  font-weight: 500;
  color: var(--text-primary);
  text-align: center;
}

.wp-mini-card__title {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
