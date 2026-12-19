import { t } from '@/i18n'

const OVERLAY_LABEL_PREFIX = 'screen-annotation-overlay-'

let openingPromise: Promise<void> | null = null

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

async function closeExistingOverlays(): Promise<void> {
  const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow')
  const windows = await WebviewWindow.getAll()
  await Promise.all(windows
    .filter(window => window.label.startsWith(OVERLAY_LABEL_PREFIX))
    .map(window => window.close().catch(() => {})))
}

export async function openScreenAnnotationOverlay(): Promise<void> {
  if (!isTauriRuntime() || openingPromise)
    return openingPromise ?? undefined

  openingPromise = (async () => {
    const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow')
    const { availableMonitors } = await import('@tauri-apps/api/window')
    await closeExistingOverlays()
    const monitors = await availableMonitors()

    for (let index = 0; index < monitors.length; index++) {
      const monitor = monitors[index]!
      const position = monitor.position.toLogical(monitor.scaleFactor)
      const size = monitor.size.toLogical(monitor.scaleFactor)
      const label = `${OVERLAY_LABEL_PREFIX}${index}`
      const window = new WebviewWindow(label, {
        url: 'overlay.html',
        title: t('call.talktome_screen_annotations'),
        x: position.x,
        y: position.y,
        width: size.width,
        height: size.height,
        transparent: true,
        decorations: false,
        shadow: false,
        alwaysOnTop: true,
        skipTaskbar: true,
        focus: false,
        focusable: false,
        resizable: false,
        visible: false,
        contentProtected: true,
        preventOverflow: false,
      })

      const created = await new Promise<boolean>((resolve) => {
        void window.once('tauri://created', () => resolve(true))
        void window.once('tauri://error', () => resolve(false))
      })
      if (!created) {
        await window.close().catch(() => {})
        console.warn('[ScreenAnnotation] Не удалось создать Tauri-оверлей')
        continue
      }

      try {
        // Окно должно пропускать мышь и клавиатуру к приложению под ним.
        await window.setIgnoreCursorEvents(true)
        await window.setAlwaysOnTop(true)
        await window.setContentProtected(true).catch(() => {})
        await window.show()
      }
      catch (error) {
        console.warn('[ScreenAnnotation] Не удалось включить click-through для Tauri-оверлея:', error)
        await window.close().catch(() => {})
      }
    }
  })()

  try {
    await openingPromise
  }
  finally {
    openingPromise = null
  }
}

export async function closeScreenAnnotationOverlay(): Promise<void> {
  if (!isTauriRuntime())
    return
  if (openingPromise)
    await openingPromise.catch(() => {})
  await closeExistingOverlays().catch(() => {})
}
