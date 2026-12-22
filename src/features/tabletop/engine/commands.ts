import type { TabletopHeroChipPatch } from '@/features/tabletop/model/heroChips'
import type { TabletopTimerAction } from '@/features/tabletop/model/timers'
import type { DiceGroup, DiceRollPreset, DiceRollRecord } from '@/features/tabletop/types/dice'
import type {
  ChipStackItem,
  HandItem,
  PlacedChip,
  PlacedField,
  PlacedStack,
  SpawnedPack,
  TabletopBattle,
  TabletopDrawingFill,
  TabletopDrawingLayer,
  TabletopDrawingMove,
  TabletopDrawingStroke,
  TabletopDungeon,
  TabletopFrame,
  TabletopGrid,
  TabletopSession,
  TabletopStagingConfig,
  TabletopTeam,
  TabletopTimer,
} from '@/features/tabletop/types/session'
import type { Vec2 } from '@/types/basic'
import { getOperationLayerId } from '@/features/drawing/model/drawing'
import { advanceBattleTurn, createBattle, setBattleCombatants } from '@/features/tabletop/model/battle'
import { snapRotationDeg } from '@/features/tabletop/model/cardMotion'
import { CHIP_KIT_MAX_COUNT, createChipKitFromSession } from '@/features/tabletop/model/chipKits'
import { copyHeroStatsToFamiliar, pickHeroChipFields } from '@/features/tabletop/model/heroChips'
import { normalizeLightingConfig } from '@/features/tabletop/model/lighting'
import { normalizePlayerTokenLayout } from '@/features/tabletop/model/playerSlots'
import { pruneTabletopPings, TABLETOP_PING_MAX } from '@/features/tabletop/model/tabletopPings'
import {
  applyTabletopTimerAction,
  cloneTabletopTimer,
  tickTabletopTimers,
  TIMER_MAX_COUNT,
} from '@/features/tabletop/model/timers'

