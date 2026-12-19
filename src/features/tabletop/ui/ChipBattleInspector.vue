<script setup vapor lang="ts">
import type { TabletopChipConfig } from '@/features/tabletop/types/chipEditor'
import { computed, ref, watch } from 'vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import UiToggle from '@/components/ui/UiToggle.vue'
import { TtApp } from '@/features/tabletop/engine/app'
import { buildChipSideSvg } from '@/features/tabletop/engine/chipBaker'
import { t } from '@/i18n'

const chipId = computed(() => TtApp.state.editingChipId)

const targetChip = computed(() => {
  if (!chipId.value || !TtApp.state.session)
    return null
  return TtApp.state.session.chips.find(c => c.instanceId === chipId.value) ?? null
})

// Локальная рабочая копия для редактирования до нажатия "Применить"
const draftName = ref('')
const draftConfig = ref<TabletopChipConfig | null>(null)

watch(targetChip, (chip) => {
  if (chip) {
    draftName.value = chip.name
    draftConfig.value = JSON.parse(JSON.stringify(chip.config))
  }
  else {
    draftConfig.value = null
  }
}, { immediate: true })

const livePreviewSvg = computed(() => {
  if (!draftConfig.value)
    return ''
  return buildChipSideSvg(
    draftConfig.value.front,
    draftConfig.value.aspectW,
    draftConfig.value.aspectH,
    false,
  )
})

function closeInspector() {
  TtApp.state.editingChipId = null
}

function saveChanges() {
  if (!targetChip.value || !draftConfig.value)
    return
  TtApp.dispatch({
    type: 'update_chip',
    id: targetChip.value.instanceId,
    patch: {
      name: draftName.value.trim() || targetChip.value.name,
      config: JSON.parse(JSON.stringify(draftConfig.value)),
    },
  })
  closeInspector()
}
</script>

<template>
  <div v-if="targetChip && draftConfig" class="inspector-backdrop" @pointerdown.stop="closeInspector">
    <div class="inspector-modal" @pointerdown.stop>
      <div class="modal-header">
        <span class="modal-title">{{ t('tabletop.editing_in_batch') }}</span>
        <button class="close-btn" @click="closeInspector">
          ×
        </button>
      </div>

      <div class="modal-body">
        <!-- Живое превью запекаемой фишки -->
        <div class="preview-box" v-html="livePreviewSvg" />

        <!-- Форма быстрых боевых правок -->
        <div class="fields-col">
          <label class="control-group">
            <span class="label">{{ t('tabletop.entity_name') }}</span>
            <input v-model="draftName" type="text" class="text-input">
          </label>

          <!-- Кольцо статуса (двойная обводка для индикации состояний в бою) -->
          <div class="row-between">
            <span class="label">{{ t('tabletop.indicator_status_ring') }}</span>
            <UiToggle v-model="draftConfig.front.doubleStroke.enabled" theme="tabletop" />
          </div>

          <template v-if="draftConfig.front.doubleStroke.enabled">
            <div class="row-between">
              <span class="label">{{ t('tabletop.ring_color') }}</span>
              <input v-model="draftConfig.front.doubleStroke.color" type="color" class="color-picker">
            </div>
            <div class="control-group">
              <span class="label">{{ t('tabletop.ring_thickness') }} {{ draftConfig.front.doubleStroke.width }}px</span>
              <UiSlider v-model="draftConfig.front.doubleStroke.width" theme="tabletop" :min="1" :max="12" :step="1" />
            </div>
          </template>

          <!-- Редактирование текста/цифр на штампах (HP, Атака, Заряды) -->
          <div v-if="draftConfig.front.stamps.length > 0" class="stamps-edit-box">
            <span class="section-subtitle">{{ t('tabletop.values_on_stamps') }}</span>
            <div
              v-for="(st, idx) in draftConfig.front.stamps"
              :key="st.id"
              class="stamp-edit-row"
            >
              <span class="slot-badge">#{{ idx + 1 }} {{ st.slot }}</span>
              <input
                v-model="st.text"
                type="text"
                class="text-input"
                :placeholder="t('tabletop.text_number_hp_atk')"
              >
              <input v-model="st.textColor" type="color" class="color-picker" :title="t('tabletop.text_color')">
            </div>
          </div>

          <!-- Текстовая разметка карточки (если включена) -->
          <template v-if="draftConfig.front.cardLayout?.enabled">
            <span class="section-subtitle">{{ t('tabletop.card_text') }}</span>
            <input v-model="draftConfig.front.cardLayout.header" type="text" class="text-input" :placeholder="t('tabletop.heading')">
            <input v-model="draftConfig.front.cardLayout.tags" type="text" class="text-input" :placeholder="t('tabletop.tags')">
            <textarea v-model="draftConfig.front.cardLayout.body" rows="2" class="text-input" :placeholder="t('tabletop.description')" />
            <input v-model="draftConfig.front.cardLayout.footer" type="text" class="text-input" :placeholder="t('tabletop.bottom_atk_def')">
          </template>
        </div>
      </div>

      <div class="modal-footer">
        <button class="cancel-btn" @click="closeInspector">
          {{ t('settings.footer.cancel') }}
        </button>
        <UiButton theme="tabletop" @click="saveChanges">
          {{ t('tabletop.apply') }}
        </UiButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.inspector-backdrop {
  position: absolute;
  inset: 0;
  z-index: 60;
  background-color: var(--tt-overlay);
  display: flex;
  align-items: center;
  justify-content: center;
}

