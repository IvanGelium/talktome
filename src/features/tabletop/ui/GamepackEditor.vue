<script setup vapor lang="ts">
import type { DiceDieType, DiceGroup, DiceRollPreset } from '@/features/tabletop/types/dice'
import type { FieldPatternType, TabletopGamepack } from '@/features/tabletop/types/gamepack'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import UiToggle from '@/components/ui/UiToggle.vue'
import { createDefaultBackTemplate, createDefaultChipTemplate } from '@/features/tabletop/engine/chipsDefaults.ts'
import { ensureDefaultGamepacks } from '@/features/tabletop/engine/defaultPacks'
import { PackEditorApp } from '@/features/tabletop/engine/packEditor'
import { createDicePreset } from '@/features/tabletop/model/diceActions'
import { STANDARD_DICE_TYPES } from '@/features/tabletop/types/dice'
import { localeState, t } from '@/i18n'
import { tabletopDbService } from '@/services/db/apps/tabletopDb'
import { mediaDbService } from '@/services/db/mediaDb'
import ChipEditorPanel from './ChipEditorPanel.vue'

type EditorTab = 'scene' | 'chips' | 'backs' | 'dice'

const activeTab = ref<EditorTab>('scene')
const selectedChipTplId = ref<string | null>(null)
const selectedBackTplId = ref<string | null>(null)
const chipToSpawnId = ref<string>('')
const selectedDicePresetId = ref<string | null>(null)
const packs = ref<TabletopGamepack[]>([])
const selectedPackId = ref<string>('')
const deleteConfirmOpen = ref(false)
const pendingDeletePackId = ref('')

const canvasRef = ref<HTMLCanvasElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)

const patternOptions = computed(() => [
  {
    label: t('tabletop.stretch'),
    value: 'stretch',
  },
  {
    label: t('tabletop.tile'),
    value: 'tile',
  },
  {
    label: t('tabletop.cover'),
    value: 'cover',
  },
])

// Выбранное поле на сцене + его шаблон из библиотеки пака
const selectedSceneField = computed(() => {
  const { pack, selectedSceneFieldId } = PackEditorApp.state
  if (!pack || !selectedSceneFieldId)
    return null
  return pack.sceneFields.find(f => f.instanceId === selectedSceneFieldId) ?? null
})

const selectedFieldTemplate = computed(() => {
  const { pack } = PackEditorApp.state
  if (!pack || !selectedSceneField.value)
    return null
  return pack.fieldTemplates.find(t => t.id === selectedSceneField.value!.templateId) ?? null
})

// Выбранная фишка на сцене
const selectedSceneChip = computed(() => {
  const { pack, selectedSceneChipId } = PackEditorApp.state
  if (!pack || !selectedSceneChipId)
    return null
  return pack.sceneChips.find(c => c.instanceId === selectedSceneChipId) ?? null
})

const teamOptions = computed(() => {
  const teams = PackEditorApp.state.pack?.teams ?? []
  return [
    {
      label: t('tabletop.general_without_command'),
      value: '',
    },
    ...teams.map(t => ({ label: t.name, value: t.id })),
  ]
})

const chipTemplateOptions = computed(() => {
  const chips = PackEditorApp.state.pack?.chips ?? []
  return chips.map(c => ({ label: c.name, value: c.id }))
})

const packOptions = computed(() => packs.value.map(pack => ({
  label: `${pack.name || t('tabletop.untitled')}${pack.updatedAt
    ? ` · ${new Date(pack.updatedAt).toLocaleDateString(localeState.current)}`
    : ''}`,
  value: pack.id,
})))

const dicePresets = computed(() => PackEditorApp.state.pack?.dicePresets ?? [])

const selectedDicePreset = computed(() => dicePresets.value
  .find(preset => preset.id === selectedDicePresetId.value) ?? null)

const selectedChipTpl = computed({
  get: () => PackEditorApp.state.pack?.chips.find(c => c.id === selectedChipTplId.value) ?? null,
  set: () => {},
})

