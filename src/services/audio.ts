import type { SignalsmithStretchNode } from 'signalsmith-stretch'
import { loadRnnoise, RnnoiseWorkletNode } from '@/thirdParty/vendor-rnnoise'

let audioCtx: AudioContext | null = null
let rawMicStream: MediaStream | null = null
let rnnoiseNode: any = null
let rnnoiseWasmBinary: ArrayBuffer | null = null
let isWorkletRegistered = false
let gainNode: GainNode | null = null
let destinationNode: MediaStreamAudioDestinationNode | null = null
let processedStream: MediaStream | null = null
let analyser: AnalyserNode | null = null
let meterRaf: number | null = null
let highpass: BiquadFilterNode | null = null
let compressor: DynamicsCompressorNode | null = null
let voiceChangerNode: SignalsmithStretchNode | null = null
let voiceChangerInputNode: AudioNode | null = null
let voiceChangerOutputNode: AudioNode | null = null
let voiceChangerConnected = false
let voiceBypassGainNode: GainNode | null = null
let voiceBypassEnabled = false
let voiceChangerModulePromise: Promise<typeof import('signalsmith-stretch')> | null = null
let voiceChangerApplyQueue: Promise<void> = Promise.resolve()

interface VoiceEffectsGraph {
  nodes: AudioNode[]
  output: AudioNode
  reverbSend: GainNode
  reverbWet: GainNode
  muffleDry: GainNode
  muffleWet: GainNode
  radioDry: GainNode
  radioWet: GainNode
  chorusDry: GainNode
  chorusWet: GainNode
  ringDry: GainNode
  ringWet: GainNode
  ringOscillator: OscillatorNode
  psychoWet: GainNode
  oscillators: OscillatorNode[]
}

let voiceEffectsGraph: VoiceEffectsGraph | null = null

export interface MicrophoneOptions {
  micId?: string
  micGain?: number // 0..2.0 (где 1.0 = 100%)
  useRnnoise?: boolean
  useCompressor?: boolean
  voiceChangerEnabled?: boolean
  voicePitchSemitones?: number
  voiceFormantSemitones?: number
  voiceReverbEnabled?: boolean
  voiceReverbStrength?: number
  voiceMuffleEnabled?: boolean
  voiceMuffleStrength?: number
  voiceRadioEnabled?: boolean
  voiceRadioStrength?: number
  voiceChorusEnabled?: boolean
  voiceChorusStrength?: number
  voiceRingModEnabled?: boolean
  voiceRingModStrength?: number
  voiceRingModFrequency?: number
  voicePsychoEchoEnabled?: boolean
  voicePsychoEchoStrength?: number
}

export interface VoiceChangerOptions {
  enabled: boolean
  pitchSemitones: number
  formantSemitones: number
}

export interface VoiceEffectsOptions {
  reverbEnabled: boolean
  reverbStrength: number
  muffleEnabled: boolean
  muffleStrength: number
  radioEnabled: boolean
  radioStrength: number
  chorusEnabled: boolean
  chorusStrength: number
  ringModEnabled: boolean
  ringModStrength: number
  ringModFrequency: number
  psychoEchoEnabled: boolean
  psychoEchoStrength: number
}

export interface MicrophoneLease {
  readonly stream: MediaStream
  onStreamChange: (listener: (stream: MediaStream) => void) => () => void
  release: () => void
}

interface MicrophoneLeaseState {
  listeners: Set<(stream: MediaStream) => void>
  unsubscribeLevel?: () => void
}

const microphoneLeases = new Set<MicrophoneLeaseState>()
const micLevelListeners = new Set<(level: number) => void>()
let microphoneInitPromise: Promise<void> | null = null

export async function getAudioDevices() {
  const devices = await navigator.mediaDevices.enumerateDevices()
  return {
    mics: devices.filter(d => d.kind === 'audioinput'),
    speakers: devices.filter(d => d.kind === 'audiooutput'),
  }
}

function voiceChangerOptionsFromMicrophoneOptions(options: MicrophoneOptions): VoiceChangerOptions {
  return {
    enabled: options.voiceChangerEnabled === true,
    pitchSemitones: options.voicePitchSemitones ?? 0,
    formantSemitones: options.voiceFormantSemitones ?? 0,
  }
}

