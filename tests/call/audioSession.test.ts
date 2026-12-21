import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  acquireMicrophone,
  reconfigureMicrophone,
  setVoiceChangerSettings,
  setVoiceEffects,
} from '@/services/audio'

const stretchMock = vi.hoisted(() => {
  const nodes: any[] = []
  const factory = vi.fn(async (_context: unknown, _options?: Record<string, unknown>) => {
    const node = {
      connect: vi.fn(),
      disconnect: vi.fn(),
      configure: vi.fn(async () => {}),
      schedule: vi.fn(async () => {}),
      latency: vi.fn(async () => 0.045),
      port: {
        close: vi.fn(),
      },
    }
    nodes.push(node)
    return node
  })
  return { factory, nodes }
})

vi.mock('signalsmith-stretch', () => ({
  default: stretchMock.factory,
}))

vi.mock('@/thirdParty/vendor-rnnoise', () => ({
  loadRnnoise: vi.fn(async () => new ArrayBuffer(0)),
  RnnoiseWorkletNode: class {
    connect = vi.fn()
    disconnect = vi.fn()
    destroy = vi.fn()
  },
}))

class FakeTrack {
  kind = 'audio'
  enabled = true
  stop = vi.fn()
}

class FakeStream {
  tracks = [
    new FakeTrack(),
  ]

  getTracks() {
    return this.tracks
  }

  getAudioTracks() {
    return this.tracks
  }
}

function fakeNode() {
  return {
    connect: vi.fn(),
    disconnect: vi.fn(),
  }
}

let createdStreams: FakeStream[] = []
let createdBiquads: any[] = []
let createdGains: any[] = []
let createdConvolvers: any[] = []
let createdWaveShapers: any[] = []
let createdBuffers: any[] = []
let createdDelays: any[] = []
let createdOscillators: any[] = []
let createdPanners: any[] = []
let createdBufferSources: any[] = []
const getUserMedia = vi.fn(async () => {
  const stream = new FakeStream()
  createdStreams.push(stream)
  return stream
})

class FakeAudioContext {
  state = 'running'
  currentTime = 0
  sampleRate = 48000
  audioWorklet = {
    addModule: vi.fn(async () => {}),
  }

  resume = vi.fn(async () => {})

  createMediaStreamSource = vi.fn(() => fakeNode())
  createGain = vi.fn(() => {
    const gain = {
      ...fakeNode(),
      gain: { value: 0 },
    }
    createdGains.push(gain)
    return gain
  })

  createAnalyser = vi.fn(() => ({
    ...fakeNode(),
    fftSize: 0,
    frequencyBinCount: 128,
    getByteFrequencyData: vi.fn(),
  }))

  createMediaStreamDestination = vi.fn(() => {
    const stream = new FakeStream()
    createdStreams.push(stream)
    return {
      ...fakeNode(),
      stream,
    }
  })

  createBiquadFilter = vi.fn(() => {
    const biquad = {
      ...fakeNode(),
      type: '',
      frequency: { value: 0 },
      Q: { value: 0 },
      gain: { value: 0 },
    }
    createdBiquads.push(biquad)
    return biquad
  })

  createBuffer = vi.fn((channels: number, length: number, sampleRate: number) => {
    const data = Array.from({ length: channels }, () => new Float32Array(length))
    const buffer = {
      numberOfChannels: channels,
      length,
      sampleRate,
      getChannelData: (channel: number) => data[channel],
    }
    createdBuffers.push(buffer)
    return buffer
  })

  createConvolver = vi.fn(() => {
    const convolver = {
      ...fakeNode(),
      buffer: null,
    }
    createdConvolvers.push(convolver)
    return convolver
  })

  createWaveShaper = vi.fn(() => {
    const shaper = {
      ...fakeNode(),
      curve: null,
      oversample: 'none',
    }
    createdWaveShapers.push(shaper)
    return shaper
  })

  createDelay = vi.fn((_maxDelayTime?: number) => {
    const delay = {
      ...fakeNode(),
      delayTime: { value: 0 },
    }
    createdDelays.push(delay)
    return delay
  })

  createOscillator = vi.fn(() => {
    const oscillator = {
      ...fakeNode(),
      type: 'sine',
      frequency: { value: 0 },
      start: vi.fn(),
      stop: vi.fn(),
    }
    createdOscillators.push(oscillator)
    return oscillator
  })

  createStereoPanner = vi.fn(() => {
    const panner = {
      ...fakeNode(),
      pan: { value: 0 },
    }
    createdPanners.push(panner)
    return panner
  })

