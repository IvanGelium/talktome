import { describe, expect, it } from 'vitest'
import { validateTabletopCommand } from '@/features/tabletop/engine/authority'
import { applyCommandToSession } from '@/features/tabletop/engine/commands'
import { canInteractWithChip } from '@/features/tabletop/engine/sessionActions'
import { createDefaultSession } from '@/features/tabletop/model/defaultSession'
import { createPlacedChipFromHand } from '@/features/tabletop/model/handActions'
import {
  getHeroChipValues,
  HERO_CHIP_DEFAULTS,
  heroChipDefaultPatch,
  isValidHeroChipPatch,
  pickHeroChipFields,
} from '@/features/tabletop/model/heroChips'
import { createDrawnChips, planGroupSelectedIntoStack } from '@/features/tabletop/model/stackActions'
import { makeChip, makeSession } from './fixtures'

function addGuest(session: ReturnType<typeof createDefaultSession>, peerId = 'guest') {
  const slot = session.playerSlots.find(item => item.peerId === null)
  if (!slot)
    throw new Error('No free guest slot')
  slot.peerId = peerId
  return slot
}

describe('hero chip fields', () => {
  it('fills defaults for a new hero and builds an enabling patch', () => {
    const values = getHeroChipValues({})
    expect(values.speed).toBe(HERO_CHIP_DEFAULTS.speed)
    expect(values.visionBright).toBe(HERO_CHIP_DEFAULTS.visionBright)
    expect(values.visionDim).toBe(HERO_CHIP_DEFAULTS.visionDim)
    expect(values.visionDark).toBe(HERO_CHIP_DEFAULTS.visionDark)
    expect(values.flashlightBrightness).toBe(HERO_CHIP_DEFAULTS.flashlightBrightness)
    expect(values.flashlightEnabled).toBe(false)

    const patch = heroChipDefaultPatch(makeChip('hero', {
      isHeroChip: true,
      heroSpeed: 9,
      heroAllSeeing: true,
    }))
    expect(patch.isHeroChip).toBe(true)
    expect(patch.heroSpeed).toBe(9)
    expect(patch.heroAllSeeing).toBe(true)
    expect('heroPlayerSlotId' in patch).toBe(false)
  })

  it('validates hero setting patches and copies all hero fields for transfers', () => {
    expect(isValidHeroChipPatch({ heroSpeed: 7, heroVisionDark: 3, heroAllSeeing: true })).toBe(true)
    expect(isValidHeroChipPatch({ heroSpeed: -1 })).toBe(false)
    expect(isValidHeroChipPatch({ heroFlashlightBrightness: 101 })).toBe(false)
    expect(isValidHeroChipPatch({ heroAllSeeing: 'yes' })).toBe(false)
    expect(isValidHeroChipPatch({ heroPlayerSlotId: 'seat-1' })).toBe(false)
    expect(isValidHeroChipPatch({ heroName: 'Ариэль' })).toBe(true)
    expect(isValidHeroChipPatch({
      heroName: 'x'.repeat(61),
    })).toBe(false)
    expect(isValidHeroChipPatch({ extra: true })).toBe(false)

    const fields = pickHeroChipFields({
      isHeroChip: true,
      heroSpeed: 8,
      heroVisionBright: 10,
      heroVisionDim: 5,
      heroVisionDark: 2,
      heroAllSeeing: true,
      heroBlinded: true,
      heroPlayerSlotId: 'seat-1',
      heroFamiliarChipIds: ['fam-1', 'fam-2'],
      heroBattleTrackerId: 'hero-1',
      heroFlashlightBrightness: 70,
      heroFlashlightEnabled: true,
      masterId: 'hero-1',
    })
    expect(fields).toMatchObject({
      isHeroChip: true,
      heroSpeed: 8,
      heroBlinded: true,
      heroPlayerSlotId: 'seat-1',
      heroFamiliarChipIds: ['fam-1', 'fam-2'],
      heroBattleTrackerId: 'hero-1',
      heroFlashlightBrightness: 70,
      heroFlashlightEnabled: true,
      masterId: 'hero-1',
    })
  })

  it('lets only the master edit hero settings but lets players claim and release themselves', () => {
    const session = createDefaultSession('host')
    const guestSlot = addGuest(session)
    const hostSlot = session.playerSlots.find(slot => slot.peerId === 'host')!
    session.chips.push(makeChip('hero', { isHeroChip: true, heroSpeed: 6 }))

    expect(validateTabletopCommand(session, 'guest', {
      type: 'update_hero_chip',
      id: 'hero',
      patch: { heroSpeed: 10 },
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'host', {
      type: 'update_hero_chip',
      id: 'hero',
      patch: { heroSpeed: 10 },
    })).toBeNull()
    applyCommandToSession(session, {
      type: 'update_hero_chip',
      id: 'hero',
      patch: { heroSpeed: 10 },
    })
    expect(session.chips[0]!.heroSpeed).toBe(10)

    expect(validateTabletopCommand(session, 'guest', {
      type: 'set_hero_chip_player',
      id: 'hero',
      slotId: hostSlot.slotId,
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'guest', {
      type: 'set_hero_chip_player',
      id: 'hero',
      slotId: guestSlot.slotId,
    })).toBeNull()
    applyCommandToSession(session, {
      type: 'set_hero_chip_player',
      id: 'hero',
      slotId: guestSlot.slotId,
    })
    expect(session.chips[0]!.heroPlayerSlotId).toBe(guestSlot.slotId)

    expect(validateTabletopCommand(session, 'guest', {
      type: 'set_hero_chip_player',
      id: 'hero',
      slotId: null,
    })).toBeNull()
    expect(validateTabletopCommand(session, 'host', {
      type: 'set_hero_chip_player',
      id: 'hero',
      slotId: hostSlot.slotId,
    })).toBeNull()
  })

  it('gives only the hero or familiar owner and the master control over a hero chip', () => {
    const session = createDefaultSession('host')
    const ownerSlot = addGuest(session, 'owner')
    addGuest(session, 'other')
    session.chips.push(
      makeChip('hero', { isHeroChip: true, heroPlayerSlotId: ownerSlot.slotId }),
      makeChip('familiar', { masterId: 'hero' }),
      makeChip('plain'),
    )
    const hero = session.chips.find(chip => chip.instanceId === 'hero')!
    const familiar = session.chips.find(chip => chip.instanceId === 'familiar')!
    expect(canInteractWithChip(session, 'owner', hero)).toBe(true)
    expect(canInteractWithChip(session, 'other', hero)).toBe(false)
    expect(canInteractWithChip(session, 'host', hero)).toBe(true)
    expect(canInteractWithChip(session, 'owner', familiar)).toBe(true)
    expect(canInteractWithChip(session, 'other', familiar)).toBe(false)
    expect(canInteractWithChip(session, 'other', session.chips[2]!)).toBe(true)

    expect(validateTabletopCommand(session, 'owner', {
      type: 'update_hero_chip',
      id: 'hero',
      patch: { heroSpeed: 7 },
    })).toBeNull()
    expect(validateTabletopCommand(session, 'other', {
      type: 'update_hero_chip',
      id: 'hero',
      patch: { heroSpeed: 7 },
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'owner', {
      type: 'update_hero_chip',
      id: 'hero',
      patch: { isHeroChip: false },
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'owner', {
      type: 'update_hero_chip',
      id: 'familiar',
      patch: { heroSpeed: 4 },
    })).toBeNull()
    expect(validateTabletopCommand(session, 'other', {
      type: 'update_hero_chip',
      id: 'familiar',
      patch: { heroSpeed: 4 },
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'owner', {
      type: 'update_chip',
      id: 'hero',
      patch: { name: 'Новое имя' },
    })).toBeNull()
    expect(validateTabletopCommand(session, 'other', {
      type: 'update_chip',
      id: 'hero',
      patch: { name: 'Новое имя' },
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'owner', {
      type: 'move_entities',
      updates: [
        { id: 'hero', kind: 'chip', x: 2, y: 2 },
      ],
    })).toBeNull()
    expect(validateTabletopCommand(session, 'other', {
      type: 'move_entities',
      updates: [
        { id: 'hero', kind: 'chip', x: 2, y: 2 },
      ],
    })).toBeTruthy()

    const otherSlot = session.playerSlots.find(slot => slot.peerId === 'other')!
    expect(validateTabletopCommand(session, 'other', {
      type: 'set_hero_chip_player',
      id: 'hero',
      slotId: otherSlot.slotId,
    })).toBeTruthy()
    expect(validateTabletopCommand(session, 'owner', {
      type: 'set_hero_chip_player',
      id: 'hero',
      slotId: null,
    })).toBeNull()
    applyCommandToSession(session, { type: 'set_hero_chip_player', id: 'hero', slotId: null })
    expect(validateTabletopCommand(session, 'other', {
      type: 'set_hero_chip_player',
      id: 'hero',
      slotId: otherSlot.slotId,
    })).toBeNull()
    expect(validateTabletopCommand(session, 'host', {
      type: 'set_hero_chip_player',
      id: 'hero',
      slotId: ownerSlot.slotId,
    })).toBeNull()
  })

  it('copies hero stats to a newly assigned familiar and lets its master owner reconfigure it', () => {
    const session = createDefaultSession('host')
    const ownerSlot = addGuest(session, 'owner')
    addGuest(session, 'other')
    session.chips.push(
      makeChip('hero', {
        isHeroChip: true,
        heroPlayerSlotId: ownerSlot.slotId,
        heroSpeed: 8,
        heroVisionBright: 14,
        heroVisionDim: 9,
        heroVisionDark: 5,
        heroAllSeeing: true,
        heroBlinded: true,
        heroFlashlightBrightness: 72,
        heroFlashlightEnabled: true,
      }),
      makeChip('familiar'),
    )
    applyCommandToSession(session, {
      type: 'update_hero_chip',
      id: 'hero',
      patch: {
        heroFamiliarChipIds: ['familiar'],
      },
    })
    const hero = session.chips[0]!
    const familiar = session.chips[1]!
    expect(familiar.masterId).toBe('hero')
    expect(familiar.heroSpeed).toBe(8)
    expect(familiar.heroVisionBright).toBe(14)
    expect(familiar.heroVisionDim).toBe(9)
    expect(familiar.heroVisionDark).toBe(5)
    expect(familiar.heroAllSeeing).toBe(true)
    expect(familiar.heroBlinded).toBe(true)
    expect(familiar.heroFlashlightBrightness).toBe(72)
    expect(familiar.heroFlashlightEnabled).toBe(true)
    expect(validateTabletopCommand(session, 'owner', {
      type: 'update_hero_chip',
      id: 'familiar',
      patch: { heroSpeed: 5 },
    })).toBeNull()
    expect(validateTabletopCommand(session, 'other', {
      type: 'update_hero_chip',
      id: 'familiar',
      patch: { heroSpeed: 5 },
    })).toBeTruthy()
    applyCommandToSession(session, {
      type: 'update_hero_chip',
      id: 'familiar',
      patch: { heroSpeed: 5 },
    })
    expect(familiar.heroSpeed).toBe(5)
    expect(hero.heroSpeed).toBe(8)
    applyCommandToSession(session, {
      type: 'update_hero_chip',
      id: 'hero',
      patch: { heroFamiliarChipIds: [] },
    })
    expect(familiar.masterId).toBeNull()
  })

  it('keeps hero fields when chip becomes a stack item, is drawn back and returns from hand', () => {
    const session = makeSession()
    session.chips.push(
      makeChip('hero', {
        kind: 'hero-kind',
        isHeroChip: true,
        heroSpeed: 8,
        heroVisionDark: 3,
        heroAllSeeing: true,
        heroBattleTrackerId: 'hero-1',
        heroFlashlightBrightness: 70,
        heroFlashlightEnabled: true,
      }),
      makeChip('other', { kind: 'hero-kind' }),
    )
    const command = planGroupSelectedIntoStack(session, ['hero', 'other'])
    if (!command || command.type !== 'group_into_stack')
      throw new Error('Expected grouping command')
    const heroItem = command.stack.items.find(item => item.name === 'hero')!
    expect(heroItem.isHeroChip).toBe(true)
    expect(heroItem.heroSpeed).toBe(8)
    expect(heroItem.heroVisionDark).toBe(3)
    expect(heroItem.heroAllSeeing).toBe(true)
    expect(heroItem.heroBattleTrackerId).toBe('hero-1')
    expect(heroItem.heroFlashlightBrightness).toBe(70)
    expect(heroItem.heroFlashlightEnabled).toBe(true)

    const drawn = createDrawnChips(command.stack, command.stack.items, 0)
    const drawnHero = drawn.find(chip => chip.name === 'hero')!
    expect(drawnHero.isHeroChip).toBe(true)
    expect(drawnHero.heroSpeed).toBe(8)
    expect(drawnHero.heroFlashlightEnabled).toBe(true)

    const fromHand = createPlacedChipFromHand(session, {
      id: 'hand-hero',
      name: 'hero',
      entityType: 'chip',
      config: heroItem.config,
      flippable: false,
      canTakeToHand: true,
      gmOnly: false,
      teamId: null,
      isHeroChip: true,
      heroSpeed: 8,
      heroAllSeeing: true,
    }, { x: 5, y: 5 })
    expect(fromHand.isHeroChip).toBe(true)
    expect(fromHand.heroSpeed).toBe(8)
    expect(fromHand.heroAllSeeing).toBe(true)
  })

  it('migrates a single legacy familiar and mirrors familiar ids into masterId', () => {
    expect(getHeroChipValues({ heroFamiliarChipId: 'legacy-familiar' }).familiarChipIds).toEqual(['legacy-familiar'])
    expect(getHeroChipValues({
      heroFamiliarChipIds: ['a', 'b', 'a'],
    }).familiarChipIds).toEqual(['a', 'b'])
    expect(isValidHeroChipPatch({ heroBlinded: true })).toBe(true)
    expect(isValidHeroChipPatch({ heroBlinded: 'yes' })).toBe(false)
    expect(isValidHeroChipPatch({
      heroFamiliarChipIds: ['a', 2],
    })).toBe(false)

    const session = createDefaultSession('host')
    session.chips.push(
      makeChip('hero', { isHeroChip: true }),
      makeChip('fam-a'),
      makeChip('fam-b', { masterId: 'hero' }),
    )
    applyCommandToSession(session, {
      type: 'update_hero_chip',
      id: 'hero',
      patch: {
        heroFamiliarChipIds: ['fam-a'],
      },
    })
    expect(session.chips.find(chip => chip.instanceId === 'fam-a')!.masterId).toBe('hero')
    expect(session.chips.find(chip => chip.instanceId === 'fam-b')!.masterId).toBeNull()
    applyCommandToSession(session, {
      type: 'update_hero_chip',
      id: 'hero',
      patch: { heroFamiliarChipIds: [] },
    })
    expect(session.chips.find(chip => chip.instanceId === 'fam-a')!.masterId).toBeNull()
  })
})
