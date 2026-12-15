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

export async function getAudioDevices() {
  const devices = await navigator.mediaDevices.enumerateDevices()
  return {
    mics: devices.filter(d => d.kind === 'audioinput'),
    speakers: devices.filter(d => d.kind === 'audiooutput'),
  }
}

export async function initMicStream(params: {
  micId?: string
  micGain?: number // 0..2.0 (где 1.0 = 100%)
  useRnnoise?: boolean
  useCompressor?: boolean
  onLevel?: (level: number) => void
}): Promise<MediaStream> {
  const { micId, micGain = 1.0, useRnnoise = true, useCompressor = true, onLevel } = params
  gainNode?.disconnect()
  analyser?.disconnect()
  compressor?.disconnect()
  highpass?.disconnect()

  if (rawMicStream) {
    rawMicStream.getTracks().forEach(t => t.stop())
  }
  if (rnnoiseNode) {
    rnnoiseNode.disconnect()
    rnnoiseNode.destroy?.()
    rnnoiseNode = null
  }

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

  lastNode.connect(gainNode)
  lastNode = gainNode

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
  else {
    compressor = null
  }

  lastNode.connect(analyser)
  lastNode.connect(destinationNode)

  processedStream = destinationNode.stream

  if (onLevel) {
    startMeter(onLevel)
  }

  return processedStream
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
  if (meterRaf) {
    cancelAnimationFrame(meterRaf)
  }
}

function startMeter(onLevel: (level: number) => void): void {
  if (meterRaf) {
    cancelAnimationFrame(meterRaf)
  }
  if (!analyser)
    return

  const dataArray = new Uint8Array(analyser.frequencyBinCount)

  const tick = () => {
    if (!analyser)
      return
    analyser.getByteFrequencyData(dataArray)
    let sum = 0
    for (const val of dataArray) sum += val
    const avg = sum / dataArray.length
    onLevel(Math.min(100, Math.round((avg / 128) * 100)))
    meterRaf = requestAnimationFrame(tick)
  }
  tick()
}

export async function recordMicSample(params: {
  micId?: string
  micGain?: number
  useRnnoise?: boolean
  durationMs?: number
  onLevel?: (level: number) => void
}): Promise<Blob> {
  const { durationMs = 3000 } = params

  const stream = await initMicStream({
    micId: params.micId,
    micGain: params.micGain,
    useRnnoise: params.useRnnoise,
    onLevel: params.onLevel,
  })

  const recorder = new MediaRecorder(stream)
  const chunks: Blob[] = []

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0)
      chunks.push(e.data)
  }

  return new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType }))
    recorder.start()
    setTimeout(() => {
      if (recorder.state !== 'inactive')
        recorder.stop()
    }, durationMs)
  })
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

export function stopMicStream(): void {
  stopMeter()

  if (processedStream) {
    processedStream.getTracks().forEach(track => track.stop())
    processedStream = null
    rnnoiseNode.destroy?.()
    rnnoiseNode = null
  }

  // Если у тебя в модуле хранится исходный поток с getUserMedia (например rawStream / micStream) —
  // обязательно останови его треки тоже, чтобы погас системный индикатор микрофона:
  if (typeof rawMicStream !== 'undefined' && rawMicStream) {
    rawMicStream.getTracks().forEach((track: MediaStreamTrack) => track.stop())
    rawMicStream = null
  }

  gainNode?.disconnect()
  analyser?.disconnect()
  compressor?.disconnect()
  highpass?.disconnect()
  rnnoiseNode?.disconnect()
}
