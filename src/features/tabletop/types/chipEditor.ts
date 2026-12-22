export type ChipShapeId = string

export type ChipPatternType = 'solid' | 'striped' | 'checkered' | 'diagonal' | 'dots'

export type AnchorBoxType = 'quad' | 'circle'

export type AnchorSlot
  = | 'center'
    | 'top-left'
    | 'top'
    | 'top-right'
    | 'right'
    | 'bottom-right'
    | 'bottom'
    | 'bottom-left'
    | 'left'

export interface AnchorBoxConfig {
  type: AnchorBoxType
  w: number
  h: number
  rot: number
  lock: boolean
}

export interface ChipLayerStyle {
  shapeId: ChipShapeId
  customAssetKey?: string
  fillType: 'solid' | 'pattern'
  primaryColor: string
  secondaryColor: string
  pattern: ChipPatternType
  strokeColor: string
  strokeWidth: number
}

export interface ChipStampPlacement extends ChipLayerStyle {
  id: string
  slot: AnchorSlot
  scale: number
  rotation: number
  text?: string
  textColor?: string
  fontSize?: number
}

export interface CardTextLayout {
  enabled: boolean
  header?: string
  tags?: string
  body?: string
  footer?: string
  textColor: string
  boxBgColor: string
  boxOpacity: number
}

export interface ChipSideConfig {
  base: ChipLayerStyle
  doubleStroke: {
    enabled: boolean
    color: string
    width: number
  }
  anchorBox: AnchorBoxConfig
  stamps: ChipStampPlacement[]
  cardLayout?: CardTextLayout
}

export type ChipLightLevel = 'bright' | 'dim'

export interface ChipLightSettings {
  enabled: boolean
  /** Яркий источник: R/2 — ярко, R — тускло. Тусклый: R/2 — тускло, дальше темно. */
  level: ChipLightLevel
  radius: number
  /** Визуальная интенсивность 0..100, на геймплейную зону не влияет. */
  intensity: number
  color: string
}

export interface TabletopChipConfig {
  aspectW: number
  aspectH: number
  scale: number
  front: ChipSideConfig
  /** Свет фишки на столе (настраивается в паке, только мастером). */
  light?: ChipLightSettings
}
