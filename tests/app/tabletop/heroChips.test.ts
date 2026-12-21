import { describe, expect, it } from 'vitest'
import { validateTabletopCommand } from '@/features/tabletop/engine/authority'
import { applyCommandToSession } from '@/features/tabletop/engine/commands'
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

function addGuest(session: ReturnType<typeof createDefaultSession>) {
  const slot = session.playerSlots.find(item => item.peerId === null)
  if (!slot)
    throw new Error('No free guest slot')
  slot.peerId = 'guest'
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
