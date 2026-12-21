<script setup vapor lang="ts">
import { computed, ref } from 'vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import { TtApp } from '@/features/tabletop/engine/app'
import { CHIP_KIT_NAME_MAX } from '@/features/tabletop/model/chipKits'
import { t } from '@/i18n'

const open = defineModel<boolean>({ required: true })
const kitName = ref('')

const session = computed(() => TtApp.state.session)
const isHost = computed(() => Boolean(session.value && session.value.hostPeerId === TtApp.state.localPeerId))
const kits = computed(() => session.value?.chipKits ?? [])
const selectedChipIds = computed(() => {
  const currentSession = session.value
  if (!currentSession)
    return []
  const selected = new Set(TtApp.state.selectedIds)
  return currentSession.chips
    .filter(chip => selected.has(chip.instanceId))
    .map(chip => chip.instanceId)
})

async function createKit() {
  if (!isHost.value || selectedChipIds.value.length === 0 || !kitName.value.trim())
    return
  const applied = await TtApp.dispatch({
    type: 'chip_kit_create',
    id: crypto.randomUUID(),
    name: kitName.value.trim(),
    chipIds: selectedChipIds.value,
  })
  if (applied)
    kitName.value = ''
}

async function spawnKit(kitId: string) {
  const applied = await TtApp.spawnChipKit(kitId)
  if (applied)
    open.value = false
}

async function deleteKit(kitId: string) {
  await TtApp.dispatch({ type: 'chip_kit_delete', id: kitId })
}

function kitChipNames(kit: { chips: Array<{ name: string, heroName?: string }> }): string {
  const names = kit.chips.map(chip => chip.heroName?.trim() || chip.name).slice(0, 3)
  return names.join(', ') + (kit.chips.length > 3
    ? '…'
    : '')
}
</script>

<template>
  <UiDialog
    v-if="isHost"
    v-model="open"
    theme="tabletop"
    width="min(780px, 94vw)"
    :title="t('tabletop.chip_kits')"
  >
    <div class="kits">
      <p class="kits__hint">
        {{ t('tabletop.chip_kits_hint') }}
      </p>

      <form class="kits__create" @submit.prevent="createKit">
        <label class="kits__field">
          <span>{{ t('tabletop.chip_kits_name') }}</span>
          <input
            v-model="kitName"
            class="kits__input"
            type="text"
            :maxlength="CHIP_KIT_NAME_MAX"
            :placeholder="t('tabletop.chip_kits_name_placeholder')"
          >
        </label>
        <div class="kits__create-row">
          <span class="kits__selected">
            {{ t('tabletop.chip_kits_selected', { count: selectedChipIds.length }) }}
          </span>
          <UiButton
            theme="tabletop"
            variant="primary"
            :disabled="selectedChipIds.length === 0 || !kitName.trim()"
            @click="createKit"
          >
            {{ t('tabletop.chip_kits_create') }}
          </UiButton>
        </div>
      </form>

      <div class="kits__divider" />

      <div v-if="kits.length === 0" class="kits__empty">
        {{ t('tabletop.chip_kits_empty') }}
      </div>
      <ul v-else class="kits__list">
        <li v-for="kit in kits" :key="kit.id" class="kit-card">
          <div class="kit-card__main">
            <strong class="kit-card__name">{{ kit.name }}</strong>
            <span class="kit-card__meta">
              {{ t('tabletop.chip_kits_count', { count: kit.chips.length }) }} · {{ kitChipNames(kit) }}
            </span>
          </div>
          <div class="kit-card__actions">
            <UiButton theme="tabletop" variant="primary" @click="spawnKit(kit.id)">
              {{ t('tabletop.chip_kits_spawn') }}
            </UiButton>
            <UiButton theme="tabletop" @click="deleteKit(kit.id)">
              {{ t('tabletop.chip_kits_delete') }}
            </UiButton>
          </div>
        </li>
      </ul>
    </div>
  </UiDialog>
</template>

<style scoped>
.kits {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  color: var(--tt-text);
}

.kits__hint {
  margin: 0;
  color: var(--tt-text-secondary);
  font-size: var(--text-xs);
  line-height: 1.4;
}

.kits__create {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
}

.kits__field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: var(--tt-text-secondary);
  font-size: var(--text-xs);
}

.kits__input {
  width: 100%;
  height: 30px;
  padding: 4px 7px;
  color: var(--tt-text);
  font: inherit;
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.kits__create-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.kits__selected {
  color: var(--tt-text-secondary);
  font-size: var(--text-xs);
}

.kits__divider {
  border-top: 1px solid var(--tt-border);
}

.kits__empty {
  padding: 14px;
  color: var(--tt-text-secondary);
  font-size: var(--text-xs);
  text-align: center;
  border: 1px dashed var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.kits__list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 42vh;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.kit-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px;
  background-color: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.kit-card__main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.kit-card__name {
  overflow: hidden;
  font-size: var(--text-xs);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.kit-card__meta {
  overflow: hidden;
  color: var(--tt-text-secondary);
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.kit-card__actions {
  display: flex;
  flex: none;
  gap: 4px;
}
</style>
