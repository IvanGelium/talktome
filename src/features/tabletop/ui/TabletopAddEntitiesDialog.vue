<script setup vapor lang="ts">
import type { AddableEntity } from '@/features/tabletop/model/addEntitiesCatalog'
import type { AddedEntityKind, SpawnedPack } from '@/features/tabletop/types/session'
import { computed, ref, watch } from 'vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import { useToast } from '@/composables/useToast'
import { TtApp } from '@/features/tabletop/engine/app'
import { buildAddableEntities, filterAddableEntities } from '@/features/tabletop/model/addEntitiesCatalog'
import { hasPackChipTemplate } from '@/features/tabletop/model/packTemplates'
import { t } from '@/i18n'
import { tabletopDbService } from '@/services/db/apps/tabletopDb'

const open = defineModel<boolean>({ required: true })
const toast = useToast()
const packs = ref<Awaited<ReturnType<typeof tabletopDbService.getAllPacks>>>([])
const loading = ref(false)
const busy = ref(false)
const searchQuery = ref('')
const typeFilter = ref<string>('all')
const selectedKeys = ref<string[]>([])
const confirmingLargeAdd = ref(false)

const KIND_ORDER: AddedEntityKind[] = [
  'pack',
  'field',
  'card',
  'chip',
  'frame',
]

const catalog = computed(() => buildAddableEntities(packs.value))
const filteredOptions = computed(() => filterAddableEntities(
  catalog.value,
  searchQuery.value,
  typeFilter.value as AddedEntityKind | 'all',
))
const selectedOptions = computed(() => {
  const keys = new Set(selectedKeys.value)
  return catalog.value.filter(option => keys.has(option.key))
})
const selectedCount = computed(() => selectedOptions.value.length)
const typeOptions = computed(() => [
  {
    value: 'all',
    label: t('tabletop.all_types'),
  },
  ...KIND_ORDER
    .filter(kind => catalog.value.some(option => option.kind === kind))
    .map(kind => ({
      value: kind,
      label: entityKindLabel(kind),
    })),
])
const addedRecords = computed(() => TtApp.state.session?.spawnedPacks ?? [])
const addButtonLabel = computed(() => confirmingLargeAdd.value
  ? t('tabletop.confirm_large_add')
  : t('tabletop.add_selected_count', { count: selectedCount.value }))

watch(open, async (isOpen) => {
  if (!isOpen) {
    selectedKeys.value = []
    confirmingLargeAdd.value = false
    return
  }
  searchQuery.value = ''
  typeFilter.value = 'all'
  selectedKeys.value = []
  confirmingLargeAdd.value = false
  loading.value = true
  try {
    packs.value = await tabletopDbService.getAllPacks()
  }
  catch (error) {
    console.error('[Tabletop] Не удалось загрузить паки для добавления:', error)
    packs.value = []
    toast.show(t('tabletop.failed_to_load_packs'), 'error')
  }
  finally {
    loading.value = false
  }
}, { immediate: true })

watch([searchQuery, typeFilter], () => {
  confirmingLargeAdd.value = false
})

function entityKindLabel(kind: string): string {
  switch (kind) {
    case 'pack': return t('tabletop.entity_kind_pack')
    case 'field': return t('tabletop.entity_kind_field')
    case 'card': return t('tabletop.entity_kind_card')
    case 'chip': return t('tabletop.entity_kind_chip')
    case 'frame': return t('tabletop.entity_kind_frame')
    default: return kind
  }
}

function isSelected(key: string): boolean {
  return selectedKeys.value.includes(key)
}

function toggleSelection(key: string) {
  selectedKeys.value = isSelected(key)
    ? selectedKeys.value.filter(item => item !== key)
    : [...selectedKeys.value, key]
  confirmingLargeAdd.value = false
}

function selectAllFiltered() {
  selectedKeys.value = filteredOptions.value.map(option => option.key)
  confirmingLargeAdd.value = false
}

function clearSelection() {
  selectedKeys.value = []
  confirmingLargeAdd.value = false
}

function packNameFor(record: SpawnedPack): string {
  return packs.value.find(pack => pack.id === record.packId)?.name ?? ''
}

async function spawnOption(option: AddableEntity): Promise<boolean> {
  const pack = packs.value.find(item => item.id === option.packId)
  if (!pack)
    return false
  if (option.source === 'pack')
    return Boolean(await TtApp.spawnPack(pack))
  if (option.source === 'field-template') {
    return option.templateId
      ? Boolean(await TtApp.spawnSingleFieldFromPack(pack, option.templateId))
      : false
  }
  return option.templateId
    ? Boolean(await TtApp.spawnSingleChipFromPack(pack, option.templateId))
    : false
}

