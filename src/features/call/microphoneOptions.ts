import type { MicrophoneOptions, VoiceChangerOptions, VoiceEffectsOptions } from '@/services/audio'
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

export function voiceEffectsOptionsFromProfile(
  profile: UserProfile | null | undefined,
): VoiceEffectsOptions {
  const audio = profile?.audio
  return {
    reverbEnabled: audio?.voiceReverbEnabled === true,
    reverbStrength: audio?.voiceReverbStrength ?? 60,
    muffleEnabled: audio?.voiceMuffleEnabled === true,
    muffleStrength: audio?.voiceMuffleStrength ?? 60,
    radioEnabled: audio?.voiceRadioEnabled === true,
    radioStrength: audio?.voiceRadioStrength ?? 60,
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
    voiceReverbEnabled: audio?.voiceReverbEnabled ?? false,
    voiceReverbStrength: audio?.voiceReverbStrength ?? 60,
    voiceMuffleEnabled: audio?.voiceMuffleEnabled ?? false,
    voiceMuffleStrength: audio?.voiceMuffleStrength ?? 60,
    voiceRadioEnabled: audio?.voiceRadioEnabled ?? false,
    voiceRadioStrength: audio?.voiceRadioStrength ?? 60,
  }
}
