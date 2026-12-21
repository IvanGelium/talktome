import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  acquireMicrophone,
  reconfigureMicrophone,
  setVoiceChangerSettings,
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
const getUserMedia = vi.fn(async () => {
  const stream = new FakeStream()
  createdStreams.push(stream)
  return stream
})

class FakeAudioContext {
  state = 'running'
  currentTime = 0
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
    }
    createdBiquads.push(biquad)
    return biquad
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