const selectedBackTpl = computed({
  get: () => PackEditorApp.state.pack?.chipBacks.find(b => b.id === selectedBackTplId.value) ?? null,
  set: () => {},
})

watch(activeTab, (tab) => {
  if (tab === 'scene') {
    setTimeout(() => {
      if (canvasRef.value)
        PackEditorApp.mount(canvasRef.value)
    }, 0)
  }
  else {
    PackEditorApp.unmount()
  }
})

async function refreshPackList() {
  packs.value = (await tabletopDbService.getAllPacks())
    .sort((a, b) => b.updatedAt - a.updatedAt)
  selectedPackId.value = PackEditorApp.state.pack?.id ?? ''
}

function resetEditorSelection() {
  selectedChipTplId.value = null
  selectedBackTplId.value = null
  selectedDicePresetId.value = null
  chipToSpawnId.value = ''
}

function handleNewPack() {
  PackEditorApp.openNew()
  selectedPackId.value = PackEditorApp.state.pack?.id ?? ''
  resetEditorSelection()
  activeTab.value = 'scene'
}

function openPackById(id: string) {
  const pack = packs.value.find(item => item.id === id)
  if (!pack)
    return
  PackEditorApp.openExisting(pack)
  selectedPackId.value = pack.id
  resetEditorSelection()
  activeTab.value = 'scene'
}

async function handleSavePack() {
  await PackEditorApp.saveCurrentPack()
  await refreshPackList()
}

function requestDeletePack() {
  const pack = PackEditorApp.state.pack
  if (!pack)
    return
  pendingDeletePackId.value = pack.id
  deleteConfirmOpen.value = true
}

async function confirmDeletePack() {
  const id = pendingDeletePackId.value
  deleteConfirmOpen.value = false
  pendingDeletePackId.value = ''
  if (!id)
    return
  await tabletopDbService.deletePack(id)
  await refreshPackList()
  resetEditorSelection()
  if (packs.value[0])
    openPackById(packs.value[0].id)
  else
    handleNewPack()
}

onMounted(async () => {
  await ensureDefaultGamepacks()
  await refreshPackList()
  if (!PackEditorApp.state.pack) {
    if (packs.value[0])
      openPackById(packs.value[0].id)
    else
      handleNewPack()
  }
  else {
    selectedPackId.value = PackEditorApp.state.pack.id
  }
  if (canvasRef.value && activeTab.value === 'scene') {
    PackEditorApp.mount(canvasRef.value)
  }
})

onUnmounted(() => {
  PackEditorApp.unmount()
})

function triggerFileUpload() {
  fileInputRef.value?.click()
}

async function onFileSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file || !PackEditorApp.state.pack)
    return

  const bitmap = await createImageBitmap(file)
  const aspect = bitmap.width / bitmap.height
  bitmap.close()

  const assetKey = `pack-field-${crypto.randomUUID()}`
  const cleanName = file.name.replace(/\.[^/.]+$/, '')
  await mediaDbService.saveAsset(assetKey, cleanName, 'app', file)

  const baseWidth = 20
  PackEditorApp.addFieldToScene(assetKey, cleanName, {
    x: baseWidth,
    y: Math.max(1, Math.round(baseWidth / aspect)),
  })
  input.value = ''
}

function updateFieldPattern(val: string) {
  if (selectedFieldTemplate.value) {
    selectedFieldTemplate.value.patternType = val as FieldPatternType
  }
}

function removeSceneField(instanceId: string) {
  if (!PackEditorApp.state.pack)
    return
  PackEditorApp.state.pack.sceneFields = PackEditorApp.state.pack.sceneFields.filter(
    f => f.instanceId !== instanceId,
  )
  if (PackEditorApp.state.selectedSceneFieldId === instanceId) {
    PackEditorApp.state.selectedSceneFieldId = null
  }
}

