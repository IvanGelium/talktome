import type { IVideoPlayerAdapter, PlayerAdapterCallbacks } from '@/services/videoProviders'

declare global {
  interface Window {
    YT: any
    onYouTubeIframeAPIReady?: () => void
  }
}

let ytApiPromise: Promise<void> | null = null

function loadYouTubeApi(): Promise<void> {
  if (window.YT?.Player)
    return Promise.resolve()
  if (ytApiPromise)
    return ytApiPromise

  ytApiPromise = new Promise((resolve) => {
    const tag = document.createElement('script')
    tag.src = 'https://youtube.com/iframe_api'
    window.onYouTubeIframeAPIReady = () => resolve()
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
    // 1. Создаем и вставляем iframe СРАЗУ, не дожидаясь загрузки внешнего скрипта API
    const iframe = document.createElement('iframe')
    const origin = encodeURIComponent(window.location.origin)
    iframe.src = `https://youtube.com/embed/${videoId}?enablejsapi=1&autoplay=1&controls=1&rel=0&playsinline=1&origin=${origin}`
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; web-share'
    // iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
    iframe.allowFullscreen = true
    iframe.style.width = '100%'
    iframe.style.height = '100%'
    iframe.style.border = 'none'
    iframe.style.display = 'block'

    container.innerHTML = ''
    container.appendChild(iframe)

    // 2. Подключаем JS API для синхронизации паузы, перемотки и скорости
    try {
      await loadYouTubeApi()
    }
    catch (err) {
      console.error('[YouTubeAdapter]', err)
      return
    }

    return new Promise((resolve) => {
      this.player = new window.YT.Player(iframe, {
        events: {
          onReady: (e: any) => {
            e.target.setPlaybackQuality?.('hd720')
            callbacks.onReady()
            resolve()
          },
          onStateChange: (e: any) => {
            const YTState = window.YT.PlayerState
            const time = this.getCurrentTime()

            if (e.data === YTState.PLAYING) {
              e.target.setPlaybackQuality?.('hd720')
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
