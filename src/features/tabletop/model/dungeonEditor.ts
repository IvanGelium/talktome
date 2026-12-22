import type { TabletopDungeon } from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { reactive } from 'vue'

export type DungeonTool = 'rect' | 'circle' | 'polygon' | 'move'
export type DungeonMode = 'carve' | 'fill'

/** Локальное (не синхронизируемое) состояние редактора данжа. */
export const dungeonEditor = reactive({
  active: false,
  targetId: null as string | null,
  tool: 'rect' as DungeonTool,
  mode: 'carve' as DungeonMode,
  snap: true,
  cleanThreshold: 0,
  draft: [] as Vec2[],
  preview: null as TabletopDungeon | null,
})

export function resetDungeonDraft(): void {
  dungeonEditor.draft = []
  dungeonEditor.preview = null
}

export function fingerprintVec(v: Vec2): string {
  return `${v.x.toFixed(3)},${v.y.toFixed(3)}`
}
