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

export interface StoredSharedFile {
  fileId: string
  fileName: string
  fileSize: number
  mimeType: string
  blob: Blob
  updatedAt: number
}

interface FileTransferDb extends DBSchema {
  transfers: {
    key: string
    value: StoredFileTransfer
  }
  sharedFiles: {
    key: string
    value: StoredSharedFile
  }
}

let dbPromise: Promise<IDBPDatabase<FileTransferDb>> | null = null

function getDb(): Promise<IDBPDatabase<FileTransferDb>> {
  dbPromise ??= openDB<FileTransferDb>('file-transfers-v1', 2, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('transfers'))
        db.createObjectStore('transfers', { keyPath: 'fileId' })
      if (!db.objectStoreNames.contains('sharedFiles'))
        db.createObjectStore('sharedFiles', { keyPath: 'fileId' })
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

export async function getAllStoredSharedFiles(): Promise<StoredSharedFile[]> {
  const db = await getDb()
  return db.getAll('sharedFiles')
}

export async function getStoredSharedFile(fileId: string): Promise<StoredSharedFile | undefined> {
  const db = await getDb()
  return db.get('sharedFiles', fileId)
}

export async function saveStoredSharedFile(record: StoredSharedFile): Promise<void> {
  const db = await getDb()
  await db.put('sharedFiles', record)
}

export async function deleteStoredSharedFile(fileId: string): Promise<void> {
  const db = await getDb()
  await db.delete('sharedFiles', fileId)
}
