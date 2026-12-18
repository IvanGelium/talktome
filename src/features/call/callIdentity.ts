export function isSameCallRoom(
  state: { groupId: string | null, roomId: string | null },
  target: { groupId: string, roomId: string },
): boolean {
  return state.groupId === target.groupId && state.roomId === target.roomId
}
