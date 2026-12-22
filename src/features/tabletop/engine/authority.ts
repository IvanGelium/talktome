import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type { TabletopSession } from '@/features/tabletop/types/session'
import { canRedoDrawingOperation, canUndoDrawingOperation, DRAWING_BASE_LAYER_ID, DRAWING_MAX_LAYERS_LIMIT, getOperationLayerId, MAX_DRAWING_BRUSH_SIZE, MAX_DRAWING_LASSO_POINTS, MAX_DRAWING_STROKE_POINTS, MIN_DRAWING_BRUSH_SIZE } from '@/features/drawing/model/drawing'
import { canInteractWithChip, isGameMaster } from '@/features/tabletop/engine/sessionActions'
import { BATTLE_MAX_COMBATANTS, BATTLE_MAX_ROUND_SECONDS, BATTLE_MIN_ROUND_SECONDS, canAdvanceBattleTurn } from '@/features/tabletop/model/battle'
import { CHIP_KIT_MAX_CHIPS, CHIP_KIT_MAX_COUNT, CHIP_KIT_NAME_MAX } from '@/features/tabletop/model/chipKits'
import { isFrameSize, isValidFrameSide } from '@/features/tabletop/model/frame'
import { isValidHeroChipPatch } from '@/features/tabletop/model/heroChips'
import { getPlayerSlot, getPlayerSlotById, isPlayerTokenPositionValid } from '@/features/tabletop/model/playerSlots'
import { isValidTabletopTimer, TIMER_MAX_COUNT } from '@/features/tabletop/model/timers'
import { t } from '@/i18n'

function canInteractWithStack(session: TabletopSession, peerId: string, stackId: string): boolean {
  const stack = session.stacks.find(item => item.instanceId === stackId)
  if (!stack)
    return false
  if (stack.locked)
    return isGameMaster(session, peerId)
  if (!canInteractWithChip(session, peerId, stack))
    return false
  if (isGameMaster(session, peerId))
    return true
  return !stack.items.some(item => (item.isHeroChip || item.masterId)
    && !canInteractWithChip(session, peerId, item))
}

