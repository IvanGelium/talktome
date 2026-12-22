import { beforeEach, describe, expect, it } from 'vitest'
import { applyDungeonShape, createDungeonFromBounds, makeRectPolygon } from '@/features/tabletop/model/dungeon'
import { clearDungeonVisionCache, getLocalVisionMask } from '@/features/tabletop/model/dungeonVision'
import { makeChip, makeSession } from './fixtures'

async function makeFloorSession() {
  const session = makeSession()
  const bounds = makeRectPolygon({ x: 10, y: 10 }, { x: 20, y: 20 })
  let dungeon = createDungeonFromBounds(bounds, 'd1', 0)
  // Вырезаем пол на всю площадь, чтобы не было стен.
  dungeon = await applyDungeonShape(dungeon, bounds, 'carve')
  session.dungeons = [dungeon]
  const hero = makeChip('hero', {
    isHeroChip: true,
    heroPlayerSlotId: 'slot-0',
    heroVisionBright: 5,
    heroVisionDim: 2,
    heroVisionDark: 1,
    worldPos: { x: 15, y: 15 },
  })
  session.chips.push(hero)
  return { session, hero }
}

function cellIndex(session: { worldSize: { x: number, y: number }, dungeons: any[] }, x: number, y: number): number {
  const cell = 0.5
  const cols = Math.ceil(session.worldSize.x / cell)
  const gx = Math.floor(x / cell)
  const gy = Math.floor(y / cell)
  return gy * cols + gx
}

beforeEach(() => {
  clearDungeonVisionCache()
})

describe('dungeon vision B', () => {
  it('selects hero vision radius based on light level at the target point', async () => {
    const { session, hero } = await makeFloorSession()
    const dark = getLocalVisionMask(session, session.hostPeerId, hero.instanceId)
    expect(dark).not.toBeNull()
    // В темноте видно только на heroVisionDark = 1.
    expect(dark!.visible[cellIndex(session, 15.25, 15.25)]).toBe(1)
    expect(dark!.visible[cellIndex(session, 16.25, 15.25)]).toBe(0)

    const lamp = makeChip('lamp', {
      worldPos: { x: 15, y: 15 },
    })
    lamp.config.light = {
      enabled: true,
      level: 'bright',
      radius: 10,
      intensity: 70,
      color: '#ffb36b',
    }
    session.chips.push(lamp)
    clearDungeonVisionCache()
    const lit = getLocalVisionMask(session, session.hostPeerId, hero.instanceId)
    // В яркой зоне (d<=R/2=5) heroVisionBright=5, значит точка на расстоянии 4.5 видна.
    expect(lit!.visible[cellIndex(session, 19.25, 15.25)]).toBe(1)
    // В тусклой зоне (5<d<=10) heroVisionDim=2, значит точка на 6.25 не видна.
    expect(lit!.visible[cellIndex(session, 21.25, 15.25)]).toBe(0)
  })

  it('remembers explored cells in grayscale memory without needing current visibility', async () => {
    const { session, hero } = await makeFloorSession()
    const first = getLocalVisionMask(session, session.hostPeerId, hero.instanceId)
    expect(first!.explored[cellIndex(session, 15.25, 15.25)]).toBe(1)
    // Уходим из зоны — explored остаётся.
    const chip = session.chips.find(item => item.instanceId === hero.instanceId)!
    chip.worldPos = { x: 19, y: 19 }
    session.revision += 1
    const second = getLocalVisionMask(session, session.hostPeerId, hero.instanceId)
    expect(second!.visible[cellIndex(session, 15.25, 15.25)]).toBe(0)
    expect(second!.explored[cellIndex(session, 15.25, 15.25)]).toBe(1)
  })

  it('does not create fog for the master without view-from-chip mode', async () => {
    const { session } = await makeFloorSession()
    expect(getLocalVisionMask(session, session.hostPeerId, null)).toBeNull()
  })
})
