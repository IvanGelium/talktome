import type { DiceGroup, DiceRollPreset } from '@/features/tabletop/types/dice'

export function createDicePreset(
  name: string,
  groups: DiceGroup[],
  modifier = 0,
): DiceRollPreset {
  return {
    id: crypto.randomUUID(),
    name,
    groups: JSON.parse(JSON.stringify(groups)),
    modifier,
  }
}

export function withoutDicePreset(
  presets: readonly DiceRollPreset[],
  presetId: string,
): DiceRollPreset[] {
  return presets.filter(preset => preset.id !== presetId)
}
