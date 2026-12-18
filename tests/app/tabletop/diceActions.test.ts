import { describe, expect, it } from 'vitest'
import { createDicePreset, withoutDicePreset } from '@/services/apps/tabletop/model/diceActions'

describe('dice actions', () => {
  it('creates a preset with a copied groups array', () => {
    const groups = [
      { count: 2, die: 6 as const },
    ]
    const preset = createDicePreset('2d6', groups, 1)

    groups[0]!.count = 5

    expect(preset.name).toBe('2d6')
    expect(preset.modifier).toBe(1)
    expect(preset.groups).toEqual([
      { count: 2, die: 6 },
    ])
  })

  it('removes only the requested preset', () => {
    const first = createDicePreset('first', [
      { count: 1, die: 20 },
    ])
    const second = createDicePreset('second', [
      { count: 2, die: 6 },
    ])

    expect(withoutDicePreset([first, second], first.id)).toEqual([second])
  })
})
