// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'

import { TtApp } from '@/features/tabletop/engine/app'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'
import { makeChip } from './fixtures'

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

describe('tabletop entity deletion', () => {
  it('deletes the selection', async () => {
    TtApp.state.localPeerId = 'me'
    const session = createDefaultSession('me', 'Me')
    session.chips.push(makeChip('chip-1'))
    TtApp.state.session = session
    TtApp.state.selectedIds = ['chip-1']

    TtApp.deleteSelected()

    await vi.waitFor(() => {
      expect(TtApp.state.session?.chips).toHaveLength(0)
    })
    expect(TtApp.state.selectedIds).toEqual([])
    TtApp.state.session = null
  })

  it('deletes the hovered entity when nothing is selected', async () => {
    TtApp.state.localPeerId = 'me'
    const session = createDefaultSession('me', 'Me')
    session.chips.push(makeChip('chip-1'))
    TtApp.state.session = session
    TtApp.state.selectedIds = []
    TtApp.state.hoveredId = 'chip-1'

    TtApp.deleteSelected()

    await vi.waitFor(() => {
      expect(TtApp.state.session?.chips).toHaveLength(0)
    })
    expect(TtApp.state.hoveredId).toBeNull()
    TtApp.state.session = null
  })

  it('does not delete for a non-host player', async () => {
    TtApp.state.localPeerId = 'guest'
    const session = createDefaultSession('me', 'Me')
    session.chips.push(makeChip('chip-1'))
    TtApp.state.session = session
    TtApp.state.selectedIds = ['chip-1']

    TtApp.deleteSelected()
    await Promise.resolve()

    expect(TtApp.state.session?.chips).toHaveLength(1)
    TtApp.state.selectedIds = []
    TtApp.state.session = null
  })

  it('creates a frame matching the dragged rectangle', async () => {
    TtApp.state.localPeerId = 'me'
    TtApp.state.session = createDefaultSession('me', 'Me')

    expect(TtApp.createFrameFromWorldRect({ x: 3.2, y: 4.1 }, { x: 7.8, y: 10.2 })).toBe(true)

    await vi.waitFor(() => {
      expect(TtApp.state.session?.frames).toHaveLength(1)
    })
    const frame = TtApp.state.session!.frames[0]!
    expect(frame.worldPos).toEqual({ x: 3, y: 4 })
    expect(frame.size).toEqual({ x: 5, y: 6 })
    expect(TtApp.state.selectedIds).toEqual([frame.instanceId])
    TtApp.state.session = null
  })
})