function normalizeEffectStrength(value: number | undefined): number {
  return Number.isFinite(value)
    ? Math.max(0, Math.min(100, value!))
    : 60
}

function normalizeRingModFrequency(value: number | undefined): number {
  return Number.isFinite(value)
    ? Math.max(30, Math.min(300, value!))
    : 80
}

function voiceEffectsOptionsFromMicrophoneOptions(options: MicrophoneOptions): VoiceEffectsOptions {
  return {
    reverbEnabled: options.voiceReverbEnabled === true,
    reverbStrength: normalizeEffectStrength(options.voiceReverbStrength),
    muffleEnabled: options.voiceMuffleEnabled === true,
    muffleStrength: normalizeEffectStrength(options.voiceMuffleStrength),
    radioEnabled: options.voiceRadioEnabled === true,
    radioStrength: normalizeEffectStrength(options.voiceRadioStrength),
    chorusEnabled: options.voiceChorusEnabled === true,
    chorusStrength: normalizeEffectStrength(options.voiceChorusStrength),
    ringModEnabled: options.voiceRingModEnabled === true,
    ringModStrength: normalizeEffectStrength(options.voiceRingModStrength),
    ringModFrequency: normalizeRingModFrequency(options.voiceRingModFrequency),
    psychoEchoEnabled: options.voicePsychoEchoEnabled === true,
    psychoEchoStrength: normalizeEffectStrength(options.voicePsychoEchoStrength),
  }
}

function normalizeVoiceChangerOptions(options: VoiceChangerOptions): VoiceChangerOptions {
  const pitch = Number.isFinite(options.pitchSemitones)
    ? options.pitchSemitones
    : 0
  const formant = Number.isFinite(options.formantSemitones)
    ? options.formantSemitones
    : 0
  return {
    enabled: options.enabled,
    pitchSemitones: Math.max(-24, Math.min(24, pitch)),
    formantSemitones: Math.max(-12, Math.min(12, formant)),
  }
}

function createReverbImpulse(ctx: AudioContext, seconds = 1.8, decay = 2.4): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds)
  const impulse = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = impulse.getChannelData(0)
  for (let i = 0; i < length; i++) {
    const t = i / length
    const attack = Math.min(1, i / (ctx.sampleRate * 0.008))
    data[i] = (Math.random() * 2 - 1) * attack * (1 - t) ** decay
  }
  return impulse
}

function createRadioCurve() {
  const curve = new Float32Array(1024)
  for (let i = 0; i < curve.length; i++) {
    const x = (i * 2) / (curve.length - 1) - 1
    curve[i] = Math.tanh(3 * x)
  }
  return curve
}