async function handleAddSelected() {
  if (selectedCount.value === 0 || busy.value)
    return
  if (selectedCount.value > 100 && !confirmingLargeAdd.value) {
    confirmingLargeAdd.value = true
    return
  }
  confirmingLargeAdd.value = false
  busy.value = true
  let added = 0
  try {
    for (const option of selectedOptions.value) {
      if (await spawnOption(option))
        added += 1
    }
    if (added > 0)
      toast.show(t('tabletop.added_entities_added_toast', { count: added }), 'success')
    selectedKeys.value = []
  }
  catch (error) {
    console.error('[Tabletop] Не удалось добавить сущности:', error)
    toast.show(t('tabletop.failed_to_add_entities'), 'error')
  }
  finally {
    busy.value = false
  }
}

async function removeAddedRecord(record: SpawnedPack) {
  if (busy.value)
    return
  busy.value = true
  try {
    await TtApp.removePackInstance(record.instanceId)
  }
  catch (error) {
    console.error('[Tabletop] Не удалось удалить добавленную сущность:', error)
    toast.show(t('tabletop.failed_to_reset_entity'), 'error')
  }
  finally {
    busy.value = false
  }
}

async function resetAddedRecord(record: SpawnedPack) {
  if (busy.value)
    return
  busy.value = true
  try {
    const pack = packs.value.find(item => item.id === record.packId)
      ?? await tabletopDbService.getPack(record.packId)
    if (!pack) {
      toast.show(t('tabletop.reset_source_missing'), 'error')
      return
    }
    let added = false
    if (!record.templateId) {
      added = Boolean(await TtApp.spawnPack(pack))
    }
    else if (pack.fieldTemplates.some(template => template.id === record.templateId)) {
      added = Boolean(await TtApp.spawnSingleFieldFromPack(pack, record.templateId))
    }
    else if (hasPackChipTemplate(pack, record.templateId)) {
      added = Boolean(await TtApp.spawnSingleChipFromPack(pack, record.templateId))
    }
    if (!added) {
      toast.show(t('tabletop.failed_to_reset_entity'), 'error')
      return
    }
    await TtApp.removePackInstance(record.instanceId)
  }
  catch (error) {
    console.error('[Tabletop] Не удалось сбросить добавленную сущность:', error)
    toast.show(t('tabletop.failed_to_reset_entity'), 'error')
  }
  finally {
    busy.value = false
  }
}
</script>

<template>
  <UiDialog
    v-model="open"
    theme="tabletop"
    :title="t('tabletop.add_to_table')"
    style="width: min(760px, 96vw); max-height: 92vh"
  >
    <div class="add-entities">
      <section class="add-entities__added">
        <div class="add-entities__heading">
          <strong>{{ t('tabletop.added_entities') }}</strong>
          <span class="add-entities__count">{{ addedRecords.length }}</span>
        </div>
        <div v-if="addedRecords.length === 0" class="add-entities__empty">
          {{ t('tabletop.added_entities_empty') }}
        </div>
        <div v-else class="add-entities__added-list">
          <div
            v-for="record in addedRecords"
            :key="record.instanceId"
            class="add-entities__added-row"
          >
            <span class="add-entities__badge">{{ entityKindLabel(record.addedKind ?? 'pack') }}</span>
            <span class="add-entities__added-name">{{ record.name }}</span>
            <span v-if="record.templateKind" class="add-entities__meta">{{ record.templateKind }}</span>
            <span v-if="record.templateId" class="add-entities__meta">{{ packNameFor(record) }}</span>
            <div class="add-entities__row-actions">
              <UiButton
                theme="tabletop"
                size="sm"
                :disabled="busy"
                @click="resetAddedRecord(record)"
              >
                {{ t('tabletop.reset') }}
              </UiButton>
              <UiButton
                theme="tabletop"
                size="sm"
                variant="danger"
                :disabled="busy"
                @click="removeAddedRecord(record)"
              >
                {{ t('tabletop.delete') }}
              </UiButton>
            </div>
          </div>
        </div>
      </section>

      <div class="add-entities__filters">
        <label class="add-entities__search">
          <span class="add-entities__label">{{ t('tabletop.search_entities') }}</span>
          <input
            v-model="searchQuery"
            class="add-entities__search-input"
            type="search"
            :placeholder="t('tabletop.search_entities')"
          >
        </label>
        <UiSelect
          v-model="typeFilter"
          theme="tabletop"
          :label="t('tabletop.entity_type')"
          :options="typeOptions"
        />
      </div>

      <div class="add-entities__selection-bar">
        <UiButton
          theme="tabletop"
          size="sm"
          :disabled="busy || filteredOptions.length === 0"
          @click="selectAllFiltered"
        >
          {{ t('tabletop.select_all') }}
        </UiButton>
        <UiButton
          theme="tabletop"
          size="sm"
          :disabled="busy || selectedCount === 0"
          @click="clearSelection"
        >
          {{ t('tabletop.clear_selection') }}
        </UiButton>
        <span class="add-entities__selected-count">{{ selectedCount }}</span>
      </div>

      <div v-if="loading" class="add-entities__empty">
        {{ t('tabletop.loading_entities') }}
      </div>
      <div v-else-if="catalog.length === 0" class="add-entities__empty">
        {{ t('tabletop.no_saved_packs') }}
      </div>
      <div v-else-if="filteredOptions.length === 0" class="add-entities__empty">
        {{ t('tabletop.nothing_found') }}
      </div>
      <div v-else class="add-entities__list">
        <label
          v-for="option in filteredOptions"
          :key="option.key"
          class="add-entities__row"
          :class="{ 'add-entities__row--selected': isSelected(option.key) }"
        >
          <input
            type="checkbox"
            :checked="isSelected(option.key)"
            :disabled="busy"
            @change="toggleSelection(option.key)"
          >
          <span class="add-entities__badge">{{ entityKindLabel(option.kind) }}</span>
          <span class="add-entities__name">{{ option.name }}</span>
          <span v-if="option.kindLabel" class="add-entities__meta">{{ option.kindLabel }}</span>
          <span class="add-entities__meta add-entities__pack">{{ option.packName }}</span>
        </label>
      </div>

      <div class="add-entities__footer">
        <UiButton
          theme="tabletop"
          variant="primary"
          block
          :disabled="selectedCount === 0 || busy"
          @click="handleAddSelected"
        >
          {{ addButtonLabel }}
        </UiButton>
      </div>
    </div>
  </UiDialog>
