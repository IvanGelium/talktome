<script setup vapor lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useChatStore } from '@/features/chat/store'
import { useDirectSession } from '@/features/direct/session'
import { t } from '@/i18n'
import { useNavigationStore } from '@/store/useNavigationStore'
import { useUserStore } from '@/store/useUserStore'

const directSession = useDirectSession()
const chatStore = useChatStore()
const userStore = useUserStore()
const { openDm } = useNavigationStore()

const state = directSession.state

const peerName = computed(() => {
  const friendId = state.activeFriendId
  if (!friendId)
    return t('call.member')
  return userStore.peers.value.find(peer => peer.id === friendId)?.nickname
    ?? `User_${friendId.slice(0, 6)}`
})

const incomingName = computed(() => state.incomingCallFrom?.nickname ?? t('call.member'))

async function acceptIncomingCall() {
  await directSession.acceptDirectCall()
}

async function openCurrentChat() {
  if (!state.activeFriendId)
    return
  if (await chatStore.openDirectChat(state.activeFriendId))
    openDm()
}
</script>

<template>
  <div
    v-if="state.callStatus !== 'idle' || state.errorMsg"
    class="direct-call-bar"
    :class="{
      'direct-call-bar--ringing': state.callStatus === 'ringing',
      'direct-call-bar--error': state.errorMsg && state.callStatus === 'idle',
    }"
    :role="state.callStatus === 'ringing' ? 'alert' : 'status'"
    aria-live="polite"
  >
    <div v-if="state.callStatus === 'ringing'" class="direct-call-bar__info">
      <span class="direct-call-bar__icon direct-call-bar__icon--ringing">
        <AppIcon name="phone" :size="18" />
      </span>
      <div>
        <strong>{{ t('call.incoming_call') }}</strong>
        <span>{{ incomingName }}</span>
      </div>
    </div>

    <div v-else-if="state.callStatus === 'in-call' || state.callStatus === 'calling'" class="direct-call-bar__info">
      <span class="direct-call-bar__icon">
        <AppIcon name="phone" :size="17" />
      </span>
      <div>
        <strong>{{ state.callStatus === 'calling' ? t('call.we_re_calling') : t('call.personal_call') }}</strong>
        <span>{{ peerName }}</span>
      </div>
    </div>

    <p v-if="state.errorMsg" class="direct-call-bar__error">
      {{ state.errorMsg }}
    </p>

    <div class="direct-call-bar__actions">
      <template v-if="state.callStatus === 'ringing'">
        <UiButton variant="primary" size="sm" @click="acceptIncomingCall">
          {{ t('call.accept') }}
        </UiButton>
        <UiButton variant="danger" size="sm" @click="directSession.endDirectCall(true)">
          {{ t('call.reject') }}
        </UiButton>
      </template>
      <template v-else-if="state.callStatus === 'calling' || state.callStatus === 'in-call'">
        <UiButton
          v-if="state.callStatus === 'in-call'"
          variant="secondary"
          size="sm"
          @click="openCurrentChat"
        >
          {{ t('call.open_chat') }}
        </UiButton>
        <UiButton variant="danger" size="sm" @click="directSession.endDirectCall(true)">
          {{ t('call.complete') }}
        </UiButton>
      </template>
    </div>
  </div>
</template>

<style scoped>
.direct-call-bar {
  position: fixed;
  top: 76px;
  right: 16px;
  z-index: 60;
  display: flex;
  max-width: min(520px, calc(100vw - 32px));
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background-color: var(--bg-surface);
  box-shadow: var(--shadow-md);
  font-size: var(--text-sm);
}

.direct-call-bar--ringing {
  border-color: var(--status-warning);
}

.direct-call-bar__info {
  display: flex;
  min-width: 150px;
  align-items: center;
  gap: 10px;
}

.direct-call-bar__info > div {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.direct-call-bar__info span {
  color: var(--text-secondary);
}

.direct-call-bar__icon {
  display: inline-flex;
  width: 34px;
  height: 34px;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-full);
  background-color: var(--primary-subtle);
  color: var(--primary);
}

.direct-call-bar__icon--ringing {
  color: var(--status-warning);
}

.direct-call-bar__error {
  flex-basis: 100%;
  margin: 0;
  color: var(--status-warning);
}

.direct-call-bar--error .direct-call-bar__error {
  color: var(--status-danger);
}

.direct-call-bar__actions {
  display: flex;
  margin-left: auto;
  gap: 8px;
}
</style>