function createVoiceEffectsGraph(ctx: AudioContext, input: AudioNode): VoiceEffectsGraph {
  const nodes: AudioNode[] = []
  const oscillators: OscillatorNode[] = []
  const track = <T extends AudioNode>(node: T): T => {
    nodes.push(node)
    return node
  }

  const reverbSend = track(ctx.createGain())
  const reverbWet = track(ctx.createGain())
  const reverbOut = track(ctx.createGain())
  reverbSend.gain.value = 0
  reverbWet.gain.value = 0
  const convolver = track(ctx.createConvolver())
  convolver.buffer = createReverbImpulse(ctx)

  input.connect(reverbOut)
  input.connect(reverbSend)
  reverbSend.connect(convolver)
  convolver.connect(reverbWet)
  reverbWet.connect(reverbOut)

  const muffleDry = track(ctx.createGain())
  const muffleWet = track(ctx.createGain())
  const muffleOut = track(ctx.createGain())
  muffleDry.gain.value = 1
  muffleWet.gain.value = 0
  const muffleLowpass = track(ctx.createBiquadFilter())
  muffleLowpass.type = 'lowpass'
  muffleLowpass.frequency.value = 700
  muffleLowpass.Q.value = 0.7
  const muffleResonance = track(ctx.createBiquadFilter())
  muffleResonance.type = 'peaking'
  muffleResonance.frequency.value = 320
  muffleResonance.Q.value = 1.2
  muffleResonance.gain.value = 6

  reverbOut.connect(muffleDry)
  muffleDry.connect(muffleOut)
  reverbOut.connect(muffleLowpass)
  muffleLowpass.connect(muffleResonance)
  muffleResonance.connect(muffleWet)
  muffleWet.connect(muffleOut)

  const radioDry = track(ctx.createGain())
  const radioWet = track(ctx.createGain())
  const radioOut = track(ctx.createGain())
  radioDry.gain.value = 1
  radioWet.gain.value = 0
  const radioHighpass = track(ctx.createBiquadFilter())
  radioHighpass.type = 'highpass'
  radioHighpass.frequency.value = 320
  radioHighpass.Q.value = 0.7
  const radioLowpass = track(ctx.createBiquadFilter())
  radioLowpass.type = 'lowpass'
  radioLowpass.frequency.value = 3200
  radioLowpass.Q.value = 0.7
  const radioPresence = track(ctx.createBiquadFilter())
  radioPresence.type = 'peaking'
  radioPresence.frequency.value = 1800
  radioPresence.Q.value = 1.2
  radioPresence.gain.value = 4
  const radioDrive = track(ctx.createGain())
  radioDrive.gain.value = 1.6
  const radioShaper = track(ctx.createWaveShaper())
  radioShaper.curve = createRadioCurve()
  radioShaper.oversample = '2x'

  muffleOut.connect(radioDry)
  radioDry.connect(radioOut)
  muffleOut.connect(radioHighpass)
  radioHighpass.connect(radioLowpass)
  radioLowpass.connect(radioPresence)
  radioPresence.connect(radioDrive)
  radioDrive.connect(radioShaper)
  radioShaper.connect(radioWet)
  radioWet.connect(radioOut)

  // Хорус / удвоение: четыре глубоко модулированных delay-голоса с pan-разводкой.
  const chorusOut = track(ctx.createGain())
  const chorusDry = track(ctx.createGain())
  const chorusWet = track(ctx.createGain())
  chorusDry.gain.value = 1
  chorusWet.gain.value = 0
  radioOut.connect(chorusDry)
  chorusDry.connect(chorusOut)
  radioOut.connect(chorusWet)
  const chorusVoices = [
    {
      delay: 0.012,
      rate: 0.27,
      depth: 0.0045,
      pan: -0.75,
      gain: 0.32,
    },
    {
      delay: 0.021,
      rate: 0.43,
      depth: 0.008,
      pan: 0.65,
      gain: 0.3,
    },
    {
      delay: 0.032,
      rate: 0.61,
      depth: 0.006,
      pan: -0.35,
      gain: 0.28,
    },
    {
      delay: 0.047,
      rate: 0.83,
      depth: 0.009,
      pan: 0.45,
      gain: 0.26,
    },
  ]
  for (const voice of chorusVoices) {
    const delay = track(ctx.createDelay(0.08))
    delay.delayTime.value = voice.delay
    const voiceGain = track(ctx.createGain())
    voiceGain.gain.value = voice.gain
    const panner = track(ctx.createStereoPanner())
    panner.pan.value = voice.pan
    chorusWet.connect(delay)
    delay.connect(voiceGain)
    voiceGain.connect(panner)
    panner.connect(chorusOut)
    const lfo = track(ctx.createOscillator())
    lfo.type = 'sine'
    lfo.frequency.value = voice.rate
    const depth = track(ctx.createGain())
    depth.gain.value = voice.depth
    lfo.connect(depth)
    depth.connect(delay.delayTime)
    lfo.start()
    oscillators.push(lfo)
  }

  // Ринг-модулятор: синус 30–300 Гц в AudioParam.gain.
  const ringOut = track(ctx.createGain())
  const ringDry = track(ctx.createGain())
  const ringWet = track(ctx.createGain())
  ringDry.gain.value = 1
  ringWet.gain.value = 0
  const ringModulator = track(ctx.createGain())
  ringModulator.gain.value = 0
  const ringOscillator = track(ctx.createOscillator())
  ringOscillator.type = 'sine'
  ringOscillator.frequency.value = 80
  chorusOut.connect(ringDry)
  ringDry.connect(ringOut)
  chorusOut.connect(ringModulator)
  ringModulator.connect(ringWet)
  ringWet.connect(ringOut)
  ringOscillator.connect(ringModulator.gain)
  ringOscillator.start()
  oscillators.push(ringOscillator)

  // Психо-эхо / телепатия: тесный comb (ощущение «в голове») и два независимо
  // модулированных feedback-эха, расходящихся влево/вправо. Без convolver.
  const psychoOut = track(ctx.createGain())
  const psychoWet = track(ctx.createGain())
  psychoWet.gain.value = 0
  const psychoHighpass = track(ctx.createBiquadFilter())
  psychoHighpass.type = 'highpass'
  psychoHighpass.frequency.value = 280
  const psychoLowpass = track(ctx.createBiquadFilter())
  psychoLowpass.type = 'lowpass'
  psychoLowpass.frequency.value = 3200
  ringOut.connect(psychoOut)
  ringOut.connect(psychoWet)
  psychoWet.connect(psychoHighpass)
  psychoHighpass.connect(psychoLowpass)

  const psychoComb = track(ctx.createDelay(0.05))
  psychoComb.delayTime.value = 0.0063
  const psychoCombFeedback = track(ctx.createGain())
  psychoCombFeedback.gain.value = 0.42
  psychoLowpass.connect(psychoComb)
  psychoComb.connect(psychoCombFeedback)
  psychoCombFeedback.connect(psychoComb)
  psychoComb.connect(psychoOut)

  const psychoEchoes = [
    {
      delay: 0.155,
      feedback: 0.42,
      pan: -0.7,
      rate: 0.17,
      depth: 0.004,
    },
    {
      delay: 0.235,
      feedback: 0.34,
      pan: 0.7,
      rate: 0.23,
      depth: 0.0035,
    },
  ]
  for (const echo of psychoEchoes) {
    const delay = track(ctx.createDelay(1))
    delay.delayTime.value = echo.delay
    const feedback = track(ctx.createGain())
    feedback.gain.value = echo.feedback
    const tone = track(ctx.createBiquadFilter())
    tone.type = 'lowpass'
    tone.frequency.value = 2000
    tone.Q.value = 0.7
    const panner = track(ctx.createStereoPanner())
    panner.pan.value = echo.pan
    const lfo = track(ctx.createOscillator())
    lfo.type = 'sine'
    lfo.frequency.value = echo.rate
    const depth = track(ctx.createGain())
    depth.gain.value = echo.depth
    psychoLowpass.connect(delay)
    delay.connect(feedback)
    feedback.connect(tone)
    tone.connect(delay)
    tone.connect(panner)
    panner.connect(psychoOut)
    lfo.connect(depth)
    depth.connect(delay.delayTime)
    lfo.start()
    oscillators.push(lfo)
  }

  return {
    nodes,
    output: psychoOut,
    reverbSend,
    reverbWet,
    muffleDry,
    muffleWet,
    radioDry,
    radioWet,
    chorusDry,
    chorusWet,
    ringDry,
    ringWet,
    ringOscillator,
    psychoWet,
    oscillators,
  }
}

