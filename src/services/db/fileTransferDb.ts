import type { DBSchema, IDBPDatabase } from 'idb'
import { openDB } from 'idb'

export interface StoredFileTransfer {
  fileId: string
  fileName: string
  fileSize: number
  mimeType: string
  ownerPeerId: string
  receivedChunks: number[]
  handle?: FileSystemFileHandle
  updatedAt: number
}

interface FileTransferDb extends DBSchema {
  transfers: {
    key: string
    value: StoredFileTransfer
  }
}

let dbPromise: Promise<IDBPDatabase<FileTransferDb>> | null = null

function getDb(): Promise<IDBPDatabase<FileTransferDb>> {
  dbPromise ??= openDB<FileTransferDb>('file-transfers-v1', 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('transfers'))
        db.createObjectStore('transfers', { keyPath: 'fileId' })
    },
  })
  return dbPromise
}

export async function getStoredFileTransfer(fileId: string): Promise<StoredFileTransfer | undefined> {
  const db = await getDb()
  return db.get('transfers', fileId)
}

export async function saveStoredFileTransfer(record: StoredFileTransfer): Promise<void> {
  const db = await getDb()
  await db.put('transfers', record)
}

export async function deleteStoredFileTransfer(fileId: string): Promise<void> {
  const db = await getDb()
  await db.delete('transfers', fileId)
}
