<script setup vapor lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import { useCallStore } from '@/features/call/store'
import { t } from '@/i18n'

const { state: callState, toggleTabletopMinimized } = useCallStore()
</script>

<template>
  <div
    v-if="callState.tabletop"
    class="tt-mini-card"
    :title="t('call.click_to_return_to_the_game_table')"
    @click="toggleTabletopMinimized"
  >
    <div class="tt-mini-card__icon-wrap">
      <AppIcon name="dices" :size="28" />
    </div>

    <div class="tt-mini-card__badge">
      <span class="tt-mini-card__title">{{ callState.tabletop.title }}</span>
    </div>
  </div>
</template>

<style scoped>
.tt-mini-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: var(--bg-surface);
  border: 2px solid var(--primary);
  border-radius: var(--radius-lg);
  padding: var(--space-md);
  min-height: 140px;
  cursor: pointer;
  user-select: none;
  box-shadow: var(--shadow-sm);
  transition: background-color var(--transition-fast);
}

.tt-mini-card:hover {
  background-color: var(--bg-surface-hover);
}

.tt-mini-card__icon-wrap {
  width: 64px;
  height: 64px;
  border-radius: var(--radius-full);
  background-color: var(--primary-subtle);
  color: var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.tt-mini-card__badge {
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

.tt-mini-card__title {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