function disposeVoiceEffectsGraph(): void {
  if (!voiceEffectsGraph)
    return
  for (const oscillator of voiceEffectsGraph.oscillators) {
    try {
      oscillator.stop()
    }
    catch {}
  }
  for (const node of voiceEffectsGraph.nodes) {
    try {
      node.disconnect()
    }
    catch {}
  }
  voiceEffectsGraph = null
}

function setGainSmooth(param: AudioParam, value: number): void {
  if (audioCtx && typeof param.setTargetAtTime === 'function'
    && typeof param.cancelScheduledValues === 'function') {
    const now = audioCtx.currentTime
    param.cancelScheduledValues(now)
    param.setTargetAtTime(value, now, 0.015)
  }
  else {
    param.value = value
  }
}

function effectMixAmount(strength: number, enabled: boolean): number {
  if (!enabled)
    return 0
  return Math.max(0, Math.min(1, strength / 100))
}

export function setVoiceEffects(options: VoiceEffectsOptions): void {
  const graph = voiceEffectsGraph
  if (!graph)
    return
  const reverb = Math.max(0, Math.min(1, options.reverbStrength / 100))
  const muffle = effectMixAmount(options.muffleStrength, options.muffleEnabled)
  const radio = effectMixAmount(options.radioStrength, options.radioEnabled)

  setGainSmooth(graph.reverbSend.gain, options.reverbEnabled ? 1 : 0)
  setGainSmooth(graph.reverbWet.gain, options.reverbEnabled
    ? reverb * 0.55
    : 0)
  setGainSmooth(graph.muffleDry.gain, 1 - muffle)
  setGainSmooth(graph.muffleWet.gain, muffle)
  setGainSmooth(graph.radioDry.gain, 1 - radio)
  setGainSmooth(graph.radioWet.gain, radio)

  const chorus = effectMixAmount(options.chorusStrength, options.chorusEnabled)
  setGainSmooth(graph.chorusDry.gain, 1 - chorus * 0.5)
  setGainSmooth(graph.chorusWet.gain, chorus * 0.85)

  const ring = effectMixAmount(options.ringModStrength, options.ringModEnabled)
  setGainSmooth(graph.ringDry.gain, 1 - ring)
  setGainSmooth(graph.ringWet.gain, ring)
  setGainSmooth(graph.ringOscillator.frequency, Math.max(30, Math.min(300, options.ringModFrequency)))

  const psycho = effectMixAmount(options.psychoEchoStrength, options.psychoEchoEnabled)
  setGainSmooth(graph.psychoWet.gain, psycho * 0.4)
}

