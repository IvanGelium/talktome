import type { DBSchema, IDBPDatabase } from 'idb'
import type { Bytes, UserIdentity } from '@/core/crypto'
import type { GroupRecord, PeerRecord, RoomRecord, UserProfile } from '@/types/user'
import { openDB } from 'idb'
import { toRaw } from 'vue'
import { t } from '@/i18n'

// export const assetVersions = reactive<Record<string, number>>({})

const DB_NAME = 'talktome-db-v1'
const DB_VERSION = 4
// const MAX_MEDIA_FILES = 100
const MAX_MESSAGES_PER_GROUP = 10_000
export const MESSAGE_PAGE_SIZE = 150

export interface BackupDump {
  version: number
  exportedAt: number
  identity?: {
    publicKeyJwk: JsonWebKey
    privateKeyJwk: JsonWebKey
    publicKeyRawBase64: string
  }
  profile?: UserProfile
  peers: PeerRecord[]
  groups: GroupRecord[]
}
export interface StoredMessageRecord {
  packetIdHex: string // Ключ: 16 байт UUIDv7 в hex (32 символа)
  groupId: string // ID группы
  channelIdHex: string // ID канала внутри группы
  timestamp: number // Извлечен из UUIDv7 для быстрой выборки дельты
  rawPacket: Bytes // Полный подписанный бинарный пакет (для P2P-синка)
}

export interface CallUiStateRecord {
  roomId: string
  chatCollapsed: boolean
  updatedAt: number
}

export interface MessageHistoryCursor {
  timestamp: number
  packetIdHex: string
}

interface TalkToMeDB extends DBSchema {
  profile: {
    key: string
    value: UserProfile
  }
  identity: {
    key: string
    value: UserIdentity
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
  groups: {
    key: string
    value: GroupRecord
    indexes: { 'by-lastJoined': number }
  }
  messages: {
    key: string
    value: StoredMessageRecord
    indexes: {
      'by-group-ts': [string, number]
      'by-group-channel-ts': [string, string, number, string]
    }
  }
  callUi: {
    key: string
    value: CallUiStateRecord
  }
  // media: {
  //   key: string
  //   value: {
  //     key: string
  //     blob: Blob
  //     mimeType: string
  //     timestamp: number
  //   }
  //   indexes: { 'by-timestamp': number }
  // }
  // assets: {
  //   key: string
  //   value: {
  //     key: string
  //     name: string
  //     type: 'sticker' | 'sound' | 'room-cover'
  //     blob: Blob
  //   }
  // }
}

function clonePlain<T>(data: T): T {
  const raw = toRaw(data)
  return structuredClone(raw)
}

class CallDbService {
  private dbPromise: Promise<IDBPDatabase<TalkToMeDB>>
  private isFallbackMemory = false
  private memoryStorage = new Map<string, any>()

  constructor() {
    this.dbPromise = this.initCallDb()
  }

  private initCallDb(): Promise<IDBPDatabase<TalkToMeDB>> {
    return openDB<TalkToMeDB>(DB_NAME, DB_VERSION, {
      upgrade(db, _oldVersion, _newVersion, transaction) {
        if (!db.objectStoreNames.contains('profile')) {
          db.createObjectStore('profile')
        }
        if (!db.objectStoreNames.contains('identity')) {
          db.createObjectStore('identity')
        }
        if (!db.objectStoreNames.contains('peers')) {
          const peerStore = db.createObjectStore('peers', { keyPath: 'id' })
          peerStore.createIndex('by-lastSeen', 'lastSeen')
        }
        if (!db.objectStoreNames.contains('rooms')) {
          const roomStore = db.createObjectStore('rooms', { keyPath: 'id' })
          roomStore.createIndex('by-lastJoined', 'lastJoined')
        }
        if (!db.objectStoreNames.contains('groups')) {
          const groupStore = db.createObjectStore('groups', { keyPath: 'id' })
          groupStore.createIndex('by-lastJoined', 'lastJoined')
        }
        if (!db.objectStoreNames.contains('messages')) {
          const msgStore = db.createObjectStore('messages', { keyPath: 'packetIdHex' })
          msgStore.createIndex('by-group-ts', ['groupId', 'timestamp'])
          msgStore.createIndex('by-group-channel-ts', [
            'groupId',
            'channelIdHex',
            'timestamp',
            'packetIdHex',
          ])
        }
        else {
          const msgStore = transaction.objectStore('messages')
          if (!msgStore.indexNames.contains('by-group-channel-ts')) {
            msgStore.createIndex('by-group-channel-ts', [
              'groupId',
              'channelIdHex',
              'timestamp',
              'packetIdHex',
            ])
          }
        }
        if (!db.objectStoreNames.contains('callUi')) {
          db.createObjectStore('callUi', { keyPath: 'roomId' })
        }
        // if (!db.objectStoreNames.contains('media')) {
        //   const mediaStore = db.createObjectStore('media', { keyPath: 'key' })
        //   mediaStore.createIndex('by-timestamp', 'timestamp')
        // }
        // if (!db.objectStoreNames.contains('assets')) {
        //   db.createObjectStore('assets', { keyPath: 'key' })
        // }
      },
    })
  }

