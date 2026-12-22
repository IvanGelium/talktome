import type { ChipSideConfig } from '@/features/tabletop/types/chipEditor'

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
