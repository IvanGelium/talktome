import type { MicrophoneOptions } from '@/services/audio'
import type { UserProfile } from '@/types/user'

export function microphoneOptionsFromProfile(
  profile: UserProfile | null | undefined,
): MicrophoneOptions {
  const audio = profile?.audio
  return {
    micId: audio?.inputDeviceId,
    micGain: (audio?.micVolume ?? 100) / 100,
    useRnnoise: audio?.noiseSuppression ?? true,
    useCompressor: audio?.useCompressor ?? true,
  }
}
