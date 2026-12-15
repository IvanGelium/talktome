import type { Bytes } from '@/core/crypto'
import type { ChatFileOffer } from '@/types/chat'
// src/services/fileShare.ts
import { reactive, readonly } from 'vue'

const CHUNK_SIZE = 65536 // 64 КБ на один чанк
const WINDOW_SIZE = 4 // 4 параллельных чанка в окне (256 КБ)

export type FileTransferStatus = 'idle' | 'downloading' | 'paused' | 'completed' | 'error' | 'stopped'

export interface ActiveDownloadState {
  fileId: string
  status: FileTransferStatus
  bytesReceived: number
  totalBytes: number
  speedBytesPerSec: number
  errorText?: string
}

interface DownloadTask {
  offer: ChatFileOffer
  ownerPeerId: string
  sendPacketFn: (type: number, fields: Map<number, Bytes>, toPeerId: string) => Promise<void>
  writable?: FileSystemWritableFileStream
  memoryChunks?: Uint8Array<ArrayBuffer>[]
  nextRequestOffset: number
  writtenOffset: number
  inFlight: number
  lastSpeedCalcTime: number
  lastSpeedCalcBytes: number
}

// Ссылки на локальные File-объекты на диске (без копирования в IndexedDB!)
const localSharedFiles = new Map<string, File>()
const activeDownloads = new Map<string, DownloadTask>()

const STORAGE_KEY_STOPPED = 'talktome:files:stopped'
const STORAGE_KEY_COMPLETED = 'talktome:files:completed'

function loadIdMap(key: string): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(key)
    if (!raw)
      return {}
    const arr = JSON.parse(raw) as string[]
    const map: Record<string, boolean> = {}
    for (const id of arr) map[id] = true
    return map
  }
  catch {
    return {}
  }
}

function persistIdToStorage(key: string, fileId: string): void {
  try {
    const raw = localStorage.getItem(key)
    const arr = raw
      ? (JSON.parse(raw) as string[])
      : []
    if (!arr.includes(fileId)) {
      arr.push(fileId)
      if (arr.length > 500)
        arr.shift()
      localStorage.setItem(key, JSON.stringify(arr))
    }
  }
  catch {}
}

// Реактивное состояние для UI карточек файлов
const uiState = reactive<{
  sharedIds: Record<string, boolean>
  stoppedIds: Record<string, boolean>
  completedIds: Record<string, boolean>
  downloads: Record<string, ActiveDownloadState>
}>({
  sharedIds: {},
  stoppedIds: loadIdMap(STORAGE_KEY_STOPPED),
  completedIds: loadIdMap(STORAGE_KEY_COMPLETED),
  downloads: {},
})

