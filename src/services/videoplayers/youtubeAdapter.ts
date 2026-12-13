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
    tag.src = 'https://youtube.com'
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
    await loadYouTubeApi()

    return new Promise((resolve) => {
      const targetDiv = document.createElement('div')
      container.innerHTML = ''
      container.appendChild(targetDiv)

      // this.player = new window.YT.Player(targetDiv, {
      //   videoId,
      //   width: '100%',
      //   height: '100%',
      //   playerVars: {
      //     autoplay: 0,
      //     controls: 1,
      //     rel: 0,
      //     modestbranding: 1,
      //     playsinline: 1,
      //   },
      this.player = new window.YT.Player(targetDiv, {
        videoId,
        host: 'https://youtube-nocookie.com',
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 0,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          origin: window.location.origin,
        },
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
