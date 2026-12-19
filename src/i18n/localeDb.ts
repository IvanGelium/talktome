import type { DBSchema, IDBPDatabase } from 'idb'
import type { CustomLocaleRecord } from './types'
import { openDB } from 'idb'

const DB_NAME = 'talktome-locales-v1'
const STORE_NAME = 'locales'

interface LocaleDb extends DBSchema {
  locales: {
    key: string
    value: CustomLocaleRecord
  }
}

let dbPromise: Promise<IDBPDatabase<LocaleDb>> | null = null

function getDb(): Promise<IDBPDatabase<LocaleDb>> {
  if (!dbPromise) {
    dbPromise = openDB<LocaleDb>(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME))
          db.createObjectStore(STORE_NAME, { keyPath: 'locale' })
      },
    })
  }
  return dbPromise
}

export async function loadCustomLocales(): Promise<CustomLocaleRecord[]> {
  if (typeof indexedDB === 'undefined')
    return []
  try {
    return await (await getDb()).getAll(STORE_NAME)
  }
  catch (error) {
    console.warn('[i18n] Не удалось прочитать пользовательские языки:', error)
    return []
  }
}

export async function saveCustomLocale(record: CustomLocaleRecord): Promise<void> {
  await (await getDb()).put(STORE_NAME, record)
}

export async function deleteCustomLocale(locale: string): Promise<void> {
  await (await getDb()).delete(STORE_NAME, locale)
}
