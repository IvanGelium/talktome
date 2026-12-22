import type { ChipLightSettings, ChipSideConfig, TabletopChipConfig } from '@/features/tabletop/types/chipEditor'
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

export type EntityCategory = 'chip' | 'card' | 'field' | 'frame'

export type DeepPartial<T> = T extends (infer U)[]
  ? Array<DeepPartial<U>>
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T

/** Значение текстовой переменной: универсальное или переопределённое для локали. */
export interface LocalizedPackValue {
  universal?: string
  byLocale?: Record<string, string>
}

export type PackVariableValue = string | number | boolean | LocalizedPackValue

export interface PackVariableDef {
  key: string
  type?: 'text' | 'number' | 'color' | 'shape'
  defaultValue?: PackVariableValue
  description?: string
}

/** Частичный конфиг стороны/формы, который наследуется от родительского шаблона. */
export interface ChipTemplateConfigPatch {
  aspectW?: number
  aspectH?: number
  scale?: number
  light?: DeepPartial<ChipLightSettings>
  front?: DeepPartial<ChipSideConfig>
  back?: DeepPartial<ChipSideConfig>
}

/** Описание шаблона: хранит только отличия от родителя. */
export interface ChipTemplateDef {
  id: string
  name: string
  parentId?: string
  entityType: EntityCategory
  /** Обязателен: семантический тип сущности, он же подпись стопки по умолчанию. */
  kind: string
  isTwoSided?: boolean
  canTakeToHand?: boolean
  recommendedHandSize?: number
  /** Общие свойства темпа (например, шаблоны-наследники) не показывать для спавна. */
  abstract?: boolean
  config: ChipTemplateConfigPatch
  variables?: PackVariableDef[]
}

export interface CardVariant {
  id: string
  templateId: string
  name?: string
  values: Record<string, PackVariableValue>
  /** Числовой порядок карты в колоде/списке; поддерживаются дробные значения. */
  sortOrder: number
  paletteId?: string
  overrides?: ChipTemplateConfigPatch
}

export interface GamepackDeck {
  id: string
  name: string
  variantIds: string[]
  paletteId?: string
}

export interface GamepackPalette {
  id: string
  name: string
  values: Record<string, string>
}

export interface GamepackMeta {
  /** Основной язык пака; null — пак не содержит языка (покер, шахматы и т.п.). */
  locale: string | null
  players?: { min: number, max: number } | null
  tags: string[]
}

/** Полностью развёрнутый шаблон, который понимает рантайм стола. */
export interface GamepackChipTemplate {
  id: string
  templateId: string
  variantId?: string
  name: string
  entityType: EntityCategory
  kind: string
  isTwoSided: boolean
  canTakeToHand: boolean
  recommendedHandSize?: number
  config: TabletopChipConfig
  backConfig?: ChipSideConfig
  variableValues?: Record<string, PackVariableValue>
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
  /** id варианта (CardVariant) или самостоятельного шаблона. */
  templateId: string
  worldPos: Vec2
  rotation: number
  teamId?: string
  isFlipped?: boolean
  gmOnly?: boolean
  canTakeToHand?: boolean
  label?: string
}

export interface TabletopGamepack {
  schemaVersion: 2
  id: string
  name: string
  description: string
  coverAssetKey: string
  version: string
  updatedAt: number
  maxActivePlayers: number
  restrictToTeams?: boolean
  meta: GamepackMeta
  dicePresets?: DiceRollPreset[]
  fieldTemplates: GamepackFieldTemplate[]
  templates: ChipTemplateDef[]
  variants: CardVariant[]
  decks: GamepackDeck[]
  palettes: GamepackPalette[]
  teams: PackTeamDef[]
  sceneFields: PackFieldPlacement[]
  sceneChips: PackChipPlacement[]
}