export function validateTabletopCommand(
  session: TabletopSession,
  actorPeerId: string,
  cmd: TabletopCommand,
): string | null {
  if (!cmd || typeof cmd !== 'object' || typeof cmd.type !== 'string')
    return t('tabletop.invalid_command')
  if (!session.playerSlots.some(slot => slot.peerId === actorPeerId))
    return t('tabletop.the_player_does_not_occupy_a_seat_at_this_table')

  const isHost = isGameMaster(session, actorPeerId)

  switch (cmd.type) {
    case 'move_entities':
      for (const update of cmd.updates) {
        if (update.kind === 'field') {
          if (!isHost || !session.fields.some(field => field.instanceId === update.id))
            return t('tabletop.only_the_gm_can_move_fields')
        }
        else if (update.kind === 'frame') {
          const frame = session.frames.find(item => item.instanceId === update.id)
          if (!frame || (!isHost && !frame.playersCanControl))
            return t('tabletop.only_the_gm_can_move_frames')
        }
        else if (update.kind === 'chip') {
          const chip = session.chips.find(item => item.instanceId === update.id)
          if (!chip || !canInteractWithChip(session, actorPeerId, chip))
            return t('tabletop.no_access_to_this_chip')
        }
        else if (update.kind === 'player') {
          const slot = session.playerSlots.find(item => item.slotId === update.id)
          if (!slot?.peerId)
            return t('tabletop.player_not_found_at_table')
          if (!isHost && slot.peerId !== actorPeerId)
            return t('tabletop.only_the_player_can_move_their_avatar')
          if (!Number.isFinite(update.x) || !Number.isFinite(update.y)
            || !isPlayerTokenPositionValid(session.worldSize, { x: update.x, y: update.y })) {
            return t('tabletop.player_avatar_must_stay_near_the_table')
          }
        }
        else {
          if (!canInteractWithStack(session, actorPeerId, update.id))
            return t('tabletop.no_access_to_this_stack')
        }
      }
      return null

    case 'rotate_entities':
      for (const update of cmd.updates) {
        if (update.kind === 'field') {
          if (!isHost || !session.fields.some(field => field.instanceId === update.id))
            return t('tabletop.only_the_gm_can_rotate_fields')
        }
        else if (update.kind === 'frame') {
          const frame = session.frames.find(item => item.instanceId === update.id)
          if (!frame || (!isHost && !frame.playersCanControl))
            return t('tabletop.only_the_gm_can_rotate_frames')
        }
        else if (update.kind === 'chip') {
          const chip = session.chips.find(item => item.instanceId === update.id)
          if (!chip || !canInteractWithChip(session, actorPeerId, chip))
            return t('tabletop.no_access_to_this_chip')
        }
        else if (update.kind === 'player') {
          const slot = session.playerSlots.find(item => item.slotId === update.id)
          if (!slot?.peerId)
            return t('tabletop.player_not_found_at_table')
          if (!isHost && slot.peerId !== actorPeerId)
            return t('tabletop.only_the_player_can_move_their_avatar')
          if (!Number.isFinite(update.rotation))
            return t('tabletop.invalid_player_avatar_rotation')
        }
        else if (!canInteractWithStack(session, actorPeerId, update.id)) {
          return t('tabletop.no_access_to_this_stack')
        }
      }
      return null

    case 'flip_chips':
      for (const update of cmd.updates) {
        const chip = session.chips.find(item => item.instanceId === update.id)
        if (!chip || !canInteractWithChip(session, actorPeerId, chip))
          return t('tabletop.no_access_to_this_chip')
      }
      return null

    case 'update_chip': {
      const chip = session.chips.find(item => item.instanceId === cmd.id)
      if (!chip || !canInteractWithChip(session, actorPeerId, chip))
        return t('tabletop.no_access_to_this_chip')
      if (!isHost && ('gmOnly' in cmd.patch || 'teamId' in cmd.patch))
        return t('tabletop.only_the_gm_can_change_the_rights_and_command_of_a_chip')
      if (!isHost && 'config' in cmd.patch
        && JSON.stringify(cmd.patch.config?.light ?? null) !== JSON.stringify(chip.config.light ?? null)) {
        return t('tabletop.this_action_is_available_only_to_the_gm')
      }
      return null
    }

    case 'add_frame': {
      if (!isHost)
        return t('tabletop.only_the_gm_can_create_frames')
      const frame = cmd.frame
      if (!frame || typeof frame !== 'object' || frame.entityType !== 'frame' || typeof frame.instanceId !== 'string' || !frame.instanceId)
        return t('tabletop.invalid_frame')
      if (session.frames.some(item => item.instanceId === frame.instanceId))
        return t('tabletop.a_frame_with_the_same_id_already_exists')
      if (typeof frame.name !== 'string' || !frame.name || frame.name.length > 60)
        return t('tabletop.invalid_frame_name')
      if (!frame.worldPos || !Number.isFinite(frame.worldPos.x) || !Number.isFinite(frame.worldPos.y))
        return t('tabletop.incorrect_frame_position')
      if (!frame.size || !isFrameSize(frame.size))
        return t('tabletop.frame_size_must_be_an_integer_number_of_units')
      if (!Number.isFinite(frame.rotation) || !Number.isFinite(frame.zIndex))
        return t('tabletop.incorrect_frame_rotation')
      if (typeof frame.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(frame.color))
        return t('tabletop.incorrect_frame_color')
      if (!isValidFrameSide(frame.front) || !isValidFrameSide(frame.back))
        return t('tabletop.invalid_frame_content_type')
      if (typeof frame.isFlipped !== 'boolean')
        return t('tabletop.incorrect_frame_change')
      if (typeof frame.playersCanControl !== 'boolean' || typeof frame.playersCanEdit !== 'boolean')
        return t('tabletop.incorrect_frame_change')
      return null
    }

    case 'update_frame': {
      const frame = session.frames.find(item => item.instanceId === cmd.id)
      if (!frame)
        return t('tabletop.frame_not_found')
      const patch = cmd.patch
      if (!isHost) {
        if (patch && typeof patch === 'object'
          && ('playersCanControl' in patch || 'playersCanEdit' in patch)) {
          return t('tabletop.only_the_gm_can_change_the_contents_of_the_frame')
        }
        const keys = patch && typeof patch === 'object'
          ? Object.keys(patch)
          : []
        const onlyFlip = keys.length > 0 && keys.every(key => key === 'isFlipped')
        if (onlyFlip
          ? !frame.playersCanControl
          : !frame.playersCanEdit) {
          return t('tabletop.only_the_gm_can_change_the_contents_of_the_frame')
        }
      }
      if (!patch || typeof patch !== 'object')
        return t('tabletop.incorrect_frame_change')
      if (patch.color !== undefined && (typeof patch.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(patch.color)))
        return t('tabletop.incorrect_frame_color')
      if (patch.size !== undefined && !isFrameSize(patch.size))
        return t('tabletop.frame_size_must_be_an_integer_number_of_units')
      if (patch.front !== undefined && !isValidFrameSide(patch.front))
        return t('tabletop.invalid_frame_content_type')
      if (patch.back !== undefined && !isValidFrameSide(patch.back))
        return t('tabletop.invalid_frame_content_type')
      if (patch.isFlipped !== undefined && typeof patch.isFlipped !== 'boolean')
        return t('tabletop.incorrect_frame_change')
      if (patch.playersCanControl !== undefined && typeof patch.playersCanControl !== 'boolean')
        return t('tabletop.incorrect_frame_change')
      if (patch.playersCanEdit !== undefined && typeof patch.playersCanEdit !== 'boolean')
        return t('tabletop.incorrect_frame_change')
      return null
    }

    case 'remove_frame': {
      if (!isHost)
        return t('tabletop.only_the_gm_can_delete_frames')
      if (!session.frames.some(item => item.instanceId === cmd.instanceId))
        return t('tabletop.frame_not_found')
      return null
    }

    case 'remove_entities': {
      if (!isHost)
        return t('tabletop.only_the_gm_can_delete_entities')
      if (!Array.isArray(cmd.ids) || cmd.ids.length === 0)
        return t('tabletop.invalid_command')
      const knownIds = new Set<string>([
        ...session.chips.map(item => item.instanceId),
        ...session.stacks.map(item => item.instanceId),
        ...session.fields.map(item => item.instanceId),
        ...session.frames.map(item => item.instanceId),
      ])
      if (cmd.ids.some(id => typeof id !== 'string' || !knownIds.has(id)))
        return t('tabletop.entity_not_found')
      return null
    }

    case 'restore_entities': {
      if (!isHost)
        return t('tabletop.only_the_gm_can_delete_entities')
      const hasEntities = (cmd.chips?.length ?? 0) + (cmd.stacks?.length ?? 0)
        + (cmd.fields?.length ?? 0) + (cmd.frames?.length ?? 0) > 0
      if (!hasEntities)
        return t('tabletop.invalid_command')
      return null
    }

    case 'set_dungeon': {
      if (!isHost)
        return t('tabletop.this_action_is_available_only_to_the_gm')
      const dungeon = cmd.dungeon
      if (!dungeon || typeof dungeon !== 'object' || typeof dungeon.id !== 'string' || !dungeon.id
        || !Array.isArray(dungeon.bounds) || dungeon.bounds.length < 3
        || !Array.isArray(dungeon.walls)
        || (dungeon.baseLight !== 0 && dungeon.baseLight !== 1 && dungeon.baseLight !== 2)) {
        return t('tabletop.invalid_command')
      }
      const validPoint = (p: { x: number, y: number } | undefined) => Boolean(p)
        && Number.isFinite(p!.x) && Number.isFinite(p!.y)
        && p!.x >= -0.001 && p!.y >= -0.001
        && p!.x <= session.worldSize.x + 0.001 && p!.y <= session.worldSize.y + 0.001
      if (!dungeon.bounds.every(validPoint))
        return t('tabletop.invalid_command')
      for (const polygon of dungeon.walls) {
        if (!polygon || !Array.isArray(polygon.outer) || !Array.isArray(polygon.holes)
          || !polygon.outer.every(validPoint)) {
          return t('tabletop.invalid_command')
        }
        for (const hole of polygon.holes) {
          if (!Array.isArray(hole) || !hole.every(validPoint))
            return t('tabletop.invalid_command')
        }
      }
      return null
    }

    case 'remove_dungeon': {
      if (!isHost)
        return t('tabletop.this_action_is_available_only_to_the_gm')
      if (!(session.dungeons ?? []).some(item => item.id === cmd.id))
        return t('tabletop.invalid_command')
      return null
    }

    case 'update_field':
    case 'remove_field':
    case 'remove_pack_instance':
    case 'spawn_pack_entities':
    case 'update_environment':
    case 'assign_slot':
    case 'set_slot_team':
      return isHost
        ? null
        : t('tabletop.this_action_is_available_only_to_the_gm')

    case 'ping_spot': {
      if (typeof cmd.id !== 'string' || !cmd.id || cmd.id.length > 100)
        return t('tabletop.invalid_command')
      if (typeof cmd.x !== 'number' || typeof cmd.y !== 'number'
        || !Number.isFinite(cmd.x) || !Number.isFinite(cmd.y)
        || cmd.x < 0 || cmd.y < 0
        || cmd.x > session.worldSize.x || cmd.y > session.worldSize.y) {
        return t('tabletop.invalid_command')
      }
      return null
    }

    case 'update_hero_chip': {
      const chip = session.chips.find(item => item.instanceId === cmd.id)
      if (!chip)
        return t('tabletop.chip_not_found')
      if (!isHost) {
        if (!chip.isHeroChip && !chip.masterId)
          return t('tabletop.this_action_is_available_only_to_the_gm')
        if (!canInteractWithChip(session, actorPeerId, chip))
          return t('tabletop.no_access_to_this_chip')
        if ('isHeroChip' in cmd.patch)
          return t('tabletop.only_the_gm_can_toggle_hero_chip')
      }
      if (!isValidHeroChipPatch(cmd.patch))
        return t('tabletop.invalid_hero_chip_settings')
      return null
    }

    case 'set_hero_chip_player': {
      const chip = session.chips.find(item => item.instanceId === cmd.id)
      if (!chip)
        return t('tabletop.chip_not_found')
      if (!chip.isHeroChip)
        return t('tabletop.not_a_hero_chip')
      if (cmd.slotId !== null && typeof cmd.slotId !== 'string')
        return t('tabletop.invalid_command')
      if (cmd.slotId !== null && !getPlayerSlotById(session, cmd.slotId))
        return t('tabletop.player_not_found_at_table')
      if (!isHost) {
        const ownSlotId = getPlayerSlot(session, actorPeerId)?.slotId
        if (!ownSlotId)
          return t('tabletop.player_not_found_at_table')
        if (cmd.slotId !== null && cmd.slotId !== ownSlotId)
          return t('tabletop.you_can_only_assign_yourself_to_a_hero_chip')
        const ownerSlotId = chip.heroPlayerSlotId ?? null
        if (cmd.slotId !== null && ownerSlotId !== null && ownerSlotId !== ownSlotId)
          return t('tabletop.hero_chip_is_owned_by_another_player')
        if (cmd.slotId === null && ownerSlotId !== ownSlotId)
          return t('tabletop.you_can_only_remove_yourself_from_a_hero_chip')
      }
      return null
    }

    case 'battle_start': {
      if (!isHost)
        return t('tabletop.only_the_gm_can_control_the_battle')
      if (session.battle)
        return t('tabletop.battle_already_running')
      if (cmd.roundSeconds !== undefined
        && (!Number.isFinite(cmd.roundSeconds) || cmd.roundSeconds < BATTLE_MIN_ROUND_SECONDS
          || cmd.roundSeconds > BATTLE_MAX_ROUND_SECONDS || !Number.isInteger(cmd.roundSeconds))) {
        return t('tabletop.invalid_battle_round_seconds')
      }
      return null
    }

    case 'battle_end':
      if (!isHost)
        return t('tabletop.only_the_gm_can_control_the_battle')
      if (!session.battle)
        return t('tabletop.battle_not_running')
      return null

    case 'battle_next_turn': {
      if (!session.battle)
        return t('tabletop.battle_not_running')
      if (!canAdvanceBattleTurn(session, actorPeerId, session.battle))
        return t('tabletop.you_cannot_advance_this_battle_turn')
      return null
    }

    case 'battle_set_combatants': {
      if (!isHost)
        return t('tabletop.only_the_gm_can_control_the_battle')
      if (!session.battle)
        return t('tabletop.battle_not_running')
      if (!Array.isArray(cmd.chipIds) || cmd.chipIds.length > BATTLE_MAX_COMBATANTS
        || new Set(cmd.chipIds).size !== cmd.chipIds.length
        || cmd.chipIds.some(id => typeof id !== 'string' || !session.chips.some(chip => chip.instanceId === id))) {
        return t('tabletop.invalid_battle_combatants')
      }
      return null
    }

    case 'battle_set_round_seconds': {
      if (!isHost)
        return t('tabletop.only_the_gm_can_control_the_battle')
      if (!session.battle)
        return t('tabletop.battle_not_running')
      if (!Number.isFinite(cmd.roundSeconds) || !Number.isInteger(cmd.roundSeconds)
        || cmd.roundSeconds < BATTLE_MIN_ROUND_SECONDS || cmd.roundSeconds > BATTLE_MAX_ROUND_SECONDS) {
        return t('tabletop.invalid_battle_round_seconds')
      }
      return null
    }

    case 'chip_kit_create': {
      if (!isHost)
        return t('tabletop.only_the_gm_can_manage_chip_kits')
      if ((session.chipKits?.length ?? 0) >= CHIP_KIT_MAX_COUNT)
        return t('tabletop.too_many_chip_kits')
      if (typeof cmd.id !== 'string' || !cmd.id || cmd.id.length > 120
        || (session.chipKits ?? []).some(kit => kit.id === cmd.id)) {
        return t('tabletop.invalid_chip_kit')
      }
      if (typeof cmd.name !== 'string' || !cmd.name.trim() || cmd.name.trim().length > CHIP_KIT_NAME_MAX)
        return t('tabletop.invalid_chip_kit_name')
      if (!Array.isArray(cmd.chipIds) || cmd.chipIds.length === 0
        || cmd.chipIds.length > CHIP_KIT_MAX_CHIPS
        || new Set(cmd.chipIds).size !== cmd.chipIds.length
        || cmd.chipIds.some(id => typeof id !== 'string' || !session.chips.some(chip => chip.instanceId === id))) {
        return t('tabletop.invalid_chip_kit_chips')
      }
      return null
    }

    case 'chip_kit_delete': {
      if (!isHost)
        return t('tabletop.only_the_gm_can_manage_chip_kits')
      if (!(session.chipKits ?? []).some(kit => kit.id === cmd.id))
        return t('tabletop.chip_kit_not_found')
      return null
    }

    case 'chip_kit_spawn': {
      if (!isHost)
        return t('tabletop.only_the_gm_can_manage_chip_kits')
      const kit = (session.chipKits ?? []).find(item => item.id === cmd.kitId)
      if (!kit)
        return t('tabletop.chip_kit_not_found')
      if (!Array.isArray(cmd.chips) || cmd.chips.length === 0 || cmd.chips.length > CHIP_KIT_MAX_CHIPS)
        return t('tabletop.invalid_chip_kit')
      const ids = new Set(session.chips.map(chip => chip.instanceId))
      for (const chip of cmd.chips) {
        if (!chip || typeof chip.instanceId !== 'string' || !chip.instanceId || ids.has(chip.instanceId))
          return t('tabletop.invalid_chip_kit')
        if (!chip.worldPos || !Number.isFinite(chip.worldPos.x) || !Number.isFinite(chip.worldPos.y))
          return t('tabletop.invalid_chip_kit')
        ids.add(chip.instanceId)
      }
      return null
    }

    case 'timer_create': {
      if ((session.timers?.length ?? 0) >= TIMER_MAX_COUNT)
        return t('tabletop.too_many_timers')
      if (!isValidTabletopTimer(cmd.timer))
        return t('tabletop.invalid_timer')
      if (session.timers?.some(timer => timer.id === cmd.timer.id))
        return t('tabletop.timer_already_exists')
      return null
    }

    case 'timer_action': {
      const timer = session.timers?.find(item => item.id === cmd.id)
      if (!timer)
        return t('tabletop.timer_not_found')
      if (cmd.action === 'flip' && timer.kind !== 'flip')
        return t('tabletop.invalid_timer_action')
      if (cmd.action === 'switch' && timer.kind !== 'chess')
        return t('tabletop.invalid_timer_action')
      if (cmd.action !== 'toggle' && cmd.action !== 'reset' && cmd.action !== 'flip' && cmd.action !== 'switch')
        return t('tabletop.invalid_timer_action')
      return null
    }

    case 'timer_delete':
      return null

    case 'timer_tick':
      if (!isHost)
        return t('tabletop.this_action_is_available_only_to_the_gm')
      if (typeof cmd.at !== 'number' || !Number.isFinite(cmd.at))
        return t('tabletop.invalid_command')
      return null

    case 'flip_hand_item': {
      const slot = getPlayerSlot(session, actorPeerId)
      if (!slot || slot.slotId !== cmd.slotId)
        return t('tabletop.you_can_only_change_your_own_hand')
      if (!session.hands[cmd.slotId]?.some(item => item.id === cmd.itemId))
        return t('tabletop.there_is_no_such_card_in_hand')
      return null
    }

    case 'steal_from_hand': {
      const slot = getPlayerSlot(session, actorPeerId)
      if (cmd.restore === true) {
        if (!slot || slot.slotId !== cmd.fromSlotId)
          return t('tabletop.you_can_only_change_your_own_hand')
        if (!session.hands[cmd.fromSlotId]?.some(item => item.id === cmd.item.id))
          return t('tabletop.there_is_no_such_card_in_hand')
        const toSlot = getPlayerSlotById(session, cmd.toSlotId)
        if (!toSlot?.peerId)
          return t('tabletop.player_not_found_at_table')
        return null
      }
      if (!slot || slot.slotId !== cmd.toSlotId)
        return t('tabletop.you_can_only_change_your_own_hand')
      if (cmd.fromSlotId === cmd.toSlotId)
        return t('tabletop.you_can_t_peek_at_yourself')
      const fromSlot = getPlayerSlotById(session, cmd.fromSlotId)
      if (!fromSlot?.peerId)
        return t('tabletop.player_not_found_at_table')
      if (!session.hands[cmd.fromSlotId]?.some(item => item.id === cmd.item.id))
        return t('tabletop.there_is_no_such_card_in_hand')
      return null
    }

    case 'return_taken_items': {
      const slot = getPlayerSlot(session, actorPeerId)
      if (!slot || slot.slotId !== cmd.slotId)
        return t('tabletop.you_can_only_change_your_own_hand')
      if (cmd.handItemIds.some(id => !session.hands[cmd.slotId]?.some(item => item.id === id)))
        return t('tabletop.there_is_no_such_card_in_hand')
      return null
    }

    case 'take_to_hand': {
      const slot = getPlayerSlot(session, actorPeerId)
      if (!slot || slot.slotId !== cmd.slotId)
        return t('tabletop.you_can_only_take_chips_into_your_hand')
      for (const chipId of cmd.chipIds) {
        const chip = session.chips.find(item => item.instanceId === chipId)
        if (!chip || !chip.canTakeToHand || !canInteractWithChip(session, actorPeerId, chip))
          return t('tabletop.this_chip_cannot_be_taken_into_hand')
      }
      return null
    }

    case 'play_from_hand': {
      const slot = getPlayerSlot(session, actorPeerId)
      if (!slot || slot.slotId !== cmd.slotId)
        return t('tabletop.you_can_only_play_from_your_own_hand')
      if (!session.hands[cmd.slotId]?.[cmd.itemIndex])
        return t('tabletop.there_is_no_such_card_in_hand')
      return null
    }

    case 'group_into_stack':
      for (const chipId of cmd.removedChipIds) {
        const chip = session.chips.find(item => item.instanceId === chipId)
        if (!chip || !canInteractWithChip(session, actorPeerId, chip))
          return t('tabletop.no_access_to_merging_chips')
      }
      if (cmd.removedStackIds?.some(id => !canInteractWithStack(session, actorPeerId, id)))
        return t('tabletop.no_access_to_merged_stacks')
      return null

    case 'ungroup_stack':
      return canInteractWithStack(session, actorPeerId, cmd.stackId)
        ? null
        : t('tabletop.no_access_to_this_stack')

    case 'update_stack_items': {
      if (!canInteractWithStack(session, actorPeerId, cmd.stackId))
        return t('tabletop.no_access_to_this_stack')
      for (const id of cmd.removedChipIds ?? []) {
        const chip = session.chips.find(item => item.instanceId === id)
        if (!chip || !canInteractWithChip(session, actorPeerId, chip))
          return t('tabletop.no_access_to_transferable_chips')
      }
      for (const id of cmd.removedStackIds ?? []) {
        if (!canInteractWithStack(session, actorPeerId, id))
          return t('tabletop.no_access_to_portable_stacks')
      }
      const actorSlot = getPlayerSlot(session, actorPeerId)
      for (const entry of cmd.spawnedHandItems ?? []) {
        if (!actorSlot || actorSlot.slotId !== entry.slotId)
          return t('tabletop.you_can_only_change_your_own_hand')
      }
      for (const id of cmd.removedHandItemIds ?? []) {
        if (!actorSlot || !session.hands[actorSlot.slotId]?.some(item => item.id === id))
          return t('tabletop.there_is_no_such_card_in_hand')
      }
      return null
    }

    case 'merge_into_stack':
    case 'unmerge_from_stack':
      if (!canInteractWithStack(session, actorPeerId, cmd.targetStackId))
        return t('tabletop.no_access_to_this_stack')
      if (cmd.type === 'merge_into_stack') {
        for (const chipId of cmd.removedChipIds) {
          const chip = session.chips.find(item => item.instanceId === chipId)
          if (!chip || !canInteractWithChip(session, actorPeerId, chip))
            return t('tabletop.no_access_to_transferable_chips')
        }
        if (cmd.removedStackIds.some(id => !canInteractWithStack(session, actorPeerId, id)))
          return t('tabletop.no_access_to_portable_stacks')
      }
      return null

    case 'draw_stroke': {
      const stroke = cmd.stroke
      if (!stroke || typeof stroke !== 'object' || typeof stroke.id !== 'string' || !stroke.id)
        return t('tabletop.incorrect_stroke')
      if (!session.drawing.layers.some(layer => layer.id === getOperationLayerId(stroke)))
        return t('tabletop.stroke_layer_not_found')
      if (stroke.authorPeerId && stroke.authorPeerId !== actorPeerId)
        return t('tabletop.you_cannot_assign_a_stroke_to_another_player')
      if (stroke.undone)
        return t('tabletop.you_cannot_add_a_stroke_that_has_already_been_undone')
      if (stroke.tool !== 'pencil' && stroke.tool !== 'eraser' && stroke.tool !== 'smudge')
        return t('tabletop.unknown_brush')
      if (stroke.brush !== undefined) {
        const brush = stroke.brush
        if (!brush || typeof brush !== 'object' || typeof brush.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(brush.color))
          return t('tabletop.incorrect_brush_color')
        if (!Number.isFinite(brush.size) || brush.size < MIN_DRAWING_BRUSH_SIZE || brush.size > MAX_DRAWING_BRUSH_SIZE)
          return t('tabletop.incorrect_brush_size')
        if (!Number.isFinite(brush.hardness) || brush.hardness < 0 || brush.hardness > 1)
          return t('tabletop.incorrect_brush_hardness')
        if (!Number.isFinite(brush.opacity) || brush.opacity < 0 || brush.opacity > 1)
          return t('tabletop.incorrect_brush_transparency')
        if (brush.stabilization !== undefined
          && (!Number.isFinite(brush.stabilization) || brush.stabilization < 0 || brush.stabilization > 1)) {
          return t('tabletop.incorrect_hand_stabilization')
        }
        if (brush.pressure !== undefined
          && (!Number.isFinite(brush.pressure) || brush.pressure < 0 || brush.pressure > 1)) {
          return t('tabletop.incorrect_brush_pressure')
        }
      }
      if (stroke.clip !== undefined) {
        if (!Array.isArray(stroke.clip) || stroke.clip.length < 3 || stroke.clip.length > MAX_DRAWING_LASSO_POINTS)
          return t('tabletop.invalid_drawing_area')
        for (const point of stroke.clip) {
          if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)
            || point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) {
            return t('tabletop.invalid_drawing_area_point')
          }
        }
      }
      if (!Number.isInteger(stroke.seed) || stroke.seed < 0 || stroke.seed > 0xFFFFFFFF)
        return t('tabletop.invalid_stroke_seed')
      if (!Array.isArray(stroke.points) || stroke.points.length === 0)
        return t('tabletop.there_are_no_dots_in_the_stroke')
      if (stroke.points.length > MAX_DRAWING_STROKE_POINTS)
        return t('tabletop.stroke_too_long')
      if (session.drawing.operations.some(item => item.id === stroke.id))
        return t('tabletop.a_stroke_with_the_same_id_already_exists')
      for (const point of stroke.points) {
        if (
          !point
          || !Number.isFinite(point.x)
          || !Number.isFinite(point.y)
          || !Number.isFinite(point.p)
          || !Number.isFinite(point.dt)
          || point.x < 0 || point.x > 1
          || point.y < 0 || point.y > 1
          || point.p < 0 || point.p > 1
          || point.dt < 0 || point.dt > 10
        ) {
          return t('tabletop.incorrect_stroke_point')
        }
      }
      return null
    }

    case 'move_drawing_selection': {
      const operation = cmd.operation
      if (!operation || typeof operation !== 'object' || operation.kind !== 'lasso_move' || typeof operation.id !== 'string' || !operation.id)
        return t('tabletop.incorrect_movement')
      if (!session.drawing.layers.some(layer => layer.id === getOperationLayerId(operation)))
        return t('tabletop.layer_to_move_not_found')
      if (operation.authorPeerId && operation.authorPeerId !== actorPeerId)
        return t('tabletop.you_cannot_attribute_movement_to_another_player')
      if (operation.undone)
        return t('tabletop.you_cannot_add_a_move_that_has_already_been_undone')
      if (!Array.isArray(operation.points) || operation.points.length < 3)
        return t('tabletop.the_lasso_must_be_a_closed_loop')
      if (operation.points.length > MAX_DRAWING_LASSO_POINTS)
        return t('tabletop.the_lasso_path_is_too_long')
      if (!Number.isFinite(operation.dx) || !Number.isFinite(operation.dy)
        || Math.abs(operation.dx) > 1 || Math.abs(operation.dy) > 1) {
        return t('tabletop.incorrect_selection_offset')
      }
      for (const point of operation.points) {
        if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)
          || point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) {
          return t('tabletop.invalid_lasso_point')
        }
      }
      if (session.drawing.operations.some(item => item.id === operation.id))
        return t('tabletop.a_movement_with_the_same_id_already_exists')
      return null
    }

    case 'fill_drawing': {
      const operation = cmd.operation
      if (!operation || typeof operation !== 'object' || operation.kind !== 'fill' || typeof operation.id !== 'string' || !operation.id)
        return t('tabletop.incorrect_fill')
      if (!session.drawing.layers.some(layer => layer.id === getOperationLayerId(operation)))
        return t('tabletop.fill_layer_not_found')
      if (operation.authorPeerId && operation.authorPeerId !== actorPeerId)
        return t('tabletop.you_cannot_assign_a_fill_to_another_player')
      if (operation.undone)
        return t('tabletop.you_cannot_add_a_fill_that_has_already_been_undone')
      if (!Number.isFinite(operation.x) || !Number.isFinite(operation.y)
        || operation.x < 0 || operation.x > 1 || operation.y < 0 || operation.y > 1) {
        return t('tabletop.incorrect_fill_point')
      }
      if (typeof operation.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(operation.color))
        return t('tabletop.incorrect_fill_color')
      if (!Number.isFinite(operation.opacity) || operation.opacity < 0 || operation.opacity > 1)
        return t('tabletop.incorrect_fill_transparency')
      if (!Number.isFinite(operation.tolerance) || operation.tolerance < 0 || operation.tolerance > 1)
        return t('tabletop.incorrect_fill_tolerance')
      if (operation.clip !== undefined) {
        if (!Array.isArray(operation.clip) || operation.clip.length < 3 || operation.clip.length > MAX_DRAWING_LASSO_POINTS)
          return t('tabletop.invalid_fill_area')
        for (const point of operation.clip) {
          if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)
            || point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) {
            return t('tabletop.invalid_fill_area_point')
          }
        }
      }
      if (session.drawing.operations.some(item => item.id === operation.id))
        return t('tabletop.a_fill_with_the_same_id_already_exists')
      return null
    }

    case 'undo_drawing_operation': {
      if (!session.drawing.operations.some(operation => operation.id === cmd.operationId))
        return t('tabletop.action_not_found')
      if (!canUndoDrawingOperation(session.drawing.operations, actorPeerId, cmd.operationId))
        return t('tabletop.this_action_can_no_longer_be_undone')
      return null
    }

    case 'redo_drawing_operation': {
      if (!session.drawing.operations.some(operation => operation.id === cmd.operationId))
        return t('tabletop.action_not_found')
      if (!canRedoDrawingOperation(session.drawing.operations, session.drawing.redoStacks, actorPeerId, cmd.operationId))
        return t('tabletop.this_action_cannot_be_repeated')
      return null
    }

    case 'add_drawing_layer': {
      const layer = cmd.layer
      if (!layer || typeof layer !== 'object' || typeof layer.id !== 'string' || !layer.id)
        return t('tabletop.incorrect_layer')
      if (typeof layer.name !== 'string' || !layer.name.trim() || layer.name.trim().length > 40)
        return t('tabletop.invalid_layer_name')
      if (typeof layer.visible !== 'boolean' || !Number.isFinite(layer.opacity) || layer.opacity < 0 || layer.opacity > 1)
        return t('tabletop.incorrect_layer_properties')
      if (session.drawing.layers.some(item => item.id === layer.id))
        return t('tabletop.a_layer_with_the_same_id_already_exists')
      if (session.drawing.layers.length >= session.drawing.maxLayers)
        return t('tabletop.layer_limit_reached')
      if (cmd.afterId && !session.drawing.layers.some(item => item.id === cmd.afterId))
        return t('tabletop.insertion_layer_not_found')
      return null
    }

    case 'update_drawing_layer': {
      if (!session.drawing.layers.some(layer => layer.id === cmd.id))
        return t('tabletop.layer_not_found')
      if (cmd.patch && cmd.patch.name !== undefined
        && (typeof cmd.patch.name !== 'string' || !cmd.patch.name.trim() || cmd.patch.name.trim().length > 40)) {
        return t('tabletop.invalid_layer_name')
      }
      if (cmd.patch && cmd.patch.visible !== undefined && typeof cmd.patch.visible !== 'boolean')
        return t('tabletop.incorrect_layer_visibility')
      if (cmd.patch && cmd.patch.opacity !== undefined
        && (!Number.isFinite(cmd.patch.opacity) || cmd.patch.opacity < 0 || cmd.patch.opacity > 1)) {
        return t('tabletop.incorrect_layer_transparency')
      }
      return null
    }

    case 'move_drawing_layer': {
      if (!session.drawing.layers.some(layer => layer.id === cmd.id))
        return t('tabletop.layer_not_found')
      if (cmd.direction !== 'up' && cmd.direction !== 'down')
        return t('tabletop.incorrect_layer_movement_direction')
      return null
    }

    case 'remove_drawing_layer': {
      const layer = session.drawing.layers.find(item => item.id === cmd.id)
      if (!layer)
        return t('tabletop.layer_not_found')
      if (cmd.id === DRAWING_BASE_LAYER_ID)
        return t('tabletop.the_base_layer_cannot_be_removed')
      return null
    }

    case 'update_drawing_max_layers': {
      if (!isHost)
        return t('tabletop.only_the_gm_can_change_the_layer_limit')
      if (!Number.isInteger(cmd.maxLayers) || cmd.maxLayers < 1 || cmd.maxLayers > DRAWING_MAX_LAYERS_LIMIT)
        return t('tabletop.incorrect_layer_limit')
      if (cmd.maxLayers < session.drawing.layers.length)
        return t('tabletop.the_limit_is_less_than_the_number_of_existing_layers')
      return null
    }

    case 'dice_roll':
    case 'set_dice_presets':
      return null

    default:
      return t('tabletop.unknown_team')
  }
}
