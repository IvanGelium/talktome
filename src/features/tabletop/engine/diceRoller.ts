import type {
  DiceDieType,
  DiceGroup,
  DiceRollRecord,
  DiceSingleResult,
} from '@/features/tabletop/types/dice'

function randomInt(min: number, max: number): number {
  const range = max - min + 1
  const array = new Uint32Array(1)
  crypto.getRandomValues(array)
  return min + (array[0]! % range)
}

export function rollSingleDie(die: DiceDieType): number {
  if (die === 'F') {
    return randomInt(-1, 1) // -1, 0, +1
  }
  if (die === 66) {
    const tens = randomInt(1, 6)
    const ones = randomInt(1, 6)
    return tens * 10 + ones // 11..66
  }
  return randomInt(1, die)
}

export function executeDiceRoll(
  groups: DiceGroup[],
  modifier = 0,
  meta: { peerId: string, peerName: string, presetName?: string },
): DiceRollRecord {
  const rolls: DiceSingleResult[] = []
  let sum = modifier

  for (const group of groups) {
    const count = Math.max(1, Math.min(100, group.count))
    for (let i = 0; i < count; i++) {
      const value = rollSingleDie(group.die)
      rolls.push({ die: group.die, value })
      sum += value
    }
  }

  return {
    id: crypto.randomUUID(),
    peerId: meta.peerId,
    peerName: meta.peerName,
    presetName: meta.presetName,
    timestamp: Date.now(),
    rolls,
    modifier,
    total: sum,
  }
}