function handleSpawnChipToScene() {
  const targetId = chipToSpawnId.value || PackEditorApp.state.pack?.chips[0]?.id
  if (!targetId)
    return
  PackEditorApp.addChipToScene(targetId)
}

function removeSceneChip(instanceId: string) {
  if (!PackEditorApp.state.pack)
    return
  PackEditorApp.state.pack.sceneChips = PackEditorApp.state.pack.sceneChips.filter(
    c => c.instanceId !== instanceId,
  )
  if (PackEditorApp.state.selectedSceneChipId === instanceId) {
    PackEditorApp.state.selectedSceneChipId = null
  }
}

function getChipNameByTplId(tplId: string): string {
  return PackEditorApp.state.pack?.chips.find(c => c.id === tplId)?.name ?? t('tabletop.chip')
}

function getFieldNameByTplId(tplId: string): string {
  return PackEditorApp.state.pack?.fieldTemplates.find(f => f.id === tplId)?.name ?? t('tabletop.field')
}

function removeTeam(teamId: string) {
  if (!PackEditorApp.state.pack)
    return
  PackEditorApp.state.pack.teams = PackEditorApp.state.pack.teams.filter(t => t.id !== teamId)
}

function handleAddChipTpl() {
  if (!PackEditorApp.state.pack)
    return
  const chip = createDefaultChipTemplate(t('tabletop.chip_number', { number: (PackEditorApp.state.pack.chips.length + 1) }))
  PackEditorApp.state.pack.chips.push(chip)
  selectedChipTplId.value = chip.id
}

function handleRemoveChipTpl(id: string) {
  if (!PackEditorApp.state.pack)
    return
  PackEditorApp.state.pack.chips = PackEditorApp.state.pack.chips.filter(c => c.id !== id)
  if (selectedChipTplId.value === id)
    selectedChipTplId.value = null
}

function handleAddBackTpl() {
  if (!PackEditorApp.state.pack)
    return
  const back = createDefaultBackTemplate(t('tabletop.back_number', { number: (PackEditorApp.state.pack.chipBacks.length + 1) }))
  PackEditorApp.state.pack.chipBacks.push(back)
  selectedBackTplId.value = back.id
}

function handleRemoveBackTpl(id: string) {
  if (!PackEditorApp.state.pack)
    return
  PackEditorApp.state.pack.chipBacks = PackEditorApp.state.pack.chipBacks.filter(b => b.id !== id)
  if (selectedBackTplId.value === id)
    selectedBackTplId.value = null
}

function setRestrictToTeams(value: boolean) {
  if (PackEditorApp.state.pack)
    PackEditorApp.state.pack.restrictToTeams = value
}

function formatDiceFormula(groups: DiceGroup[], modifier = 0): string {
  const base = groups.map(group => `${group.count}d${group.die}`).join(' + ') || '0'
  if (!modifier)
    return base
  return modifier > 0
    ? `${base} + ${modifier}`
    : `${base} - ${Math.abs(modifier)}`
}

function handleAddDicePreset() {
  const pack = PackEditorApp.state.pack
  if (!pack)
    return
  pack.dicePresets ??= []
  const preset = createDicePreset(t('tabletop.preset_number', { number: (pack.dicePresets.length + 1) }), [
    { count: 1, die: 6 },
  ], 0)
  pack.dicePresets.push(preset)
  selectedDicePresetId.value = preset.id
}

function removeDicePreset(id: string) {
  const pack = PackEditorApp.state.pack
  if (!pack)
    return
  pack.dicePresets = (pack.dicePresets ?? []).filter(preset => preset.id !== id)
  if (selectedDicePresetId.value === id)
    selectedDicePresetId.value = null
}

function addDieToPreset(preset: DiceRollPreset, die: DiceDieType) {
  const group = preset.groups.find(item => item.die === die)
  if (group)
    group.count += 1
  else
    preset.groups.push({ count: 1, die })
}