  // --- Криптопаспорт пользователя (Ed25519) ---

  async getIdentity(): Promise<UserIdentity | undefined> {
    const db = await this.dbPromise
    return db.get('identity', 'current')
  }

  async saveIdentity(identity: UserIdentity): Promise<void> {
    const db = await this.dbPromise
    // CryptoKey и Uint8Array нативно поддерживают Structured Clone без toRaw
    await db.put('identity', identity, 'current')
  }

  // --- Профиль (ник, аватар, настройки) ---

  async getProfile(): Promise<UserProfile | undefined> {
    const db = await this.dbPromise
    return db.get('profile', 'current')
  }

  async saveProfile(profile: UserProfile): Promise<void> {
    const db = await this.dbPromise
    await db.put('profile', clonePlain(profile), 'current')
  }

  // --- Адресная книга контактов ---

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

  // --- Группы и их настройки транспорта ---

  async getAllGroups(): Promise<GroupRecord[]> {
    const db = await this.dbPromise
    return db.getAll('groups')
  }

  async getGroup(id: string): Promise<GroupRecord | undefined> {
    const db = await this.dbPromise
    return db.get('groups', id)
  }

  async saveGroup(group: GroupRecord): Promise<void> {
    const db = await this.dbPromise
    await db.put('groups', clonePlain(group))
  }

  async deleteGroup(id: string): Promise<void> {
    const db = await this.dbPromise
    await db.delete('groups', id)
  }

  // --- Кольцевой буфер истории сообщений (до 10 000 на группу) ---

  async saveMessagePacket(record: StoredMessageRecord): Promise<void> {
    const db = await this.dbPromise
    const tx = db.transaction('messages', 'readwrite')
    const store = tx.objectStore('messages')

    await store.put({
      packetIdHex: record.packetIdHex,
      groupId: record.groupId,
      channelIdHex: record.channelIdHex,
      timestamp: record.timestamp,
      rawPacket: new Uint8Array(record.rawPacket),
    })

    // Проверяем лимит в 10 000 сообщений для данной группы
    const index = store.index('by-group-ts')
    const range = IDBKeyRange.bound([record.groupId, 0], [record.groupId, Number.MAX_SAFE_INTEGER])
    const count = await index.count(range)

    if (count > MAX_MESSAGES_PER_GROUP) {
      let cursor = await index.openCursor(range)
      let toDelete = count - MAX_MESSAGES_PER_GROUP

      while (cursor && toDelete > 0) {
        await cursor.delete()
        toDelete--
        cursor = await cursor.continue()
      }
    }

    await tx.done
  }

  /** Получить все сохраненные пакеты группы (для рендера при входе) */
  async getGroupMessages(groupId: string): Promise<StoredMessageRecord[]> {
    const db = await this.dbPromise
    const index = db.transaction('messages', 'readonly').store.index('by-group-ts')
    const range = IDBKeyRange.bound([groupId, 0], [groupId, Number.MAX_SAFE_INTEGER])
    return index.getAll(range)
  }

