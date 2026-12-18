import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type { TabletopSession } from '@/features/tabletop/types/session'
import { executeDiceRoll } from '@/features/tabletop/engine/diceRoller'
import { getPlayerSlot } from '@/features/tabletop/model/playerSlots'
import {
  planDrawFromStack,
  planMergeSelectedIntoStack,
  planShuffleStack,
} from '@/features/tabletop/model/stackActions'
import { STANDARD_DICE_TYPES } from '@/features/tabletop/types/dice'

export function isHostRandomRequest(cmd: TabletopCommand): boolean {
  return cmd.type === 'request_dice_roll'
    || cmd.type === 'request_shuffle_stack'
    || cmd.type === 'request_draw_from_stack'
    || cmd.type === 'request_merge_into_stack'
}

function resolveDiceRequest(
  session: TabletopSession,
  actorPeerId: string,
  cmd: Extract<TabletopCommand, { type: 'request_dice_roll' }>,
): TabletopCommand | string {
  if (!Array.isArray(cmd.groups) || cmd.groups.length === 0)
    return 'Пустой набор кубиков'

  let totalDice = 0
  for (const group of cmd.groups) {
    if (!STANDARD_DICE_TYPES.includes(group.die))
      return 'Неизвестный тип кубика'
    if (!Number.isInteger(group.count) || group.count < 1 || group.count > 100)
      return 'Некорректное число кубиков'
    totalDice += group.count
  }
  if (totalDice > 200)
    return 'Слишком много кубиков за один бросок'
  if (!Number.isFinite(cmd.modifier) || Math.abs(cmd.modifier) > 100000)
    return 'Некорректный модификатор броска'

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
      return planShuffleStack(session, cmd.stackId) ?? 'Стопка не найдена'

    case 'request_draw_from_stack': {
      if (!Number.isInteger(cmd.count) || cmd.count < 1)
        return 'Некорректное число карт'
      if (cmd.from !== 'top' && cmd.from !== 'bottom' && cmd.from !== 'random')
        return 'Неизвестный способ вытягивания'
      return planDrawFromStack(session, cmd.stackId, cmd.count, cmd.from)?.command
        ?? 'Стопка пуста или недоступна'
    }

    case 'request_merge_into_stack': {
      if (!Array.isArray(cmd.selectedIds) || cmd.selectedIds.length === 0)
        return 'Ничего не выбрано'
      if (cmd.mode !== 'top' && cmd.mode !== 'bottom' && cmd.mode !== 'random')
        return 'Неизвестный способ подмешивания'
      return planMergeSelectedIntoStack(
        session,
        cmd.selectedIds,
        cmd.targetStackId,
        cmd.mode,
      ) ?? 'Нечего подмешивать в эту стопку'
    }

    default:
      return cmd
  }
}
