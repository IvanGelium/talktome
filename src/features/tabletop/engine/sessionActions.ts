import type { GamepackChipTemplate, TabletopGamepack, Vec2 } from '@/features/tabletop/types/gamepack'
import type { ChipStackItem, PlacedChip, PlacedStack, TabletopSession } from '@/features/tabletop/types/session'
import { getPlayerSlot } from '@/features/tabletop/model/playerSlots'

function cloneJson<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj))
}

// --- Проверка прав ---

export function isGameMaster(session: TabletopSession, peerId: string): boolean {
  return session.hostPeerId === peerId
}

export function getPlayerTeamId(session: TabletopSession, peerId: string): string | null {
  return getPlayerSlot(session, peerId)?.teamId ?? null
}

export interface ChipAccessTarget {
  gmOnly: boolean
  teamId: string | null
  packInstanceId?: string
  isHeroChip?: boolean
  heroPlayerSlotId?: string | null
  masterId?: string | null
}

/**
 * slotId владельца героя/фамильяра. У фамильяра владелец берётся у его masterId
 * (рекурсивно, с защитой от циклов). null — герой ещё ничей.
 */
export function getChipOwnerSlotId(
  session: TabletopSession,
  target: ChipAccessTarget,
  visited = new Set<string>(),
): string | null {
  if (target.isHeroChip)
    return target.heroPlayerSlotId ?? null
  if (!target.masterId || visited.has(target.masterId))
    return null
  const master = session.chips.find(chip => chip.instanceId === target.masterId)
  if (!master)
    return null
  visited.add(target.masterId)
  return getChipOwnerSlotId(session, master, visited)
}

export function canInteractWithChip(
  session: TabletopSession,
  peerId: string,
  target: ChipAccessTarget,
): boolean {
  if (isGameMaster(session, peerId))
    return true

  if (target.isHeroChip || target.masterId) {
    const ownerSlotId = getChipOwnerSlotId(session, target)
    const playerSlotId = getPlayerSlot(session, peerId)?.slotId ?? null
    return Boolean(ownerSlotId && ownerSlotId === playerSlotId)
  }

  if (target.gmOnly)
    return false

  const playerTeam = getPlayerTeamId(session, peerId)
  const pack = target.packInstanceId
    ? session.spawnedPacks.find(item => item.instanceId === target.packInstanceId)
    : undefined
  if (pack?.restrictToTeams) {
    if (!playerTeam || !pack.teamIds.includes(playerTeam))
      return false
    if (target.teamId !== null && target.teamId !== playerTeam)
      return false
  }

  return true
}

// --- Управление командами ---

export function joinTeam(session: TabletopSession, peerId: string, targetTeamId: string) {
  const slot = getPlayerSlot(session, peerId)
  if (!slot)
    return
  slot.teamId = session.teams.some(team => team.id === targetTeamId)
    ? targetTeamId
    : null
}

// --- Спавн одиночной фишки из шаблона ---

export function spawnChipFromTemplate(
  session: TabletopSession,
  pack: TabletopGamepack,
  template: GamepackChipTemplate,
  worldPos: Vec2,
  options?: { teamId?: string | null, gmOnly?: boolean, isFlipped?: boolean, rotation?: number, packInstanceId?: string },
): PlacedChip {
  const maxZ = session.chips.reduce((max, c) => Math.max(max, c.zIndex), -1)
  const backTemplate = template.flippable && template.backId
    ? pack.chipBacks.find(b => b.id === template.backId)
    : undefined

  const chip: PlacedChip = {
    instanceId: crypto.randomUUID(),
    packInstanceId: options?.packInstanceId ?? '',
    name: template.name,
    entityType: template.entityType ?? 'chip',
    kind: template.kind,
    config: cloneJson(template.config),
    backConfig: backTemplate
      ? cloneJson(backTemplate.visual)
      : undefined,
    flippable: template.flippable,
    canTakeToHand: template.canTakeToHand,
    recommendedHandSize: template.recommendedHandSize,
    isFlipped: options?.isFlipped ?? false,
    gmOnly: options?.gmOnly ?? false,
    worldPos: { ...worldPos },
    rotation: options?.rotation ?? 0,
    zIndex: maxZ + 1,
    teamId: options?.teamId ?? null,
  }

  session.chips.push(chip)
  return chip
}