  createBufferSource = vi.fn(() => {
    const source = {
      ...fakeNode(),
      buffer: null,
      loop: false,
      start: vi.fn(),
      stop: vi.fn(),
    }
    createdBufferSources.push(source)
    return source
  })

  createDynamicsCompressor = vi.fn(() => ({
    ...fakeNode(),
    threshold: { value: 0 },
    knee: { value: 0 },
    ratio: { value: 0 },
    attack: { value: 0 },
    release: { value: 0 },
  }))
}

beforeEach(() => {
  createdStreams = []
  createdBiquads = []
  createdGains = []
  createdConvolvers = []
  createdWaveShapers = []
  createdBuffers = []
  createdDelays = []
  createdOscillators = []
  createdPanners = []
  createdBufferSources = []
  stretchMock.factory.mockClear()
  stretchMock.nodes.length = 0
  getUserMedia.mockClear()
  vi.stubGlobal('AudioContext', FakeAudioContext)
  vi.stubGlobal('navigator', {
    mediaDevices: { getUserMedia },
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('microphone leases', () => {
  it('initializes the microphone once and stops it only after the last lease is released', async () => {
    const first = await acquireMicrophone({ useRnnoise: false })
    const second = await acquireMicrophone({ useRnnoise: false })
    const track = createdStreams[0]?.tracks[0]

    expect(getUserMedia).toHaveBeenCalledOnce()
    expect(second.stream).toBe(first.stream)

    first.release()
    expect(track?.stop).not.toHaveBeenCalled()

    second.release()
    expect(track?.stop).toHaveBeenCalledOnce()
  })

  it('releases the graph without RNNoise even when no worklet node was created', async () => {
    const lease = await acquireMicrophone({ useRnnoise: false })

    expect(() => lease.release()).not.toThrow()
  })

  it('reconfigures an active stream and notifies every lease listener', async () => {
    const lease = await acquireMicrophone({ useRnnoise: false })
    const listener = vi.fn()
    lease.onStreamChange(listener)

    await expect(reconfigureMicrophone({ useRnnoise: false })).resolves.toBe(true)

    expect(getUserMedia).toHaveBeenCalledTimes(2)
    expect(listener).toHaveBeenCalledOnce()
    expect(listener).toHaveBeenCalledWith(lease.stream)
    expect(createdStreams[0]?.tracks[0]?.stop).toHaveBeenCalled()

    lease.release()
  })

  it('does not recreate the microphone when there are no active leases', async () => {
    await expect(reconfigureMicrophone({ useRnnoise: false })).resolves.toBe(false)
    expect(getUserMedia).not.toHaveBeenCalled()
  })
})

describe('voice changer', () => {
  it('lazily loads a mono Signalsmith node with low-latency settings', async () => {
    const lease = await acquireMicrophone({ useRnnoise: false })
    expect(stretchMock.factory).not.toHaveBeenCalled()

    await setVoiceChangerSettings({
      enabled: true,
      pitchSemitones: -5,
      formantSemitones: -2,
    })

    expect(stretchMock.factory).toHaveBeenCalledOnce()
    expect(stretchMock.factory.mock.calls[0]![1]).toMatchObject({
      numberOfInputs: 1,
      numberOfOutputs: 1,
      outputChannelCount: [1],
      channelCount: 1,
      channelCountMode: 'explicit',
    })
    const node = stretchMock.nodes[0]!
    expect(node.configure).toHaveBeenCalledWith({
      blockMs: 40,
      intervalMs: 10,
      splitComputation: true,
    })
    expect(node.schedule).toHaveBeenCalledWith(expect.objectContaining({
      active: true,
      semitones: -5,
      formantSemitones: -2,
      output: 0.045,
    }))
    lease.release()
    expect(node.port.close).toHaveBeenCalled()
  })

  it('keeps the bypass graph intact while toggling the voice node off and on', async () => {
    const lease = await acquireMicrophone({ useRnnoise: false })
    const input = createdBiquads[0]!
    const mainGain = createdGains[0]!
    const bypassGain = createdGains[1]!
    expect(input.connect).toHaveBeenCalledWith(bypassGain)
    expect(bypassGain.connect).toHaveBeenCalledWith(mainGain)
    expect(bypassGain.gain.value).toBe(1)

    await setVoiceChangerSettings({ enabled: true, pitchSemitones: 2, formantSemitones: 1 })
    const node = stretchMock.nodes[0]!
    expect(input.connect).toHaveBeenCalledWith(node)
    expect(node.connect).toHaveBeenCalledWith(mainGain)
    expect(bypassGain.gain.value).toBe(0)
    expect(input.disconnect).not.toHaveBeenCalledWith(bypassGain)

    await setVoiceChangerSettings({ enabled: false, pitchSemitones: 2, formantSemitones: 1 })
    expect(node.disconnect).toHaveBeenCalled()
    expect(node.port.close).toHaveBeenCalled()
    expect(bypassGain.gain.value).toBe(1)
    expect(input.disconnect).not.toHaveBeenCalledWith(bypassGain)

    await setVoiceChangerSettings({ enabled: true, pitchSemitones: 2, formantSemitones: 1 })
    expect(stretchMock.factory).toHaveBeenCalledTimes(2)
    expect(bypassGain.gain.value).toBe(0)
    expect(stretchMock.nodes[1]!.connect).toHaveBeenCalledWith(mainGain)
    lease.release()
  })

  it('reschedules pitch and formant without rebuilding the microphone or reconfiguring the node', async () => {
    const lease = await acquireMicrophone({ useRnnoise: false, voiceChangerEnabled: true })
    expect(stretchMock.factory).toHaveBeenCalledOnce()
    const node = stretchMock.nodes[0]!
    expect(node.configure).toHaveBeenCalledOnce()
    node.schedule.mockClear()

    await setVoiceChangerSettings({ enabled: true, pitchSemitones: 3, formantSemitones: 2 })

    expect(stretchMock.factory).toHaveBeenCalledOnce()
    expect(getUserMedia).toHaveBeenCalledOnce()
    expect(node.configure).toHaveBeenCalledOnce()
    expect(node.schedule).toHaveBeenCalledWith(expect.objectContaining({
      output: 0.045,
      semitones: 3,
      formantSemitones: 2,
    }))
    lease.release()
  })
})

describe('voice effects', () => {
  it('wires reverb, muffle and radio with independent flags and strengths', async () => {
    const lease = await acquireMicrophone({
      useRnnoise: false,
      voiceReverbEnabled: true,
      voiceReverbStrength: 50,
      voiceMuffleEnabled: true,
      voiceMuffleStrength: 60,
      voiceRadioEnabled: true,
      voiceRadioStrength: 25,
    })

    // 0 = main gain, 1 = voice bypass; then the effect graph.
    const reverbSend = createdGains[2]!
    const reverbWet = createdGains[3]!
    const muffleDry = createdGains[5]!
    const muffleWet = createdGains[6]!
    const radioDry = createdGains[8]!
    const radioWet = createdGains[9]!
    expect(reverbSend.gain.value).toBe(1)
    expect(reverbWet.gain.value).toBeCloseTo(0.275)
    expect(muffleDry.gain.value).toBeCloseTo(0.4)
    expect(muffleWet.gain.value).toBeCloseTo(0.6)
    expect(radioDry.gain.value).toBeCloseTo(0.75)
    expect(radioWet.gain.value).toBeCloseTo(0.25)

    expect(createdBuffers[0]!.sampleRate).toBe(48000)
    expect(createdBuffers[0]!.length).toBeGreaterThan(48000)
    expect(createdConvolvers[0]!.buffer).toBe(createdBuffers[0])
    expect(createdWaveShapers[0]!.curve).toBeInstanceOf(Float32Array)
    expect(createdBiquads[1]).toMatchObject({ type: 'lowpass' })
    expect(createdBiquads[3]).toMatchObject({ type: 'highpass' })
    expect(createdBiquads[4]).toMatchObject({ type: 'lowpass' })

    lease.release()
    expect(createdConvolvers[0]!.disconnect).toHaveBeenCalled()
    expect(createdWaveShapers[0]!.disconnect).toHaveBeenCalled()
  })

  it('updates effect strength live without rebuilding the microphone', async () => {
    const lease = await acquireMicrophone({ useRnnoise: false })
    expect(createdGains[2]!.gain.value).toBe(0)
    expect(createdGains[5]!.gain.value).toBe(1)
    expect(createdGains[8]!.gain.value).toBe(1)

    setVoiceEffects({
      reverbEnabled: true,
      reverbStrength: 100,
      muffleEnabled: true,
      muffleStrength: 80,
      radioEnabled: false,
      radioStrength: 70,
      chorusEnabled: false,
      chorusStrength: 60,
      ringModEnabled: false,
      ringModStrength: 60,
      ringModFrequency: 80,
      telephoneEnabled: false,
      telephoneStrength: 60,
      psychoEchoEnabled: false,
      psychoEchoStrength: 60,
    })

    expect(createdGains[2]!.gain.value).toBe(1)
    expect(createdGains[3]!.gain.value).toBeCloseTo(0.55)
    expect(createdGains[5]!.gain.value).toBeCloseTo(0.2)
    expect(createdGains[6]!.gain.value).toBeCloseTo(0.8)
    expect(createdGains[8]!.gain.value).toBe(1)
    expect(createdGains[9]!.gain.value).toBe(0)
    expect(getUserMedia).toHaveBeenCalledOnce()

    setVoiceEffects({
      reverbEnabled: false,
      reverbStrength: 100,
      muffleEnabled: false,
      muffleStrength: 80,
      radioEnabled: true,
      radioStrength: 30,
      chorusEnabled: false,
      chorusStrength: 60,
      ringModEnabled: false,
      ringModStrength: 60,
      ringModFrequency: 80,
      telephoneEnabled: false,
      telephoneStrength: 60,
      psychoEchoEnabled: false,
      psychoEchoStrength: 60,
    })
    expect(createdGains[2]!.gain.value).toBe(0)
    expect(createdGains[3]!.gain.value).toBe(0)
    expect(createdGains[5]!.gain.value).toBe(1)
    expect(createdGains[6]!.gain.value).toBe(0)
    expect(createdGains[8]!.gain.value).toBeCloseTo(0.7)
    expect(createdGains[9]!.gain.value).toBeCloseTo(0.3)
    lease.release()
  })
})

describe('extra voice effects', () => {
  it('wires chorus, ring modulator, telephone and psycho echo', async () => {
    const lease = await acquireMicrophone({
      useRnnoise: false,
      voiceChorusEnabled: true,
      voiceChorusStrength: 80,
      voiceRingModEnabled: true,
      voiceRingModStrength: 50,
      voiceRingModFrequency: 120,
      voiceTelephoneEnabled: true,
      voiceTelephoneStrength: 40,
      voicePsychoEchoEnabled: true,
      voicePsychoEchoStrength: 60,
    })

    expect(createdGains[13]!.gain.value).toBeCloseTo(0.44)
    expect(createdGains[21]!.gain.value).toBeCloseTo(0.5)
    expect(createdGains[22]!.gain.value).toBeCloseTo(0.5)
    expect(createdGains[25]!.gain.value).toBeCloseTo(0.6)
    expect(createdGains[26]!.gain.value).toBeCloseTo(0.4)
    expect(createdGains[30]!.gain.value).toBeCloseTo(0.24)
    expect(createdOscillators[3]!.frequency.value).toBe(120)
    expect(createdOscillators).toHaveLength(5)
    expect(createdOscillators.every(oscillator => oscillator.start.mock.calls.length === 1)).toBe(true)

    expect(createdDelays.map(delay => delay.delayTime.value)).toEqual([0.015, 0.025, 0.035, 0.15])
    expect(createdPanners[0]!.pan.value).toBe(0)
    expect(createdPanners[0]!.pan).toBeDefined()
    const bandpass = createdBiquads.find(biquad => biquad.type === 'bandpass')
    expect(bandpass).toMatchObject({
      frequency: { value: 1200 },
      Q: { value: 2.5 },
    })
    expect(createdBufferSources[0]!.loop).toBe(true)
    expect(createdBufferSources[0]!.buffer).toBe(createdBuffers[1])
    expect(createdBufferSources[0]!.start).toHaveBeenCalled()

    lease.release()
    expect(createdOscillators.every(oscillator => oscillator.stop.mock.calls.length === 1)).toBe(true)
    expect(createdBufferSources[0]!.stop).toHaveBeenCalled()
  })

  it('updates ring frequency and new effect strengths without rebuilding the microphone', async () => {
    const lease = await acquireMicrophone({ useRnnoise: false })
    setVoiceEffects({
      reverbEnabled: false,
      reverbStrength: 60,
      muffleEnabled: false,
      muffleStrength: 60,
      radioEnabled: false,
      radioStrength: 60,
      chorusEnabled: true,
      chorusStrength: 100,
      ringModEnabled: true,
      ringModStrength: 100,
      ringModFrequency: 300,
      telephoneEnabled: true,
      telephoneStrength: 100,
      psychoEchoEnabled: true,
      psychoEchoStrength: 100,
    })

    expect(createdGains[13]!.gain.value).toBeCloseTo(0.55)
    expect(createdGains[21]!.gain.value).toBe(0)
    expect(createdGains[22]!.gain.value).toBe(1)
    expect(createdGains[25]!.gain.value).toBe(0)
    expect(createdGains[26]!.gain.value).toBe(1)
    expect(createdGains[30]!.gain.value).toBeCloseTo(0.4)
    expect(createdOscillators[3]!.frequency.value).toBe(300)
    expect(getUserMedia).toHaveBeenCalledOnce()
    lease.release()
  })
})