export type TabletopCommand
  = | {
    type: 'move_entities'
    updates: Array<{ id: string, kind: 'field' | 'frame' | 'chip' | 'stack' | 'player', x: number, y: number, zIndex?: number, rotation?: number }>
    /** Необязательная подсказка для анимации линейной выкладки; состояние не меняет. */
    lineOrder?: string[]
    /** Необязательная подсказка: откуда визуально начинает лететь чип (например, от аватара). */
    animationOriginWorld?: Vec2
  }

  | {
    type: 'rotate_entities'
    updates: Array<{ id: string, kind: 'field' | 'frame' | 'chip' | 'stack' | 'player', rotation: number }>
  }
  | {
    type: 'flip_chips'
    updates: Array<{ id: string, isFlipped: boolean }>
  }
  | {
    type: 'update_chip'
    id: string
    patch: Partial<Pick<PlacedChip, 'name' | 'config' | 'gmOnly' | 'teamId' | 'rotation' | 'zIndex' | 'canTakeToHand'>>
  }
  | {
    type: 'update_field'
    id: string
    patch: Partial<Pick<PlacedField, 'worldPos' | 'size' | 'rotation' | 'zIndex' | 'locked' | 'patternType'>>
  }
  | {
    type: 'spawn_pack_entities'
    teams: TabletopTeam[]
    fields: PlacedField[]
    chips: PlacedChip[]
    stacks: PlacedStack[]
    worldSize?: Vec2
    spawnedPack?: SpawnedPack
    dicePresets?: DiceRollPreset[]
  }
  | {
    type: 'remove_pack_instance'
    packInstanceId: string
  }
  | {
    type: 'remove_field'
    instanceId: string
  }
  | {
    type: 'add_frame'
    frame: TabletopFrame
  }
  | {
    type: 'update_frame'
    id: string
    patch: Partial<Pick<TabletopFrame, 'color' | 'size' | 'isFlipped' | 'front' | 'back' | 'playersCanControl' | 'playersCanEdit'>>
  }
  | {
    type: 'remove_frame'
    instanceId: string
  }
  | {
    type: 'remove_entities'
    ids: string[]
  }
  | {
    type: 'set_dungeon'
    dungeon: TabletopDungeon
  }
  | {
    type: 'remove_dungeon'
    id: string
  }
  | {
    type: 'restore_entities'
    chips?: PlacedChip[]
    stacks?: PlacedStack[]
    fields?: PlacedField[]
    frames?: TabletopFrame[]
    /** Снимок боя до удаления его участника (для точного undo). */
    battle?: TabletopBattle | null
  }
  | {
    type: 'take_to_hand'
    slotId: string
    chipIds: string[]
    /** Идентификаторы создаваемых HandItem — нужны для точного undo. */
    handItemIds?: string[]
    /** Взять карты закрытыми (рубашкой вверх) для владельца. */
    isFlipped?: boolean
  }
  | {
    type: 'return_taken_items'
    slotId: string
    handItemIds: string[]
    chips: PlacedChip[]
  }
  | {
    type: 'play_from_hand'
    slotId: string
    itemIndex: number
    chip: PlacedChip
  }
  | {
    type: 'flip_hand_item'
    slotId: string
    itemId: string
  }
  | {
    type: 'steal_from_hand'
    fromSlotId: string
    toSlotId: string
    item: HandItem
    /** Обратная команда undo: вернуть украденную карту владельцу. */
    restore?: boolean
  }
  | {
    type: 'group_into_stack'
    removedChipIds: string[]
    removedStackIds?: string[]
    stack: PlacedStack
  }
  | {
    type: 'ungroup_stack'
    stackId: string
    chips: PlacedChip[]
    spawnedChips?: PlacedChip[]
    restoredStacks?: PlacedStack[]
  }
  | {
    type: 'update_stack_items'
    stackId: string
    items: ChipStackItem[]
    isFlipped?: boolean
    spawnedChips?: PlacedChip[]
    spawnedStacks?: PlacedStack[]
    /** Карты, добранные из стопки сразу в руку. */
    spawnedHandItems?: Array<{ slotId: string, item: HandItem }>
    /** Для undo: убрать сущности, созданные прямым применением команды. */
    removedChipIds?: string[]
    removedStackIds?: string[]
    removedHandItemIds?: string[]
  }
  | {
    type: 'assign_slot'
    slotId: string
    peerId: string | null
    nickname: string
    avatarId?: string
  }
  | {
    type: 'set_slot_team'
    slotId: string
    teamId: string | null
  }
  | {
    type: 'set_dice_presets'
    presets: DiceRollPreset[]
  }
  | {
    type: 'request_dice_roll'
    groups: DiceGroup[]
    modifier: number
    presetName?: string
  }
  | {
    type: 'request_shuffle_stack'
    stackId: string
  }
  | {
    type: 'request_draw_from_stack'
    stackId: string
    count: number
    from: 'top' | 'bottom' | 'random'
  }
  | {
    type: 'request_draw_to_hand'
    stackId: string
    slotId: string
    isFlipped?: boolean
  }
  | {
    type: 'request_merge_into_stack'
    targetStackId: string
    selectedIds: string[]
    mode: 'top' | 'bottom' | 'random'
  }
  | {
    type: 'dice_roll'
    record: DiceRollRecord
  }
  | {
    type: 'timer_create'
    timer: TabletopTimer
  }
  | {
    type: 'timer_action'
    id: string
    action: TabletopTimerAction
    /** Хост проставляет своё время перед broadcast. */
    at?: number
  }
  | {
    type: 'timer_delete'
    id: string
  }
  | {
    type: 'timer_tick'
    /** Время хоста (epoch ms), для которого считается тик. */
    at: number
  }
  | {
    type: 'ping_spot'
    id: string
    x: number
    y: number
    /** Хост проставляет при broadcast. */
    at?: number
    peerId?: string | null
  }
  | {
    type: 'update_hero_chip'
    id: string
    patch: TabletopHeroChipPatch
  }
  | {
    type: 'set_hero_chip_player'
    id: string
    slotId: string | null
  }
  | {
    type: 'battle_start'
    roundSeconds?: number
  }
  | {
    type: 'battle_end'
  }
  | {
    type: 'battle_next_turn'
  }
  | {
    type: 'battle_set_combatants'
    chipIds: string[]
  }
  | {
    type: 'battle_set_round_seconds'
    roundSeconds: number
  }
  | {
    type: 'chip_kit_create'
    id: string
    name: string
    chipIds: string[]
  }
  | {
    type: 'chip_kit_delete'
    id: string
  }
  | {
    type: 'chip_kit_spawn'
    kitId: string
    chips: PlacedChip[]
  }
  | {
    type: 'update_environment'
    patch: Partial<Pick<TabletopSession, 'worldSize' | 'baseColor' | 'outColor' | 'rules' | 'lighting'>> & {
      grid?: Partial<TabletopGrid>
      staging?: Partial<TabletopStagingConfig>
    }
  }
  | {
    type: 'draw_stroke'
    stroke: TabletopDrawingStroke
  }
  | {
    type: 'move_drawing_selection'
    operation: TabletopDrawingMove
  }
  | {
    type: 'fill_drawing'
    operation: TabletopDrawingFill
  }
  | {
    type: 'undo_drawing_operation'
    operationId: string
  }
  | {
    type: 'redo_drawing_operation'
    operationId: string
  }
  | {
    type: 'add_drawing_layer'
    layer: TabletopDrawingLayer
    afterId?: string | null
  }
  | {
    type: 'update_drawing_layer'
    id: string
    patch: { name?: string, visible?: boolean, opacity?: number }
  }
  | {
    type: 'move_drawing_layer'
    id: string
    direction: 'up' | 'down'
  }
  | {
    type: 'remove_drawing_layer'
    id: string
  }
  | {
    type: 'update_drawing_max_layers'
    maxLayers: number
  }
  | {
    type: 'merge_into_stack'
    targetStackId: string
    removedChipIds: string[]
    removedStackIds: string[]
    newItems: ChipStackItem[]
  }
  | {
    type: 'unmerge_from_stack'
    targetStackId: string
    previousItems: ChipStackItem[]
    restoredChips: PlacedChip[]
    restoredStacks: PlacedStack[]
  }

export interface UndoEntry {
  forward: TabletopCommand
  inverse: TabletopCommand
}

export interface TabletopNetworkAdapter {
  /** true — этот клиент является авторитетным хостом стола. */
  isHost: boolean
  /** Клиент отправляет намерение хосту; Promise возвращает применённую команду или null. */
  submitIntent: (cmd: TabletopCommand) => Promise<TabletopCommand | null>
  /** Хост рассылает подтверждённую команду. */
  broadcastCommit: (cmd: TabletopCommand, actorPeerId: string, requestId?: string) => void
  rejectIntent?: (requestId: string, reason: string) => void
  // Запрос недостающей картинки поля через сеть стола
  requestAsset?: (assetKey: string) => void
  /** Хост рассылает подглядывающим актуальное содержимое их целей. */
  pushPeekUpdates?: () => void
}

export interface ApplyCommandOptions {
  /** Клиент получает только свою руку и не должен материализовать чужие. */
  omitOtherHands?: boolean
  localSlotId?: string | null
}

/**
 * Вычисляет обратную команду ДО применения изменений для локального стека Undo
 */
