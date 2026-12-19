import type { Bytes } from '@/core/crypto'
import type { ChatFileOffer } from '@/types/chat'
import { reactive, readonly } from 'vue'
import { t } from '@/i18n'
import {
  deleteStoredFileTransfer,
  deleteStoredSharedFile,
  getAllStoredSharedFiles,
  getStoredFileTransfer,
  getStoredSharedFile,
  saveStoredFileTransfer,
  saveStoredSharedFile,
} from '@/services/db/fileTransferDb'

export const FILE_CHUNK_SIZE = 65536 // 64 КБ на один чанк
export const FILE_CHUNK_WINDOW = 4 // 4 параллельных чанка в окне (256 КБ)
export const FILE_CHUNK_TIMEOUT_MS = 4000
export const FILE_CHUNK_MAX_ATTEMPTS = 4
export const FILE_CHECKPOINT_CHUNKS = 256

export type FileTransferStatus = 'idle' | 'downloading' | 'paused' | 'completed' | 'error' | 'stopped'

export interface ActiveDownloadState {
  fileId: string
  status: FileTransferStatus
  bytesReceived: number
  totalBytes: number
  speedBytesPerSec: number
  errorText?: string
}

interface ChunkDescriptor {
  index: number
  offset: number
  length: number
  attempts: number
  requestId: string | null
  timeoutId: ReturnType<typeof setTimeout> | null
}

interface DownloadTask {
  offer: ChatFileOffer
  ownerPeerId: string
  sendPacketFn: (type: number, fields: Map<number, Bytes>, toPeerId: string) => Promise<void>
  writable?: FileSystemWritableFileStream
  memoryChunks?: Map<number, Bytes>
  handle?: FileSystemFileHandle
  chunks: ChunkDescriptor[]
  nextChunkIndex: number
  inFlight: Map<string, ChunkDescriptor>
  receivedChunks: Set<number>
  committedChunks: Set<number>
  chunksSinceCheckpoint: number
  processingChain: Promise<void>
  lastSpeedCalcTime: number
  lastSpeedCalcBytes: number
  finished: boolean
  persistChain: Promise<void>
  lastPersistAt: number
}

type PermissionFileHandle = FileSystemFileHandle & {
  queryPermission?: (options?: { mode?: 'read' | 'readwrite' }) => Promise<PermissionState>
  requestPermission?: (options?: { mode?: 'read' | 'readwrite' }) => Promise<PermissionState>
}

// Ссылки на локальные File-объекты на диске (без копирования в IndexedDB!)
const localSharedFiles = new Map<string, Blob>()
const activeDownloads = new Map<string, DownloadTask>()
let restoreSharedFilesPromise: Promise<void> | null = null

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
    return t('files.size_bytes', { value: (bytes) })
  if (bytes < 1024 * 1024) {
    return t('files.size_kb', {
      value: ((bytes / 1024).toFixed(1)),
    })
  }
  if (bytes < 1024 * 1024 * 1024) {
    return t('files.size_mb', {
      value: ((bytes / (1024 * 1024)).toFixed(1)),
    })
  }
  return t('files.size_gb', {
    value: ((bytes / (1024 * 1024 * 1024)).toFixed(2)),
  })
}