export function formatFileSize(bytes: number): string {
  if (bytes < 1024)
    return `${bytes} Б`
  if (bytes < 1024 * 1024)
    return `${(bytes / 1024).toFixed(1)} КБ`
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} ГБ`
}

export function useFileShare() {
  /**
   * 1. Зарегистрировать файл на раздачу (хранит только ссылку File в RAM)
   */
  function registerSharedFile(file: File): ChatFileOffer {
    const fileId = crypto.randomUUID()
    localSharedFiles.set(fileId, file)
    uiState.sharedIds[fileId] = true

    return {
      fileId,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type || 'application/octet-stream',
    }
  }

  /**
   * 2. Остановить раздачу файла со стороны отправителя
   */
  function stopSharingFile(fileId: string): void {
    localSharedFiles.delete(fileId)
    delete uiState.sharedIds[fileId]
    uiState.stoppedIds[fileId] = true
    persistIdToStorage(STORAGE_KEY_STOPPED, fileId)
  }

  /**
   * 3. Обработка входящего запроса чанка (на стороне раздающего)
   */
  async function handleChunkRequest(
    requesterPeerId: string,
    payloadJson: string,
    sendReply: (fields: Map<number, Bytes>, toPeerId: string) => Promise<void>,
  ): Promise<void> {
    const req = JSON.parse(payloadJson) as { fileId: string, offset: number, length: number }
    const file = localSharedFiles.get(req.fileId)

    // Если раздающий закрыл раздачу или перезагрузил страницу — отправляем пустой ответ с флагом stopped
    if (!file) {
      const meta = JSON.stringify({ fileId: req.fileId, offset: req.offset, stopped: true })
      await sendReply(new Map([
        [
          0x01,
          new TextEncoder().encode(meta),
        ],
      ]), requesterPeerId)
      return
    }

    const end = Math.min(req.offset + req.length, file.size)
    const sliceBuffer = await file.slice(req.offset, end).arrayBuffer()
    const chunkBytes = new Uint8Array(sliceBuffer)

    const meta = JSON.stringify({ fileId: req.fileId, offset: req.offset, stopped: false })
    await sendReply(
      new Map<number, Bytes>([
        [
          0x01,
          new TextEncoder().encode(meta),
        ],
        [0x04, chunkBytes],
      ]),
      requesterPeerId,
    )
  }

  /**
   * 4. Начать скачивание файла напрямую на диск
   */
  async function startDownload(
    offer: ChatFileOffer,
    ownerPeerId: string,
    sendPacketFn: (type: number, fields: Map<number, Bytes>, toPeerId: string) => Promise<void>,
  ): Promise<void> {
    if (activeDownloads.has(offer.fileId))
      return

    let writable: FileSystemWritableFileStream | undefined
    let memoryChunks: Uint8Array<ArrayBuffer>[] | undefined

    // В Chrome/Edge открываем нативный диалог сохранения и пишем потоком сразу на диск
    if ('showSaveFilePicker' in window) {
      try {
        const handle = await (window as any).showSaveFilePicker({
          suggestedName: offer.fileName,
        })
        writable = await handle.createWritable()
      }
      catch {
        // Пользователь отменил выбор пути сохранения
        return
      }
    }
    else {
      // Фолбэк для Firefox / Safari
      memoryChunks = []
    }

    const task: DownloadTask = {
      offer,
      ownerPeerId,
      sendPacketFn,
      writable,
      memoryChunks,
      nextRequestOffset: 0,
      writtenOffset: 0,
      inFlight: 0,
      lastSpeedCalcTime: Date.now(),
      lastSpeedCalcBytes: 0,
    }

    activeDownloads.set(offer.fileId, task)
    uiState.downloads[offer.fileId] = {
      fileId: offer.fileId,
      status: 'downloading',
      bytesReceived: 0,
      totalBytes: offer.fileSize,
      speedBytesPerSec: 0,
    }

    pumpDownloadWindow(task)
  }

  function pumpDownloadWindow(task: DownloadTask): void {
    const dlState = uiState.downloads[task.offer.fileId]
    if (!dlState || dlState.status !== 'downloading')
      return

    while (task.inFlight < WINDOW_SIZE && task.nextRequestOffset < task.offer.fileSize) {
      const offset = task.nextRequestOffset
      const length = Math.min(CHUNK_SIZE, task.offer.fileSize - offset)
      task.nextRequestOffset += length
      task.inFlight++

      const reqMeta = JSON.stringify({ fileId: task.offer.fileId, offset, length })
      void task.sendPacketFn(
        15, // PacketType.FILE_CHUNK_REQ
        new Map([
          [
            0x01,
            new TextEncoder().encode(reqMeta),
          ],
        ]),
        task.ownerPeerId,
      )
    }
  }

  /**
   * 5. Обработка пришедшего чанка файла (на стороне скачивающего)
   */
  async function handleChunkData(metaJson: string, chunkBytes?: Bytes): Promise<void> {
    const meta = JSON.parse(metaJson) as { fileId: string, offset: number, stopped?: boolean }
    const task = activeDownloads.get(meta.fileId)
    const dlState = uiState.downloads[meta.fileId]
    if (!task || !dlState)
      return
    if (meta.stopped || !chunkBytes) {
      markRemoteFileStopped(meta.fileId)
      return
    }
    task.inFlight = Math.max(0, task.inFlight - 1)

    if (meta.stopped || !chunkBytes) {
      dlState.status = 'stopped'
      dlState.errorText = 'Раздающий остановил раздачу или вышел из сети'
      await cleanupTask(meta.fileId)
      return
    }

    // Записываем кусок на диск (по смещению offset, чтобы порядок чанков всегда был строгим)
    if (task.writable) {
      await task.writable.write({ type: 'write', position: meta.offset, data: chunkBytes })
    }
    else if (task.memoryChunks) {
      task.memoryChunks.push(chunkBytes)
    }

    dlState.bytesReceived += chunkBytes.length

    // Пересчитываем скорость раз в 500 мс
    const now = Date.now()
    const elapsed = (now - task.lastSpeedCalcTime) / 1000
    if (elapsed >= 0.5) {
      dlState.speedBytesPerSec = Math.round((dlState.bytesReceived - task.lastSpeedCalcBytes) / elapsed)
      task.lastSpeedCalcTime = now
      task.lastSpeedCalcBytes = dlState.bytesReceived
    }

    // Проверяем завершение загрузки
    if (dlState.bytesReceived >= task.offer.fileSize) {
      uiState.completedIds[meta.fileId] = true
      persistIdToStorage(STORAGE_KEY_COMPLETED, meta.fileId)
      dlState.status = 'completed'
      dlState.speedBytesPerSec = 0

      if (task.writable) {
        await task.writable.close()
      }
      else if (task.memoryChunks) {
        const blob = new Blob(task.memoryChunks, { type: task.offer.mimeType })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = task.offer.fileName
        a.click()
        URL.revokeObjectURL(url)
      }

      activeDownloads.delete(meta.fileId)
      return
    }

    // Запрашиваем следующую порцию чанков
    pumpDownloadWindow(task)
  }

  async function cancelDownload(fileId: string): Promise<void> {
    const dlState = uiState.downloads[fileId]
    if (dlState) {
      dlState.status = 'idle'
    }
    await cleanupTask(fileId)
  }

  async function cleanupTask(fileId: string): Promise<void> {
    const task = activeDownloads.get(fileId)
    if (!task)
      return
    activeDownloads.delete(fileId)
    try {
      await task.writable?.abort()
    }
    catch {}
  }

  function markRemoteFileStopped(fileId: string): void {
    uiState.stoppedIds[fileId] = true
    persistIdToStorage(STORAGE_KEY_STOPPED, fileId)

    const dlState = uiState.downloads[fileId]
    if (dlState) {
      dlState.status = 'stopped'
      dlState.errorText = 'Раздача остановлена отправителем'
      void cleanupTask(fileId)
    }
  }
  return {
    state: readonly(uiState),
    registerSharedFile,
    stopSharingFile,
    handleChunkRequest,
    startDownload,
    handleChunkData,
    cancelDownload,
    markRemoteFileStopped,
  }
}