/**
 * Лёгкий постоянный bypass-тракт highpass → bypassGain → gain.
 * Саму тяжёлую Stretch-ноду при обычном голосе отключаем и освобождаем,
 * а этот Gain только глушим/открываем — так переключение не рвёт Web Audio граф.
 */
function setVoiceBypass(enabled: boolean): void {
  if (!voiceBypassGainNode || voiceBypassEnabled === enabled)
    return
  voiceBypassGainNode.gain.value = enabled ? 1 : 0
  voiceBypassEnabled = enabled
}

function disconnectVoiceChangerRoute(): void {
  if (voiceChangerInputNode && voiceChangerNode) {
    try {
      voiceChangerInputNode.disconnect(voiceChangerNode)
    }
    catch {}
  }
  if (voiceChangerNode) {
    try {
      voiceChangerNode.disconnect()
    }
    catch {}
  }
  voiceChangerConnected = false
}

function releaseVoiceChangerNode(): void {
  disconnectVoiceChangerRoute()
  if (voiceChangerNode) {
    try {
      voiceChangerNode.port.close()
    }
    catch {}
    voiceChangerNode = null
  }
}

async function ensureVoiceChangerNode(): Promise<SignalsmithStretchNode | null> {
  if (voiceChangerNode)
    return voiceChangerNode
  if (!audioCtx)
    return null
  if (!voiceChangerModulePromise)
    voiceChangerModulePromise = import('signalsmith-stretch')
  let voiceChangerModule: typeof import('signalsmith-stretch')
  try {
    voiceChangerModule = await voiceChangerModulePromise
  }
  catch (error) {
    voiceChangerModulePromise = null
    throw error
  }
  const { default: createVoiceChanger } = voiceChangerModule
  const node = await createVoiceChanger(audioCtx, {
    numberOfInputs: 1,
    numberOfOutputs: 1,
    outputChannelCount: [1],
    channelCount: 1,
    channelCountMode: 'explicit',
    channelInterpretation: 'speakers',
  })
  await node.configure({
    blockMs: 40,
    intervalMs: 10,
    splitComputation: true,
  })
  voiceChangerNode = node
  return node
}

async function applyVoiceChangerSettingsNow(rawOptions: VoiceChangerOptions): Promise<void> {
  const options = normalizeVoiceChangerOptions(rawOptions)
  const ctx = audioCtx
  const input = voiceChangerInputNode
  const output = voiceChangerOutputNode
  if (!ctx || !input || !output)
    return

  if (!options.enabled) {
    if (voiceChangerConnected)
      disconnectVoiceChangerRoute()
    releaseVoiceChangerNode()
    setVoiceBypass(true)
    return
  }

  try {
    const node = await ensureVoiceChangerNode()
    if (!node || audioCtx !== ctx || voiceChangerInputNode !== input || voiceChangerOutputNode !== output)
      return
    if (!voiceChangerConnected) {
      input.connect(node)
      node.connect(output)
      voiceChangerConnected = true
      setVoiceBypass(false)
    }
    const latency = await node.latency()
    if (audioCtx !== ctx || voiceChangerInputNode !== input || voiceChangerOutputNode !== output)
      return
    await node.schedule({
      active: true,
      output: ctx.currentTime + (Number.isFinite(latency)
        ? Math.max(0, latency)
        : 0.05),
      semitones: options.pitchSemitones,
      formantSemitones: options.formantSemitones,
      formantCompensation: false,
    })
  }
  catch (error) {
    console.warn('[Audio] Не удалось включить войс-ченджер, возвращаемся к обычному голосу:', error)
    if (audioCtx === ctx) {
      disconnectVoiceChangerRoute()
      setVoiceBypass(true)
    }
  }
}

