import { describe, expect, it } from 'vitest'
import { getChatUserColor } from '@/features/chat/userColors'

describe('chat participant colors', () => {
  it('returns the same color for the same user in the same chat', () => {
    const color = getChatUserColor('group:g:ch', 'u1')
    expect(getChatUserColor('group:g:ch', 'u1')).toBe(color)
    expect(color).toMatch(/^#[\da-f]{6}$/i)
  })

  it('scopes colors to the chat and the user', () => {
    expect(getChatUserColor('group:g:ch2', 'u1')).not.toBe(getChatUserColor('group:g:ch', 'u1'))
    expect(getChatUserColor('group:g:ch', 'u2')).not.toBe(getChatUserColor('group:g:ch', 'u1'))
  })
})
