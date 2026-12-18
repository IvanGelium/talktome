import type { DirectCallStatus } from '@/features/direct/session'

export function isDirectChatBlockedByCall(
  callStatus: DirectCallStatus,
  activeFriendId: string | null,
  targetFriendId: string,
): boolean {
  return callStatus !== 'idle' && Boolean(activeFriendId) && activeFriendId !== targetFriendId
}
