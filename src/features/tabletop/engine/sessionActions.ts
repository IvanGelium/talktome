import type { GamepackChipTemplate, TabletopGamepack, Vec2 } from '@/features/tabletop/types/gamepack'
import type { ChipStackItem, PlacedChip, PlacedStack, TabletopSession } from '@/features/tabletop/types/session'
import { SPECTATORS_TEAM_ID } from '@/features/tabletop/types/session'

function cloneJson<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj))
}

// --- Проверка прав ---

export function isGameMaster(session: TabletopSession, peerId: string): boolean {
  return session.gmPeerIds.includes(peerId)
}

export function getPlayerTeamId(session: TabletopSession, peerId: string): string {
  const team = session.teams.find(t => t.participants.includes(peerId))
  return team ? team.id : SPECTATORS_TEAM_ID
}

export function canInteractWithChip(
  session: TabletopSession,
  peerId: string,
  target: { gmOnly: boolean, teamId: string | null },
): boolean {
  if (isGameMaster(session, peerId))
    return true
  if (target.gmOnly)
    return false

  const playerTeam = getPlayerTeamId(session, peerId)
  if (session.rules.restrictChipsToTeam && playerTeam === SPECTATORS_TEAM_ID) {
    return false
  }

  if (!session.rules.restrictChipsToTeam || target.teamId === null) {
    return true
  }

  return playerTeam === target.teamId
}

// --- Управление командами ---

export function joinTeam(session: TabletopSession, peerId: string, targetTeamId: string) {
  for (const team of session.teams) {
    team.participants = team.participants.filter(id => id !== peerId)
  }
  const target = session.teams.find(t => t.id === targetTeamId)
    ?? session.teams.find(t => t.id === SPECTATORS_TEAM_ID)
  if (target && !target.participants.includes(peerId)) {
    target.participants.push(peerId)
  }
}

// --- Спавн одиночной фишки из шаблона ---

export function spawnChipFromTemplate(
  session: TabletopSession,
  pack: TabletopGamepack,
  template: GamepackChipTemplate,
  worldPos: Vec2,
  options?: { teamId?: string | null, gmOnly?: boolean, isFlipped?: boolean, rotation?: number },
): PlacedChip {
  const maxZ = session.chips.reduce((max, c) => Math.max(max, c.zIndex), -1)
  const backTemplate = template.flippable && template.backId
    ? pack.chipBacks.find(b => b.id === template.backId)
    : undefined

  const chip: PlacedChip = {
    instanceId: crypto.randomUUID(),
    name: template.name,
    kind: template.kind,
    config: cloneJson(template.config),
    backConfig: backTemplate
      ? cloneJson(backTemplate.visual)
      : undefined,
    flippable: template.flippable,
    canTakeToHand: template.canTakeToHand,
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
        participants: [],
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
