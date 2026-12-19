import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type { TabletopSession } from '@/features/tabletop/types/session'
import { executeDiceRoll } from '@/features/tabletop/engine/diceRoller'
import { getPlayerSlot } from '@/features/tabletop/model/playerSlots'
import {
  planDrawFromStack,
  planDrawTopToHand,
  planMergeSelectedIntoStack,
  planShuffleStack,
} from '@/features/tabletop/model/stackActions'
import { STANDARD_DICE_TYPES } from '@/features/tabletop/types/dice'
import { t } from '@/i18n'

export function isHostRandomRequest(cmd: TabletopCommand): boolean {
  return cmd.type === 'request_dice_roll'
    || cmd.type === 'request_shuffle_stack'
    || cmd.type === 'request_draw_from_stack'
    || cmd.type === 'request_draw_to_hand'
    || cmd.type === 'request_merge_into_stack'
}

function resolveDiceRequest(
  session: TabletopSession,
  actorPeerId: string,
  cmd: Extract<TabletopCommand, { type: 'request_dice_roll' }>,
): TabletopCommand | string {
  if (!Array.isArray(cmd.groups) || cmd.groups.length === 0)
    return t('tabletop.empty_dice_set')

  let totalDice = 0
  for (const group of cmd.groups) {
    if (!STANDARD_DICE_TYPES.includes(group.die))
      return t('tabletop.unknown_die_type')
    if (!Number.isInteger(group.count) || group.count < 1 || group.count > 100)
      return t('tabletop.invalid_dice_count')
    totalDice += group.count
  }
  if (totalDice > 200)
    return t('tabletop.too_many_dice_in_one_roll')
  if (!Number.isFinite(cmd.modifier) || Math.abs(cmd.modifier) > 100000)
    return t('tabletop.invalid_roll_modifier')

  const slot = getPlayerSlot(session, actorPeerId)
  return {
    type: 'dice_roll',
    record: executeDiceRoll(cmd.groups, cmd.modifier, {
      peerId: actorPeerId,
      peerName: slot?.nickname || actorPeerId,
      presetName: cmd.presetName,
    }),
  }
}

/**
 * Хост превращает намерение клиента в детерминированную команду.
 * Только здесь для случайных действий используется Math.random хоста.
 */
export function resolveHostRandomRequest(
  session: TabletopSession,
  actorPeerId: string,
  cmd: TabletopCommand,
): TabletopCommand | string {
  switch (cmd.type) {
    case 'request_dice_roll':
      return resolveDiceRequest(session, actorPeerId, cmd)

    case 'request_shuffle_stack':
      return planShuffleStack(session, cmd.stackId) ?? t('tabletop.stack_not_found')

    case 'request_draw_to_hand': {
      const slot = getPlayerSlot(session, actorPeerId)
      if (!slot || slot.slotId !== cmd.slotId)
        return t('tabletop.you_can_only_take_chips_into_your_hand')
      const command = planDrawTopToHand(session, cmd.stackId, cmd.slotId, cmd.isFlipped === true)
      return command ?? t('tabletop.this_chip_cannot_be_taken_into_hand')
    }

    case 'request_draw_from_stack': {
      if (!Number.isInteger(cmd.count) || cmd.count < 1)
        return t('tabletop.incorrect_number_of_cards')
      if (cmd.from !== 'top' && cmd.from !== 'bottom' && cmd.from !== 'random')
        return t('tabletop.unknown_pulling_method')
      return planDrawFromStack(session, cmd.stackId, cmd.count, cmd.from)?.command
        ?? t('tabletop.stack_is_empty_or_unavailable')
    }

    case 'request_merge_into_stack': {
      if (!Array.isArray(cmd.selectedIds) || cmd.selectedIds.length === 0)
        return t('tabletop.nothing_selected')
      if (cmd.mode !== 'top' && cmd.mode !== 'bottom' && cmd.mode !== 'random')
        return t('tabletop.unknown_mixing_method')
      return planMergeSelectedIntoStack(
        session,
        cmd.selectedIds,
        cmd.targetStackId,
        cmd.mode,
      ) ?? t('tabletop.there_s_nothing_to_mix_into_this_pile')
    }

    default:
      return cmd
  }
}
