<script setup vapor lang="ts">
import type { RulerShape } from '@/features/tabletop/model/ruler'
import { computed } from 'vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiToggle from '@/components/ui/UiToggle.vue'
import { TtApp } from '@/features/tabletop/engine/app'

const menu = computed(() => TtApp.state.contextMenu)
const ghost = computed(() => TtApp.state.ghostMove)
const ruler = computed(() => TtApp.state.ruler)
const menusVisible = computed(() => TtApp.state.activeTool !== 'paint')

// Единый бейдж дистанции для призрачного перемещения и линейки
const activeDistanceBadge = computed(() => {
  if (ghost.value.active && ghost.value.path && !TtApp.state.isHoveringHandZone) {
    return {
      screenX: ghost.value.screenX,
      screenY: ghost.value.screenY,
      path: ghost.value.path,
    }
  }
  if (ruler.value.active && ruler.value.path) {
    return {
      screenX: ruler.value.screenX,
      screenY: ruler.value.screenY,
      path: ruler.value.path,
    }
  }
  return null
})

const rulerShapeOptions: Array<{ label: string, value: RulerShape }> = [
  { label: 'Линия (Луч)', value: 'line' },
  { label: 'Круг (Радиус)', value: 'circle' },
  { label: 'Конус (60°)', value: 'cone' },
  { label: 'Куб (Квадрат)', value: 'cube' },
]

// Защита от подглядывания названия перевернутой карты
const inspectedTitle = computed(() => {
  const target = menu.value.inspectedTarget
  if (!target)
    return ''
  if (target.kind === 'chip' && target.item.isFlipped) {
    return target.item.kind
      ? `Карта (${target.item.kind})`
      : 'Закрытая карта'
  }
  if (target.kind === 'stack' && target.item.isFlipped) {
    return target.item.kind
      ? `Стопка (${target.item.kind})`
      : 'Закрытая стопка'
  }
  return target.item.name
})

const teamOptions = computed(() => {
  const teams = TtApp.state.session?.teams ?? []
  return [
    { label: 'Общая (все игроки)', value: '' },
    ...teams.map(t => ({ label: t.name, value: t.id })),
  ]
})

function updateInspectedChipTeam(teamId: string) {
  const target = menu.value.inspectedTarget
  if (target?.kind !== 'chip')
    return
  TtApp.dispatch({
    type: 'update_chip',
    id: target.id,
    patch: { teamId: teamId || null },
  })
}

function toggleInspectedChipGmOnly(val: boolean) {
  const target = menu.value.inspectedTarget
  if (target?.kind !== 'chip')
    return
  TtApp.dispatch({
    type: 'update_chip',
    id: target.id,
    patch: { gmOnly: val },
  })
}

function toggleInspectedFieldLock(val: boolean) {
  const target = menu.value.inspectedTarget
  if (target?.kind !== 'field')
    return
  TtApp.dispatch({
    type: 'update_field',
    id: target.id,
    patch: { locked: val },
  })
}

function selectRulerShape(shape: RulerShape) {
  TtApp.state.ruler.shape = shape
  menu.value.visible = false
}
</script>

