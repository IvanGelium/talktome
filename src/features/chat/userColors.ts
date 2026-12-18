const CHAT_USER_COLORS = [
  '#d9774f',
  '#5aa7e0',
  '#61b26f',
  '#d77cb0',
  '#a38fe5',
  '#d4a844',
  '#4dbfb7',
  '#df7a7d',
  '#8fba4d',
  '#bf8bda',
]

function hashString(value: string): number {
  let hash = 2166136261
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/** Стабильный цвет пользователя в пределах одного чата. */
export function getChatUserColor(chatKey: string, userId: string): string {
  const paletteIndex = hashString(`${chatKey}\u0000${userId}`) % CHAT_USER_COLORS.length
  return CHAT_USER_COLORS[paletteIndex] ?? CHAT_USER_COLORS[0]!
}
