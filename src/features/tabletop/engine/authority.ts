import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type { TabletopSession } from '@/features/tabletop/types/session'
import { canUndoDrawingStroke, MAX_DRAWING_STROKE_POINTS } from '@/features/drawing/model/drawing'
import { canInteractWithChip, isGameMaster } from '@/features/tabletop/engine/sessionActions'
import { getPlayerSlot } from '@/features/tabletop/model/playerSlots'

function canInteractWithStack(session: TabletopSession, peerId: string, stackId: string): boolean {
  const stack = session.stacks.find(item => item.instanceId === stackId)
  if (!stack)
    return false
  if (stack.locked)
    return isGameMaster(session, peerId)
  return canInteractWithChip(session, peerId, stack)
}

export function validateTabletopCommand(
  session: TabletopSession,
  actorPeerId: string,
  cmd: TabletopCommand,
): string | null {
  if (!cmd || typeof cmd !== 'object' || typeof cmd.type !== 'string')
    return 'Некорректная команда'
  if (!session.playerSlots.some(slot => slot.peerId === actorPeerId))
    return 'Игрок не занимает место за этим столом'

  const isHost = isGameMaster(session, actorPeerId)

  switch (cmd.type) {
    case 'move_entities':
      for (const update of cmd.updates) {
        if (update.kind === 'field') {
          if (!isHost || !session.fields.some(field => field.instanceId === update.id))
            return 'Перемещать поля может только мастер'
        }
        else if (update.kind === 'chip') {
          const chip = session.chips.find(item => item.instanceId === update.id)
          if (!chip || !canInteractWithChip(session, actorPeerId, chip))
            return 'Нет доступа к этой фишке'
        }
        else {
          if (!canInteractWithStack(session, actorPeerId, update.id))
            return 'Нет доступа к этой стопке'
        }
      }
      return null

    case 'rotate_entities':
      for (const update of cmd.updates) {
        if (update.kind === 'field') {
          if (!isHost || !session.fields.some(field => field.instanceId === update.id))
            return 'Поворачивать поля может только мастер'
        }
        else if (update.kind === 'chip') {
          const chip = session.chips.find(item => item.instanceId === update.id)
          if (!chip || !canInteractWithChip(session, actorPeerId, chip))
            return 'Нет доступа к этой фишке'
        }
        else if (!canInteractWithStack(session, actorPeerId, update.id)) {
          return 'Нет доступа к этой стопке'
        }
      }
      return null

    case 'flip_chips':
      for (const update of cmd.updates) {
        const chip = session.chips.find(item => item.instanceId === update.id)
        if (!chip || !canInteractWithChip(session, actorPeerId, chip))
          return 'Нет доступа к этой фишке'
      }
      return null

    case 'update_chip': {
      const chip = session.chips.find(item => item.instanceId === cmd.id)
      if (!chip || !canInteractWithChip(session, actorPeerId, chip))
        return 'Нет доступа к этой фишке'
      if (!isHost && ('gmOnly' in cmd.patch || 'teamId' in cmd.patch))
        return 'Менять права и команду фишки может только мастер'
      return null
    }

    case 'update_field':
    case 'remove_field':
    case 'remove_pack_instance':
    case 'spawn_pack_entities':
    case 'update_environment':
    case 'assign_slot':
    case 'set_slot_team':
      return isHost ? null : 'Это действие доступно только мастеру'

    case 'take_to_hand': {
      const slot = getPlayerSlot(session, actorPeerId)
      if (!slot || slot.slotId !== cmd.slotId)
        return 'Можно брать фишки только в свою руку'
      for (const chipId of cmd.chipIds) {
        const chip = session.chips.find(item => item.instanceId === chipId)
        if (!chip || !chip.canTakeToHand || !canInteractWithChip(session, actorPeerId, chip))
          return 'Эту фишку нельзя взять в руку'
      }
      return null
    }

    case 'play_from_hand': {
      const slot = getPlayerSlot(session, actorPeerId)
      if (!slot || slot.slotId !== cmd.slotId)
        return 'Играть можно только из своей руки'
      if (!session.hands[cmd.slotId]?.[cmd.itemIndex])
        return 'В руке нет такой карты'
      return null
    }

    case 'group_into_stack':
      for (const chipId of cmd.removedChipIds) {
        const chip = session.chips.find(item => item.instanceId === chipId)
        if (!chip || !canInteractWithChip(session, actorPeerId, chip))
          return 'Нет доступа к объединяемым фишкам'
      }
      if (cmd.removedStackIds?.some(id => !canInteractWithStack(session, actorPeerId, id)))
        return 'Нет доступа к объединяемым стопкам'
      return null

    case 'ungroup_stack':
      return canInteractWithStack(session, actorPeerId, cmd.stackId)
        ? null
        : 'Нет доступа к этой стопке'

    case 'update_stack_items':
      return canInteractWithStack(session, actorPeerId, cmd.stackId)
        ? null
        : 'Нет доступа к этой стопке'

    case 'merge_into_stack':
    case 'unmerge_from_stack':
      if (!canInteractWithStack(session, actorPeerId, cmd.targetStackId))
        return 'Нет доступа к этой стопке'
      if (cmd.type === 'merge_into_stack') {
        for (const chipId of cmd.removedChipIds) {
          const chip = session.chips.find(item => item.instanceId === chipId)
          if (!chip || !canInteractWithChip(session, actorPeerId, chip))
            return 'Нет доступа к переносимым фишкам'
        }
        if (cmd.removedStackIds.some(id => !canInteractWithStack(session, actorPeerId, id)))
          return 'Нет доступа к переносимым стопкам'
      }
      return null

    case 'draw_stroke': {
      const stroke = cmd.stroke
      if (!stroke || typeof stroke !== 'object' || typeof stroke.id !== 'string' || !stroke.id)
        return 'Некорректный штрих'
      if (stroke.authorPeerId && stroke.authorPeerId !== actorPeerId)
        return 'Нельзя приписать штрих другому игроку'
      if (stroke.undone)
        return 'Нельзя добавить уже отменённый штрих'
      if (stroke.tool !== 'pencil' && stroke.tool !== 'eraser')
        return 'Неизвестная кисть'
      if (!Number.isInteger(stroke.seed) || stroke.seed < 0 || stroke.seed > 0xFFFFFFFF)
        return 'Некорректный seed штриха'
      if (!Array.isArray(stroke.points) || stroke.points.length === 0)
        return 'В штрихе нет точек'
      if (stroke.points.length > MAX_DRAWING_STROKE_POINTS)
        return 'Слишком длинный штрих'
      if (session.drawing.strokes.some(item => item.id === stroke.id))
        return 'Штрих с таким id уже существует'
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
          return 'Некорректная точка штриха'
        }
      }
      return null
    }

    case 'undo_draw_stroke': {
      if (!session.drawing.strokes.some(stroke => stroke.id === cmd.strokeId))
        return 'Штрих не найден'
      if (!canUndoDrawingStroke(session.drawing.strokes, actorPeerId, cmd.strokeId))
        return 'Этот штрих уже нельзя отменить'
      return null
    }

    case 'dice_roll':
    case 'set_dice_presets':
      return null

    default:
      return 'Неизвестная команда'
  }
}
