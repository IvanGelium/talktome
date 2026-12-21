import type { UserProfile } from '@/types/user'

const ADJECTIVES = [
  'Странный',
  'Быстрый',
  'Сонный',
  'Хитрый',
  'Громкий',
  'Дикий',
  'Важный',
  'Ночной',
  'Ленивый',
  'Шумный',
  'Дерзкий',
  'Тихий',
  'Космический',
  'Суровый',
  'Веселый',
]

const NOUNS = [
  'Бегемот',
  'Енот',
  'Барсук',
  'Краб',
  'Пельмень',
  'Пингвин',
  'Бобер',
  'Кактус',
  'Капибара',
  'Вомбат',
  'Гусь',
  'Хомяк',
  'Тюлень',
  'Сурикат',
  'Карась',
]

export const AVATARS = [
  'banzai',
  'bike',
  'boat',
  'car',
  'case',
  'chess',
  'dog',
  'dog2',
  'fighter',
  'guitar',
  'hanabi',
  'horses',
  'music',
  'skater',
  'soccer',
  'suitecase',
]

export const DEFAULT_AVATARS = Array.from(
  { length: AVATARS.length },
  (_, i) => `/defaults/avatars/${AVATARS[i]}.webp`,
)

function pickRandom<T>(list: T[]): T | null {
  return list[Math.floor(Math.random() * list.length)] || null
}

export function generateRandomNickname(): string {
  return `${pickRandom(ADJECTIVES)}${pickRandom(NOUNS)}`
}

export function generateDefaultProfile(cryptoUserId: string): UserProfile {
  const avt = pickRandom(DEFAULT_AVATARS) ?? '/defaults/avatars/dog.webp'
  return {
    id: cryptoUserId,
    nickname: generateRandomNickname(),
    avatarId: avt,
    cache: {
      cacheChatImages: true,
      maxCachedImages: 100,
    },
    audio: {
      inputDeviceId: 'default',
      outputDeviceId: 'default',
      micVolume: 100,
      soundpadVolume: 80,
      sfxVolume: 80,
      useCompressor: true,
      noiseSuppression: true,
      voiceChangerEnabled: false,
      voicePitchSemitones: 0,
      voiceFormantSemitones: 0,
      voiceReverbEnabled: false,
      voiceReverbStrength: 60,
      voiceMuffleEnabled: false,
      voiceMuffleStrength: 60,
      voiceRadioEnabled: false,
      voiceRadioStrength: 60,
      voiceChorusEnabled: false,
      voiceChorusStrength: 60,
      voiceRingModEnabled: false,
      voiceRingModStrength: 60,
      voiceRingModFrequency: 80,
      voiceTelephoneEnabled: false,
      voiceTelephoneStrength: 60,
      voicePsychoEchoEnabled: false,
      voicePsychoEchoStrength: 60,
    },
  }
}

export function extractDefaultAvatarName(key: string): string | null {
  const cleanName = key.replace(/^\/?(defaults\/)?avatars\//, '').replace(/\.webp$/, '')
  return (AVATARS as readonly string[]).includes(cleanName)
    ? (cleanName as string)
    : null
}

export function isDefaultAvatar(key: string): boolean {
  return extractDefaultAvatarName(key) !== null
}

export function getDefaultAvatarUrl(key: string): string {
  const name = extractDefaultAvatarName(key) || 'dog'
  return `${import.meta.env.BASE_URL}avatars/${name}.webp`
}

export function normalizeUserProfile(
  cryptoUserId: string,
  saved?: Partial<UserProfile> | null,
): UserProfile {
  const fallback = generateDefaultProfile(cryptoUserId)
  if (!saved)
    return fallback

  const extractedName = saved.avatarId
    ? extractDefaultAvatarName(saved.avatarId)
    : null

  return {
    id: cryptoUserId,
    nickname: saved.nickname?.trim() || fallback.nickname,
    avatarId: extractedName || saved.avatarId || fallback.avatarId,
    cache: {
      ...fallback.cache,
      ...(saved.cache || {}),
    },
    audio: {
      ...fallback.audio,
      ...(saved.audio || {}),
    },
  }
}
