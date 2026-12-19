import type { ChipSideConfig } from '@/features/tabletop/types/chipEditor'
import type { GamepackChipBackTemplate, GamepackChipTemplate } from '@/features/tabletop/types/gamepack'
import { t } from '@/i18n'

export function createDefaultSideConfig(shapeId = 'circle'): ChipSideConfig {
  return {
    base: {
      shapeId,
      fillType: 'solid',
      primaryColor: '#ffffff',
      secondaryColor: '#e2e8f0',
      pattern: 'solid',
      strokeColor: '#1e293b',
      strokeWidth: 4,
    },
    doubleStroke: {
      enabled: false,
      color: '#3b6ea5',
      width: 3,
    },
    anchorBox: {
      type: 'quad',
      w: 110,
      h: 110,
      rot: 0,
      lock: true,
    },
    stamps: [],
    cardLayout: {
      enabled: false,
      header: '',
      tags: '',
      body: '',
      footer: '',
      textColor: '#1e293b',
      boxBgColor: '#f8fafc',
      boxOpacity: 85,
    },
  }
}

export function createDefaultChipTemplate(name = t('tabletop.new_chip')): GamepackChipTemplate {
  return {
    id: crypto.randomUUID(),
    name,
    entityType: 'chip',
    kind: '',
    flippable: false,
    canTakeToHand: true,
    recommendedHandSize: 6,
    config: {
      aspectW: 1,
      aspectH: 1,
      scale: 1,
      front: createDefaultSideConfig('circle'),
    },
  }
}

export function createDefaultBackTemplate(name = t('tabletop.new_card_back')): GamepackChipBackTemplate {
  return {
    id: crypto.randomUUID(),
    name,
    shapeId: 'card_rect',
    aspectW: 2,
    aspectH: 3,
    visual: {
      ...createDefaultSideConfig('card_rect'),
      base: {
        shapeId: 'card_rect',
        fillType: 'pattern',
        primaryColor: '#2b5987',
        secondaryColor: '#3b6ea5',
        pattern: 'diagonal',
        strokeColor: '#1e293b',
        strokeWidth: 4,
      },
    },
  }
}