function removeDiceGroup(preset: DiceRollPreset, index: number) {
  preset.groups.splice(index, 1)
}

function selectDicePreset(preset: DiceRollPreset) {
  selectedDicePresetId.value = preset.id
  if (activeTab.value !== 'dice')
    activeTab.value = 'dice'
}
</script>

<template>
  <div class="editor-layout">
    <aside v-if="PackEditorApp.state.pack" class="editor-sidebar">
      <!-- Библиотека сохранённых паков -->
      <div class="sidebar-section">
        <div class="section-header">
          <span class="section-title">{{ t('tabletop.my_packs') }}</span>
          <UiButton theme="tabletop" class="icon-button" :title="t('tabletop.new_pack')" @click="handleNewPack">
            <AppIcon name="plus" />
          </UiButton>
        </div>
        <div class="pack-picker-row">
          <UiSelect
            :model-value="selectedPackId"
            theme="tabletop"
            :options="packOptions"
            :placeholder="t('tabletop.select_pack')"
            @update:model-value="(value: string | number) => openPackById(String(value))"
          />
          <UiButton theme="tabletop" :title="t('tabletop.delete_selected_pack')" @click="requestDeletePack">
            ×
          </UiButton>
        </div>
      </div>

      <!-- Шапка: название и сохранение -->
      <div class="sidebar-section">
        <div class="section-header">
          <span class="section-title">{{ t('tabletop.gamepack') }}</span>
          <UiButton theme="tabletop" @click="handleSavePack">
            {{ t('tabletop.save') }}
          </UiButton>
        </div>
        <input
          v-model="PackEditorApp.state.pack.name"
          type="text"
          class="text-input"
          :placeholder="t('tabletop.pack_name')"
        >
        <input
          v-model="PackEditorApp.state.pack.description"
          type="text"
          class="text-input"
          :placeholder="t('tabletop.brief_description')"
        >
        <UiToggle
          theme="tabletop"
          :label="t('tabletop.only_for_pack_commands')"
          :description="t('tabletop.players_outside_of_teams_will_not_be_able_to_interact_with_the')"
          :model-value="Boolean(PackEditorApp.state.pack.restrictToTeams)"
          @update:model-value="setRestrictToTeams"
        />
      </div>

      <!-- Вкладки редактора -->
      <div class="tabs-bar">
        <button class="tab-btn" :class="{ active: activeTab === 'scene' }" @click="activeTab = 'scene'">
          {{ t('tabletop.scene') }}
        </button>
        <button class="tab-btn" :class="{ active: activeTab === 'chips' }" @click="activeTab = 'chips'">
          {{ t('tabletop.chips') }}{{ PackEditorApp.state.pack.chips.length }})
        </button>
        <button class="tab-btn" :class="{ active: activeTab === 'backs' }" @click="activeTab = 'backs'">
          {{ t('tabletop.card_backs') }}{{ PackEditorApp.state.pack.chipBacks.length }})
        </button>
        <button class="tab-btn" :class="{ active: activeTab === 'dice' }" @click="activeTab = 'dice'">
          {{ t('tabletop.dice_2') }}{{ dicePresets.length }})
        </button>
      </div>

      <!-- ВКЛАДКА 1: СЦЕНА ПАКА (Команды, поля, расстановка фишек) -->
      <template v-if="activeTab === 'scene'">
        <!-- Команды пака -->
        <div class="sidebar-section">
          <div class="section-header">
            <span class="section-title">{{ t('tabletop.teams') }}{{ PackEditorApp.state.pack.teams.length }})</span>
            <UiButton theme="tabletop" class="icon-button" @click="PackEditorApp.addTeam()">
              <AppIcon name="plus" />
            </UiButton>
          </div>

          <div v-if="PackEditorApp.state.pack.teams.length > 0" class="items-list">
            <div v-for="team in PackEditorApp.state.pack.teams" :key="team.id" class="team-row">
              <input v-model="team.color" type="color" class="color-picker">
              <input v-model="team.name" type="text" class="text-input">
              <UiToggle v-model="team.canDraw" theme="tabletop" :title="t('tabletop.the_team_can_draw')" />
              <button class="delete-btn" @click="removeTeam(team.id)">
                ×
              </button>
            </div>
          </div>
        </div>

        <!-- Поля на сцене -->
        <div class="sidebar-section">
          <div class="section-header">
            <span class="section-title">{{ t('tabletop.stage_fields') }}{{ PackEditorApp.state.pack.sceneFields.length }})</span>
            <UiButton theme="tabletop" class="icon-button" @click="triggerFileUpload">
              <AppIcon name="plus" />
            </UiButton>
            <input ref="fileInputRef" type="file" accept="image/*" class="hidden-input" @change="onFileSelected">
          </div>

          <div class="items-list">
            <div
              v-for="pf in PackEditorApp.state.pack.sceneFields"
              :key="pf.instanceId"
              class="list-item-row"
              :class="{ active: pf.instanceId === PackEditorApp.state.selectedSceneFieldId }"
              @click="PackEditorApp.state.selectedSceneFieldId = pf.instanceId; PackEditorApp.state.selectedSceneChipId = null"
            >
              <span class="item-name">{{ getFieldNameByTplId(pf.templateId) }}</span>
              <button class="delete-btn" @click.stop="removeSceneField(pf.instanceId)">
                ×
              </button>
            </div>
          </div>

          <!-- Настройки выбранного поля -->
          <div v-if="selectedSceneField && selectedFieldTemplate" class="sub-box">
            <UiSelect
              theme="tabletop"
              :model-value="selectedFieldTemplate.patternType"
              :options="patternOptions"
              @update:model-value="updateFieldPattern"
            />
            <div class="grid-2">
              <label class="control-group">
                <span class="control-label">X: {{ selectedSceneField.worldPos.x }}</span>
                <input v-model.number="selectedSceneField.worldPos.x" type="number" step="0.5" class="num-input">
              </label>
              <label class="control-group">
                <span class="control-label">Y: {{ selectedSceneField.worldPos.y }}</span>
                <input v-model.number="selectedSceneField.worldPos.y" type="number" step="0.5" class="num-input">
              </label>
            </div>
            <div class="grid-2">
              <label class="control-group">
                <span class="control-label">{{ t('tabletop.width') }}</span>
                <input v-model.number="selectedSceneField.size.x" type="number" min="1" class="num-input">
              </label>
              <label class="control-group">
                <span class="control-label">{{ t('tabletop.height') }}</span>
                <input v-model.number="selectedSceneField.size.y" type="number" min="1" class="num-input">
              </label>
            </div>

            <div class="grid-2">
              <label class="control-group">
                <span class="control-label">{{ t('tabletop.rotation') }}</span>
                <input v-model.number="selectedSceneField.rotation" type="number" step="15" class="num-input">
              </label>
              <label class="control-group">
                <span class="control-label">{{ t('tabletop.z_layer') }}</span>
                <input v-model.number="selectedSceneField.zIndex" type="number" class="num-input">
              </label>
            </div>
          </div>
        </div>

        <!-- Фишки на сцене -->
        <div class="sidebar-section">
          <span class="section-title">{{ t('tabletop.chips_on_stage') }}{{ PackEditorApp.state.pack.sceneChips.length }})</span>

          <div v-if="chipTemplateOptions.length > 0" class="spawn-row">
            <UiSelect v-model="chipToSpawnId" theme="tabletop" :options="chipTemplateOptions" :placeholder="t('tabletop.select_a_chip')" />
            <UiButton theme="tabletop" class="icon-button" @click="handleSpawnChipToScene">
              <AppIcon name="plus" />
            </UiButton>
          </div>

          <!-- Настройки выбранной на сцене фишки -->
          <div v-if="selectedSceneChip" class="sub-box">
            <div class="section-header">
              <span class="control-label">{{ getChipNameByTplId(selectedSceneChip.templateId) }}</span>
              <button class="delete-btn" @click="removeSceneChip(selectedSceneChip.instanceId)">
                ×
              </button>
            </div>

            <div class="grid-2">
              <label class="control-group">
                <span class="control-label">{{ t('tabletop.x_units') }}</span>
                <input v-model.number="selectedSceneChip.worldPos.x" type="number" step="0.5" class="num-input">
              </label>
              <label class="control-group">
                <span class="control-label">{{ t('tabletop.y_units') }}</span>
                <input v-model.number="selectedSceneChip.worldPos.y" type="number" step="0.5" class="num-input">
              </label>
            </div>

            <div class="control-group">
              <span class="control-label">{{ t('tabletop.rotation_2') }} {{ selectedSceneChip.rotation }}°</span>
              <UiSlider v-model="selectedSceneChip.rotation" theme="tabletop" :min="0" :max="360" :step="15" />
            </div>

            <div class="control-group">
              <span class="control-label">{{ t('tabletop.owner_s_team') }}</span>
              <UiSelect
                theme="tabletop"
                :model-value="selectedSceneChip.teamId ?? ''"
                :options="teamOptions"
                @update:model-value="(v: string) => (selectedSceneChip!.teamId = v || undefined)"
              />
            </div>

            <div class="row-between">
              <span class="control-label">{{ t('tabletop.starting_upside_down') }}</span>
              <UiToggle v-model="selectedSceneChip.isFlipped" theme="tabletop" />
            </div>

            <div class="row-between">
              <span class="control-label">{{ t('tabletop.gm_only_2') }}</span>
              <UiToggle v-model="selectedSceneChip.gmOnly" theme="tabletop" />
            </div>
          </div>
        </div>
      </template>

      <!-- ВКЛАДКА 2: БИБЛИОТЕКА ФИШЕК -->
      <template v-else-if="activeTab === 'chips'">
        <div class="sidebar-section">
          <div class="section-header">
            <span class="section-title">{{ t('tabletop.chip_templates') }}</span>
            <UiButton theme="tabletop" class="icon-button" @click="handleAddChipTpl">
              <AppIcon name="plus" />
            </UiButton>
          </div>

          <div class="items-list">
            <div
              v-for="ch in PackEditorApp.state.pack.chips"
              :key="ch.id"
              class="list-item-row"
              :class="{ active: ch.id === selectedChipTplId }"
              @click="selectedChipTplId = ch.id"
            >
              <span class="item-name">{{ ch.name }}</span>
              <button class="delete-btn" @click.stop="handleRemoveChipTpl(ch.id)">
                ×
              </button>
            </div>
          </div>
        </div>
      </template>

      <!-- ВКЛАДКА 3: БИБЛИОТЕКА РУБАШЕК -->
      <template v-else-if="activeTab === 'backs'">
        <div class="sidebar-section">
          <div class="section-header">
            <span class="section-title">{{ t('tabletop.card_back_templates') }}</span>
            <UiButton theme="tabletop" class="icon-button" @click="handleAddBackTpl">
              <AppIcon name="plus" />
            </UiButton>
          </div>

          <div class="items-list">
            <div
              v-for="bk in PackEditorApp.state.pack.chipBacks"
              :key="bk.id"
              class="list-item-row"
              :class="{ active: bk.id === selectedBackTplId }"
              @click="selectedBackTplId = bk.id"
            >
              <span class="item-name">{{ bk.name }} ({{ bk.aspectW }}×{{ bk.aspectH }})</span>
              <button class="delete-btn" @click.stop="handleRemoveBackTpl(bk.id)">
                ×
              </button>
            </div>
          </div>
        </div>
      </template>

      <!-- ВКЛАДКА 4: ПРЕСЕТЫ КУБИКОВ -->
      <template v-else-if="activeTab === 'dice'">
        <div class="sidebar-section">
          <div class="section-header">
            <span class="section-title">{{ t('tabletop.dice_presets') }}{{ dicePresets.length }})</span>
            <UiButton theme="tabletop" class="icon-button" :title="t('tabletop.new_preset')" @click="handleAddDicePreset">
              <AppIcon name="plus" />
            </UiButton>
          </div>
          <div v-if="dicePresets.length > 0" class="items-list">
            <div
              v-for="preset in dicePresets"
              :key="preset.id"
              class="list-item-row"
              :class="{ active: preset.id === selectedDicePresetId }"
              @click="selectDicePreset(preset)"
            >
              <span class="item-name">{{ preset.name }}</span>
              <button class="delete-btn" @click.stop="removeDicePreset(preset.id)">
                ×
              </button>
            </div>
          </div>
          <div v-else class="empty-stage dice-empty">
            {{ t('tabletop.add_a_preset_so_players_can_roll_it_on_the_table') }}
          </div>

          <div v-if="selectedDicePreset" class="sub-box">
            <label class="control-group">
              <span class="control-label">{{ t('tabletop.title') }}</span>
              <input v-model="selectedDicePreset.name" type="text" class="text-input">
            </label>
            <label class="control-group">
              <span class="control-label">{{ t('tabletop.modifier') }}</span>
              <input v-model.number="selectedDicePreset.modifier" type="number" class="num-input">
            </label>
            <div v-if="selectedDicePreset.groups.length > 0" class="dice-groups">
              <div v-for="(group, index) in selectedDicePreset.groups" :key="`${group.die}:${index}`" class="dice-group-row">
                <input v-model.number="group.count" type="number" min="1" max="20" class="num-input">
                <span>d{{ group.die }}</span>
                <button class="delete-btn" :title="t('tabletop.remove_die')" @click="removeDiceGroup(selectedDicePreset, index)">
                  ×
                </button>
              </div>
            </div>
            <div class="dice-add-grid">
              <button
                v-for="die in STANDARD_DICE_TYPES"
                :key="String(die)"
                type="button"
                class="die-btn"
                @click="addDieToPreset(selectedDicePreset, die)"
              >
                +d{{ die }}
              </button>
            </div>
            <div class="control-label">
              {{ t('tabletop.formula') }} {{ formatDiceFormula(selectedDicePreset.groups, selectedDicePreset.modifier ?? 0) }}
            </div>
          </div>
        </div>
      </template>
    </aside>

    <!-- Правая рабочая область -->
    <main class="editor-viewport">
      <canvas v-if="activeTab === 'scene'" ref="canvasRef" class="editor-canvas" />

      <ChipEditorPanel
        v-else-if="activeTab === 'chips' && selectedChipTpl"
        v-model:chip="selectedChipTpl"
        mode="chip"
        :available-backs="PackEditorApp.state.pack?.chipBacks"
      />

      <ChipEditorPanel
        v-else-if="activeTab === 'backs' && selectedBackTpl"
        v-model:back="selectedBackTpl"
        mode="back"
      />

      <div v-else-if="activeTab === 'dice'" class="dice-preview-stage">
        <div v-if="dicePresets.length === 0" class="empty-stage">
          {{ t('tabletop.no_dice_presets') }}
        </div>
        <template v-else>
          <div v-for="preset in dicePresets" :key="preset.id" class="dice-preview-card">
            <strong>{{ preset.name }}</strong>
            <span>{{ formatDiceFormula(preset.groups, preset.modifier ?? 0) }}</span>
          </div>
        </template>
      </div>
      <div v-else class="empty-stage">
        {{ t('tabletop.select_or_create_an_element_on_the_left') }}
      </div>
    </main>
    <UiDialog
      v-model="deleteConfirmOpen"
      theme="tabletop"
      :title="t('tabletop.delete_the_game_set')"
    >
      <div class="delete-pack-confirm">
        <p>
          {{ t('tabletop.delete_2') }}{{ PackEditorApp.state.pack?.name || t('tabletop.untitled') }}{{ t('tabletop.this_action_cannot_be_undone') }}
        </p>
        <div class="delete-pack-confirm__actions">
          <UiButton theme="tabletop" @click="deleteConfirmOpen = false">
            {{ t('settings.footer.cancel') }}
          </UiButton>
          <UiButton theme="tabletop" variant="primary" @click="confirmDeletePack">
            {{ t('tabletop.delete') }}
          </UiButton>
        </div>
      </div>
    </UiDialog>
  </div>
