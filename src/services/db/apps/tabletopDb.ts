import type { DBSchema, IDBPDatabase } from 'idb'
import type { TabletopGamepack } from '@/features/tabletop/types/gamepack'
import type { TabletopSession } from '@/features/tabletop/types/session'
import { openDB } from 'idb'
import { toRaw } from 'vue'

const DB_NAME = 'tabletop-db-v1'
const DB_VERSION = 2

interface TabletopDb extends DBSchema {
  gamepacks: {
    key: string
    value: TabletopGamepack
    indexes: { 'by-updated': number }
  }
  sessions: {
    key: string
    value: TabletopSession
    indexes: { 'by-updated': number }
  }
}

class TabletopDbService {
  private dbPromise: Promise<IDBPDatabase<TabletopDb>>

  constructor() {
    this.dbPromise = this.initTabletopDb()
  }

  private initTabletopDb(): Promise<IDBPDatabase<TabletopDb>> {
    return openDB<TabletopDb>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        // V2 паков несовместим с прежней плоской схемой: старые паки удаляем без миграции.
        if (oldVersion < 2 && db.objectStoreNames.contains('gamepacks'))
          db.deleteObjectStore('gamepacks')
        if (!db.objectStoreNames.contains('gamepacks')) {
          const packStore = db.createObjectStore('gamepacks', { keyPath: 'id' })
          packStore.createIndex('by-updated', 'updatedAt')
        }
        if (!db.objectStoreNames.contains('sessions')) {
          const sessionStore = db.createObjectStore('sessions', { keyPath: 'id' })
          sessionStore.createIndex('by-updated', 'updatedAt')
        }
      },
    })
  }

  async savePack(pack: TabletopGamepack): Promise<void> {
    const db = await this.dbPromise
    const cleanPack: TabletopGamepack = JSON.parse(JSON.stringify(toRaw(pack)))
    cleanPack.updatedAt = Date.now()
    await db.put('gamepacks', cleanPack)
  }

  async getPack(id: string): Promise<TabletopGamepack | undefined> {
    const db = await this.dbPromise
    return db.get('gamepacks', id)
  }

  async getAllPacks(): Promise<TabletopGamepack[]> {
    const db = await this.dbPromise
    return db.getAllFromIndex('gamepacks', 'by-updated')
  }

  async deletePack(id: string): Promise<void> {
    const db = await this.dbPromise
    await db.delete('gamepacks', id)
  }

  async saveSession(session: TabletopSession): Promise<void> {
    const db = await this.dbPromise
    const cleanSession: TabletopSession = JSON.parse(JSON.stringify(toRaw(session)))
    cleanSession.updatedAt = Date.now()
    await db.put('sessions', cleanSession)
  }

  async getSession(id: string): Promise<TabletopSession | undefined> {
    const db = await this.dbPromise
    return db.get('sessions', id)
  }

  async getAllSessions(): Promise<TabletopSession[]> {
    const db = await this.dbPromise
    const sessions = await db.getAllFromIndex('sessions', 'by-updated')
    return sessions.reverse()
  }

  async deleteSession(id: string): Promise<void> {
    const db = await this.dbPromise
    await db.delete('sessions', id)
  }
}

export const tabletopDbService = new TabletopDbService()
