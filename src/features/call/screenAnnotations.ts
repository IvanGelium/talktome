import type { ScreenAnnotationPacket } from '@/types/call'
import { emit } from '@tauri-apps/api/event'

type ScreenAnnotationListener = (packet: ScreenAnnotationPacket) => void

const listeners = new Set<ScreenAnnotationListener>()

export function subscribeScreenAnnotation(listener: ScreenAnnotationListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function notifyScreenAnnotationListeners(packet: ScreenAnnotationPacket): void {
  for (const listener of [...listeners])
    listener(packet)
}

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

function mirrorToTauriOverlay(packet: ScreenAnnotationPacket): void {
  if (!isTauriRuntime())
    return
  void emit('screen-annotation', packet).catch((error) => {
    console.warn('[ScreenAnnotation] Не удалось отправить штрих в Tauri-оверлей:', error)
  })
}

/** Входящий сетевой пакет: обновляет локальный оверлей и зеркалит его в Tauri-оверлей. */
export function publishScreenAnnotation(packet: ScreenAnnotationPacket): void {
  notifyScreenAnnotationListeners(packet)
  mirrorToTauriOverlay(packet)
}

/** Собственный локальный штрих: в этом окне его уже нарисовал локальный pointer-обработчик. */
export function broadcastLocalScreenAnnotation(packet: ScreenAnnotationPacket): void {
  mirrorToTauriOverlay(packet)
}

/** Событие из Tauri-окна-оверлея: только для локального canvas этого окна, без эха обратно. */
export function injectScreenAnnotation(packet: ScreenAnnotationPacket): void {
  notifyScreenAnnotationListeners(packet)
}
