import type { TabletopSession } from '@/features/tabletop/types/session'
import { createDrawingDocument } from '@/features/drawing/model/drawing'
import { createDefaultLighting } from '@/features/tabletop/model/lighting'
import { createPlayerSlots } from '@/features/tabletop/model/playerSlots'
import { t } from '@/i18n'

export function createDefaultSession(
  hostPeerId: string,
  hostNickname = t('call.gm'),
  sessionId: string = crypto.randomUUID(),
  hostAvatarId = 'dog',
): TabletopSession {
  const worldSize = { x: 50, y: 30 }
  return {
    id: sessionId,
    name: t('tabletop.new_table'),
    updatedAt: Date.now(),
    hostPeerId,
    hostEpoch: 1,
    revision: 0,
    worldSize,
    baseColor: '#6b4b32',
    outColor: '#161413', // тёмно-коричневый фон для атмосферного света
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
    staging: {
      enabled: true,
      axis: 'x',
      cells: 10,
      borderWidth: 2,
      borderOpacity: 20,
      borderColor: '#d7a84a',
      boxColor: '#3b4652',
      label: 'Зона мастера',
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
      allowAllToDraw: true,
      snapChipsToGrid: false,
    },
    lighting: createDefaultLighting(worldSize),
    drawing: createDrawingDocument(),
    playerSlots: createPlayerSlots(hostPeerId, hostNickname, hostAvatarId, worldSize),
    teams: [],
    fields: [],
    frames: [],
    chips: [],
    stacks: [],
    hands: {},
    spawnedPacks: [],
    dungeons: [],
    drawingAssetKey: null,
    diceHistory: [],
    gmDiceHistory: [],
    dicePresets: [],
    timers: [],
    pings: [],
    battle: null,
    chipKits: [],
  }
}
