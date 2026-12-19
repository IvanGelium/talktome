import type { ChipShapeId, ChipSideConfig, TabletopChipConfig } from '@/features/tabletop/types/chipEditor'
import type { DiceRollPreset } from '@/features/tabletop/types/dice'

export interface Vec2 {
  x: number
  y: number
}

export type FieldPatternType = 'stretch' | 'cover' | 'tile'

export interface GamepackFieldTemplate {
  id: string
  name: string
  fieldAssetKey: string
  patternType: FieldPatternType
  defaultSize: Vec2
  tileScale?: Vec2
}

export interface GamepackChipBackTemplate {
  id: string
  name: string
  shapeId: ChipShapeId
  aspectW: number
  aspectH: number
  visual: ChipSideConfig
}

export type EntityCategory = 'chip' | 'card' | 'field' | 'frame'

export interface GamepackChipTemplate {
  id: string
  name: string
  entityType: EntityCategory
  kind?: string
  flippable: boolean
  canTakeToHand: boolean
  /** Сколько карт обычно берут за один добор из этой колоды. */
  recommendedHandSize?: number
  backId?: string
  config: TabletopChipConfig
}

export interface PresetTeamDef {
  id: string
  name: string
  color: string
  canDraw: boolean
}

export interface PresetFieldPlacement {
  instanceId: string
  templateId: string
  relativePos: Vec2
  size: Vec2
  rotation: number
  zIndex: number
}

export interface PresetChipPlacement {
  instanceId: string
  templateId: string
  relativePos: Vec2
  rotation: number
  teamId?: string
  isFlipped?: boolean
  gmOnly?: boolean
  label?: string
}

export interface GamepackScenePreset {
  id: string
  name: string
  teams: PresetTeamDef[]
  fields: PresetFieldPlacement[]
  chips: PresetChipPlacement[]
}
export interface TabletopGamepack {
  id: string
  name: string
  description: string
  coverAssetKey: string
  version: string
  updatedAt: number
  maxActivePlayers: number
  restrictToTeams?: boolean
  dicePresets?: DiceRollPreset[]

  // Библиотека шаблонов пака
  fieldTemplates: GamepackFieldTemplate[]
  chipBacks: GamepackChipBackTemplate[]
  chips: GamepackChipTemplate[]

  // Стартовая сцена (раскладка) самого геймпака
  teams: PackTeamDef[]
  sceneFields: PackFieldPlacement[]
  sceneChips: PackChipPlacement[]
}

export interface PackTeamDef {
  id: string
  name: string
  color: string
  canDraw: boolean
}

export interface PackFieldPlacement {
  instanceId: string
  templateId: string
  worldPos: Vec2
  size: Vec2
  rotation: number
  zIndex: number
}

export interface PackChipPlacement {
  instanceId: string
  templateId: string
  worldPos: Vec2
  rotation: number
  teamId?: string
  isFlipped?: boolean
  gmOnly?: boolean
  canTakeToHand?: boolean
  label?: string
}
