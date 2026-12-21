import type { MicrophoneOptions, VoiceChangerOptions } from '@/services/audio'
import type { UserProfile } from '@/types/user'

export function voiceChangerOptionsFromProfile(
  profile: UserProfile | null | undefined,
): VoiceChangerOptions {
  const audio = profile?.audio
  return {
    enabled: audio?.voiceChangerEnabled ?? false,
    pitchSemitones: audio?.voicePitchSemitones ?? 0,
    formantSemitones: audio?.voiceFormantSemitones ?? 0,
  }
}

export function microphoneOptionsFromProfile(
  profile: UserProfile | null | undefined,
): MicrophoneOptions {
  const audio = profile?.audio
  return {
    micId: audio?.inputDeviceId,
    micGain: (audio?.micVolume ?? 100) / 100,
    useRnnoise: audio?.noiseSuppression ?? true,
    useCompressor: audio?.useCompressor ?? true,
    voiceChangerEnabled: audio?.voiceChangerEnabled ?? false,
    voicePitchSemitones: audio?.voicePitchSemitones ?? 0,
    voiceFormantSemitones: audio?.voiceFormantSemitones ?? 0,
  }
}