// --- Спавн встроенной сцены геймпака ---

export function spawnPackScene(
  session: TabletopSession,
  pack: TabletopGamepack,
  anchorWorldPos: Vec2,
) {
  // 1. Создаем команды пака, если таких еще нет на столе, и строим карту ID
  const teamIdMap = new Map<string, string>()
  for (const pTeam of pack.teams ?? []) {
    let existing = session.teams.find(
      t => t.name.toLowerCase() === pTeam.name.toLowerCase(),
    )
    if (!existing) {
      existing = {
        id: crypto.randomUUID(),
        name: pTeam.name,
        color: pTeam.color,
        canDraw: pTeam.canDraw,
      }
      session.teams.push(existing)
    }
    teamIdMap.set(pTeam.id, existing.id)
  }

  // 2. Выкладываем игровые поля
  let maxFieldZ = session.fields.reduce((max, f) => Math.max(max, f.zIndex), -1)
  for (const pf of pack.sceneFields ?? []) {
    const fTpl = pack.fieldTemplates.find(f => f.id === pf.templateId)
    if (!fTpl)
      continue
    maxFieldZ += 1
    session.fields.push({
      instanceId: crypto.randomUUID(),
      packInstanceId: '',
      name: fTpl.name,
      fieldAssetKey: fTpl.fieldAssetKey,
      patternType: fTpl.patternType,
      worldPos: {
        x: anchorWorldPos.x + pf.worldPos.x,
        y: anchorWorldPos.y + pf.worldPos.y,
      },
      size: { ...pf.size },
      tileScale: fTpl.tileScale
        ? { ...fTpl.tileScale }
        : { x: 4, y: 4 },
      rotation: pf.rotation,
      zIndex: maxFieldZ + pf.zIndex,
      locked: false,
    })
  }

  // 3. Выкладываем фишки с привязкой к созданным командам
  for (const pc of pack.sceneChips ?? []) {
    const cTpl = pack.chips.find(c => c.id === pc.templateId)
    if (!cTpl)
      continue
    const assignedTeamId = pc.teamId
      ? (teamIdMap.get(pc.teamId) ?? null)
      : null
    spawnChipFromTemplate(
      session,
      pack,
      cTpl,
      {
        x: anchorWorldPos.x + pc.worldPos.x,
        y: anchorWorldPos.y + pc.worldPos.y,
      },
      {
        teamId: assignedTeamId,
        rotation: pc.rotation,
        isFlipped: pc.isFlipped,
        gmOnly: pc.gmOnly,
      },
    )
  }
}

// --- Операции со стопками (колодами) ---

export function drawFromStack(
  stack: PlacedStack,
  count: number,
  from: 'top' | 'bottom' | 'random',
): ChipStackItem[] {
  const taken: ChipStackItem[] = []
  const actualCount = Math.min(count, stack.items.length)

  for (let i = 0; i < actualCount; i++) {
    if (stack.items.length === 0)
      break
    if (from === 'top') {
      taken.push(stack.items.pop()!)
    }
    else if (from === 'bottom') {
      taken.push(stack.items.shift()!)
    }
    else {
      const idx = Math.floor(Math.random() * stack.items.length)
      taken.push(stack.items.splice(idx, 1)[0]!)
    }
  }
  return taken
}

export function shuffleStack(stack: PlacedStack) {
  for (let i = stack.items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[stack.items[i], stack.items[j]] = [stack.items[j]!, stack.items[i]!]
  }
}
