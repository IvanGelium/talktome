declare module 'signalsmith-stretch' {
  export interface SignalsmithStretchConfigureOptions {
    blockMs?: number | null
    intervalMs?: number
    splitComputation?: boolean
    preset?: 'default' | 'cheaper'
  }

  export interface SignalsmithStretchScheduleOptions {
    active?: boolean
    output?: number
    input?: number
    rate?: number
    semitones?: number
    tonalityHz?: number
    formantSemitones?: number
    formantCompensation?: boolean
    formantBaseHz?: number
    loopStart?: number
    loopEnd?: number
  }

  export interface SignalsmithStretchNode extends AudioWorkletNode {
    configure: (options: SignalsmithStretchConfigureOptions) => Promise<void>
    schedule: (options: SignalsmithStretchScheduleOptions, adjustPrevious?: boolean) => Promise<void>
    latency: () => Promise<number>
    start: (when?: number | SignalsmithStretchScheduleOptions, offset?: number, duration?: number, rate?: number, semitones?: number) => Promise<void>
    stop: (when?: number) => Promise<void>
    setUpdateInterval: (seconds: number, callback?: (value: number) => void) => Promise<void>
  }

  export default function SignalsmithStretch(
    audioContext: AudioContext,
    options?: AudioWorkletNodeOptions,
  ): Promise<SignalsmithStretchNode>
}