  /**
   * Последняя страница сообщений конкретного канала в хронологическом порядке.
   * `before` — первое (самое старое) сообщение уже загруженной страницы.
   */
  async getMessagesPage(
    groupId: string,
    channelIdHex: string,
    options: { limit: number, before?: MessageHistoryCursor },
  ): Promise<StoredMessageRecord[]> {
    const db = await this.dbPromise
    const tx = db.transaction('messages', 'readonly')
    const store = tx.store
    const index = store.index('by-group-channel-ts')
    const lower = [groupId, channelIdHex, 0, '']
    const upper = options.before
      ? [
          groupId,
          channelIdHex,
          options.before.timestamp,
          options.before.packetIdHex,
        ]
      : [
          groupId,
          channelIdHex,
          Number.MAX_SAFE_INTEGER,
          '\uFFFF',
        ]
    const range = IDBKeyRange.bound(lower, upper, false, Boolean(options.before))
    const result: StoredMessageRecord[] = []
    let cursor = await index.openCursor(range, 'prev')
    while (cursor && result.length < options.limit) {
      result.push(cursor.value)
      cursor = await cursor.continue()
    }
    await tx.done
    return result.reverse()
  }

  /** Получить дельту пакетов новее заданного timestamp (для раздачи при P2P-синке) */
  async getMessagesSince(
    groupId: string,
    sinceTimestamp: number,
    includeSameTimestamp = false,
  ): Promise<Bytes[]> {
    const db = await this.dbPromise
    const index = db.transaction('messages', 'readonly').store.index('by-group-ts')
    const range = IDBKeyRange.bound(
      [groupId, sinceTimestamp],
      [groupId, Number.MAX_SAFE_INTEGER],
      !includeSameTimestamp,
      false,
    )
    const records = await index.getAll(range)
    return records.map(r => r.rawPacket)
  }

  // --- Комнаты (текущая обратная совместимость) ---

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

  async getCallUiState(roomId: string): Promise<CallUiStateRecord | undefined> {
    const db = await this.dbPromise
    return db.get('callUi', roomId)
  }

  async saveCallUiState(state: CallUiStateRecord): Promise<void> {
    const db = await this.dbPromise
    await db.put('callUi', state)
  }

  // --- Временный медиа-кэш ---

  // async saveMedia(key: string, blob: Blob, maxFiles = MAX_MEDIA_FILES): Promise<void> {
  //   if (maxFiles <= 0)
  //     return

  //   const db = await this.dbPromise

  //   await db.put('media', {
  //     key,
  //     blob,
  //     mimeType: blob.type,
  //     timestamp: Date.now(),
  //   })

  //   const tx = db.transaction('media', 'readwrite')
  //   const store = tx.objectStore('media')
  //   const count = await store.count()

  //   if (count > maxFiles) {
  //     const index = store.index('by-timestamp')
  //     let cursor = await index.openCursor()
  //     let toDelete = count - maxFiles

  //     while (cursor && toDelete > 0) {
  //       await cursor.delete()
  //       toDelete--
  //       cursor = await cursor.continue()
  //     }
  //   }

  //   await tx.done
  // }

  // async getMediaBlob(key: string): Promise<Blob | undefined> {
  //   const db = await this.dbPromise
  //   const record = await db.get('media', key)
  //   return record?.blob
  // }

  // // --- Постоянные ассеты (стикеры, звуки саундпада, обложки) ---

  // async saveAsset(
  //   key: string,
  //   name: string,
  //   type: 'sticker' | 'sound' | 'room-cover',
  //   blob: Blob,
  // ): Promise<void> {
  //   const db = await this.dbPromise
  //   await db.put('assets', { key, name, type, blob })
  //   assetVersions[key] = (assetVersions[key] ?? 0) + 1
  // }

  // async getAssetBlob(key: string): Promise<Blob | undefined> {
  //   const db = await this.dbPromise
  //   const record = await db.get('assets', key)
  //   return record?.blob
  // }

  // async getAllAssetsByType(type: 'sticker' | 'sound' | 'room-cover') {
  //   const db = await this.dbPromise
  //   const all = await db.getAll('assets')
  //   return all.filter(item => item.type === type)
  // }