export function buildInverseCommand(session: TabletopSession, cmd: TabletopCommand): TabletopCommand | null {
  switch (cmd.type) {
    case 'move_entities': {
      const prevUpdates: Array<{ id: string, kind: 'field' | 'frame' | 'chip' | 'stack' | 'player', x: number, y: number, zIndex?: number, rotation?: number }> = []
      for (const u of cmd.updates) {
        if (u.kind === 'chip') {
          const c = session.chips.find(item => item.instanceId === u.id)
          if (c) {
            prevUpdates.push({
              id: u.id,
              kind: 'chip',
              x: c.worldPos.x,
              y: c.worldPos.y,
              zIndex: c.zIndex,
              ...(u.rotation !== undefined
                ? { rotation: c.rotation }
                : {}),
            })
          }
        }
        else if (u.kind === 'field') {
          const f = session.fields.find(item => item.instanceId === u.id)
          if (f) {
            prevUpdates.push({
              id: u.id,
              kind: 'field',
              x: f.worldPos.x,
              y: f.worldPos.y,
              zIndex: f.zIndex,
              ...(u.rotation !== undefined
                ? { rotation: f.rotation }
                : {}),
            })
          }
        }
        else if (u.kind === 'frame') {
          const f = session.frames.find(item => item.instanceId === u.id)
          if (f) {
            prevUpdates.push({
              id: u.id,
              kind: 'frame',
              x: f.worldPos.x,
              y: f.worldPos.y,
              zIndex: f.zIndex,
              ...(u.rotation !== undefined
                ? { rotation: f.rotation }
                : {}),
            })
          }
        }
        else if (u.kind === 'stack') {
          const s = session.stacks.find(item => item.instanceId === u.id)
          if (s) {
            prevUpdates.push({
              id: u.id,
              kind: 'stack',
              x: s.worldPos.x,
              y: s.worldPos.y,
              zIndex: s.zIndex,
              ...(u.rotation !== undefined
                ? { rotation: s.rotation }
                : {}),
            })
          }
        }
        else if (u.kind === 'player') {
          const s = session.playerSlots.find(item => item.slotId === u.id)
          if (s?.worldPos) {
            prevUpdates.push({
              id: u.id,
              kind: 'player',
              x: s.worldPos.x,
              y: s.worldPos.y,
              ...(u.rotation !== undefined
                ? { rotation: s.rotation ?? 0 }
                : {}),
            })
          }
        }
      }
      return prevUpdates.length > 0
        ? { type: 'move_entities', updates: prevUpdates }
        : null
    }

    case 'rotate_entities': {
      const prevUpdates: Array<{ id: string, kind: 'field' | 'frame' | 'chip' | 'stack' | 'player', rotation: number }> = []
      for (const u of cmd.updates) {
        if (u.kind === 'chip') {
          const c = session.chips.find(item => item.instanceId === u.id)
          if (c)
            prevUpdates.push({ id: u.id, kind: 'chip', rotation: c.rotation })
        }
        else if (u.kind === 'field') {
          const f = session.fields.find(item => item.instanceId === u.id)
          if (f)
            prevUpdates.push({ id: u.id, kind: 'field', rotation: f.rotation })
        }
        else if (u.kind === 'frame') {
          const f = session.frames.find(item => item.instanceId === u.id)
          if (f)
            prevUpdates.push({ id: u.id, kind: 'frame', rotation: f.rotation })
        }
        else if (u.kind === 'stack') {
          const s = session.stacks.find(item => item.instanceId === u.id)
          if (s)
            prevUpdates.push({ id: u.id, kind: 'stack', rotation: s.rotation })
        }
        else if (u.kind === 'player') {
          const s = session.playerSlots.find(item => item.slotId === u.id)
          if (s)
            prevUpdates.push({ id: u.id, kind: 'player', rotation: s.rotation ?? 0 })
        }
      }
      return prevUpdates.length > 0
        ? { type: 'rotate_entities', updates: prevUpdates }
        : null
    }

    case 'take_to_hand': {
      if (!cmd.handItemIds?.length)
        return null
      const restoredChips = session.chips
        .filter(c => cmd.chipIds.includes(c.instanceId))
        .map(c => JSON.parse(JSON.stringify(c)) as PlacedChip)
      if (restoredChips.length !== cmd.handItemIds.length)
        return null
      return {
        type: 'return_taken_items',
        slotId: cmd.slotId,
        handItemIds: [...cmd.handItemIds],
        chips: restoredChips,
      }
    }

    case 'steal_from_hand': {
      return {
        ...cmd,
        fromSlotId: cmd.toSlotId,
        toSlotId: cmd.fromSlotId,
        item: JSON.parse(JSON.stringify(cmd.item)) as HandItem,
        restore: true,
      }
    }

    case 'flip_hand_item':
      return { ...cmd }

    case 'flip_chips': {
      const prevUpdates = cmd.updates
        .map((u) => {
          const c = session.chips.find(item => item.instanceId === u.id)
          return c
            ? { id: u.id, isFlipped: c.isFlipped }
            : null
        })
        .filter((x): x is { id: string, isFlipped: boolean } => x !== null)
      return prevUpdates.length > 0
        ? { type: 'flip_chips', updates: prevUpdates }
        : null
    }

    case 'group_into_stack': {
      const restoredChips = session.chips
        .filter(c => cmd.removedChipIds.includes(c.instanceId))
        .map(c => JSON.parse(JSON.stringify(c)) as PlacedChip)
      const restoredStacks = session.stacks
        .filter(s => cmd.removedStackIds?.includes(s.instanceId))
        .map(s => JSON.parse(JSON.stringify(s)) as PlacedStack)
      return {
        type: 'ungroup_stack',
        stackId: cmd.stack.instanceId,
        chips: restoredChips,
        ...(restoredStacks.length
          ? { restoredStacks }
          : {}),
      }
    }

    case 'ungroup_stack': {
      const stack = session.stacks.find(s => s.instanceId === cmd.stackId)
      if (!stack)
        return null
      return {
        type: 'group_into_stack',
        removedChipIds: [
          ...cmd.chips,
          ...(cmd.spawnedChips ?? []),
        ].map(c => c.instanceId),
        stack: JSON.parse(JSON.stringify(stack)) as PlacedStack,
      }
    }

    case 'update_stack_items': {
      const stack = session.stacks.find(s => s.instanceId === cmd.stackId)
      if (!stack)
        return null
      return {
        type: 'update_stack_items',
        stackId: cmd.stackId,
        items: JSON.parse(JSON.stringify(stack.items)) as ChipStackItem[],
        ...(cmd.isFlipped !== undefined
          ? { isFlipped: stack.isFlipped }
          : {}),
        ...(cmd.spawnedChips?.length
          ? {
              removedChipIds: cmd.spawnedChips.map(c => c.instanceId),
            }
          : {}),
        ...(cmd.spawnedStacks?.length
          ? {
              removedStackIds: cmd.spawnedStacks.map(s => s.instanceId),
            }
          : {}),
        ...(cmd.spawnedHandItems?.length
          ? {
              removedHandItemIds: cmd.spawnedHandItems.map(entry => entry.item.id),
            }
          : {}),
      }
    }

    case 'add_frame': {
      return { type: 'remove_frame', instanceId: cmd.frame.instanceId }
    }

    case 'update_frame': {
      const frame = session.frames.find(item => item.instanceId === cmd.id)
      if (!frame)
        return null
      const keys = Object.keys(cmd.patch) as Array<keyof typeof cmd.patch>
      const previous: Record<string, unknown> = {}
      for (const key of keys)
        previous[key] = JSON.parse(JSON.stringify((frame as unknown as Record<string, unknown>)[key]))
      return { type: 'update_frame', id: cmd.id, patch: previous as typeof cmd.patch }
    }

    case 'remove_frame': {
      const frame = session.frames.find(item => item.instanceId === cmd.instanceId)
      return frame
        ? {
            type: 'add_frame',
            frame: JSON.parse(JSON.stringify(frame)) as TabletopFrame,
          }
        : null
    }

    case 'remove_entities': {
      const ids = new Set(cmd.ids)
      const chips = session.chips
        .filter(item => ids.has(item.instanceId))
        .map(item => JSON.parse(JSON.stringify(item)) as PlacedChip)
      const stacks = session.stacks
        .filter(item => ids.has(item.instanceId))
        .map(item => JSON.parse(JSON.stringify(item)) as PlacedStack)
      const fields = session.fields
        .filter(item => ids.has(item.instanceId))
        .map(item => JSON.parse(JSON.stringify(item)) as PlacedField)
      const frames = session.frames
        .filter(item => ids.has(item.instanceId))
        .map(item => JSON.parse(JSON.stringify(item)) as TabletopFrame)
      if (chips.length === 0 && stacks.length === 0 && fields.length === 0 && frames.length === 0)
        return null
      const removedChipIds = new Set(chips.map(item => item.instanceId))
      const battle = session.battle
        && session.battle.combatantChipIds.some(id => removedChipIds.has(id))
        ? JSON.parse(JSON.stringify(session.battle)) as TabletopBattle
        : undefined
      return {
        type: 'restore_entities',
        chips,
        stacks,
        fields,
        frames,
        ...(battle
          ? { battle }
          : {}),
      }
    }

    case 'restore_entities': {
      const ids = [
        ...(cmd.chips ?? []).map(item => item.instanceId),
        ...(cmd.stacks ?? []).map(item => item.instanceId),
        ...(cmd.fields ?? []).map(item => item.instanceId),
        ...(cmd.frames ?? []).map(item => item.instanceId),
      ]
      return ids.length > 0
        ? { type: 'remove_entities', ids }
        : null
    }

    case 'set_dungeon': {
      const previous = (session.dungeons ?? []).find(item => item.id === cmd.dungeon.id)
      return previous
        ? {
            type: 'set_dungeon',
            dungeon: JSON.parse(JSON.stringify(previous)) as TabletopDungeon,
          }
        : { type: 'remove_dungeon', id: cmd.dungeon.id }
    }

    case 'remove_dungeon': {
      const previous = (session.dungeons ?? []).find(item => item.id === cmd.id)
      return previous
        ? {
            type: 'set_dungeon',
            dungeon: JSON.parse(JSON.stringify(previous)) as TabletopDungeon,
          }
        : null
    }

    case 'merge_into_stack': {
      const target = session.stacks.find(s => s.instanceId === cmd.targetStackId)
      if (!target)
        return null
      // Сохраняем исходный состав целевой стопки и все поглощенные карты/стопки
      const restoredChips = session.chips
        .filter(c => cmd.removedChipIds.includes(c.instanceId))
        .map(c => JSON.parse(JSON.stringify(c)) as PlacedChip)
      const restoredStacks = session.stacks
        .filter(s => cmd.removedStackIds.includes(s.instanceId))
        .map(s => JSON.parse(JSON.stringify(s)) as PlacedStack)

      return {
        type: 'unmerge_from_stack',
        targetStackId: cmd.targetStackId,
        previousItems: JSON.parse(JSON.stringify(target.items)) as ChipStackItem[],
        restoredChips,
        restoredStacks,
      }
    }

    default:
      return null
  }
}