/** Сериализует частые переключения режима/слайдеров и лениво грузит Stretch. */
export function setVoiceChangerSettings(options: VoiceChangerOptions): Promise<void> {
  const normalized = normalizeVoiceChangerOptions(options)
  const next = voiceChangerApplyQueue
    .catch(() => {})
    .then(() => applyVoiceChangerSettingsNow(normalized))
  voiceChangerApplyQueue = next.catch(() => {})
  return next
}

function disposeMicrophoneGraph(): void {
  stopMeter()
  processedStream?.getTracks().forEach(track => track.stop())
  processedStream = null
  rawMicStream?.getTracks().forEach(track => track.stop())
  rawMicStream = null
  rnnoiseNode?.disconnect()
  rnnoiseNode?.destroy?.()
  rnnoiseNode = null
  gainNode?.disconnect()
  gainNode = null
  analyser?.disconnect()
  analyser = null
  compressor?.disconnect()
  compressor = null
  disposeVoiceEffectsGraph()
  releaseVoiceChangerNode()
  voiceChangerInputNode = null
  voiceChangerOutputNode = null
  voiceBypassGainNode?.disconnect()
  voiceBypassGainNode = null
  voiceBypassEnabled = false
  highpass?.disconnect()
  highpass = null
  destinationNode?.disconnect()
  destinationNode = null
}

async function buildMicrophoneGraph(params: MicrophoneOptions): Promise<void> {
  const { micId, micGain = 1.0, useRnnoise = true, useCompressor = true } = params
  disposeMicrophoneGraph()

  const constraints: MediaStreamConstraints = {
    audio: {
      deviceId: micId && micId !== 'default'
        ? { exact: micId }
        : undefined,
      echoCancellation: true,
      noiseSuppression: false,
      autoGainControl: false,
    },
  }

  try {
    rawMicStream = await navigator.mediaDevices.getUserMedia(constraints)
  }
  catch (err: any) {
    if (micId && err.name === 'OverconstrainedError') {
      rawMicStream = await navigator.mediaDevices.getUserMedia({ audio: true })
    }
    else {
      throw err
    }
  }

  if (!audioCtx) {
    audioCtx = new AudioContext({ sampleRate: 48000 })
  }
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume()
  }

  const source = audioCtx.createMediaStreamSource(rawMicStream)

  gainNode = audioCtx.createGain()
  gainNode.gain.value = micGain * 1.5 // mic-gain

  analyser = audioCtx.createAnalyser()
  analyser.fftSize = 256

  destinationNode = audioCtx.createMediaStreamDestination()

  let lastNode: AudioNode = source

  if (useRnnoise) {
    try {
      const baseUrl = import.meta.env.BASE_URL
      if (!isWorkletRegistered) {
        await audioCtx.audioWorklet.addModule(`${baseUrl}rnnoise/rnnoise-worklet.js`)
        isWorkletRegistered = true
      }
      if (!rnnoiseWasmBinary) {
        rnnoiseWasmBinary = await loadRnnoise(
          {
            url: `${baseUrl}rnnoise/rnnoise.wasm`,
            simdUrl: `${baseUrl}rnnoise/rnnoise.wasm`,
          },
          undefined,
        )
      }
      rnnoiseNode = new RnnoiseWorkletNode(audioCtx, {
        wasmBinary: rnnoiseWasmBinary,
        maxChannels: 1,
      })
      lastNode.connect(rnnoiseNode)
      lastNode = rnnoiseNode
    }
    catch (e) {
      console.warn('[Audio] Не удалось запустить RNNoise, работаем без него:', e)
    }
  }

  highpass = audioCtx.createBiquadFilter()
  highpass.type = 'highpass'
  highpass.frequency.value = 85
  lastNode.connect(highpass)
  lastNode = highpass

  // Точка вставки войс-ченджера: highpass -> [Stretch] -> gain.
  // По умолчанию (и при «Обычном голосе») звук идёт напрямую через bypass.
  voiceChangerInputNode = lastNode
  voiceChangerOutputNode = gainNode
  voiceChangerConnected = false
  voiceBypassEnabled = false
  voiceBypassGainNode = audioCtx.createGain()
  voiceBypassGainNode.gain.value = 1
  lastNode.connect(voiceBypassGainNode)
  voiceBypassGainNode.connect(gainNode)
  lastNode = gainNode

  const effectsGraph = createVoiceEffectsGraph(audioCtx, lastNode)
  voiceEffectsGraph = effectsGraph
  lastNode = effectsGraph.output

  if (useCompressor) {
    compressor = audioCtx.createDynamicsCompressor()
    compressor.threshold.value = -18
    compressor.knee.value = 12
    compressor.ratio.value = 4
    compressor.attack.value = 0.005
    compressor.release.value = 0.15

    lastNode.connect(compressor)
    lastNode = compressor
  }

  lastNode.connect(analyser)
  lastNode.connect(destinationNode)

  processedStream = destinationNode.stream

  setVoiceBypass(true)
  setVoiceEffects(voiceEffectsOptionsFromMicrophoneOptions(params))
  await setVoiceChangerSettings(voiceChangerOptionsFromMicrophoneOptions(params))

  if (micLevelListeners.size > 0) {
    startMeterLoop()
  }
}

