<script setup vapor lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useCallStore } from '@/store/useCallStore'

const {
  state: callState,
  toggleTabletopMinimized,
  stopTabletop,
} = useCallStore()
</script>

<template>
  <div v-if="callState.tabletop" class="tabletop-stage">
    <header class="tabletop-stage__bar">
      <div class="tabletop-stage__info">
        <AppIcon name="dices" :size="16" />
        <span class="tabletop-stage__title">{{ callState.tabletop.title }}</span>
      </div>

      <div class="tabletop-stage__actions">
        <slot name="controls" />
        <UiButton size="sm" variant="ghost" @click="toggleTabletopMinimized">
          <AppIcon name="minimize2" :size="14" />
          Свернуть
        </UiButton>
        <UiButton size="sm" variant="danger" @click="stopTabletop">
          <AppIcon name="x" :size="14" />
          Закрыть стол
        </UiButton>
      </div>
    </header>

    <!-- Слот под будущий рендерер (4 слоя canvas) -->
    <div class="tabletop-stage__canvas-slot">
      <slot>
        <div class="tabletop-stage__placeholder">
          <AppIcon name="layers" :size="32" />
          <span>Слот игрового поля (Canvas)</span>
        </div>
      </slot>
    </div>
  </div>
</template>

<style scoped>
.tabletop-stage {
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: var(--bg-surface);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  overflow: hidden;
  min-height: 0;
}

.tabletop-stage__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  padding: 6px 12px;
  background-color: var(--bg-surface);
  border-bottom: 1px solid var(--border-color);
  font-size: var(--text-xs);
}

.tabletop-stage__info {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  color: var(--text-primary);
}

.tabletop-stage__title {
  font-weight: 600;
}

.tabletop-stage__actions {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.tabletop-stage__canvas-slot {
  position: relative;
  flex: 1;
  width: 100%;
  height: 100%;
  background-color: var(--bg-page);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.tabletop-stage__placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
  color: var(--text-muted);
  font-size: var(--text-sm);
}
</style>