<template>
  <!-- Плавающий бейдж дистанции для призрачного перемещения И линейки -->
  <div
    v-if="activeDistanceBadge"
    class="ghost-badge"
    :style="{ left: `${activeDistanceBadge.screenX + 16}px`, top: `${activeDistanceBadge.screenY + 16}px` }"
  >
    <span>Прямо: <b>{{ activeDistanceBadge.path.directCells }}</b> кл.</span>
    <span>По сетке: <b>{{ activeDistanceBadge.path.stepCells }}</b> кл.</span>
  </div>

  <template v-if="menusVisible">
    <!-- Попап долгого зажатия на стопку (добор или подмешивание + колесико количества) -->
    <div
      v-if="TtApp.state.stackPopup.visible"
      class="context-menu"
      :style="{ left: `${TtApp.state.stackPopup.screenX}px`, top: `${TtApp.state.stackPopup.screenY}px` }"
      @pointerdown.stop
      @wheel.prevent="(e: WheelEvent) => {
        const p = TtApp.state.stackPopup
        p.count = Math.max(1, Math.min(p.maxCount, p.count + (e.deltaY < 0 ? 1 : -1)))
      }"
    >
      <template v-if="TtApp.state.stackPopup.mode === 'draw'">
        <div class="menu-header">
          Взять карт: <b>{{ TtApp.state.stackPopup.count }}</b> / {{ TtApp.state.stackPopup.maxCount }}
        </div>
        <UiButton
          theme="tabletop"
          class="menu-btn"
          @click="TtApp.drawFromStackToGhost(TtApp.state.stackPopup.targetStackId, TtApp.state.stackPopup.count, 'top')"
        >
          Сверху
        </UiButton>
        <UiButton
          theme="tabletop"
          class="menu-btn"
          @click="TtApp.drawFromStackToGhost(TtApp.state.stackPopup.targetStackId, TtApp.state.stackPopup.count, 'bottom')"
        >
          Снизу
        </UiButton>
        <UiButton
          theme="tabletop"
          class="menu-btn"
          @click="TtApp.drawFromStackToGhost(TtApp.state.stackPopup.targetStackId, TtApp.state.stackPopup.count, 'random')"
        >
          Случайно
        </UiButton>
      </template>

      <template v-else>
        <div class="menu-header">
          Положить в колоду
        </div>
        <UiButton
          theme="tabletop"
          class="menu-btn"
          @click="TtApp.mergeSelectedIntoStack(TtApp.state.stackPopup.targetStackId, 'top')"
        >
          Наверх
        </UiButton>
        <UiButton
          theme="tabletop"
          class="menu-btn"
          @click="TtApp.mergeSelectedIntoStack(TtApp.state.stackPopup.targetStackId, 'bottom')"
        >
          Под низ
        </UiButton>
        <UiButton
          theme="tabletop"
          class="menu-btn"
          @click="TtApp.mergeSelectedIntoStack(TtApp.state.stackPopup.targetStackId, 'random')"
        >
          Замешать случайно
        </UiButton>
      </template>
    </div>

    <!-- Контекстное меню по ПКМ -->
    <div
      v-if="menu.visible"
      class="context-menu"
      :style="{ left: `${menu.screenX}px`, top: `${menu.screenY}px` }"
      @pointerdown.stop
    >
      <!-- Режим 1: Групповое выделение -->
      <template v-if="menu.mode === 'selection'">
        <div class="menu-header">
          Выделено: {{ TtApp.state.selectedIds.length }}
        </div>
        <UiButton theme="tabletop" class="menu-btn" @click="TtApp.startGhostMove()">
          Двинуть (M)
        </UiButton>
        <UiButton theme="tabletop" class="menu-btn" @click="TtApp.flipSelected()">
          Перевернуть (F)
        </UiButton>
        <UiButton theme="tabletop" class="menu-btn" @click="TtApp.rotateSelected(45)">
          Повернуть +45° (E)
        </UiButton>
        <UiButton theme="tabletop" class="menu-btn" @click="TtApp.rotateSelected(-45)">
          Повернуть -45° (Q)
        </UiButton>
        <UiButton v-if="TtApp.canGroupSelectedIntoStack()" theme="tabletop" class="menu-btn" @click="TtApp.groupSelectedIntoStack()">
          Собрать в стопку (G)
        </UiButton>
      </template>

      <!-- Режим 2: Одиночная цель -->
      <template v-else-if="menu.mode === 'inspect' && menu.inspectedTarget">
        <div class="menu-header">
          {{ inspectedTitle }}
        </div>

        <template v-if="menu.inspectedTarget.kind === 'chip'">
          <div class="menu-row">
            <span>Только GM</span>
            <UiToggle
              theme="tabletop"
              :model-value="menu.inspectedTarget.item.gmOnly"
              @update:model-value="toggleInspectedChipGmOnly"
            />
          </div>
          <div class="menu-col">
            <span>Команда</span>
            <UiSelect
              theme="tabletop"
              :model-value="menu.inspectedTarget.item.teamId ?? ''"
              :options="teamOptions"
              @update:model-value="updateInspectedChipTeam"
            />
          </div>
          <UiButton
            v-if="!menu.inspectedTarget.item.isFlipped"
            theme="tabletop"
            class="menu-btn"
            @click="TtApp.state.editingChipId = menu.inspectedTarget.id; menu.visible = false"
          >
            Редактировать статы / вид
          </UiButton>
        </template>

        <template v-else-if="menu.inspectedTarget.kind === 'field'">
          <div class="menu-row">
            <span>Заблокировать (Lock)</span>
            <UiToggle
              theme="tabletop"
              :model-value="menu.inspectedTarget.item.locked"
              @update:model-value="toggleInspectedFieldLock"
            />
          </div>
        </template>

        <template v-else-if="menu.inspectedTarget.kind === 'stack'">
          <div class="menu-row">
            <span>Карт в стопке</span>
            <b>{{ menu.inspectedTarget.item.items.length }}</b>
          </div>
          <div class="menu-divider" />
          <UiButton theme="tabletop" class="menu-btn" @click="TtApp.startGhostMove()">
            Двинуть всю стопку (M)
          </UiButton>
          <UiButton theme="tabletop" class="menu-btn" @click="TtApp.shuffleStackById(menu.inspectedTarget.id)">
            Перемешать
          </UiButton>
          <UiButton theme="tabletop" class="menu-btn" @click="TtApp.flipStackById(menu.inspectedTarget.id)">
            Перевернуть колоду
          </UiButton>
          <UiButton theme="tabletop" class="menu-btn" @click="TtApp.splitStackInHalf(menu.inspectedTarget.id)">
            Разделить пополам
          </UiButton>
        </template>

        <template v-if="menu.inspectedTarget.kind !== 'stack'">
          <div class="menu-divider" />
          <UiButton theme="tabletop" class="menu-btn" @click="TtApp.startGhostMove()">
            Двинуть (M)
          </UiButton>
          <UiButton
            v-if="menu.inspectedTarget.kind === 'chip' && menu.inspectedTarget.item.flippable"
            theme="tabletop"
            class="menu-btn"
            @click="TtApp.flipSelected()"
          >
            Перевернуть (F)
          </UiButton>
          <UiButton theme="tabletop" class="menu-btn" @click="TtApp.rotateSelected(45)">
            Повернуть +45° (E)
          </UiButton>
          <UiButton theme="tabletop" class="menu-btn" @click="TtApp.rotateSelected(-45)">
            Повернуть -45° (Q)
          </UiButton>
        </template>
      </template>

      <!-- Режим 3: Выбор и настройка инструмента -->
      <template v-else>
        <div class="menu-header">
          Инструмент
        </div>
        <UiButton
          theme="tabletop"
          class="menu-btn"
          :class="{ active: TtApp.state.activeTool === 'hand' }"
          @click="TtApp.setActiveTool('hand')"
        >
          Рука (Игра) — 1
        </UiButton>
        <UiButton
          theme="tabletop"
          class="menu-btn"
          :class="{ active: TtApp.state.activeTool === 'paint' }"
          @click="TtApp.setActiveTool('paint')"
        >
          Кисть (Рисование) — 2
        </UiButton>
        <UiButton
          theme="tabletop"
          class="menu-btn"
          :class="{ active: TtApp.state.activeTool === 'ruler' }"
          @click="TtApp.setActiveTool('ruler')"
        >
          Линейка / Радиусы — 3
        </UiButton>

        <!-- Подменю выбора формы шаблона, когда выбрана линейка -->
        <template v-if="TtApp.state.activeTool === 'ruler'">
          <div class="menu-divider" />
          <div class="menu-header">
            Форма шаблона
          </div>
          <UiButton
            v-for="opt in rulerShapeOptions"
            :key="opt.value"
            theme="tabletop"
            class="menu-btn"
            :class="{ active: TtApp.state.ruler.shape === opt.value }"
            @click="selectRulerShape(opt.value)"
          >
            {{ opt.label }}
          </UiButton>
        </template>

        <template v-if="TtApp.state.activeTool === 'paint'">
          <div class="menu-divider" />
          <div class="menu-header">
            Кисть
          </div>
          <UiButton
            theme="tabletop"
            class="menu-btn"
            :class="{ active: TtApp.state.drawingTool === 'pencil' }"
            @click="TtApp.setDrawingTool('pencil'); menu.visible = false"
          >
            Карандаш
          </UiButton>
          <UiButton
            theme="tabletop"
            class="menu-btn"
            :class="{ active: TtApp.state.drawingTool === 'eraser' }"
            @click="TtApp.setDrawingTool('eraser'); menu.visible = false"
          >
            Ластик
          </UiButton>
          <UiButton
            theme="tabletop"
            class="menu-btn"
            :class="{ active: TtApp.state.drawingTool === 'lasso' }"
            @click="TtApp.setDrawingTool('lasso'); menu.visible = false"
          >
            Лассо
          </UiButton>
        </template>
      </template>
    </div>
  </template>
