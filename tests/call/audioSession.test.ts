import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  acquireMicrophone,
  reconfigureMicrophone,
} from '@/services/audio'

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
  createGain = vi.fn(() => ({
    ...fakeNode(),
    gain: { value: 0 },
  }))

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

  createBiquadFilter = vi.fn(() => ({
    ...fakeNode(),
    type: '',
    frequency: { value: 0 },
  }))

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