</template>

<style scoped>
.add-entities {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.add-entities__added {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 180px;
  padding: 10px;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  background: color-mix(in srgb, var(--tt-surface) 84%, transparent);
}

.add-entities__heading {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: var(--text-sm);
}

.add-entities__count,
.add-entities__selected-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--tt-surface-hover);
  color: var(--tt-text-muted);
  font-size: var(--text-xs);
}

.add-entities__added-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow: auto;
}

.add-entities__added-row,
.add-entities__row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 4px 6px;
  border: 1px solid transparent;
  border-radius: var(--tt-radius-sm);
  color: var(--tt-text);
  font-size: var(--text-xs);
}

.add-entities__added-row {
  background: color-mix(in srgb, var(--tt-surface-hover) 55%, transparent);
}

.add-entities__added-name,
.add-entities__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}

.add-entities__name {
  flex: 1 1 160px;
  min-width: 0;
}

.add-entities__added-name {
  flex: 1 1 auto;
}

.add-entities__badge {
  flex: 0 0 auto;
  padding: 1px 6px;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  background: var(--tt-surface);
  color: var(--tt-text-muted);
  font-size: 10px;
  line-height: 16px;
  text-transform: uppercase;
}

.add-entities__meta {
  color: var(--tt-text-muted);
  white-space: nowrap;
}

.add-entities__pack {
  margin-left: auto;
  overflow: hidden;
  text-overflow: ellipsis;
}

.add-entities__row-actions {
  display: flex;
  gap: 6px;
  margin-left: auto;
}

.add-entities__filters {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 180px;
  align-items: end;
  gap: 10px;
}

.add-entities__search {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.add-entities__label {
  color: var(--tt-text-secondary);
  font-size: var(--text-sm);
}

.add-entities__search-input {
  box-sizing: border-box;
  width: 100%;
  padding: 9px 12px;
  color: var(--tt-text);
  background: var(--tt-input);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  outline: none;
}

.add-entities__search-input:focus {
  border-color: var(--tt-accent);
}

.add-entities__selection-bar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.add-entities__selection-bar .add-entities__selected-count {
  margin-left: auto;
}

.add-entities__list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 42vh;
  overflow: auto;
  padding: 4px;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
}

.add-entities__row {
  cursor: pointer;
}

.add-entities__row:hover {
  background: var(--tt-surface-hover);
}

.add-entities__row--selected {
  background: var(--tt-accent-soft);
  border-color: var(--tt-accent);
}

.add-entities__row input[type='checkbox'] {
  flex: 0 0 auto;
  margin: 0;
  accent-color: var(--tt-accent);
}

.add-entities__empty {
  padding: var(--space-md);
  color: var(--tt-text-muted);
  font-size: var(--text-xs);
  text-align: center;
}

.add-entities__footer {
  position: sticky;
  bottom: 0;
  padding-top: 4px;
  background: var(--tt-surface);
}
</style>
