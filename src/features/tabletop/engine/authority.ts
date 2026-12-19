import type { TabletopCommand } from '@/features/tabletop/engine/commands'
import type { TabletopSession } from '@/features/tabletop/types/session'
import { canRedoDrawingOperation, canUndoDrawingOperation, MAX_DRAWING_BRUSH_SIZE, MAX_DRAWING_LASSO_POINTS, MAX_DRAWING_STROKE_POINTS, MIN_DRAWING_BRUSH_SIZE } from '@/features/drawing/model/drawing'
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
      if (stroke.brush !== undefined) {
        const brush = stroke.brush
        if (!brush || typeof brush !== 'object' || typeof brush.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(brush.color))
          return 'Некорректный цвет кисти'
        if (!Number.isFinite(brush.size) || brush.size < MIN_DRAWING_BRUSH_SIZE || brush.size > MAX_DRAWING_BRUSH_SIZE)
          return 'Некорректный размер кисти'
        if (!Number.isFinite(brush.hardness) || brush.hardness < 0 || brush.hardness > 1)
          return 'Некорректная жёсткость кисти'
        if (!Number.isFinite(brush.opacity) || brush.opacity < 0 || brush.opacity > 1)
          return 'Некорректная прозрачность кисти'
        if (brush.stabilization !== undefined
          && (!Number.isFinite(brush.stabilization) || brush.stabilization < 0 || brush.stabilization > 1)) {
          return 'Некорректная стабилизация кисти'
        }
      }
      if (!Number.isInteger(stroke.seed) || stroke.seed < 0 || stroke.seed > 0xFFFFFFFF)
        return 'Некорректный seed штриха'
      if (!Array.isArray(stroke.points) || stroke.points.length === 0)
        return 'В штрихе нет точек'
      if (stroke.points.length > MAX_DRAWING_STROKE_POINTS)
        return 'Слишком длинный штрих'
      if (session.drawing.operations.some(item => item.id === stroke.id))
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

    case 'move_drawing_selection': {
      const operation = cmd.operation
      if (!operation || typeof operation !== 'object' || operation.kind !== 'lasso_move' || typeof operation.id !== 'string' || !operation.id)
        return 'Некорректное перемещение'
      if (operation.authorPeerId && operation.authorPeerId !== actorPeerId)
        return 'Нельзя приписать перемещение другому игроку'
      if (operation.undone)
        return 'Нельзя добавить уже отменённое перемещение'
      if (!Array.isArray(operation.points) || operation.points.length < 3)
        return 'Лассо должно быть замкнутым контуром'
      if (operation.points.length > MAX_DRAWING_LASSO_POINTS)
        return 'Слишком длинный контур лассо'
      if (!Number.isFinite(operation.dx) || !Number.isFinite(operation.dy)
        || Math.abs(operation.dx) > 1 || Math.abs(operation.dy) > 1) {
        return 'Некорректное смещение выделения'
      }
      for (const point of operation.points) {
        if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)
          || point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) {
          return 'Некорректная точка лассо'
        }
      }
      if (session.drawing.operations.some(item => item.id === operation.id))
        return 'Перемещение с таким id уже существует'
      return null
    }

    case 'undo_drawing_operation': {
      if (!session.drawing.operations.some(operation => operation.id === cmd.operationId))
        return 'Действие не найдено'
      if (!canUndoDrawingOperation(session.drawing.operations, actorPeerId, cmd.operationId))
        return 'Это действие уже нельзя отменить'
      return null
    }

    case 'redo_drawing_operation': {
      if (!session.drawing.operations.some(operation => operation.id === cmd.operationId))
        return 'Действие не найдено'
      if (!canRedoDrawingOperation(session.drawing.operations, session.drawing.redoStacks, actorPeerId, cmd.operationId))
        return 'Это действие уже нельзя повторить'
      return null
    }

    case 'dice_roll':
    case 'set_dice_presets':
      return null

    default:
      return 'Неизвестная команда'
  }
}