  // async deleteAsset(key: string): Promise<void> {
  //   const db = await this.dbPromise
  //   await db.delete('assets', key)
  // }

  async ensureReady(): Promise<boolean> {
    try {
      const db = await this.dbPromise
      const requiredStores = [
        'profile',
        'identity',
        'peers',
        'rooms',
        'groups',
        'messages',
        // 'media',
        // 'assets',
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
    this.dbPromise = this.initCallDb()
  }

  async wipeDatabase(): Promise<void> {
    try {
      const db = await this.dbPromise
      db.close()
    }
    catch {
    }

    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.deleteDatabase(DB_NAME)
      req.onsuccess = () => resolve()
      req.onerror = () => reject(req.error)
      req.onblocked = () => {
        console.warn('[IndexedDB] Удаление заблокировано другой вкладкой')
        resolve()
      }
    })

    this.dbPromise = this.initCallDb()
  }

  /**
   * 2. Сделать полный дамп паспорта (JWK), профиля, контактов и групп в объект/файл
   * (Тяжелые медиа-кэши и буфер сообщений в файл-паспорт не включаются)
   */
  async exportBackup(): Promise<BackupDump> {
    const [identity, profile, peers, groups] = await Promise.all([
      this.getIdentity(),
      this.getProfile(),
      this.getAllPeers(),
      this.getAllGroups(),
    ])

    let exportedIdentity: BackupDump['identity']
    if (identity) {
      const [publicKeyJwk, privateKeyJwk] = await Promise.all([
        crypto.subtle.exportKey('jwk', identity.publicKey),
        crypto.subtle.exportKey('jwk', identity.privateKey),
      ])

      // Кодируем 32 сырых байта публичного ключа в base64
      let binary = ''
      for (const b of identity.publicKeyRaw) {
        binary += String.fromCharCode(b)
      }

      exportedIdentity = {
        publicKeyJwk,
        privateKeyJwk,
        publicKeyRawBase64: btoa(binary),
      }
    }

    return {
      version: 1,
      exportedAt: Date.now(),
      identity: exportedIdentity,
      profile,
      peers,
      groups,
    }
  }

  /**
   * Вспомогательный метод: скачать дамп как файл talktome-backup-YYYY-MM-DD.json
   */
  async downloadBackupFile(): Promise<void> {
    const dump = await this.exportBackup()
    const json = JSON.stringify(dump, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)

    const dateStr = new Date().toISOString().slice(0, 10)
    const a = document.createElement('a')
    a.href = url
    a.download = `talktome-passport-${dateStr}.json`
    a.click()

    URL.revokeObjectURL(url)
  }

  /**
   * 3. Восстановить базу данных из дампа (с перезаписью текущих данных)
   */
  async importBackup(dump: BackupDump): Promise<void> {
    if (!dump || dump.version !== 1) {
      throw new Error(t('services.unsupported_backup_file_format_or_version'))
    }

    // Сначала проверяем валидность криптоключей до очистки текущей БД
    let restoredIdentity: UserIdentity | undefined
    if (dump.identity) {
      const [publicKey, privateKey] = await Promise.all([
        crypto.subtle.importKey(
          'jwk',
          dump.identity.publicKeyJwk,
          { name: 'Ed25519' },
          true,
          ['verify'],
        ),
        crypto.subtle.importKey(
          'jwk',
          dump.identity.privateKeyJwk,
          { name: 'Ed25519' },
          true,
          ['sign'],
        ),
      ])

      const binary = atob(dump.identity.publicKeyRawBase64)
      const publicKeyRaw = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) {
        publicKeyRaw[i] = binary.charCodeAt(i)
      }

      restoredIdentity = { publicKey, privateKey, publicKeyRaw }
    }

    await this.wipeDatabase()

    if (restoredIdentity) {
      await this.saveIdentity(restoredIdentity)
    }
    if (dump.profile) {
      await this.saveProfile(dump.profile)
    }
    for (const peer of dump.peers ?? []) {
      await this.savePeer(peer)
    }
    for (const group of dump.groups ?? []) {
      await this.saveGroup(group)
    }
  }
}

export const callDbService = new CallDbService()