.inspector-modal {
  width: 520px;
  max-width: 92vw;
  max-height: 85vh;
  background-color: var(--tt-bg);
  color: var(--tt-text);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-lg);
  box-shadow: var(--tt-shadow-md);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.modal-header,
.modal-footer {
  padding: var(--space-sm) var(--space-md);
  background-color: var(--tt-surface);
  border-bottom: 1px solid var(--tt-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.modal-footer {
  border-bottom: none;
  border-top: 1px solid var(--tt-border);
  justify-content: flex-end;
  gap: var(--space-sm);
}

.modal-title {
  font-size: var(--text-sm);
  font-weight: 600;
}

.close-btn {
  background: transparent;
  border: none;
  color: var(--tt-text-secondary);
  font-size: var(--text-lg);
  cursor: pointer;
}

.modal-body {
  padding: var(--space-md);
  overflow-y: auto;
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: var(--space-md);
}

.preview-box {
  background-color: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  padding: var(--space-md);
  display: flex;
  align-items: center;
  justify-content: center;
}

.preview-box :deep(svg) {
  max-width: 100%;
  max-height: 180px;
  width: auto;
  height: auto;
}

.fields-col {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.control-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.label,
.section-subtitle {
  font-size: var(--text-xs);
  color: var(--tt-text-secondary);
}

.section-subtitle {
  font-weight: 600;
  text-transform: uppercase;
  margin-top: 4px;
}

.row-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stamps-edit-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-sm);
  background-color: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.stamp-edit-row {
  display: grid;
  grid-template-columns: 80px 1fr 28px;
  align-items: center;
  gap: var(--space-xs);
}

.slot-badge {
  font-size: var(--text-xs);
  font-family: var(--font-mono);
  color: var(--tt-text-secondary);
}

.text-input {
  width: 100%;
  padding: var(--space-xs) var(--space-sm);
  font-size: var(--text-xs);
  color: var(--tt-text);
  background-color: var(--tt-input);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.color-picker {
  width: 26px;
  height: 26px;
  padding: 0;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  background: var(--tt-input);
  cursor: pointer;
}

.cancel-btn {
  padding: var(--space-xs) var(--space-md);
  font-size: var(--text-xs);
  color: var(--tt-text-secondary);
  background: transparent;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}
</style>
