export interface SoundItem {
  key: string
  name: string
  isDefault: boolean
}

export const DEFAULT_SOUND_NAMES = [
  'amogus',
  'animesus',
  'animewow',
  'bad',
  'barkfart',
  'bell',
  'bonk',
  'bruh',
  'china',
  'click',
  'crickets',
  'cry',
  'dexter',
  'djstop',
  'dundundun',
  'error',
  'explosion',
  'faaah',
  'flashbang',
  'french',
  'gunshot',
  'horror',
  'huh',
  'jew',
  'jojopiano',
  'meme-de-creditos-finales_qHtljyQ',
  'metalpipel',
  'metalpipes',
  'mgs',
  'ny-video-online-audio-converter',
  'ohmygod',
  'oiia',
  'oioioe',
  'punch',
  'rizz',
  'sadviolin',
  'sexy',
  'siren',
  'slap',
  'snore',
  'spanchbob',
  'spiderman',
  'tiktok',
  'vineboom',
  'what',
  'xfiles',
] as const

export type DefaultSoundName = (typeof DEFAULT_SOUND_NAMES)[number]

export function isDefaultSound(key: string): key is DefaultSoundName {
  return (DEFAULT_SOUND_NAMES as readonly string[]).includes(key)
}

export function getDefaultSoundUrl(name: DefaultSoundName): string {
  return `${import.meta.env.BASE_URL}sound/${name}.webm`
}

export const DEFAULT_SOUNDS_LIST: SoundItem[] = DEFAULT_SOUND_NAMES.map(name => ({
  key: name,
  name,
  isDefault: true,
}))