</template>

<style scoped>
.editor-layout {
  display: flex;
  width: 100%;
  height: 100%;
  background-color: var(--tt-bg);
  color: var(--tt-text);
}

.editor-sidebar {
  width: 300px;
  flex-shrink: 0;
  background-color: var(--tt-surface);
  border-right: 1px solid var(--tt-border);
  padding: var(--space-md);
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  overflow-y: auto;
}

.sidebar-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding-bottom: var(--space-sm);
  border-bottom: 1px solid var(--tt-border);
}

.section-header,
.row-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-title {
  font-size: var(--text-xs);
  font-weight: 600;
  text-transform: uppercase;
  color: var(--tt-text-secondary);
}

.tabs-bar {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-xs);
  padding: var(--space-xs);
  background-color: var(--tt-bg);
  border-radius: var(--tt-radius-sm);
  border: 1px solid var(--tt-border);
}

.tab-btn {
  padding: var(--space-xs);
  font-size: var(--text-xs);
  color: var(--tt-text-secondary);
  background: transparent;
  border: none;
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.tab-btn.active {
  background-color: var(--tt-surface);
  color: var(--tt-accent);
  font-weight: 600;
  box-shadow: var(--tt-shadow-sm);
}

.text-input,
.num-input {
  width: 100%;
  padding: var(--space-xs) var(--space-sm);
  font-size: var(--text-xs);
  color: var(--tt-text);
  background-color: var(--tt-input);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.items-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.pack-picker-row,
.team-row,
.spawn-row {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.color-picker {
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  padding: 0;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  background: var(--tt-input);
  cursor: pointer;
}

.list-item-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-xs) var(--space-sm);
  font-size: var(--text-xs);
  border-radius: var(--tt-radius-sm);
  border: 1px solid transparent;
  cursor: pointer;
}

.list-item-row:hover {
  background-color: var(--tt-surface-hover);
}

.list-item-row.active {
  background-color: var(--tt-accent-soft);
  color: var(--tt-accent);
  border-color: var(--tt-accent);
}

.item-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.delete-btn {
  background: transparent;
  border: none;
  color: var(--tt-danger);
  font-size: var(--text-md);
  cursor: pointer;
}

.sub-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-sm);
  background-color: var(--tt-bg);
  border-radius: var(--tt-radius-sm);
  border: 1px solid var(--tt-border);
}

.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
}

.control-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.control-label {
  font-size: var(--text-xs);
  color: var(--tt-text-secondary);
}

.hidden-input {
  display: none;
}

.editor-viewport {
  flex: 1;
  position: relative;
  overflow: hidden;
  display: flex;
}

.editor-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
}

.dice-groups {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.dice-group-row {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  font-size: var(--text-sm);
}

.dice-add-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-xs);
}

.die-btn {
  padding: var(--space-xs);
  font-size: var(--text-xs);
  color: var(--tt-text);
  background-color: var(--tt-input);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.die-btn:hover {
  border-color: var(--tt-accent);
}

.dice-empty {
  min-height: 0;
  padding: var(--space-sm);
  text-align: center;
}

.dice-preview-stage {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: var(--space-md);
  padding: var(--space-lg);
}

.dice-preview-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  min-width: 150px;
  padding: var(--space-md);
  background-color: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
}

.delete-pack-confirm {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.delete-pack-confirm__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
}

.empty-stage {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--text-sm);
  color: var(--tt-text-muted);
}
</style>
