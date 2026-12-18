import { computed, ref } from 'vue'

export type ActiveScreen = 'call' | 'chat' | 'dm' | 'settings' | 'group-settings' | 'about' | 'pack-editor'

const currentScreen = ref<ActiveScreen>('call')
const editingGroupId = ref<string | null>(null)

export function useNavigationStore() {
  const screen = computed(() => currentScreen.value)
  const targetGroupId = computed(() => editingGroupId.value)

  function openCall() {
    currentScreen.value = 'call'
  }

  function openChat() {
    currentScreen.value = 'chat'
  }

  function openDm() {
    currentScreen.value = 'dm'
  }

  function openSettings() {
    currentScreen.value = 'settings'
  }
  function openAbout() {
    currentScreen.value = 'about'
  }

  function openTabletopPackEditor() {
    currentScreen.value = 'pack-editor'
  }

  function openGroupSettings(groupId: string | null = null) {
    editingGroupId.value = groupId
    currentScreen.value = 'group-settings'
  }

  return {
    screen,
    targetGroupId,
    openCall,
    openChat,
    openDm,
    openSettings,
    openGroupSettings,
    openAbout,
    openTabletopPackEditor,
  }
}
