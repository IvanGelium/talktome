import type { DBSchema, IDBPDatabase } from 'idb'
import { openDB } from 'idb'
import { reactive } from 'vue'

export const assetVersions = reactive<Record<string, number>>({})

const DB_NAME = 'media-db-v1'
const DB_VERSION = 1
const MAX_MEDIA_FILES = 100

interface MediaDb extends DBSchema {
  media: {
    key: string
    value: {
      key: string
      blob: Blob
      mimeType: string
      timestamp: number
    }
    indexes: { 'by-timestamp': number }
  }
  assets: {
    key: string
    value: {
      key: string
      name: string
      type: 'sticker' | 'sound' | 'room-cover' | 'app'
      blob: Blob
    }
  }
}

class MediaDbService {
  private dbPromise: Promise<IDBPDatabase<MediaDb>>
  private isFallbackMemory = false
  private memoryStorage = new Map<string, any>()

  constructor() {
    this.dbPromise = this.initMediaDb()
  }

  private initMediaDb(): Promise<IDBPDatabase<MediaDb>> {
    return openDB<MediaDb>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('media')) {
          const mediaStore = db.createObjectStore('media', { keyPath: 'key' })
          mediaStore.createIndex('by-timestamp', 'timestamp')
        }
        if (!db.objectStoreNames.contains('assets')) {
          db.createObjectStore('assets', { keyPath: 'key' })
        }
      },
    })
  }

  async saveMedia(key: string, blob: Blob, maxFiles = MAX_MEDIA_FILES): Promise<void> {
    if (maxFiles <= 0)
      return

    const db = await this.dbPromise

    await db.put('media', {
      key,
      blob,
      mimeType: blob.type,
      timestamp: Date.now(),
    })

    const tx = db.transaction('media', 'readwrite')
    const store = tx.objectStore('media')
    const count = await store.count()

    if (count > maxFiles) {
      const index = store.index('by-timestamp')
      let cursor = await index.openCursor()
      let toDelete = count - maxFiles

      while (cursor && toDelete > 0) {
        await cursor.delete()
        toDelete--
        cursor = await cursor.continue()
      }
    }

    await tx.done
  }

  async getMediaBlob(key: string): Promise<Blob | undefined> {
    const db = await this.dbPromise
    const record = await db.get('media', key)
    return record?.blob
  }

  async deleteMedia(key: string): Promise<void> {
    const db = await this.dbPromise
    await db.delete('media', key)
  }

  // --- Постоянные ассеты (стикеры, звуки саундпада, обложки) ---

  async saveAsset(
    key: string,
    name: string,
    type: 'sticker' | 'sound' | 'room-cover' | 'app',
    blob: Blob,
  ): Promise<void> {
    const db = await this.dbPromise
    await db.put('assets', { key, name, type, blob })
    assetVersions[key] = (assetVersions[key] ?? 0) + 1
  }

  async getAssetBlob(key: string): Promise<Blob | undefined> {
    const db = await this.dbPromise
    const record = await db.get('assets', key)
    return record?.blob
  }

  async getAllAssetsByType(type: 'sticker' | 'sound' | 'room-cover' | 'app') {
    const db = await this.dbPromise
    const all = await db.getAll('assets')
    return all.filter(item => item.type === type)
  }

  async deleteAsset(key: string): Promise<void> {
    const db = await this.dbPromise
    await db.delete('assets', key)
  }
}

export const mediaDbService = new MediaDbService()
