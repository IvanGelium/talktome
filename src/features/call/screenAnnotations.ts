import type { ScreenAnnotationPacket } from '@/types/call'

type ScreenAnnotationListener = (packet: ScreenAnnotationPacket) => void

const listeners = new Set<ScreenAnnotationListener>()

export function subscribeScreenAnnotation(listener: ScreenAnnotationListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function publishScreenAnnotation(packet: ScreenAnnotationPacket): void {
  for (const listener of [...listeners])
    listener(packet)
}
