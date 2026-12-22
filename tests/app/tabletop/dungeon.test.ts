import { describe, expect, it } from 'vitest'
import { validateTabletopCommand } from '@/features/tabletop/engine/authority'
import { applyCommandToSession, buildInverseCommand } from '@/features/tabletop/engine/commands'
import {
  applyDungeonShape,
  createDungeonFromBounds,
  getChipFootprint,
  isFootprintPositionValid,
  isPointInDungeonFloor,
  isPointInDungeonWalls,
  makeCirclePolygon,
  makeRectPolygon,
  normalizeDungeons,
  translateDungeonClamped,
} from '@/features/tabletop/model/dungeon'
import { makeChip, makeSession } from './fixtures'

describe('dungeon geometry model', () => {
  it('creates a wall monolith and carves / restores rooms through Clipper', async () => {
    const bounds = makeRectPolygon({ x: 0, y: 0 }, { x: 10, y: 10 })
    const dungeon = createDungeonFromBounds(bounds, 'd1', 0)
    expect(isPointInDungeonWalls(dungeon, { x: 5, y: 5 })).toBe(true)
    expect(isPointInDungeonFloor(dungeon, { x: 5, y: 5 })).toBe(false)

    const room = makeRectPolygon({ x: 2, y: 2 }, { x: 8, y: 8 })
    const carved = await applyDungeonShape(dungeon, room, 'carve')
    expect(isPointInDungeonWalls(carved, { x: 5, y: 5 })).toBe(false)
    expect(isPointInDungeonFloor(carved, { x: 5, y: 5 })).toBe(true)
    expect(carved.walls[0]!.holes).toHaveLength(1)

    const restored = await applyDungeonShape(carved, room, 'fill')
    expect(isPointInDungeonWalls(restored, { x: 5, y: 5 })).toBe(true)
    expect(isPointInDungeonFloor(restored, { x: 5, y: 5 })).toBe(false)
  })

  it('creates a twenty-sided circle and clips carving to dungeon bounds', async () => {
    const circle = makeCirclePolygon({ x: 5, y: 5 }, 4)
    expect(circle).toHaveLength(20)
    const dungeon = createDungeonFromBounds(makeRectPolygon({ x: 0, y: 0 }, { x: 10, y: 10 }), 'd1')
    const carved = await applyDungeonShape(dungeon, circle, 'carve')
    expect(isPointInDungeonFloor(carved, { x: 5, y: 5 })).toBe(true)
    expect(isPointInDungeonWalls(carved, { x: 0.5, y: 0.5 })).toBe(true)
  })

  it('normalizes legacy/malformed dungeon lists', () => {
    const normalized = normalizeDungeons([
      {
        id: 'd1',
        bounds: [
          { x: 0, y: 0 },
          { x: 5, y: 0 },
          { x: 5, y: 5 },
        ],
        walls: [],
        baseLight: 2,
      },
      {
        id: 'd1',
        bounds: [
          { x: 0, y: 0 },
          { x: 5, y: 0 },
          { x: 5, y: 5 },
        ],
        walls: [],
        baseLight: 0,
      },
      { id: 'bad', bounds: [], walls: [] },
      null,
    ])
    expect(normalized).toHaveLength(1)
    expect(normalized[0]!.baseLight).toBe(2)
  })

  it('clamps a dungeon move so it stays inside the table', () => {
    const dungeon = createDungeonFromBounds(makeRectPolygon({ x: 2, y: 3 }, { x: 7, y: 8 }), 'd1')
    const moved = translateDungeonClamped(dungeon, 100, -100, { x: 50, y: 30 })
    expect(Math.max(...moved.bounds.map(p => p.x))).toBe(50)
    expect(Math.min(...moved.bounds.map(p => p.y))).toBe(0)
  })

  it('rejects a chip footprint that overlaps walls and accepts it after carving', async () => {
    const dungeon = createDungeonFromBounds(makeRectPolygon({ x: 0, y: 0 }, { x: 20, y: 20 }), 'd1')
    const chip = makeChip('chip-1', {
      worldPos: { x: 10, y: 10 },
    })
    const footprint = getChipFootprint(chip, { x: 10, y: 10 }, 0)
    expect(isFootprintPositionValid([dungeon], footprint)).toBe(false)

    const carved = await applyDungeonShape(dungeon, makeRectPolygon({ x: 5, y: 5 }, { x: 15, y: 15 }), 'carve')
    expect(isFootprintPositionValid([carved], getChipFootprint(chip, { x: 10, y: 10 }, 0))).toBe(true)
  })
})

describe('dungeon chip collider', () => {
  it('uses an 80% footprint and fits a one-cell-wide corridor', async () => {
    const footprint = getChipFootprint(makeChip('chip-1'), { x: 0, y: 0 }, 0)
    const xs = footprint.map(point => point.x)
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(0.8)

    const dungeon = createDungeonFromBounds(makeRectPolygon({ x: 0, y: 0 }, { x: 20, y: 20 }), 'd1')
    const corridor = await applyDungeonShape(
      dungeon,
      makeRectPolygon({ x: 10, y: 0 }, { x: 11, y: 20 }),
      'carve',
    )
    expect(corridor.walls.length).toBeGreaterThan(0)
    const chipAtCorridor = getChipFootprint(makeChip('chip-1'), { x: 10.5, y: 10 }, 0)
    expect(isFootprintPositionValid([corridor], chipAtCorridor)).toBe(true)
  })
})

describe('dungeon commands', () => {
  it('replaces a dungeon and restores the previous snapshot on undo; only the GM can edit', () => {
    const session = makeSession()
    const previous = createDungeonFromBounds(makeRectPolygon({ x: 0, y: 0 }, { x: 5, y: 5 }), 'd1', 0)
    const next = createDungeonFromBounds(makeRectPolygon({ x: 0, y: 0 }, { x: 10, y: 10 }), 'd1', 1)
    applyCommandToSession(session, { type: 'set_dungeon', dungeon: previous })
    const inverse = buildInverseCommand(session, { type: 'set_dungeon', dungeon: next })!
    applyCommandToSession(session, { type: 'set_dungeon', dungeon: next })
    expect(session.dungeons[0]).toEqual(next)
    applyCommandToSession(session, inverse)
    expect(session.dungeons[0]).toEqual(previous)

    expect(validateTabletopCommand(session, 'host', {
      type: 'set_dungeon',
      dungeon: next,
    })).toBeNull()
    session.playerSlots[1]!.peerId = 'guest'
    expect(validateTabletopCommand(session, 'guest', {
      type: 'set_dungeon',
      dungeon: next,
    })).toBeTruthy()
  })
})
