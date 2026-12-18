export type DiceDieType = 2 | 3 | 4 | 6 | 8 | 10 | 12 | 20 | 66 | 100 | 'F'

export const STANDARD_DICE_TYPES: DiceDieType[] = [
  2,
  3,
  4,
  6,
  8,
  10,
  12,
  20,
  66,
  100,
  'F',
]

export interface DiceGroup {
  count: number
  die: DiceDieType
}

export interface DiceRollPreset {
  id: string
  name: string // например, "Покер на костях (5d6)" или "Проверка Fate (4dF)"
  groups: DiceGroup[]
  modifier?: number // опциональный модификатор (+3, -1)
}

export interface DiceSingleResult {
  die: DiceDieType
  value: number // для 'F' принимает -1, 0 или 1; для '66' — от 11 до 66
}

export interface DiceRollRecord {
  id: string
  peerId: string
  peerName: string
  presetName?: string
  timestamp: number
  rolls: DiceSingleResult[]
  modifier: number
  total: number
}
