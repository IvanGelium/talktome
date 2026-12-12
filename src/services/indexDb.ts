import type { DBSchema, IDBPDatabase } from 'idb'
import type { PeerRecord, RoomRecord, UserProfile } from '@/types/user'
import { openDB } from 'idb'
import { toRaw } from 'vue'

const DB_NAME = 'talktome-db-v1'
const DB_VERSION = 1
const MAX_MEDIA_FILES = 100

interface TalkToMeDB extends DBSchema {
  profile: {
    key: string
    value: UserProfile
  }
  peers: {
    key: string
    value: PeerRecord
    indexes: { 'by-lastSeen': number }
  }
  rooms: {
    key: string
    value: RoomRecord
    indexes: { 'by-lastJoined': number }
  }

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
      type: 'sticker' | 'sound' | 'room-cover'
      blob: Blob
    }
  }
}

function clonePlain<T>(data: T): T {
  const raw = toRaw(data)
  return structuredClone(raw)
}

class IndexedDbService {
  private dbPromise: Promise<IDBPDatabase<TalkToMeDB>>
  private isFallbackMemory = false
  private memoryStorage = new Map<string, any>()
  constructor() {
    this.dbPromise = this.initDb()
  }

  private initDb(): Promise<IDBPDatabase<TalkToMeDB>> {
    return openDB<TalkToMeDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('profile')) {
          db.createObjectStore('profile')
        }
        if (!db.objectStoreNames.contains('peers')) {
          const peerStore = db.createObjectStore('peers', { keyPath: 'id' })
          peerStore.createIndex('by-lastSeen', 'lastSeen')
        }
        if (!db.objectStoreNames.contains('rooms')) {
          const roomStore = db.createObjectStore('rooms', { keyPath: 'id' })
          roomStore.createIndex('by-lastJoined', 'lastJoined')
        }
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

  async getProfile(): Promise<UserProfile | undefined> {
    const db = await this.dbPromise
    return db.get('profile', 'current')
  }

  async saveProfile(profile: UserProfile): Promise<void> {
    const db = await this.dbPromise
    await db.put('profile', clonePlain(profile), 'current')
  }

  async getAllPeers(): Promise<PeerRecord[]> {
    const db = await this.dbPromise
    return db.getAll('peers')
  }

  async savePeer(peer: PeerRecord): Promise<void> {
    const db = await this.dbPromise
    await db.put('peers', clonePlain(peer))
  }

  async deletePeer(id: string): Promise<void> {
    const db = await this.dbPromise
    await db.delete('peers', id)
  }

  async getAllRooms(): Promise<RoomRecord[]> {
    const db = await this.dbPromise
    return db.getAll('rooms')
  }

  async saveRoom(room: RoomRecord): Promise<void> {
    const db = await this.dbPromise
    await db.put('rooms', clonePlain(room))
  }

  async deleteRoom(id: string): Promise<void> {
    const db = await this.dbPromise
    await db.delete('rooms', id)
  }

  async saveMedia(key: string, blob: Blob): Promise<void> {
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

    if (count > MAX_MEDIA_FILES) {
      const index = store.index('by-timestamp')
      let cursor = await index.openCursor()
      let toDelete = count - MAX_MEDIA_FILES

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

  // --- Постоянные ассеты (стикеры, звуки саундпада, обложки) ---
  async saveAsset(
    key: string,
    name: string,
    type: 'sticker' | 'sound' | 'room-cover',
    blob: Blob,
  ): Promise<void> {
    const db = await this.dbPromise
    await db.put('assets', { key, name, type, blob })
  }

  async getAssetBlob(key: string): Promise<Blob | undefined> {
    const db = await this.dbPromise
    const record = await db.get('assets', key)
    return record?.blob
  }

  async getAllAssetsByType(type: 'sticker' | 'sound' | 'room-cover') {
    const db = await this.dbPromise
    const all = await db.getAll('assets')
    return all.filter(item => item.type === type)
  }

  async deleteAsset(key: string): Promise<void> {
    const db = await this.dbPromise
    await db.delete('assets', key)
  }

  async ensureReady(): Promise<boolean> {
    try {
      const db = await this.dbPromise
      const requiredStores = [
        'profile',
        'peers',
        'rooms',
        'media',
        'assets',
      ] as const
      const missing = requiredStores.some(name => !db.objectStoreNames.contains(name))

      if (missing) {
        db.close()
        await this.resetDatabase()
      }

      const tx = (await this.dbPromise).transaction('profile', 'readonly')
      await tx.done

      return true
    }
    catch (err) {
      console.warn('[IndexedDB] База недоступна, переключаемся на режим в памяти:', err)
      this.isFallbackMemory = true
      return false
    }
  }

  async resetDatabase(): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.deleteDatabase(DB_NAME)
      req.onsuccess = () => resolve()
      req.onerror = () => reject(req.error)
      req.onblocked = () => resolve()
    })
    this.dbPromise = this.initDb()
  }
}

export const dbService = new IndexedDbService()
