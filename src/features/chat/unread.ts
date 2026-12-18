import { reactive } from 'vue'

const STORAGE_KEY = 'talktome:unread-chats'

function loadUnread(): Record<string, number> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw)
      return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object')
      return {}
    return Object.fromEntries(
      Object.entries(parsed)
        .filter(([, value]) => typeof value === 'number' && value > 0),
    ) as Record<string, number>
  }
  catch {
    return {}
  }
}

export const unreadCounts = reactive<Record<string, number>>(loadUnread())

function persist(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(unreadCounts))
  }
  catch {}
}

export function groupTextUnreadKey(groupId: string, channelId: string): string {
  return `group:${groupId}:text:${channelId}`
}

export function callUnreadKey(groupId: string, roomId: string): string {
  return `group:${groupId}:call:${roomId}`
}

export function dmUnreadKey(friendId: string): string {
  return `dm:${friendId}`
}

export function markChatUnread(key: string): void {
  unreadCounts[key] = (unreadCounts[key] ?? 0) + 1
  persist()
}

export function clearChatUnread(key: string): void {
  if (!unreadCounts[key])
    return
  delete unreadCounts[key]
  persist()
}

export function getGroupUnreadCount(groupId: string): number {
  const prefix = `group:${groupId}:`
  return Object.entries(unreadCounts)
    .filter(([key]) => key.startsWith(prefix))
    .reduce((total, [, count]) => total + count, 0)
}

export function useUnreadChats() {
  return {
    unreadCounts,
    groupTextUnreadKey,
    callUnreadKey,
    dmUnreadKey,
    markChatUnread,
    clearChatUnread,
    getGroupUnreadCount,
  }
}
