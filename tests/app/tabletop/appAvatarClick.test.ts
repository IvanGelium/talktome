// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'

import { TtApp } from '@/features/tabletop/engine/app'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'

vi.hoisted(() => {
  ;(globalThis as any).AudioWorkletNode = class {}
})

vi.mock('@/services/db/callDb', () => ({ callDbService: {} }))
vi.mock('@/services/db/mediaDb', () => ({ mediaDbService: {}, assetVersions: {} }))

const netMock = vi.hoisted(() => ({
  requestTabletopPeek: vi.fn(async () => {}),
  stopTabletopPeek: vi.fn(),
}))
vi.mock('@/features/tabletop/net/session', () => netMock)

describe('own avatar click', () => {
  it('notifies UI from the own avatar without opening a hand peek', () => {
    TtApp.state.localPeerId = 'me'
    TtApp.state.session = createDefaultSession('me', 'Me')
    const onClick = vi.fn()
    TtApp.onLocalAvatarClick = onClick
    TtApp.handlePlayerAvatarClick('slot-0')
    expect(onClick).toHaveBeenCalledOnce()
    expect(TtApp.state.peek.targetSlotId).toBeNull()
    TtApp.onLocalAvatarClick = undefined
    TtApp.state.session = null
  })

  it('keeps opening another player hand on their avatar', async () => {
    TtApp.state.localPeerId = 'me'
    const session = createDefaultSession('me', 'Me')
    const other = session.playerSlots[1]!
    other.peerId = 'other'
    TtApp.state.session = session
    const onClick = vi.fn()
    TtApp.onLocalAvatarClick = onClick
    netMock.requestTabletopPeek.mockClear()

    TtApp.handlePlayerAvatarClick(other.slotId)

    await vi.waitFor(() => {
      expect(netMock.requestTabletopPeek).toHaveBeenCalledWith(other.slotId, 'all')
    })
    expect(onClick).not.toHaveBeenCalled()
    TtApp.onLocalAvatarClick = undefined
    TtApp.state.session = null
  })
})
