import { reactive } from 'vue'

const STORAGE_KEY = 'talktome:hidden-messages'
const DELETED_STORAGE_KEY = 'talktome:deleted-messages'

function loadIds(key: string): string[] {
  try {
    const raw = localStorage.getItem(key)
    if (!raw)
      return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : []
  }
  catch {
    return []
  }
}

function persistHiddenMessages(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
  }
  catch {}
}

function persistDeletedMessages(ids: string[]): void {
  try {
    localStorage.setItem(DELETED_STORAGE_KEY, JSON.stringify(ids))
  }
  catch {}
}

const hiddenMessageIds = reactive<Record<string, boolean>>(
  Object.fromEntries(loadIds(STORAGE_KEY).map(id => [id, true])),
)
const deletedMessageIds = reactive<Record<string, boolean>>(
  Object.fromEntries(loadIds(DELETED_STORAGE_KEY).map(id => [id, true])),
)

export function useHiddenMessages() {
  function isMessageHidden(id: string): boolean {
    return Boolean(hiddenMessageIds[id])
  }

  function isMessageDeleted(id: string): boolean {
    return Boolean(deletedMessageIds[id])
  }

  function hideMessage(id: string): void {
    hiddenMessageIds[id] = true
    persistHiddenMessages(Object.keys(hiddenMessageIds))
  }

  function unhideMessage(id: string): void {
    delete hiddenMessageIds[id]
    persistHiddenMessages(Object.keys(hiddenMessageIds))
  }

  function clearHiddenMessages(ids: string[]): void {
    for (const id of ids)
      delete hiddenMessageIds[id]
    persistHiddenMessages(Object.keys(hiddenMessageIds))
  }

  function deleteMessageLocally(id: string): void {
    deletedMessageIds[id] = true
    delete hiddenMessageIds[id]
    persistHiddenMessages(Object.keys(hiddenMessageIds))
    persistDeletedMessages(Object.keys(deletedMessageIds))
  }

  return {
    hiddenMessageIds,
    deletedMessageIds,
    isMessageHidden,
    isMessageDeleted,
    hideMessage,
    unhideMessage,
    clearHiddenMessages,
    deleteMessageLocally,
  }
}
