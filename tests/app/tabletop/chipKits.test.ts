import { describe, expect, it } from 'vitest'
import { validateTabletopCommand } from '@/features/tabletop/engine/authority'
import { applyCommandToSession } from '@/features/tabletop/engine/commands'
import {
  CHIP_KIT_NAME_MAX,
  createChipKitFromSession,
  createChipKitSpawnChips,
  toChipKitChip,
} from '@/features/tabletop/model/chipKits'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'
import { makeChip } from './fixtures'

function addGuest(session: ReturnType<typeof createDefaultSession>) {
  const slot = session.playerSlots.find(item => item.peerId === null)
  if (!slot)
    throw new Error('No free guest slot')
  slot.peerId = 'guest'
  return slot
}

function seedHeroAndFamiliar() {
  const session = createDefaultSession('host')
  addGuest(session)
  session.chips.push(
    makeChip('hero', {
      worldPos: { x: 7, y: 9 },
      zIndex: 4,
      rotation: 30,
      isHeroChip: true,
      heroName: 'Ариэль',
      heroSpeed: 8,
      heroVisionDark: 3,
      heroFamiliarChipIds: ['fam'],
      canTakeToHand: false,
      teamId: 'team-1',
    }),
    makeChip('fam', {
      worldPos: { x: 12, y: 14 },
      zIndex: 6,
      masterId: 'hero',
      heroSpeed: 8,
    }),
  )
  return session
}

describe('chip kits', () => {
  it('snapshots full chip state without table position and clones it away from the source', () => {
    const session = seedHeroAndFamiliar()
    const kit = createChipKitFromSession(session, 'kit-1', 'Отряд', ['hero', 'fam'])
    expect(kit).not.toBeNull()
    expect(kit!.name).toBe('Отряд')
    expect(kit!.chips.map(chip => chip.sourceChipId)).toEqual(['hero', 'fam'])
    const hero = kit!.chips[0]!
    expect(hero.name).toBe('hero')
    expect(hero.rotation).toBe(30)
    expect(hero.canTakeToHand).toBe(false)
    expect(hero.teamId).toBe('team-1')
    expect(hero.heroName).toBe('Ариэль')
    expect(hero.heroFamiliarChipIds).toEqual(['fam'])
    expect('worldPos' in hero).toBe(false)
    expect('zIndex' in hero).toBe(false)
    expect('instanceId' in hero).toBe(false)
    expect(kit!.chips[1]!.masterId).toBe('hero')

    session.chips[0]!.heroName = 'Изменено'
    expect(kit!.chips[0]!.heroName).toBe('Ариэль')
    expect(toChipKitChip(session.chips[0]!).heroName).toBe('Изменено')
  })

  it('lets only the master create, delete and spawn kits', () => {
    const session = seedHeroAndFamiliar()
    expect(validateTabletopCommand(session, 'guest', {
      type: 'chip_kit_create',
      id: 'kit-1',
      name: 'Отряд',
      chipIds: ['hero'],
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', {
      type: 'chip_kit_create',
      id: 'kit-1',
      name: 'x'.repeat(CHIP_KIT_NAME_MAX + 1),
      chipIds: ['hero'],
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', {
      type: 'chip_kit_create',
      id: 'kit-1',
      name: 'Отряд',
      chipIds: ['missing'],
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', {
      type: 'chip_kit_create',
      id: 'kit-1',
      name: 'Отряд',
      chipIds: ['hero', 'fam'],
    })).toBeNull()
    applyCommandToSession(session, {
      type: 'chip_kit_create',
      id: 'kit-1',
      name: 'Отряд',
      chipIds: ['hero', 'fam'],
    })
    expect(session.chipKits?.map(kit => kit.id)).toEqual(['kit-1'])

    const kit = session.chipKits![0]!
    const spawned = createChipKitSpawnChips(kit, session.worldSize, { x: 25, y: 15 }, 20)
    expect(validateTabletopCommand(session, 'guest', {
      type: 'chip_kit_spawn',
      kitId: 'kit-1',
      chips: spawned,
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', {
      type: 'chip_kit_spawn',
      kitId: 'missing',
      chips: spawned,
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', {
      type: 'chip_kit_spawn',
      kitId: 'kit-1',
      chips: spawned,
    })).toBeNull()
    const before = session.chips.length
    applyCommandToSession(session, { type: 'chip_kit_spawn', kitId: 'kit-1', chips: spawned })
    expect(session.chips.length).toBe(before + 2)

    expect(validateTabletopCommand(session, 'guest', {
      type: 'chip_kit_delete',
      id: 'kit-1',
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', {
      type: 'chip_kit_delete',
      id: 'kit-1',
    })).toBeNull()
    applyCommandToSession(session, { type: 'chip_kit_delete', id: 'kit-1' })
    expect(session.chipKits).toEqual([])
  })

  it('spawns copies with fresh ids and remaps internal hero/familiar links', () => {
    const session = seedHeroAndFamiliar()
    const kit = createChipKitFromSession(session, 'kit-1', 'Отряд', ['hero', 'fam'])!
    const spawned = createChipKitSpawnChips(kit, session.worldSize, { x: 25, y: 15 }, 20)
    expect(spawned).toHaveLength(2)
    expect(spawned[0]!.instanceId).not.toBe('hero')
    expect(spawned[1]!.instanceId).not.toBe('fam')
    expect(spawned[0]!.instanceId).not.toBe(spawned[1]!.instanceId)
    expect(spawned.map(chip => chip.zIndex)).toEqual([20, 21])
    expect(spawned[0]!.worldPos).not.toEqual(spawned[1]!.worldPos)
    expect(spawned[0]!.heroName).toBe('Ариэль')
    expect(spawned[0]!.heroSpeed).toBe(8)
    expect(spawned[0]!.rotation).toBe(30)
    expect(spawned[0]!.heroFamiliarChipIds).toEqual([spawned[1]!.instanceId])
    expect(spawned[1]!.masterId).toBe(spawned[0]!.instanceId)
  })
})