/**
 * Применяет команду к состоянию стола (используется и для локальных действий, и для входящих пакетов)
 */
export function applyCommandToSession(
  session: TabletopSession,
  cmd: TabletopCommand,
  options?: ApplyCommandOptions,
): void {
  switch (cmd.type) {
    case 'move_entities': {
      for (const u of cmd.updates) {
        if (u.kind === 'chip') {
          const c = session.chips.find(item => item.instanceId === u.id)
          if (c) {
            c.worldPos.x = u.x
            c.worldPos.y = u.y
            if (u.zIndex !== undefined)
              c.zIndex = u.zIndex
            if (u.rotation !== undefined)
              c.rotation = snapRotationDeg(u.rotation)
          }
        }
        else if (u.kind === 'field') {
          const f = session.fields.find(item => item.instanceId === u.id)
          if (f) {
            f.worldPos.x = u.x
            f.worldPos.y = u.y
            if (u.zIndex !== undefined)
              f.zIndex = u.zIndex
            if (u.rotation !== undefined)
              f.rotation = snapRotationDeg(u.rotation)
          }
        }
        else if (u.kind === 'frame') {
          const f = session.frames.find(item => item.instanceId === u.id)
          if (f) {
            f.worldPos.x = u.x
            f.worldPos.y = u.y
            if (u.zIndex !== undefined)
              f.zIndex = u.zIndex
            if (u.rotation !== undefined)
              f.rotation = snapRotationDeg(u.rotation)
          }
        }
        else if (u.kind === 'stack') {
          const s = session.stacks.find(item => item.instanceId === u.id)
          if (s) {
            s.worldPos.x = u.x
            s.worldPos.y = u.y
            if (u.zIndex !== undefined)
              s.zIndex = u.zIndex
            if (u.rotation !== undefined)
              s.rotation = snapRotationDeg(u.rotation)
          }
        }
        else if (u.kind === 'player') {
          const s = session.playerSlots.find(item => item.slotId === u.id)
          if (s) {
            s.worldPos = { x: u.x, y: u.y }
            if (u.rotation !== undefined)
              s.rotation = snapRotationDeg(u.rotation)
          }
        }
      }
      break
    }

    case 'rotate_entities': {
      for (const u of cmd.updates) {
        if (u.kind === 'chip') {
          const c = session.chips.find(item => item.instanceId === u.id)
          if (c)
            c.rotation = snapRotationDeg(u.rotation)
        }
        else if (u.kind === 'field') {
          const f = session.fields.find(item => item.instanceId === u.id)
          if (f)
            f.rotation = snapRotationDeg(u.rotation)
        }
        else if (u.kind === 'frame') {
          const f = session.frames.find(item => item.instanceId === u.id)
          if (f)
            f.rotation = snapRotationDeg(u.rotation)
        }
        else if (u.kind === 'stack') {
          const s = session.stacks.find(item => item.instanceId === u.id)
          if (s)
            s.rotation = snapRotationDeg(u.rotation)
        }
        else if (u.kind === 'player') {
          const s = session.playerSlots.find(item => item.slotId === u.id)
          if (s)
            s.rotation = snapRotationDeg(u.rotation)
        }
      }
      break
    }

    case 'flip_chips': {
      for (const u of cmd.updates) {
        const c = session.chips.find(item => item.instanceId === u.id)
        if (c && c.flippable)
          c.isFlipped = u.isFlipped
      }
      break
    }

    case 'update_chip': {
      const c = session.chips.find(item => item.instanceId === cmd.id)
      if (c)
        Object.assign(c, cmd.patch)
      break
    }

    case 'update_field': {
      const f = session.fields.find(item => item.instanceId === cmd.id)
      if (f)
        Object.assign(f, cmd.patch)
      break
    }

    case 'spawn_pack_entities': {
      if (cmd.worldSize) {
        session.worldSize.x = Math.max(session.worldSize.x, cmd.worldSize.x)
        session.worldSize.y = Math.max(session.worldSize.y, cmd.worldSize.y)
      }

      for (const team of cmd.teams) {
        if (!session.teams.some(t => t.id === team.id)) {
          session.teams.push(team)
        }
      }
      session.fields.push(...cmd.fields)
      session.chips.push(...cmd.chips)
      if (cmd.stacks)
        session.stacks.push(...cmd.stacks)
      if (cmd.spawnedPack)
        session.spawnedPacks.push(cmd.spawnedPack)
      if (cmd.dicePresets)
        session.dicePresets.push(...cmd.dicePresets)
      break
    }

    case 'remove_pack_instance': {
      session.fields = session.fields.filter(f => f.packInstanceId !== cmd.packInstanceId)
      session.chips = session.chips.filter(c => c.packInstanceId !== cmd.packInstanceId)
      const remainingStacks: PlacedStack[] = []
      for (const stack of session.stacks) {
        const keptItems = stack.items.filter(item => (item.packInstanceId ?? stack.packInstanceId) !== cmd.packInstanceId)
        if (keptItems.length === 0)
          continue
        if (keptItems.length === stack.items.length) {
          remainingStacks.push(stack)
          continue
        }
        const nextStack: PlacedStack = { ...stack, items: keptItems }
        if (nextStack.packInstanceId === cmd.packInstanceId) {
          const firstPack = keptItems[0]?.packInstanceId ?? ''
          nextStack.packInstanceId = firstPack && keptItems.every(item => item.packInstanceId === firstPack)
            ? firstPack
            : ''
        }
        remainingStacks.push(nextStack)
      }
      session.stacks = remainingStacks
      session.spawnedPacks = session.spawnedPacks.filter(pack => pack.instanceId !== cmd.packInstanceId)
      for (const handId of Object.keys(session.hands)) {
        session.hands[handId] = (session.hands[handId] ?? []).filter(
          h => h.packInstanceId !== cmd.packInstanceId,
        )
      }
      break
    }
    case 'remove_field': {
      session.fields = session.fields.filter(f => f.instanceId !== cmd.instanceId)
      break
    }
    case 'add_frame': {
      if (!session.frames.some(frame => frame.instanceId === cmd.frame.instanceId))
        session.frames.push(JSON.parse(JSON.stringify(cmd.frame)) as TabletopFrame)
      break
    }
    case 'update_frame': {
      const frame = session.frames.find(item => item.instanceId === cmd.id)
      if (frame)
        Object.assign(frame, cmd.patch)
      break
    }
    case 'remove_frame': {
      session.frames = session.frames.filter(frame => frame.instanceId !== cmd.instanceId)
      break
    }
    case 'remove_entities': {
      const ids = new Set(cmd.ids)
      session.chips = session.chips.filter(item => !ids.has(item.instanceId))
      session.stacks = session.stacks.filter(item => !ids.has(item.instanceId))
      session.fields = session.fields.filter(item => !ids.has(item.instanceId))
      session.frames = session.frames.filter(item => !ids.has(item.instanceId))
      if (session.battle && session.battle.combatantChipIds.some(id => ids.has(id))) {
        session.battle = setBattleCombatants(
          session.battle,
          session.battle.combatantChipIds.filter(id => !ids.has(id)),
        )
      }
      break
    }
    case 'restore_entities': {
      for (const chip of cmd.chips ?? []) {
        if (!session.chips.some(item => item.instanceId === chip.instanceId))
          session.chips.push(JSON.parse(JSON.stringify(chip)) as PlacedChip)
      }
      for (const stack of cmd.stacks ?? []) {
        if (!session.stacks.some(item => item.instanceId === stack.instanceId))
          session.stacks.push(JSON.parse(JSON.stringify(stack)) as PlacedStack)
      }
      for (const field of cmd.fields ?? []) {
        if (!session.fields.some(item => item.instanceId === field.instanceId))
          session.fields.push(JSON.parse(JSON.stringify(field)) as PlacedField)
      }
      for (const frame of cmd.frames ?? []) {
        if (!session.frames.some(item => item.instanceId === frame.instanceId))
          session.frames.push(JSON.parse(JSON.stringify(frame)) as TabletopFrame)
      }
      if (cmd.battle !== undefined) {
        session.battle = cmd.battle
          ? JSON.parse(JSON.stringify(cmd.battle)) as TabletopBattle
          : null
      }
      break
    }
    case 'set_dungeon': {
      if (!Array.isArray(session.dungeons))
        session.dungeons = []
      const next = JSON.parse(JSON.stringify(cmd.dungeon)) as TabletopDungeon
      const index = session.dungeons.findIndex(item => item.id === next.id)
      if (index >= 0)
        session.dungeons[index] = next
      else
        session.dungeons.push(next)
      break
    }
    case 'remove_dungeon': {
      if (Array.isArray(session.dungeons))
        session.dungeons = session.dungeons.filter(item => item.id !== cmd.id)
      break
    }
    case 'take_to_hand': {
      const showHand = !options?.omitOtherHands || options.localSlotId === cmd.slotId
      const hand = showHand
        ? (session.hands[cmd.slotId] ?? (session.hands[cmd.slotId] = []))
        : null
      const remaining: PlacedChip[] = []
      const handItemIdByChip = new Map(cmd.chipIds.map((chipId, index) => [chipId, cmd.handItemIds?.[index]]))
      for (const c of session.chips) {
        if (cmd.chipIds.includes(c.instanceId) && c.canTakeToHand) {
          if (hand) {
            hand.push({
              id: handItemIdByChip.get(c.instanceId) ?? crypto.randomUUID(),
              packInstanceId: c.packInstanceId,
              name: c.name,
              entityType: c.entityType ?? 'chip',
              kind: c.kind,
              config: c.config,
              backConfig: c.backConfig,
              flippable: c.flippable,
              canTakeToHand: c.canTakeToHand,
              recommendedHandSize: c.recommendedHandSize,
              isFlipped: cmd.isFlipped === true && c.flippable,
              gmOnly: c.gmOnly,
              teamId: c.teamId,
              label: c.label,
              ...pickHeroChipFields(c),
            })
          }
        }
        else {
          remaining.push(c)
        }
      }
      session.chips = remaining
      break
    }

    case 'play_from_hand': {
      const hand = session.hands[cmd.slotId]
      if (options?.omitOtherHands && options.localSlotId !== cmd.slotId) {
        session.chips.push(cmd.chip)
        break
      }
      if (hand && cmd.itemIndex >= 0 && cmd.itemIndex < hand.length) {
        hand.splice(cmd.itemIndex, 1)
        session.chips.push(cmd.chip)
      }
      break
    }

    case 'return_taken_items': {
      const hand = session.hands[cmd.slotId] ?? []
      const remove = new Set(cmd.handItemIds)
      session.hands[cmd.slotId] = hand.filter(item => !remove.has(item.id))
      session.chips.push(...cmd.chips)
      break
    }

    case 'flip_hand_item': {
      const hand = session.hands[cmd.slotId]
      const target = hand?.find(entry => entry.id === cmd.itemId)
      if (target && target.flippable)
        target.isFlipped = !target.isFlipped
      break
    }

    case 'steal_from_hand': {
      const source = session.hands[cmd.fromSlotId]
      const index = source?.findIndex(item => item.id === cmd.item.id) ?? -1
      const isRecipient = !options?.omitOtherHands || options.localSlotId === cmd.toSlotId
      if (index >= 0) {
        const [item] = source!.splice(index, 1)
        if (isRecipient)
          (session.hands[cmd.toSlotId] ?? (session.hands[cmd.toSlotId] = [])).push(item!)
      }
      else if (isRecipient) {
        // У клиента-вора нет чужой руки: берём переданную хостом карту.
        (session.hands[cmd.toSlotId] ?? (session.hands[cmd.toSlotId] = [])).push(JSON.parse(JSON.stringify(cmd.item)))
      }
      break
    }

    case 'group_into_stack': {
      session.chips = session.chips.filter(c => !cmd.removedChipIds.includes(c.instanceId))
      if (cmd.removedStackIds?.length) {
        session.stacks = session.stacks.filter(s => !cmd.removedStackIds!.includes(s.instanceId))
      }
      session.stacks.push(cmd.stack)
      break
    }

    case 'ungroup_stack': {
      session.stacks = session.stacks.filter(s => s.instanceId !== cmd.stackId)
      session.chips.push(...cmd.chips, ...(cmd.spawnedChips ?? []))
      if (cmd.restoredStacks?.length)
        session.stacks.push(...cmd.restoredStacks)
      break
    }

    case 'update_stack_items': {
      if (cmd.removedChipIds?.length) {
        const remove = new Set(cmd.removedChipIds)
        session.chips = session.chips.filter(chip => !remove.has(chip.instanceId))
      }
      if (cmd.removedStackIds?.length) {
        const remove = new Set(cmd.removedStackIds)
        session.stacks = session.stacks.filter(stack => !remove.has(stack.instanceId))
      }
      if (cmd.removedHandItemIds?.length) {
        const remove = new Set(cmd.removedHandItemIds)
        for (const hand of Object.values(session.hands))
          hand.splice(0, hand.length, ...hand.filter(item => !remove.has(item.id)))
      }
      const s = session.stacks.find(item => item.instanceId === cmd.stackId)
      if (s) {
        s.items = cmd.items
        if (cmd.isFlipped !== undefined)
          s.isFlipped = cmd.isFlipped
        if (s.items.length === 0) {
          session.stacks = session.stacks.filter(item => item.instanceId !== cmd.stackId)
        }
      }
      if (cmd.spawnedChips?.length)
        session.chips.push(...cmd.spawnedChips)
      if (cmd.spawnedStacks?.length)
        session.stacks.push(...cmd.spawnedStacks)
      if (cmd.spawnedHandItems?.length) {
        for (const entry of cmd.spawnedHandItems) {
          const showHand = !options?.omitOtherHands || options.localSlotId === entry.slotId
          if (showHand)
            (session.hands[entry.slotId] ?? (session.hands[entry.slotId] = [])).push(entry.item)
        }
      }
      break
    }

    case 'assign_slot': {
      const slot = session.playerSlots.find(item => item.slotId === cmd.slotId)
      if (!slot)
        break
      if (cmd.peerId) {
        for (const other of session.playerSlots) {
          if (other.slotId !== slot.slotId && other.peerId === cmd.peerId) {
            other.peerId = null
            other.nickname = ''
            other.avatarId = ''
          }
        }
      }
      slot.peerId = cmd.peerId
      slot.nickname = cmd.peerId ? cmd.nickname : ''
      slot.avatarId = cmd.peerId
        ? (cmd.avatarId ?? slot.avatarId ?? 'dog')
        : ''
      break
    }

    case 'set_slot_team': {
      const slot = session.playerSlots.find(item => item.slotId === cmd.slotId)
      if (!slot)
        break
      slot.teamId = cmd.teamId && session.teams.some(team => team.id === cmd.teamId)
        ? cmd.teamId
        : null
      break
    }

    case 'set_dice_presets': {
      session.dicePresets = cmd.presets
      break
    }

    case 'dice_roll': {
      session.diceHistory.unshift(cmd.record)
      if (session.diceHistory.length > 50)
        session.diceHistory.length = 50
      break
    }

    case 'update_environment': {
      const { grid, staging, ...rest } = cmd.patch
      Object.assign(session, rest)
      if (grid)
        Object.assign(session.grid, grid)
      if (staging) {
        session.staging = {
          ...(session.staging ?? {
            enabled: false,
            axis: 'x',
            cells: 4,
            borderWidth: 2,
            borderOpacity: 20,
            borderColor: '#d7a84a',
            boxColor: '#3b4652',
            label: 'Зона мастера',
          }),
          ...staging,
        }
      }
      session.lighting = normalizeLightingConfig(session.lighting, session.worldSize)
      normalizePlayerTokenLayout(session)
      break
    }

    case 'draw_stroke': {
      session.drawing.operations.push(cmd.stroke)
      if (cmd.stroke.authorPeerId)
        session.drawing.redoStacks[cmd.stroke.authorPeerId] = []
      break
    }

    case 'move_drawing_selection': {
      session.drawing.operations.push(cmd.operation)
      if (cmd.operation.authorPeerId)
        session.drawing.redoStacks[cmd.operation.authorPeerId] = []
      break
    }

    case 'fill_drawing': {
      session.drawing.operations.push(cmd.operation)
      if (cmd.operation.authorPeerId)
        session.drawing.redoStacks[cmd.operation.authorPeerId] = []
      break
    }

    case 'undo_drawing_operation': {
      const operation = session.drawing.operations.find(item => item.id === cmd.operationId)
      if (operation) {
        operation.undone = true
        if (operation.authorPeerId) {
          const stack = session.drawing.redoStacks[operation.authorPeerId] ?? []
          if (stack[stack.length - 1] !== operation.id)
            stack.push(operation.id)
          session.drawing.redoStacks[operation.authorPeerId] = stack
        }
      }
      break
    }

    case 'redo_drawing_operation': {
      const operation = session.drawing.operations.find(item => item.id === cmd.operationId)
      if (operation) {
        const stack = operation.authorPeerId
          ? session.drawing.redoStacks[operation.authorPeerId]
          : undefined
        if (stack?.[stack.length - 1] === operation.id)
          stack.pop()
        operation.undone = false
      }
      break
    }

    case 'add_drawing_layer': {
      const afterIndex = cmd.afterId
        ? session.drawing.layers.findIndex(layer => layer.id === cmd.afterId)
        : -1
      if (afterIndex >= 0)
        session.drawing.layers.splice(afterIndex + 1, 0, cmd.layer)
      else
        session.drawing.layers.push(cmd.layer)
      break
    }

    case 'update_drawing_layer': {
      const layer = session.drawing.layers.find(item => item.id === cmd.id)
      if (layer)
        Object.assign(layer, cmd.patch)
      break
    }

    case 'move_drawing_layer': {
      const index = session.drawing.layers.findIndex(layer => layer.id === cmd.id)
      const target = index + (cmd.direction === 'up'
        ? 1
        : -1)
      if (index >= 0 && target >= 0 && target < session.drawing.layers.length) {
        const [layer] = session.drawing.layers.splice(index, 1)
        if (layer)
          session.drawing.layers.splice(target, 0, layer)
      }
      break
    }

    case 'remove_drawing_layer': {
      const removedIds = new Set(
        session.drawing.operations
          .filter(operation => getOperationLayerId(operation) === cmd.id)
          .map(operation => operation.id),
      )
      session.drawing.operations = session.drawing.operations
        .filter(operation => getOperationLayerId(operation) !== cmd.id)
      for (const [peerId, stack] of Object.entries(session.drawing.redoStacks))
        session.drawing.redoStacks[peerId] = stack.filter(id => !removedIds.has(id))
      session.drawing.layers = session.drawing.layers.filter(layer => layer.id !== cmd.id)
      break
    }

    case 'update_drawing_max_layers': {
      session.drawing.maxLayers = cmd.maxLayers
      break
    }

    case 'merge_into_stack': {
      session.chips = session.chips.filter(c => !cmd.removedChipIds.includes(c.instanceId))
      session.stacks = session.stacks.filter(s => !cmd.removedStackIds.includes(s.instanceId))
      const target = session.stacks.find(s => s.instanceId === cmd.targetStackId)
      if (target) {
        target.items = cmd.newItems
      }
      break
    }
    case 'unmerge_from_stack': {
      const target = session.stacks.find(s => s.instanceId === cmd.targetStackId)
      if (target) {
        target.items = cmd.previousItems
      }
      session.chips.push(...cmd.restoredChips)
      session.stacks.push(...cmd.restoredStacks)
      break
    }
    case 'battle_start': {
      if (!session.battle) {
        const heroIds = session.chips
          .filter(chip => chip.isHeroChip === true)
          .sort((a, b) => a.zIndex - b.zIndex)
          .map(chip => chip.instanceId)
        session.battle = createBattle(heroIds, cmd.roundSeconds)
      }
      break
    }
    case 'battle_end': {
      session.battle = null
      break
    }
    case 'battle_next_turn': {
      if (session.battle)
        session.battle = advanceBattleTurn(session.battle)
      break
    }
    case 'battle_set_combatants': {
      if (session.battle)
        session.battle = setBattleCombatants(session.battle, cmd.chipIds)
      break
    }
    case 'battle_set_round_seconds': {
      if (session.battle) {
        session.battle = {
          ...session.battle,
          roundSeconds: cmd.roundSeconds,
        }
      }
      break
    }
    case 'chip_kit_create': {
      const kit = createChipKitFromSession(session, cmd.id, cmd.name, cmd.chipIds)
      if (kit) {
        session.chipKits = [
          ...(session.chipKits ?? []),
          kit,
        ].slice(-CHIP_KIT_MAX_COUNT)
      }
      break
    }
    case 'chip_kit_delete': {
      session.chipKits = (session.chipKits ?? []).filter(kit => kit.id !== cmd.id)
      break
    }
    case 'chip_kit_spawn': {
      const existingIds = new Set(session.chips.map(chip => chip.instanceId))
      const newChips = cmd.chips.filter(chip => !existingIds.has(chip.instanceId))
      if (newChips.length > 0)
        session.chips.push(...newChips)
      break
    }
    case 'update_hero_chip': {
      const chip = session.chips.find(item => item.instanceId === cmd.id)
      if (chip) {
        Object.assign(chip, cmd.patch)
        if (cmd.patch.heroFamiliarChipIds !== undefined) {
          delete chip.heroFamiliarChipId
          const familiarIds = new Set(cmd.patch.heroFamiliarChipIds)
          for (const other of session.chips) {
            if (other.instanceId === chip.instanceId)
              continue
            if (familiarIds.has(other.instanceId)) {
              if (other.masterId !== chip.instanceId)
                copyHeroStatsToFamiliar(chip, other)
              other.masterId = chip.instanceId
            }
            else if (other.masterId === chip.instanceId) {
              other.masterId = null
            }
          }
        }
      }
      break
    }
    case 'set_hero_chip_player': {
      const chip = session.chips.find(item => item.instanceId === cmd.id)
      if (chip)
        chip.heroPlayerSlotId = cmd.slotId
      break
    }
    case 'ping_spot': {
      const at = cmd.at ?? Date.now()
      session.pings = [
        ...pruneTabletopPings(session.pings, at),
        {
          id: cmd.id,
          x: cmd.x,
          y: cmd.y,
          at,
          peerId: cmd.peerId ?? null,
        },
      ].slice(-TABLETOP_PING_MAX)
      break
    }
    case 'timer_create': {
      const timers = session.timers ?? []
      if (timers.length < TIMER_MAX_COUNT && !timers.some(timer => timer.id === cmd.timer.id)) {
        session.timers = [
          ...timers,
          cloneTabletopTimer(cmd.timer),
        ]
      }
      break
    }
    case 'timer_action': {
      const at = cmd.at ?? Date.now()
      session.timers = (session.timers ?? []).map(timer => timer.id === cmd.id
        ? applyTabletopTimerAction(timer, cmd.action, at)
        : timer)
      break
    }
    case 'timer_delete': {
      session.timers = (session.timers ?? []).filter(timer => timer.id !== cmd.id)
      break
    }
    case 'timer_tick': {
      const next = tickTabletopTimers(session.timers ?? [], cmd.at)
      if (next)
        session.timers = next
      break
    }
  }
}
