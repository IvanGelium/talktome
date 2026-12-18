import { reactive } from 'vue'

export type ToastKind = 'info' | 'success' | 'error'

export interface ToastMessage {
  id: number
  message: string
  kind: ToastKind
}

const toasts = reactive<ToastMessage[]>([])
let nextToastId = 1

export function useToast() {
  function show(message: string, kind: ToastKind = 'info', duration = 3500): number {
    const id = nextToastId++
    toasts.push({ id, message, kind })
    if (duration > 0) {
      setTimeout(dismiss, duration, id)
    }
    return id
  }

  function dismiss(id: number): void {
    const index = toasts.findIndex(toast => toast.id === id)
    if (index !== -1)
      toasts.splice(index, 1)
  }

  return { toasts, show, dismiss }
}
