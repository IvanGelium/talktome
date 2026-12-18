import { describe, expect, it } from 'vitest'
import { isSameCallRoom } from '@/features/call/callIdentity'
import { isDirectChatBlockedByCall } from '@/features/direct/chatGuard'

describe('call identity guards', () => {
  it('detects only the exact same group and room', () => {
    const active = { groupId: 'group-1', roomId: 'room-1' }

    expect(isSameCallRoom(active, { groupId: 'group-1', roomId: 'room-1' })).toBe(true)
    expect(isSameCallRoom(active, { groupId: 'group-1', roomId: 'room-2' })).toBe(false)
    expect(isSameCallRoom(active, { groupId: 'group-2', roomId: 'room-1' })).toBe(false)
    expect(isSameCallRoom({ groupId: null, roomId: null }, {
      groupId: 'group-1',
      roomId: 'room-1',
    })).toBe(false)
  })

  it('blocks switching to another direct chat while a call is active', () => {
    expect(isDirectChatBlockedByCall('idle', 'friend-1', 'friend-2')).toBe(false)
    expect(isDirectChatBlockedByCall('in-call', 'friend-1', 'friend-1')).toBe(false)
    expect(isDirectChatBlockedByCall('in-call', 'friend-1', 'friend-2')).toBe(true)
    expect(isDirectChatBlockedByCall('ringing', 'friend-1', 'friend-2')).toBe(true)
  })
})
