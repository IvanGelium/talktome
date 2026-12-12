<script setup vapor lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import IdbImage from '@/components/ui/IdbImage.vue'

export interface CallParticipant {
  peerId: string // Временный ID пира в Trystero
  userId: string // Постоянный UUID пользователя
  nickname: string
  avatarId: string
  isSpeaking: boolean
  isMuted: boolean
  volume: number // Локальная громкость 0..200%
  isLocal?: boolean
}

const props = defineProps<{
  participant: CallParticipant
  compact?: boolean // Режим компактной карточки в верхней карусели при стриме
}>()

const emit = defineEmits<{
  contextmenu: [event: MouseEvent, participant: CallParticipant]
}>()

function onRightClick(e: MouseEvent) {
  if (props.participant.isLocal)
    return // На себе меню громкости не открываем
  emit('contextmenu', e, props.participant)
}
</script>

<template>
  <div
    class="participant-card"
    :class="{
      'participant-card--speaking': participant.isSpeaking && !participant.isMuted,
      'participant-card--compact': compact,
    }"
    @contextmenu.prevent.stop="onRightClick"
  >
    <div class="participant-card__avatar">
      <IdbImage :file-key="participant.avatarId" store-type="assets" />
    </div>

    <div class="participant-card__badge">
      <span class="participant-card__name">
        {{ participant.nickname }}
        <span v-if="participant.isLocal" class="participant-card__you">(Вы)</span>
      </span>
      <AppIcon v-if="participant.isMuted" class="participant-card__muted-icon" name="MicOff" size="14" />
    </div>
  </div>
</template>

<style scoped>
.participant-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: var(--bg-surface);
  border: 2px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: var(--space-md);
  min-height: 140px;
  user-select: none;
  box-shadow: var(--shadow-sm);
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

.participant-card:hover {
  background-color: var(--bg-surface-hover);
}

.participant-card--speaking {
  border-color: var(--status-success);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--status-success) 25%, transparent);
}

.participant-card--compact {
  min-height: 84px;
  min-width: 140px;
  padding: var(--space-sm) var(--space-md);
  flex-shrink: 0;
}

.participant-card__avatar {
  width: 72px;
  height: 72px;
  border-radius: var(--radius-full);
  overflow: hidden;
  border: 2px solid var(--border-color);
}

.participant-card--compact .participant-card__avatar {
  width: 40px;
  height: 40px;
}

.participant-card__badge {
  position: absolute;
  bottom: var(--space-sm);
  left: var(--space-sm);
  right: var(--space-sm);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-xs);
  padding: 4px 10px;
  border-radius: var(--radius-md);
  background-color: color-mix(in srgb, var(--bg-page) 85%, transparent);
  backdrop-filter: blur(8px);
  font-size: var(--text-xs);
  font-weight: 500;
  color: var(--text-primary);
}

.participant-card__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.participant-card__you {
  color: var(--text-muted);
}

.participant-card__muted-icon {
  color: var(--status-danger);
  flex-shrink: 0;
}
</style>
