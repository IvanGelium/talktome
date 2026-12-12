import { useIntervalFn } from '@vueuse/core'
import { computed, readonly, ref } from 'vue'

export function useCallTimer() {
  const elapsed = ref(0)
  let startTime = 0

  const { pause, resume, isActive } = useIntervalFn(
    () => {
      elapsed.value = Date.now() - startTime
    },
    250,
    { immediate: false },
  )

  const formattedTime = computed(() => {
    const totalSeconds = Math.floor(elapsed.value / 1000)
    const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0')
    const mins = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0')
    const secs = String(totalSeconds % 60).padStart(2, '0')

    return `${hours === '00'
      ? ''
      : `${hours}:`}${mins}:${secs}`
  })

  function startTimer() {
    if (isActive.value)
      return
    elapsed.value = 0
    startTime = Date.now() - elapsed.value
    resume()
  }

  function pauseTimer() {
    pause()
  }

  function resetTimer() {
    pause()
    elapsed.value = 0
    startTime = 0
  }

  return {
    elapsed: readonly(elapsed),
    formattedTime,
    isTimerActive: readonly(isActive),
    startTimer,
    pauseTimer,
    resetTimer,
  }
}