export async function acquireMicrophone(
  options: MicrophoneOptions,
  onLevel?: (level: number) => void,
): Promise<MicrophoneLease> {
  if (!processedStream) {
    if (!microphoneInitPromise) {
      microphoneInitPromise = buildMicrophoneGraph(options).finally(() => {
        microphoneInitPromise = null
      })
    }
    await microphoneInitPromise
  }

  if (!processedStream) {
    throw new Error('Microphone stream is not available')
  }

  const leaseState: MicrophoneLeaseState = {
    listeners: new Set(),
    unsubscribeLevel: onLevel
      ? subscribeMicLevel(onLevel)
      : undefined,
  }
  microphoneLeases.add(leaseState)

  return {
    get stream() {
      return processedStream as MediaStream
    },
    onStreamChange(listener) {
      leaseState.listeners.add(listener)
      return () => {
        leaseState.listeners.delete(listener)
      }
    },
    release() {
      if (!microphoneLeases.has(leaseState))
        return
      microphoneLeases.delete(leaseState)
      leaseState.unsubscribeLevel?.()
      if (microphoneLeases.size === 0) {
        disposeMicrophoneGraph()
      }
    },
  }
}

export async function reconfigureMicrophone(options: MicrophoneOptions): Promise<boolean> {
  if (microphoneLeases.size === 0)
    return false

  await buildMicrophoneGraph(options)
  const stream = processedStream
  if (!stream)
    return false

  for (const lease of microphoneLeases) {
    for (const listener of lease.listeners) {
      listener(stream)
    }
  }
  return true
}

export function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext({ sampleRate: 48000 })
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume()
  }
  return audioCtx
}

export function getMicMixerDestination(): MediaStreamAudioDestinationNode | null {
  return destinationNode
}

export function setMicGain(value: number): void {
  if (gainNode) {
    gainNode.gain.value = value * 1.5 // mic-gain
  }
}

export function setMuted(isMuted: boolean): void {
  if (!processedStream)
    return
  processedStream.getAudioTracks().forEach((track) => {
    track.enabled = !isMuted
  })
}

export function getProcessedStream(): MediaStream | null {
  return processedStream
}

export async function applySpeakerToElement(
  mediaEl: HTMLMediaElement | null,
  speakerId?: string,
): Promise<void> {
  if (!mediaEl || !speakerId || speakerId === 'default' || typeof (mediaEl as any).setSinkId !== 'function') {
    return
  }
  try {
    await (mediaEl as any).setSinkId(speakerId)
  }
  catch (err) {
    console.warn('Браузер не дал сменить устройство вывода:', err)
  }
}

