import { t } from '@/i18n'

export type VideoPlatform = 'youtube' // В будущем: | 'vk' | 'rutube' | 'direct'

export interface ParsedVideoInfo {
  platform: VideoPlatform
  videoId: string
  url: string
  title: string
}

export interface WatchPartySyncState {
  isActive: boolean
  platform: VideoPlatform
  videoId: string
  title: string
  hostPeerId: string
  isPlaying: boolean
  currentTime: number // Позиция в секундах на момент updatedAt
  playbackRate: number // 0.5, 1, 1.25, 1.5, 2
  updatedAt: number // Timestamp (Date.now()) для компенсации сетевой задержки
  bufferingPeerId?: string // Кто сейчас буферизует (если у кого-то зависло)
}

// Единый интерфейс адаптера для любого плеера
export interface IVideoPlayerAdapter {
  mount: (container: HTMLElement, videoId: string, callbacks: PlayerAdapterCallbacks) => Promise<void>
  play: () => void
  pause: () => void
  seekTo: (seconds: number) => void
  setPlaybackRate: (rate: number) => void
  getCurrentTime: () => number
  destroy: () => void
}

export interface PlayerAdapterCallbacks {
  onReady: () => void
  onPlay: (currentTime: number) => void
  onPause: (currentTime: number) => void
  onRateChange: (rate: number) => void
  onBufferingStart: () => void
  onBufferingEnd: (currentTime: number) => void
}

// Парсер ссылки из буфера обмена
export async function parseVideoUrl(rawUrl: string): Promise<ParsedVideoInfo | null> {
  const trimmed = rawUrl.trim()
  let urlObj: URL
  try {
    urlObj = new URL(trimmed)
  }
  catch {
    return null
  }

  // Проверка YouTube (https://youtube.com..., youtu.be/..., https://youtube.com...)
  let ytId: string | null = null
  if (urlObj.hostname.includes('youtube.com')) {
    ytId = urlObj.searchParams.get('v')
    if (!ytId && urlObj.pathname.startsWith('/shorts/')) {
      ytId = urlObj.pathname.split('/')[2] || null
    }
  }
  else if (urlObj.hostname === 'youtu.be') {
    ytId = urlObj.pathname.slice(1) || null
  }

  if (ytId) {
    let title = t('watchparty.youtube_video_id', { id: (ytId) })
    try {
      const targetVideoUrl = `https://www.youtube.com/watch?v=${ytId}`
      const apiUrl = `https://noembed.com/embed?url=${encodeURIComponent(targetVideoUrl)}`
      const res = await fetch(apiUrl)
      if (res.ok) {
        const data = await res.json()
        if (data.title)
          title = data.title
      }
    }
    catch {
      // Если noembed недоступен, оставляем базовый заголовок
    }

    return {
      platform: 'youtube',
      videoId: ytId,
      url: trimmed,
      title,
    }
  }

  return null
}