export function useFileShare() {
  /**
   * 1. Зарегистрировать файл на раздачу и сохранить его копию для восстановления после reload
   */
  async function registerSharedFile(file: File): Promise<ChatFileOffer> {
    const fileId = crypto.randomUUID()
    localSharedFiles.set(fileId, file)
    uiState.sharedIds[fileId] = true

    if (typeof indexedDB !== 'undefined') {
      try {
        await saveStoredSharedFile({
          fileId,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type || 'application/octet-stream',
          blob: file,
          updatedAt: Date.now(),
        })
      }
      catch (error) {
        console.warn('[FileShare] Не удалось сохранить файл для восстановления раздачи:', error)
      }
    }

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
  async function stopSharingFile(fileId: string): Promise<void> {
    localSharedFiles.delete(fileId)
    delete uiState.sharedIds[fileId]
    uiState.stoppedIds[fileId] = true
    persistIdToStorage(STORAGE_KEY_STOPPED, fileId)
    await deleteStoredSharedFile(fileId).catch(() => {})
  }

  /**
   * 3. Обработка входящего запроса чанка (на стороне раздающего)
   */
  async function handleChunkRequest(
    requesterPeerId: string,
    payloadJson: string,
    sendReply: (fields: Map<number, Bytes>, toPeerId: string) => Promise<void>,
  ): Promise<void> {
    let rawRequest: { fileId?: unknown, offset?: unknown, length?: unknown, requestId?: unknown }
    try {
      rawRequest = JSON.parse(payloadJson) as typeof rawRequest
    }
    catch {
      return
    }

    if (typeof rawRequest.fileId !== 'string')
      return

    const requestId = typeof rawRequest.requestId === 'string'
      ? rawRequest.requestId
      : undefined
    const offset = Math.floor(Number(rawRequest.offset))
    const requestedLength = Math.floor(Number(rawRequest.length))
    let file = localSharedFiles.get(rawRequest.fileId)
    if (!file) {
      const restored = await getStoredSharedFile(rawRequest.fileId).catch(() => undefined)
      if (restored) {
        file = restored.blob
        localSharedFiles.set(rawRequest.fileId, restored.blob)
        uiState.sharedIds[rawRequest.fileId] = true
      }
    }

    if (!file || !Number.isFinite(offset) || !Number.isFinite(requestedLength) || offset < 0 || requestedLength <= 0 || offset >= file.size)
      return

    // Удалённый пир не может попросить больше одного чанка за раз.
    const length = Math.min(requestedLength, FILE_CHUNK_SIZE)
    const end = Math.min(offset + length, file.size)
    const sliceBuffer = await file.slice(offset, end).arrayBuffer()
    const chunkBytes = new Uint8Array(sliceBuffer)

    const meta = JSON.stringify({
      fileId: rawRequest.fileId,
      requestId,
      offset,
      stopped: false,
    })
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
    let memoryChunks: Map<number, Bytes> | undefined
    let handle: FileSystemFileHandle | undefined
    let receivedChunks = new Set<number>()
    let bytesReceived = 0

    const chunks: ChunkDescriptor[] = []
    for (let offset = 0; offset < offer.fileSize; offset += FILE_CHUNK_SIZE) {
      chunks.push({
        index: chunks.length,
        offset,
        length: Math.min(FILE_CHUNK_SIZE, offer.fileSize - offset),
        attempts: 0,
        requestId: null,
        timeoutId: null,
      })
    }

    // В Chrome/Edge открываем нативный диалог сохранения и пишем потоком сразу на диск
    if ('showSaveFilePicker' in window) {
      const stored = await getStoredFileTransfer(offer.fileId).catch(() => undefined)
      if (stored?.handle && stored.fileSize === offer.fileSize) {
        try {
          const storedHandle = stored.handle as PermissionFileHandle
          let permission: PermissionState = 'granted'
          if (storedHandle.queryPermission)
            permission = await storedHandle.queryPermission({ mode: 'readwrite' })
          if (permission !== 'granted' && storedHandle.requestPermission)
            permission = await storedHandle.requestPermission({ mode: 'readwrite' })
          if (permission === 'granted') {
            handle = storedHandle
            writable = await handle.createWritable({ keepExistingData: true })
            receivedChunks = new Set(
              stored.receivedChunks.filter(index =>
                Number.isInteger(index) && index >= 0 && index < chunks.length,
              ),
            )
            bytesReceived = [...receivedChunks]
              .reduce((total, index) => total + (chunks[index]?.length ?? 0), 0)
          }
        }
        catch {}
      }

      if (!writable) {
        try {
          handle = await (window as any).showSaveFilePicker({
            suggestedName: offer.fileName,
          })
          writable = await handle!.createWritable()
        }
        catch {
          // Пользователь отменил выбор пути сохранения
          return
        }
        receivedChunks = new Set()
        bytesReceived = 0
      }
    }
    else {
      // Фолбэк для Firefox / Safari
      memoryChunks = new Map()
    }

    const task: DownloadTask = {
      offer,
      ownerPeerId,
      sendPacketFn,
      writable,
      memoryChunks,
      handle,
      chunks,
      nextChunkIndex: 0,
      inFlight: new Map(),
      receivedChunks,
      committedChunks: new Set(receivedChunks),
      chunksSinceCheckpoint: 0,
      processingChain: Promise.resolve(),
      lastSpeedCalcTime: Date.now(),
      lastSpeedCalcBytes: 0,
      finished: false,
      persistChain: Promise.resolve(),
      lastPersistAt: 0,
    }

    activeDownloads.set(offer.fileId, task)
    uiState.downloads[offer.fileId] = {
      fileId: offer.fileId,
      status: 'downloading',
      bytesReceived,
      totalBytes: offer.fileSize,
      speedBytesPerSec: 0,
    }

    if (handle)
      queueProgressPersist(task, true)

    if (chunks.length === 0 || receivedChunks.size === chunks.length) {
      await finishDownload(task)
      return
    }

    pumpDownloadWindow(task)
  }

  function clearTaskTimers(task: DownloadTask): void {
    for (const chunk of task.chunks) {
      if (chunk.timeoutId !== null) {
        clearTimeout(chunk.timeoutId)
        chunk.timeoutId = null
      }
    }
    for (const request of task.inFlight.values()) {
      if (request.timeoutId !== null) {
        clearTimeout(request.timeoutId)
        request.timeoutId = null
      }
    }
    task.inFlight.clear()
  }

  function queueProgressPersist(task: DownloadTask, force = false): void {
    if (!task.handle)
      return
    const now = Date.now()
    if (!force && now - task.lastPersistAt < 800)
      return
    task.lastPersistAt = now

    task.persistChain = task.persistChain
      .then(() => saveStoredFileTransfer({
        fileId: task.offer.fileId,
        fileName: task.offer.fileName,
        fileSize: task.offer.fileSize,
        mimeType: task.offer.mimeType,
        ownerPeerId: task.ownerPeerId,
        receivedChunks: [...task.committedChunks].sort((left, right) => left - right),
        handle: task.handle,
        updatedAt: now,
      }))
      .catch(() => {})
  }

  function discardStoredProgress(task: DownloadTask): void {
    void task.persistChain
      .then(() => deleteStoredFileTransfer(task.offer.fileId))
      .catch(() => {})
  }

  function failDownload(
    task: DownloadTask,
    status: FileTransferStatus,
    errorText: string,
    discardStored = false,
  ): void {
    if (task.finished)
      return
    task.finished = true
    clearTaskTimers(task)
    activeDownloads.delete(task.offer.fileId)

    const dlState = uiState.downloads[task.offer.fileId]
    if (dlState) {
      dlState.status = status
      dlState.errorText = errorText || undefined
      dlState.speedBytesPerSec = 0
    }

    if (task.writable) {
      void task.writable.abort().catch(() => {})
    }
    task.memoryChunks?.clear()
    if (discardStored)
      discardStoredProgress(task)
  }

  function pumpDownloadWindow(task: DownloadTask): void {
    const dlState = uiState.downloads[task.offer.fileId]
    if (task.finished || !dlState || dlState.status !== 'downloading')
      return

    while (task.inFlight.size < FILE_CHUNK_WINDOW && task.nextChunkIndex < task.chunks.length) {
      const chunk = task.chunks[task.nextChunkIndex]
      task.nextChunkIndex += 1
      if (!chunk || task.receivedChunks.has(chunk.index))
        continue
      sendChunkRequest(task, chunk)
    }
  }

  function sendChunkRequest(task: DownloadTask, chunk: ChunkDescriptor): void {
    const requestId = crypto.randomUUID()
    chunk.attempts += 1
    chunk.requestId = requestId
    task.inFlight.set(requestId, chunk)

    chunk.timeoutId = setTimeout(() => {
      if (task.finished || chunk.requestId !== requestId)
        return

      chunk.requestId = null
      chunk.timeoutId = null
      task.inFlight.delete(requestId)

      if (chunk.attempts >= FILE_CHUNK_MAX_ATTEMPTS) {
        failDownload(task, 'error', t('files.chunk_unavailable', { offset: (chunk.offset) }))
        return
      }

      sendChunkRequest(task, chunk)
    }, FILE_CHUNK_TIMEOUT_MS)

    const meta = JSON.stringify({
      fileId: task.offer.fileId,
      requestId,
      offset: chunk.offset,
      length: chunk.length,
    })
    void task.sendPacketFn(
      15, // PacketType.FILE_CHUNK_REQ
      new Map([
        [
          0x01,
          new TextEncoder().encode(meta),
        ],
      ]),
      task.ownerPeerId,
    ).catch(() => {
      // Таймаут запроса выполнит повторную отправку.
    })
  }

  /**
   * 5. Обработка пришедшего чанка файла (на стороне скачивающего)
   */
  async function handleChunkData(metaJson: string, chunkBytes?: Bytes): Promise<void> {
    let rawMeta: { fileId?: unknown, requestId?: unknown, offset?: unknown, stopped?: unknown }
    try {
      rawMeta = JSON.parse(metaJson) as typeof rawMeta
    }
    catch {
      return
    }

    if (typeof rawMeta.fileId !== 'string')
      return
    const task = activeDownloads.get(rawMeta.fileId)
    const dlState = uiState.downloads[rawMeta.fileId]
    if (!task || !dlState || task.finished)
      return

    if (rawMeta.stopped) {
      markRemoteFileStopped(rawMeta.fileId)
      return
    }

    const requestedId = typeof rawMeta.requestId === 'string'
      ? rawMeta.requestId
      : ''
    const offset = Number(rawMeta.offset)
    const request = requestedId
      ? task.inFlight.get(requestedId)
      : [
          ...task.inFlight.values(),
        ].find(chunk => chunk.offset === offset)
    if (!request || request.offset !== offset)
      return
    if (!chunkBytes || chunkBytes.length !== request.length)
      return

    if (request.timeoutId !== null) {
      clearTimeout(request.timeoutId)
      request.timeoutId = null
    }
    task.inFlight.delete(request.requestId as string)
    request.requestId = null

    const operation = task.processingChain.then(async () => {
      if (task.finished)
        return
      if (task.receivedChunks.has(request.index)) {
        pumpDownloadWindow(task)
        return
      }

      try {
        // Пишем по смещению: порядок прихода чанков не важен.
        if (task.writable) {
          await task.writable.write({ type: 'write', position: request.offset, data: chunkBytes })
        }
        else {
          task.memoryChunks?.set(request.index, chunkBytes)
        }
      }
      catch {
        failDownload(task, 'error', t('files.failed_to_write_received_file_fragment'))
        return
      }
      if (task.finished)
        return

      task.receivedChunks.add(request.index)
      dlState.bytesReceived += chunkBytes.length

      // Пересчитываем скорость раз в 500 мс
      const now = Date.now()
      const elapsed = (now - task.lastSpeedCalcTime) / 1000
      if (elapsed >= 0.5) {
        dlState.speedBytesPerSec = Math.round((dlState.bytesReceived - task.lastSpeedCalcBytes) / elapsed)
        task.lastSpeedCalcTime = now
        task.lastSpeedCalcBytes = dlState.bytesReceived
      }

      if (task.receivedChunks.size === task.chunks.length) {
        await finishDownload(task)
        return
      }

      task.chunksSinceCheckpoint += 1
      if (task.handle && task.writable && task.chunksSinceCheckpoint >= FILE_CHECKPOINT_CHUNKS) {
        try {
          await checkpointProgress(task)
        }
        catch {
          failDownload(task, 'error', t('files.failed_to_save_intermediate_file_progress'))
          return
        }
      }

      pumpDownloadWindow(task)
    })
    task.processingChain = operation.catch(() => {})
    await operation
  }

  async function checkpointProgress(task: DownloadTask): Promise<void> {
    if (!task.handle || !task.writable)
      return

    // FileSystemWritableFileStream сохраняет изменения в основном файле только после close().
    await task.writable.close()
    task.writable = undefined
    task.committedChunks = new Set(task.receivedChunks)
    task.chunksSinceCheckpoint = 0
    queueProgressPersist(task, true)

    if (task.receivedChunks.size < task.chunks.length) {
      task.writable = await task.handle.createWritable({ keepExistingData: true })
    }
  }

  async function finishDownload(task: DownloadTask): Promise<void> {
    if (task.finished)
      return
    task.finished = true
    clearTaskTimers(task)
    activeDownloads.delete(task.offer.fileId)

    const dlState = uiState.downloads[task.offer.fileId]
    try {
      if (task.writable) {
        await task.writable.close()
      }
      else if (task.memoryChunks) {
        const orderedChunks = [
          ...task.memoryChunks.entries(),
        ]
          .sort(([left], [right]) => left - right)
          .map(([, chunk]) => chunk)
        const blob = new Blob(orderedChunks, { type: task.offer.mimeType })
        const url = URL.createObjectURL(blob)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = task.offer.fileName
        anchor.click()
        URL.revokeObjectURL(url)
      }

      await task.persistChain
      await deleteStoredFileTransfer(task.offer.fileId).catch(() => {})
      uiState.completedIds[task.offer.fileId] = true
      persistIdToStorage(STORAGE_KEY_COMPLETED, task.offer.fileId)
      if (dlState) {
        dlState.status = 'completed'
        dlState.speedBytesPerSec = 0
      }
    }
    catch {
      if (dlState) {
        dlState.status = 'error'
        dlState.errorText = t('files.failed_to_complete_saving_file')
        dlState.speedBytesPerSec = 0
      }
    }
  }

  async function cancelDownload(fileId: string): Promise<void> {
    const task = activeDownloads.get(fileId)
    if (task) {
      failDownload(task, 'idle', '', true)
      return
    }
    const dlState = uiState.downloads[fileId]
    if (dlState) {
      dlState.status = 'idle'
      dlState.errorText = undefined
    }
  }

  function abortDownloadsFromPeer(peerId: string): void {
    for (const task of [
      ...activeDownloads.values(),
    ]) {
      if (task.ownerPeerId === peerId) {
        failDownload(task, 'error', t('files.the_sender_has_gone_offline_try_downloading_the_file_later'))
      }
    }
  }

  function markRemoteFileStopped(fileId: string): void {
    uiState.stoppedIds[fileId] = true
    persistIdToStorage(STORAGE_KEY_STOPPED, fileId)

    const task = activeDownloads.get(fileId)
    if (task) {
      failDownload(task, 'stopped', t('files.sharing_stopped_by_the_sender'), true)
    }
  }

  async function restoreSharedFiles(): Promise<void> {
    if (typeof indexedDB === 'undefined')
      return
    if (!restoreSharedFilesPromise) {
      restoreSharedFilesPromise = getAllStoredSharedFiles()
        .then((records) => {
          for (const record of records) {
            localSharedFiles.set(record.fileId, record.blob)
            uiState.sharedIds[record.fileId] = true
          }
        })
        .catch(() => {})
    }
    await restoreSharedFilesPromise
  }

  return {
    state: readonly(uiState),
    registerSharedFile,
    stopSharingFile,
    handleChunkRequest,
    startDownload,
    handleChunkData,
    cancelDownload,
    abortDownloadsFromPeer,
    markRemoteFileStopped,
    restoreSharedFiles,
  }
}
