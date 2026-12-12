import { computed, ref } from 'vue'

export type ActiveScreen = 'call' | 'settings' | 'create-room'

const currentScreen = ref<ActiveScreen>('call')

export function useNavigationStore() {
  const screen = computed(() => currentScreen.value)

  function openCall() {
    currentScreen.value = 'call'
  }

  function openSettings() {
    currentScreen.value = 'settings'
  }

  function openCreateRoom() {
    currentScreen.value = 'create-room'
  }

  return {
    screen,
    openCall,
    openSettings,
    openCreateRoom,
  }
}
