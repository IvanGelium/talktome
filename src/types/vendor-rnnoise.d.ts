export interface RnnoiseLoadOptions {
  url: string
  simdUrl?: string
}

export function loadRnnoise(
  options: RnnoiseLoadOptions,
  init?: RequestInit,
): Promise<ArrayBuffer>

export class RnnoiseWorkletNode extends AudioWorkletNode {
  constructor(
    context: BaseAudioContext,
    options: { wasmBinary: ArrayBuffer, maxChannels: number },
  )
  destroy(): void
}