export function watchStreamVolume(
  stream: MediaStream,
  onSpeakingChange: (isSpeaking: boolean) => void,
): () => void {
  if (!audioCtx) {
    audioCtx = new AudioContext({ sampleRate: 48000 })
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume()
  }

  const source = audioCtx.createMediaStreamSource(stream)
  const peerAnalyser = audioCtx.createAnalyser()
  peerAnalyser.fftSize = 256
  source.connect(peerAnalyser)

  const dataArray = new Uint8Array(peerAnalyser.frequencyBinCount)
  let wasSpeaking = false

  const intervalId = setInterval(() => {
    peerAnalyser.getByteFrequencyData(dataArray)
    let sum = 0
    for (const val of dataArray) sum += val
    const avg = sum / dataArray.length

    const isSpeaking = avg > 8
    if (isSpeaking !== wasSpeaking) {
      wasSpeaking = isSpeaking
      onSpeakingChange(isSpeaking)
    }
  }, 65)

  return () => {
    clearInterval(intervalId)
    source.disconnect()
    peerAnalyser.disconnect()
  }
}

function stopMeter() {
  if (meterRaf !== null) {
    cancelAnimationFrame(meterRaf)
    meterRaf = null
  }
}

function startMeterLoop(): void {
  if (meterRaf !== null || !analyser)
    return

  const dataArray = new Uint8Array(analyser.frequencyBinCount)

  const tick = () => {
    meterRaf = null
    if (!analyser || micLevelListeners.size === 0)
      return

    analyser.getByteFrequencyData(dataArray)
    let sum = 0
    for (const value of dataArray) sum += value
    const avg = sum / dataArray.length
    const level = Math.min(100, Math.round((avg / 128) * 100))
    for (const listener of micLevelListeners) {
      listener(level)
    }
    meterRaf = requestAnimationFrame(tick)
  }

  meterRaf = requestAnimationFrame(tick)
}

export function subscribeMicLevel(listener: (level: number) => void): () => void {
  micLevelListeners.add(listener)
  startMeterLoop()
  return () => {
    micLevelListeners.delete(listener)
    if (micLevelListeners.size === 0) {
      stopMeter()
    }
  }
}

export async function recordMicSample(params: {
  micId?: string
  micGain?: number
  useRnnoise?: boolean
  durationMs?: number
  onLevel?: (level: number) => void
}): Promise<Blob> {
  const { durationMs = 3000, onLevel, ...options } = params
  const lease = await acquireMicrophone(options, onLevel)

  try {
    const recorder = new MediaRecorder(lease.stream)
    const chunks: Blob[] = []

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0)
        chunks.push(event.data)
    }

    return await new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType }))
      recorder.start()
      setTimeout(() => {
        if (recorder.state !== 'inactive')
          recorder.stop()
      }, durationMs)
    })
  }
  finally {
    lease.release()
  }
}

// 2. Воспроизводит записанный Blob в выбранные наушники с тем же усилением (1.5x), что в звонке
export async function playRecordedSample(
  blob: Blob,
  speakerId?: string,
  onEnded?: () => void,
): Promise<HTMLAudioElement> {
  const url = URL.createObjectURL(blob)
  const audioEl = new Audio(url)
  await applySpeakerToElement(audioEl, speakerId)

  const ctx = getAudioContext()
  const source = ctx.createMediaElementSource(audioEl)
  const playbackGain = ctx.createGain()
  playbackGain.gain.value = 1.5
  source.connect(playbackGain)
  playbackGain.connect(ctx.destination)

  audioEl.onended = () => {
    URL.revokeObjectURL(url)
    source.disconnect()
    playbackGain.disconnect()
    onEnded?.()
  }

  await audioEl.play()
  return audioEl
}

export function playJoinSound(): void {
  try {
    const ctx = getAudioContext()
    if (ctx.state === 'suspended') {
      void ctx.resume()
    }

    const now = ctx.currentTime
    const notes = [440, 587.33] // A4 -> D5

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.09)

      gain.gain.setValueAtTime(0.001, now + idx * 0.09)
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.09 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.22)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(now + idx * 0.09)
      osc.stop(now + idx * 0.09 + 0.24)
    })
  }
  catch {
    // Игнорируем, если аудиоконтекст еще не разблокирован жестом пользователя
  }
}

export function playMessageSound(): void {
  try {
    const ctx = getAudioContext()
    if (ctx.state === 'suspended') {
      void ctx.resume()
    }

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(780, now)
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.08)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(now)
    osc.stop(now + 0.15)
  }
  catch {
    // Игнорируем блокировку автоплея
  }
}
