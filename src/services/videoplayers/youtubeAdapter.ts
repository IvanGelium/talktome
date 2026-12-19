import type { IVideoPlayerAdapter, PlayerAdapterCallbacks } from '@/services/videoProviders'
import { t } from '@/i18n'

declare global {
  interface Window {
    YT: any
    onYouTubeIframeAPIReady?: () => void
  }
}

let ytApiPromise: Promise<void> | null = null

export function preloadYouTubeApi(): Promise<void> {
  if (window.YT?.Player)
    return Promise.resolve()
  if (ytApiPromise)
    return ytApiPromise

  ytApiPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector('script[src*="iframe_api"]')
    if (existingScript && window.YT?.Player) {
      resolve()
      return
    }

    const tag = document.createElement('script')
    const domain = 'https://www.youtube.com'
    tag.src = `${domain}/iframe_api`
    tag.async = true

    const timeoutId = window.setTimeout(() => {
      ytApiPromise = null
      reject(new Error(t('watchparty.youtube_api_loading_timeout')))
    }, 10000)

    const prevCallback = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeoutId)
      prevCallback?.()
      resolve()
    }

    tag.onerror = () => {
      window.clearTimeout(timeoutId)
      ytApiPromise = null
      reject(new Error(t('watchparty.error_loading_youtube_api_script')))
    }

    document.head.appendChild(tag)
  })

  return ytApiPromise
}

export class YouTubePlayerAdapter implements IVideoPlayerAdapter {
  private player: any = null

  async mount(
    container: HTMLElement,
    videoId: string,
    callbacks: PlayerAdapterCallbacks,
  ): Promise<void> {
    // 1. Сначала гарантированно дожидаемся загрузки YT.Player
    await preloadYouTubeApi()

    return new Promise((resolve) => {
      const targetDiv = document.createElement('div')
      container.innerHTML = ''
      container.appendChild(targetDiv)

      // 2. Даем YT.Player самому создать iframe — так onStateChange и playVideo работают 100%
      this.player = new window.YT.Player(targetDiv, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 1,
          controls: 1,
          rel: 0,
          playsinline: 1,
          vq: 'large',
          origin: window.location.origin,
        },
        events: {
          onReady: (e: any) => {
            e.target.setPlaybackQuality?.('large')
            callbacks.onReady()
            resolve()
          },
          onStateChange: (e: any) => {
            const YTState = window.YT.PlayerState
            const time = this.getCurrentTime()

            if (e.data === YTState.PLAYING) {
              // e.target.setPlaybackQuality?.('hd720')
              callbacks.onBufferingEnd(time)
              callbacks.onPlay(time)
            }
            else if (e.data === YTState.PAUSED) {
              callbacks.onPause(time)
            }
            else if (e.data === YTState.BUFFERING) {
              callbacks.onBufferingStart()
            }
          },
          onPlaybackRateChange: (e: any) => {
            callbacks.onRateChange(e.data)
          },
        },
      })
    })
  }

  play(): void {
    this.player?.playVideo?.()
  }

  pause(): void {
    this.player?.pauseVideo?.()
  }

  seekTo(seconds: number): void {
    this.player?.seekTo?.(seconds, true)
  }

  setPlaybackRate(rate: number): void {
    this.player?.setPlaybackRate?.(rate)
  }

  getCurrentTime(): number {
    return Number(this.player?.getCurrentTime?.() || 0)
  }

  destroy(): void {
    this.player?.destroy?.()
    this.player = null
  }
}
