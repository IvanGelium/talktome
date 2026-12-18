import type { SoundItem } from '@/utils/defaultSounds'
import { getAudioContext } from '@/services/audio'
import { mediaDbService } from '@/services/db/mediaDb'
import {
  DEFAULT_SOUNDS_LIST,
  getDefaultSoundUrl,
  isDefaultSound,

} from '@/utils/defaultSounds'

class SoundService {
  private audioCtx: AudioContext | null = null
  private bufferCache = new Map<string, AudioBuffer>()
  private activeSources = new Set<AudioBufferSourceNode>()

  private getContext(): AudioContext {
    if (!this.audioCtx) {
      this.audioCtx = new AudioContext()
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume()
    }
    return this.audioCtx
  }

  async getAudioBuffer(key: string): Promise<AudioBuffer | null> {
    if (this.bufferCache.has(key)) {
      return this.bufferCache.get(key)!
    }

    let arrayBuffer: ArrayBuffer | undefined

    if (isDefaultSound(key)) {
      const response = await fetch(getDefaultSoundUrl(key))
      if (!response.ok)
        return null
      arrayBuffer = await response.arrayBuffer()
    }
    else {
      const blob = await mediaDbService.getAssetBlob(key)
      if (!blob)
        return null
      arrayBuffer = await blob.arrayBuffer()
    }

    const ctx = getAudioContext()
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer)
    this.bufferCache.set(key, audioBuffer)
    return audioBuffer
  }

  async play(
    key: string,
    options: { volume?: number, destinationNode?: AudioNode } = {},
  ): Promise<void> {
    const buffer = await this.getAudioBuffer(key)
    if (!buffer)
      return

    const ctx = getAudioContext()
    const source = ctx.createBufferSource()
    source.buffer = buffer

    const gainNode = ctx.createGain()
    gainNode.gain.value = options.volume ?? 0.8

    source.connect(gainNode)

    gainNode.connect(ctx.destination)

    if (options.destinationNode) {
      gainNode.connect(options.destinationNode)
    }

    this.activeSources.add(source)
    source.onended = () => {
      this.activeSources.delete(source)
      source.disconnect()
      gainNode.disconnect()
    }

    source.start(0)
  }

  stopAll(): void {
    for (const source of this.activeSources) {
      try {
        source.stop()
      }
      catch {
      }
    }
    this.activeSources.clear()
  }

  async getAllAvailableSounds(): Promise<SoundItem[]> {
    const customAssets = await mediaDbService.getAllAssetsByType('sound')
    const customList: SoundItem[] = customAssets.map(item => ({
      key: item.key,
      name: item.name,
      isDefault: false,
    }))

    return [
      ...DEFAULT_SOUNDS_LIST,
      ...customList,
    ]
  }
}

export const soundService = new SoundService()
