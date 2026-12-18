import type { TabletopSession } from '@/features/tabletop/types/session'

export function createDefaultSession(hostPeerId: string): TabletopSession {
  return {
    id: crypto.randomUUID(),
    name: 'Новый стол',
    updatedAt: Date.now(),
    worldSize: { x: 40, y: 30 },
    baseColor: '#ffffff',
    outColor: '#e8dfd1', // теплый бежевый фон
    grid: {
      enabled: true,
      gridType: 'quad',
      opacity: 30,
      rotation: 0,
      cellUnits: 1,
      subdivisions: 1,
      lineWidth: 1.5,
      offset: { x: 0, y: 0 },
      color: '#000000',
    },
    paintConfig: {
      enabled: true,
      allowedTools: ['brush', 'eraser'],
      brushes: [],
      palette: [
        '#1e1e1e',
        '#d9383a',
        '#2b7de9',
        '#2ea043',
      ],
      allowCustomColor: true,
    },
    rules: {
      restrictChipsToTeam: false,
      allowAllToDraw: true,
      snapChipsToGrid: false,
    },
    gmPeerIds: [hostPeerId],
    teams: [],
    fields: [],
    chips: [],
    stacks: [],
    hands: {},
    spawnedPacks: [],
    drawingAssetKey: null,
    diceHistory: [],
    dicePresets: [],
  }
}