</template>

<style scoped>
.ghost-badge {
  position: absolute;
  z-index: 30;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-xs) var(--space-sm);
  background-color: var(--tt-surface);
  color: var(--tt-text);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  box-shadow: var(--tt-shadow-md);
  font-size: var(--text-xs);
  font-family: var(--font-mono);
}

.context-menu {
  position: absolute;
  z-index: 40;
  min-width: 190px;
  padding: var(--space-xs);
  background-color: var(--tt-surface);
  color: var(--tt-text);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  box-shadow: var(--tt-shadow-md);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.menu-header {
  padding: var(--space-xs) var(--space-sm);
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--tt-text-secondary);
  border-bottom: 1px solid var(--tt-border);
  margin-bottom: 2px;
}

.menu-btn {
  text-align: left;
  padding: var(--space-xs) var(--space-sm);
  font-size: var(--text-xs);
  color: var(--tt-text);
  background: transparent;
  border: none;
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.menu-btn:hover {
  background-color: var(--tt-surface-hover);
}

.menu-btn.active {
  background-color: var(--tt-accent-soft);
  color: var(--tt-accent);
  font-weight: 600;
}

.menu-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-xs) var(--space-sm);
  font-size: var(--text-xs);
}

.menu-col {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-sm);
  font-size: var(--text-xs);
}

.menu-divider {
  height: 1px;
  background-color: var(--tt-border);
  margin: 2px 0;
}
</style>
