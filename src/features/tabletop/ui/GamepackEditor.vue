<script setup vapor lang="ts">
import type { ChipSideConfig } from '@/features/tabletop/types/chipEditor'
import type { DiceDieType, DiceGroup, DiceRollPreset } from '@/features/tabletop/types/dice'
import type { ChipTemplateConfigPatch, ChipTemplateDef, GamepackChipTemplate, GamepackDeck, GamepackPalette, TabletopGamepack } from '@/features/tabletop/types/gamepack'
import { computed, onMounted, ref, watch } from 'vue'
import { buildChipSideSvg } from '@/features/tabletop/engine/chipBaker'
import { createDefaultSideConfig } from '@/features/tabletop/engine/chipsDefaults'
import { ensureReferenceGamepacks } from '@/features/tabletop/engine/referencePacks'
import { createDicePreset } from '@/features/tabletop/model/diceActions'
import { CHIP_LIGHT_DEFAULT } from '@/features/tabletop/model/dungeon'
import { createEmptyGamepack } from '@/features/tabletop/model/packFactory'
import { diffTemplatePatch, formatVariantName, generateVariantsForDeck, getSortedDeckVariants, getTemplateChain, getTemplateVariables, getVariantCombinations, isLocalizedPackValue, mergeTemplateConfig, resolveTemplate, resolveVariant, selectLocalizedText } from '@/features/tabletop/model/packTemplates'
import { STANDARD_DICE_TYPES } from '@/features/tabletop/types/dice'
import { localeState, t } from '@/i18n'
import { tabletopDbService } from '@/services/db/apps/tabletopDb'
import PackSceneEditor from './PackSceneEditor.vue'
import TemplateSideEditor from './TemplateSideEditor.vue'

type SelectionKind = 'pack' | 'scene' | 'template' | 'deck' | 'palette' | 'teams' | 'dice'

const packs = ref<TabletopGamepack[]>([])
const pack = ref<TabletopGamepack | null>(null)
const selectedPackId = ref('')
const selection = ref<{ kind: SelectionKind, id?: string }>({ kind: 'pack' })
const confirmMessage = ref<string | null>(null)
let confirmCallback: (() => void | Promise<void>) | null = null
const generatorOpen = ref(false)
const generatorTemplateId = ref('')
const generatorAxes = ref<Record<string, string>>({})
const generatorNamePattern = ref('{{template}} {{values}}')
const newPaletteKey = ref('')

const selectedTemplate = computed(() => selection.value.kind === 'template' && pack.value
  ? pack.value.templates.find(item => item.id === selection.value.id) ?? null
  : null)
const selectedDeck = computed(() => selection.value.kind === 'deck' && pack.value
  ? pack.value.decks.find(item => item.id === selection.value.id) ?? null
  : null)
const selectedPalette = computed(() => selection.value.kind === 'palette' && pack.value
  ? pack.value.palettes.find(item => item.id === selection.value.id) ?? null
  : null)
const selectedDicePresetId = ref<string | null>(null)
const dicePresets = computed(() => pack.value?.dicePresets ?? [])
const selectedDicePreset = computed(() => dicePresets.value.find(preset => preset.id === selectedDicePresetId.value) ?? null)

const localeOptions = computed(() => localeState.locales.map(item => ({ value: item.locale, label: item.name })))

interface TemplateRow { template: ChipTemplateDef, depth: number }
const templateRows = computed<TemplateRow[]>(() => {
  const list = pack.value?.templates ?? []
  const rows: TemplateRow[] = []
  const seen = new Set<string>()
  const walk = (parentId: string | null, depth: number) => {
    for (const template of list.filter(item => (item.parentId ?? null) === parentId)) {
      if (seen.has(template.id))
        continue
      seen.add(template.id)
      rows.push({ template, depth })
      walk(template.id, depth + 1)
    }
  }
  walk(null, 0)
  for (const template of list) {
    if (!seen.has(template.id))
      rows.push({ template, depth: 0 })
  }
  return rows
})

function svgFor(config: ChipSideConfig, aspectW: number, aspectH: number): string {
  try {
    return buildChipSideSvg(config, aspectW, aspectH, false)
  }
  catch {
    return ''
  }
}

const templatePreviews = computed<Record<string, string>>(() => {
  const current = pack.value
  if (!current)
    return {}
  const result: Record<string, string> = {}
  for (const template of current.templates) {
    const resolved = resolveTemplate(current, template.id, { paletteId: current.palettes[0]?.id })
    if (resolved)
      result[template.id] = svgFor(resolved.config.front, resolved.config.aspectW, resolved.config.aspectH)
  }
  return result
})

const deckVariantRows = computed(() => {
  const current = pack.value
  const deck = selectedDeck.value
  if (!current || !deck)
    return []
  const sorted = getSortedDeckVariants(current, deck.id)
  return sorted.map((variant) => {
    const resolved = resolveVariant(current, variant.id, { paletteId: deck.paletteId })
    return {
      variant,
      valuesText: Object.entries(variant.values).map(([key, value]) => `${key}: ${selectLocalizedText(value, current.meta.locale ?? undefined)}`).join(', '),
      preview: resolved
        ? svgFor(resolved.config.front, resolved.config.aspectW, resolved.config.aspectH)
        : '',
    }
  })
})

const generatorVariables = computed(() => {
  const current = pack.value
  if (!current || !generatorTemplateId.value)
    return []
  return getTemplateVariables(current, generatorTemplateId.value)
})

const generatorCombinations = computed(() => {
  const current = pack.value
  if (!current || !generatorTemplateId.value)
    return []
  return getVariantCombinations(current, generatorTemplateId.value, generatorAxes.value)
})

const generatorCombinationCount = computed(() => generatorCombinations.value.length)

const generatorSampleRows = computed(() => {
  const current = pack.value
  const template = current?.templates.find(item => item.id === generatorTemplateId.value)
  if (!template)
    return []
  return generatorCombinations.value.slice(0, 4).map(values => ({
    name: formatVariantName(template.name, values, generatorNamePattern.value),
    valuesText: Object.entries(values).map(([key, value]) => `${key}: ${value}`).join(', '),
  }))
})

const templatePreview = computed(() => {
  const current = pack.value
  const template = selectedTemplate.value
  if (!current || !template)
    return ''
  return templatePreviews.value[template.id] ?? ''
})

const selectedTemplateResolved = computed(() => {
  const current = pack.value
  const template = selectedTemplate.value
  if (!current || !template)
    return null
  return resolveTemplate(current, template.id, { paletteId: current.palettes[0]?.id })
})

const selectedTemplateEffectiveVariables = computed(() => {
  const current = pack.value
  const template = selectedTemplate.value
  if (!current || !template)
    return []
  return getTemplateVariables(current, template.id)
})

const effectiveVariablesSignature = computed(() => {
  const current = pack.value
  const template = selectedTemplate.value
  if (!current || !template)
    return ''
  return JSON.stringify(getTemplateVariables(current, template.id))
})

const firstPaletteSignature = computed(() => JSON.stringify(pack.value?.palettes[0]?.values ?? {}))

function resolvedValueText(key: string): string {
  const value = selectedTemplateResolved.value?.variableValues?.[key]
  if (value === undefined)
    return '—'
  return selectLocalizedText(value, localeState.current)
}

const parentOptions = computed(() => {
  const current = pack.value
  const template = selectedTemplate.value
  if (!current || !template)
    return []
  return current.templates.filter((candidate) => {
    if (candidate.id === template.id)
      return false
    return !getTemplateChain(current, candidate.id).some(item => item.id === template.id)
  })
})

const sideTab = ref<'front' | 'back'>('front')
const sideDraft = ref<GamepackChipTemplate | null>(null)
const sideDraftBase = ref('')

function templateConfigView(resolved: GamepackChipTemplate) {
  return {
    aspectW: resolved.config.aspectW,
    aspectH: resolved.config.aspectH,
    scale: resolved.config.scale,
    ...(resolved.config.light
      ? { light: resolved.config.light }
      : {}),
    front: resolved.config.front,
    ...(resolved.backConfig
      ? { back: resolved.backConfig }
      : {}),
  }
}

function resetSideDraft() {
  const current = pack.value
  const template = selectedTemplate.value
  if (!current || !template) {
    sideDraft.value = null
    sideDraftBase.value = ''
    return
  }
  const resolved = resolveTemplate(current, template.id, { paletteId: current.palettes[0]?.id })
  if (!resolved) {
    sideDraft.value = null
    sideDraftBase.value = ''
    return
  }
  const draft = JSON.parse(JSON.stringify(resolved)) as GamepackChipTemplate
  sideDraft.value = draft
  sideDraftBase.value = JSON.stringify(templateConfigView(draft))
  sideTab.value = 'front'
}

watch(selectedTemplate, (next, previous) => {
  if (previous && sideDraft.value && sideDraftBase.value && pack.value?.templates.includes(previous))
    applySideDraftFor(previous)
  resetSideDraft()
})

watch(() => selectedTemplate.value?.isTwoSided, (isTwoSided) => {
  if (isTwoSided && sideDraft.value && !sideDraft.value.backConfig)
    sideDraft.value.backConfig = createDefaultSideConfig('card_rect')
})

const sideDraftDirty = computed(() => {
  const draft = sideDraft.value
  if (!draft)
    return false
  return JSON.stringify(templateConfigView(draft)) !== sideDraftBase.value
})

watch([
  effectiveVariablesSignature,
  firstPaletteSignature,
  () => selectedTemplate.value?.parentId ?? '',
], () => {
  if (sideDraft.value && !sideDraftDirty.value)
    resetSideDraft()
})

function selectSideTab(tab: 'front' | 'back') {
  if (tab === 'back' && sideDraft.value && !sideDraft.value.backConfig)
    sideDraft.value.backConfig = createDefaultSideConfig('card_rect')
  sideTab.value = tab
}

function applySideDraftFor(template: ChipTemplateDef) {
  const draft = sideDraft.value
  if (!draft || !sideDraftBase.value)
    return
  const baseView = JSON.parse(sideDraftBase.value) as ReturnType<typeof templateConfigView>
  const diff = diffTemplatePatch(baseView, templateConfigView(draft)) as ChipTemplateConfigPatch | undefined
  if (diff)
    template.config = mergeTemplateConfig(template.config, diff) as ChipTemplateConfigPatch
}

function applySideDraft() {
  const template = selectedTemplate.value
  if (!template)
    return
  applySideDraftFor(template)
  resetSideDraft()
}

function toggleDraftLight(event: Event) {
  const draft = sideDraft.value
  if (!draft)
    return
  const checked = (event.target as HTMLInputElement).checked
  if (checked)
    draft.config.light = draft.config.light ?? { ...CHIP_LIGHT_DEFAULT, enabled: true }
  else if (draft.config.light)
    draft.config.light.enabled = false
}

function renderError(error: unknown) {
  console.error('[PackEditorV2]', error)
}

async function refreshPackList() {
  packs.value = (await tabletopDbService.getAllPacks())
    .filter(item => item.schemaVersion === 2)
    .sort((a, b) => b.updatedAt - a.updatedAt)
}

function loadPackById(id: string) {
  const found = packs.value.find(item => item.id === id)
  if (!found)
    return
  pack.value = JSON.parse(JSON.stringify(found)) as TabletopGamepack
  selectedPackId.value = found.id
  selection.value = { kind: 'pack' }
}

function newPack() {
  const created = createEmptyGamepack()
  created.name = t('tabletop.new_game_pack')
  pack.value = created
  selectedPackId.value = ''
  selection.value = { kind: 'pack' }
}

function select(kind: SelectionKind, id?: string) {
  selection.value = {
    kind,
    ...(id
      ? { id }
      : {}),
  }
}

function selectPackById() {
  if (selectedPackId.value)
    loadPackById(selectedPackId.value)
}

async function savePack() {
  const current = pack.value
  if (!current)
    return
  if (selectedTemplate.value && sideDraftDirty.value)
    applySideDraft()
  try {
    current.updatedAt = Date.now()
    await tabletopDbService.savePack(current)
    await refreshPackList()
    const saved = packs.value.find(item => item.id === current.id)
    if (saved)
      pack.value = JSON.parse(JSON.stringify(saved)) as TabletopGamepack
    selectedPackId.value = current.id
  }
  catch (error) {
    renderError(error)
  }
}

function requestConfirmation(message: string, callback: () => void | Promise<void>) {
  confirmMessage.value = message
  confirmCallback = callback
}

function cancelConfirmation() {
  confirmMessage.value = null
  confirmCallback = null
}

async function acceptConfirmation() {
  const callback = confirmCallback
  confirmMessage.value = null
  confirmCallback = null
  if (callback)
    await callback()
}

function deletePack() {
  const current = pack.value
  if (!current)
    return
  requestConfirmation(`${t('tabletop.delete_the_game_set')} ${current.name || t('tabletop.untitled')}?`, async () => {
    try {
      await tabletopDbService.deletePack(current.id)
      await refreshPackList()
      if (packs.value[0])
        loadPackById(packs.value[0].id)
      else
        newPack()
    }
    catch (error) {
      renderError(error)
    }
  })
}

function addTemplate(parentId?: string) {
  const current = pack.value
  if (!current)
    return
  const front = createDefaultSideConfig('circle')
  const template: ChipTemplateDef = {
    id: crypto.randomUUID(),
    name: t('tabletop.pack_template_new_name'),
    entityType: 'chip',
    kind: 'chip',
    isTwoSided: false,
    canTakeToHand: true,
    recommendedHandSize: 6,
    config: parentId
      ? {}
      : {
          aspectW: 1,
          aspectH: 1,
          scale: 1,
          front,
        },
    ...(parentId
      ? { parentId }
      : {}),
    variables: [],
  }
  current.templates.push(template)
  select('template', template.id)
}

function addDeck() {
  const current = pack.value
  if (!current)
    return
  const deck: GamepackDeck = {
    id: crypto.randomUUID(),
    name: t('tabletop.pack_new_deck'),
    variantIds: [],
  }
  current.decks.push(deck)
  select('deck', deck.id)
}

function addPalette() {
  const current = pack.value
  if (!current)
    return
  const palette: GamepackPalette = {
    id: crypto.randomUUID(),
    name: t('tabletop.pack_new_palette'),
    values: { paper: '#ffffff', ink: '#1e293b', primary: '#dc2626' },
  }
  current.palettes.push(palette)
  select('palette', palette.id)
}

function addPaletteValue() {
  const palette = selectedPalette.value
  if (!palette)
    return
  const key = newPaletteKey.value.trim()
  if (!key || key in palette.values)
    return
  palette.values[key] = '#ffffff'
  newPaletteKey.value = ''
}

function removePaletteValue(key: string) {
  const palette = selectedPalette.value
  if (palette)
    delete palette.values[key]
}

function addTeam() {
  const current = pack.value
  if (!current)
    return
  current.teams.push({
    id: crypto.randomUUID(),
    name: t('tabletop.new_team'),
    color: '#3b6ea5',
    canDraw: true,
  })
}

function removeTeam(id: string) {
  const current = pack.value
  if (current)
    current.teams = current.teams.filter(team => team.id !== id)
}

function formatDiceFormula(groups: DiceGroup[], modifier = 0): string {
  const base = groups.map(group => `${group.count}d${group.die}`).join(' + ') || '0'
  if (!modifier)
    return base
  return modifier > 0
    ? `${base} + ${modifier}`
    : `${base} - ${Math.abs(modifier)}`
}

function addDicePreset() {
  const current = pack.value
  if (!current)
    return
  current.dicePresets ??= []
  const preset = createDicePreset(t('tabletop.preset_number', { number: current.dicePresets.length + 1 }), [
    { count: 1, die: 6 },
  ], 0)
  current.dicePresets.push(preset)
  selectedDicePresetId.value = preset.id
}

function removeDicePreset(id: string) {
  const current = pack.value
  if (!current)
    return
  current.dicePresets = (current.dicePresets ?? []).filter(preset => preset.id !== id)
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

function removeTemplate() {
  const current = pack.value
  const template = selectedTemplate.value
  if (!current || !template)
    return
  requestConfirmation(`${t('tabletop.delete')} «${template.name}»?`, () => {
    const childIds = current.templates.filter(item => item.parentId === template.id).map(item => item.id)
    current.templates = current.templates.filter(item => item.id !== template.id)
    for (const child of current.templates) {
      if (childIds.includes(child.id))
        child.parentId = template.parentId
    }
    const removedVariants = new Set(current.variants.filter(item => item.templateId === template.id).map(item => item.id))
    current.variants = current.variants.filter(item => !removedVariants.has(item.id))
    for (const deck of current.decks)
      deck.variantIds = deck.variantIds.filter(id => !removedVariants.has(id))
    select('pack')
  })
}

function onParentChange(event: Event) {
  const template = selectedTemplate.value
  if (!template)
    return
  const value = (event.target as HTMLSelectElement).value
  if (value)
    template.parentId = value
  else
    delete template.parentId
}

function onLocaleChange(event: Event) {
  if (!pack.value)
    return
  const value = (event.target as HTMLSelectElement).value
  pack.value.meta.locale = value || null
}

function onPlayersChange(field: 'min' | 'max', event: Event) {
  if (!pack.value)
    return
  const value = Number((event.target as HTMLInputElement).value)
  if (!Number.isFinite(value))
    return
  const players = pack.value.meta.players ?? { min: 1, max: 4 }
  pack.value.meta.players = {
    ...players,
    [field]: Math.max(0, Math.min(100, Math.round(value))),
  }
}

function onTagsChange(event: Event) {
  if (!pack.value)
    return
  pack.value.meta.tags = (event.target as HTMLInputElement).value.split(',').map(tag => tag.trim()).filter(Boolean)
}

function addVariable() {
  const template = selectedTemplate.value
  if (!template)
    return
  template.variables ??= []
  template.variables.push({ key: `var${template.variables.length + 1}`, type: 'text', defaultValue: '' })
}

function removeVariable(index: number) {
  const template = selectedTemplate.value
  if (!template?.variables)
    return
  template.variables.splice(index, 1)
}

function variableDefaultText(value: unknown): string {
  if (isLocalizedPackValue(value))
    return selectLocalizedText(value, localeState.current)
  return value === undefined || value === null
    ? ''
    : String(value)
}

function setVariableDefault(variable: ChipTemplateDef['variables'] extends Array<infer T> | undefined ? T : never, event: Event) {
  const text = (event.target as HTMLInputElement).value
  if (variable.type === 'number') {
    variable.defaultValue = Number.isFinite(Number(text))
      ? Number(text)
      : 0
    return
  }
  if (isLocalizedPackValue(variable.defaultValue))
    variable.defaultValue = { ...variable.defaultValue, universal: text }
  else
    variable.defaultValue = text
}

function deckPaletteChange(event: Event) {
  const deck = selectedDeck.value
  if (!deck)
    return
  const value = (event.target as HTMLSelectElement).value
  if (value)
    deck.paletteId = value
  else
    delete deck.paletteId
  const current = pack.value
  if (!current)
    return
  for (const variantId of deck.variantIds) {
    const variant = current.variants.find(item => item.id === variantId)
    if (variant) {
      if (value)
        variant.paletteId = value
      else
        delete variant.paletteId
    }
  }
}

function openGenerator() {
  if (!pack.value)
    return
  generatorOpen.value = true
  if (!generatorTemplateId.value || !pack.value.templates.some(item => item.id === generatorTemplateId.value))
    generatorTemplateId.value = pack.value.templates.find(item => item.parentId)?.id ?? pack.value.templates[0]?.id ?? ''
  generatorAxes.value = {}
  generatorNamePattern.value = '{{template}} {{values}}'
}

function setGeneratorTemplate(event: Event) {
  generatorTemplateId.value = (event.target as HTMLSelectElement).value
  generatorAxes.value = {}
}

function setGeneratorAxis(key: string, event: Event) {
  generatorAxes.value = { ...generatorAxes.value, [key]: (event.target as HTMLInputElement).value }
}

function generateVariants() {
  const current = pack.value
  const deck = selectedDeck.value
  if (!current || !deck || !generatorTemplateId.value)
    return
  const existingOrders = deck.variantIds
    .map(id => current.variants.find(item => item.id === id)?.sortOrder ?? 0)
  const nextSortOrder = Math.max(0, ...existingOrders) + 1
  generateVariantsForDeck(current, deck.id, generatorTemplateId.value, generatorAxes.value, {
    sortStart: nextSortOrder,
    sortStep: 1,
    namePattern: generatorNamePattern.value,
    paletteId: deck.paletteId ?? null,
  })
  generatorOpen.value = false
  generatorAxes.value = {}
}

onMounted(async () => {
  try {
    await ensureReferenceGamepacks()
    await refreshPackList()
    if (packs.value[0])
      loadPackById(packs.value[0]!.id)
    else
      newPack()
  }
  catch (error) {
    renderError(error)
  }
})
</script>

<template>
  <div class="pack-editor">
    <aside class="pack-sidebar">
      <div class="pack-sidebar__head">
        <span class="section-title">{{ t('tabletop.gamepack') }}</span>
        <button type="button" class="icon-btn" :title="t('tabletop.new_pack')" @click="newPack">
          +
        </button>
      </div>
      <select class="pack-select" :value="selectedPackId" @change="selectedPackId = ($event.target as HTMLSelectElement).value; selectPackById()">
        <option value="">
          {{ t('tabletop.select_pack') }}
        </option>
        <option v-for="item in packs" :key="item.id" :value="item.id">
          {{ item.name || t('tabletop.untitled') }}
        </option>
      </select>
      <div v-if="pack" class="pack-actions">
        <button type="button" class="primary-btn" @click="savePack">
          {{ t('tabletop.save') }}
        </button>
        <button type="button" class="ghost-btn" @click="deletePack">
          {{ t('tabletop.delete') }}
        </button>
      </div>

      <nav v-if="pack" class="explorer">
        <button type="button" class="explorer__node" :class="{ active: selection.kind === 'pack' }" @click="select('pack')">
          {{ t('tabletop.pack_overview') }}
        </button>
        <button type="button" class="explorer__node" :class="{ active: selection.kind === 'scene' }" @click="select('scene')">
          {{ t('tabletop.pack_scene') }}
        </button>
        <button type="button" class="explorer__node" :class="{ active: selection.kind === 'teams' }" @click="select('teams')">
          {{ t('tabletop.pack_teams') }} · {{ pack.teams.length }}
        </button>
        <button type="button" class="explorer__node" :class="{ active: selection.kind === 'dice' }" @click="select('dice')">
          {{ t('tabletop.pack_dice_presets') }} · {{ dicePresets.length }}
        </button>

        <div class="explorer__section">
          <div class="explorer__title">
            <span>{{ t('tabletop.pack_templates') }} · {{ pack.templates.length }}</span>
            <button type="button" class="icon-btn" :title="t('tabletop.pack_template_add')" @click="addTemplate()">
              +
            </button>
          </div>
          <button
            v-for="row in templateRows"
            :key="row.template.id"
            type="button"
            class="explorer__node explorer__template"
            :class="{ active: selection.kind === 'template' && selection.id === row.template.id }"
            :style="{ paddingLeft: `${8 + row.depth * 14}px` }"
            @click="select('template', row.template.id)"
          >
            <span class="micro-preview" v-html="templatePreviews[row.template.id]" />
            <span class="explorer__name">{{ row.template.name || '—' }}</span>
            <span v-if="row.template.isTwoSided" class="badge">2</span>
          </button>
          <p v-if="pack.templates.length === 0" class="explorer__empty">
            {{ t('tabletop.pack_templates_empty') }}
          </p>
        </div>

        <div class="explorer__section">
          <div class="explorer__title">
            <span>{{ t('tabletop.pack_decks') }} · {{ pack.decks.length }}</span>
            <button type="button" class="icon-btn" :title="t('tabletop.pack_deck_add')" @click="addDeck">
              +
            </button>
          </div>
          <button
            v-for="deck in pack.decks"
            :key="deck.id"
            type="button"
            class="explorer__node"
            :class="{ active: selection.kind === 'deck' && selection.id === deck.id }"
            @click="select('deck', deck.id)"
          >
            <span class="explorer__name">{{ deck.name }}</span>
            <span class="badge">{{ deck.variantIds.length }}</span>
          </button>
          <p v-if="pack.decks.length === 0" class="explorer__empty">
            {{ t('tabletop.pack_decks_empty') }}
          </p>
        </div>

        <div class="explorer__section">
          <div class="explorer__title">
            <span>{{ t('tabletop.pack_palettes') }} · {{ pack.palettes.length }}</span>
            <button type="button" class="icon-btn" :title="t('tabletop.pack_palette_add')" @click="addPalette">
              +
            </button>
          </div>
          <button
            v-for="palette in pack.palettes"
            :key="palette.id"
            type="button"
            class="explorer__node"
            :class="{ active: selection.kind === 'palette' && selection.id === palette.id }"
            @click="select('palette', palette.id)"
          >
            <span class="explorer__name">{{ palette.name }}</span>
          </button>
        </div>
      </nav>
    </aside>

    <main v-if="pack" class="pack-content">
      <template v-if="selection.kind === 'pack'">
        <h1 class="content-title">
          {{ t('tabletop.pack_overview') }}
        </h1>
        <div class="form-grid">
          <label class="field">
            <span>{{ t('tabletop.pack_name') }}</span>
            <input v-model="pack.name" type="text" maxlength="120">
          </label>
          <label class="field">
            <span>{{ t('tabletop.pack_version') }}</span>
            <input v-model="pack.version" type="text" maxlength="40">
          </label>
          <label class="field field--wide">
            <span>{{ t('tabletop.description') }}</span>
            <textarea v-model="pack.description" rows="3" />
          </label>
          <label class="field">
            <span>{{ t('tabletop.pack_locale') }}</span>
            <select :value="pack.meta.locale ?? ''" @change="onLocaleChange">
              <option value="">{{ t('tabletop.pack_locale_none') }}</option>
              <option v-for="option in localeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
          </label>
          <div class="field-pair">
            <label class="field">
              <span>{{ t('tabletop.pack_players_min') }}</span>
              <input type="number" min="0" max="100" :value="pack.meta.players?.min ?? ''" @change="onPlayersChange('min', $event)">
            </label>
            <label class="field">
              <span>{{ t('tabletop.pack_players_max') }}</span>
              <input type="number" min="0" max="100" :value="pack.meta.players?.max ?? ''" @change="onPlayersChange('max', $event)">
            </label>
          </div>
          <label class="field">
            <span>{{ t('tabletop.pack_tags') }}</span>
            <input type="text" :value="pack.meta.tags.join(', ')" @change="onTagsChange">
          </label>
          <label class="field">
            <span>{{ t('tabletop.pack_max_active_players') }}</span>
            <input v-model.number="pack.maxActivePlayers" type="number" min="1" max="100">
          </label>
        </div>
        <div class="stat-row">
          <span>{{ t('tabletop.pack_templates') }}: {{ pack.templates.length }}</span>
          <span>{{ t('tabletop.pack_variants') }}: {{ pack.variants.length }}</span>
          <span>{{ t('tabletop.pack_decks') }}: {{ pack.decks.length }}</span>
          <span>{{ t('tabletop.pack_palettes') }}: {{ pack.palettes.length }}</span>
        </div>
        <p class="hint">
          {{ t('tabletop.pack_unsaved_hint') }}
        </p>
      </template>

      <template v-else-if="selection.kind === 'scene'">
        <h1 class="content-title">
          {{ t('tabletop.pack_scene') }}
        </h1>
        <PackSceneEditor v-model:pack="pack" />
      </template>

      <template v-else-if="selection.kind === 'teams'">
        <h1 class="content-title">
          {{ t('tabletop.pack_teams') }}
        </h1>
        <div class="explorer__title">
          <span>{{ t('tabletop.pack_teams') }} · {{ pack.teams.length }}</span>
          <button type="button" class="ghost-btn" @click="addTeam">
            + {{ t('tabletop.new_team') }}
          </button>
        </div>
        <div v-for="team in pack.teams" :key="team.id" class="team-row">
          <input v-model="team.color" type="color">
          <input v-model="team.name" type="text" maxlength="80">
          <label class="team-check">
            <input v-model="team.canDraw" type="checkbox">
            {{ t('tabletop.the_team_can_draw') }}
          </label>
          <button type="button" class="icon-btn" @click="removeTeam(team.id)">
            ×
          </button>
        </div>
        <p v-if="pack.teams.length === 0" class="hint">
          {{ t('tabletop.pack_teams_empty') }}
        </p>
      </template>

      <template v-else-if="selection.kind === 'dice'">
        <h1 class="content-title">
          {{ t('tabletop.pack_dice_presets') }}
        </h1>
        <div class="explorer__title">
          <span>{{ t('tabletop.pack_dice_presets') }} · {{ dicePresets.length }}</span>
          <button type="button" class="ghost-btn" @click="addDicePreset">
            + {{ t('tabletop.new_preset') }}
          </button>
        </div>
        <div class="dice-list">
          <button
            v-for="preset in dicePresets"
            :key="preset.id"
            type="button"
            class="ghost-btn"
            :class="{ 'primary-btn': selectedDicePresetId === preset.id }"
            @click="selectedDicePresetId = preset.id"
          >
            {{ preset.name }}
          </button>
        </div>
        <p v-if="dicePresets.length === 0" class="hint">
          {{ t('tabletop.no_dice_presets') }}
        </p>
        <div v-if="selectedDicePreset" class="dice-editor">
          <div class="form-grid">
            <label class="field">
              <span>{{ t('tabletop.title') }}</span>
              <input v-model="selectedDicePreset.name" type="text" maxlength="120">
            </label>
            <label class="field">
              <span>{{ t('tabletop.modifier') }}</span>
              <input v-model.number="selectedDicePreset.modifier" type="number">
            </label>
          </div>
          <div class="dice-groups">
            <div v-for="(group, index) in selectedDicePreset.groups" :key="`${group.die}:${index}`" class="dice-group-row">
              <input v-model.number="group.count" type="number" min="1" max="20">
              <span>d{{ group.die }}</span>
              <button type="button" class="icon-btn" :title="t('tabletop.remove_die')" @click="removeDiceGroup(selectedDicePreset, index)">
                ×
              </button>
            </div>
          </div>
          <div class="dice-add-grid">
            <button
              v-for="die in STANDARD_DICE_TYPES"
              :key="String(die)"
              type="button"
              class="ghost-btn"
              @click="addDieToPreset(selectedDicePreset, die)"
            >
              +d{{ die }}
            </button>
          </div>
          <p class="hint">
            {{ t('tabletop.formula') }} {{ formatDiceFormula(selectedDicePreset.groups, selectedDicePreset.modifier ?? 0) }}
          </p>
          <button type="button" class="ghost-btn" @click="removeDicePreset(selectedDicePreset.id)">
            {{ t('tabletop.delete') }}
          </button>
        </div>
      </template>

      <template v-else-if="selection.kind === 'template' && selectedTemplate">
        <div class="node-head">
          <div class="big-preview" v-html="templatePreview" />
          <div class="node-head__text">
            <h1 class="content-title">
              {{ selectedTemplate.name || '—' }}
            </h1>
            <p class="hint">
              {{ t('tabletop.pack_template_hint') }}
            </p>
          </div>
        </div>
        <div class="form-grid">
          <label class="field">
            <span>{{ t('tabletop.title') }}</span>
            <input v-model="selectedTemplate.name" type="text" maxlength="120">
          </label>
          <label class="field">
            <span>{{ t('tabletop.pack_template_kind') }}</span>
            <input v-model="selectedTemplate.kind" type="text" maxlength="80">
          </label>
          <label class="field">
            <span>{{ t('tabletop.pack_template_parent') }}</span>
            <select :value="selectedTemplate.parentId ?? ''" @change="onParentChange">
              <option value="">{{ t('tabletop.pack_template_no_parent') }}</option>
              <option v-for="candidate in parentOptions" :key="candidate.id" :value="candidate.id">{{ candidate.name }}</option>
            </select>
          </label>
          <label class="field">
            <span>{{ t('tabletop.pack_template_entity_type') }}</span>
            <select v-model="selectedTemplate.entityType">
              <option value="chip">{{ t('tabletop.chip') }}</option>
              <option value="card">{{ t('tabletop.card') }}</option>
            </select>
          </label>
          <div class="check-row">
            <label><input v-model="selectedTemplate.abstract" type="checkbox"> {{ t('tabletop.pack_template_abstract') }}</label>
            <label><input v-model="selectedTemplate.isTwoSided" type="checkbox"> {{ t('tabletop.pack_template_two_sided') }}</label>
            <label><input v-model="selectedTemplate.canTakeToHand" type="checkbox"> {{ t('tabletop.pack_template_can_take') }}</label>
          </div>
        </div>

        <div class="section-block">
          <div class="explorer__title">
            <span>{{ t('tabletop.pack_template_own_variables') }}</span>
            <button type="button" class="ghost-btn" @click="addVariable">
              + {{ t('tabletop.pack_variable_add') }}
            </button>
          </div>
          <div v-if="selectedTemplate.variables?.length" class="variable-table">
            <div class="variable-row variable-row--head">
              <span>{{ t('tabletop.pack_variable_key') }}</span>
              <span>{{ t('tabletop.pack_variable_type') }}</span>
              <span>{{ t('tabletop.pack_variable_default') }}</span>
              <span />
            </div>
            <div v-for="(variable, index) in selectedTemplate.variables" :key="index" class="variable-row">
              <input v-model="variable.key" type="text" maxlength="60">
              <select v-model="variable.type">
                <option value="text">
                  {{ t('tabletop.pack_variable_text') }}
                </option>
                <option value="color">
                  {{ t('tabletop.pack_variable_color') }}
                </option>
                <option value="number">
                  {{ t('tabletop.pack_variable_number') }}
                </option>
              </select>
              <input type="text" :value="variableDefaultText(variable.defaultValue)" @change="setVariableDefault(variable, $event)">
              <button type="button" class="icon-btn" @click="removeVariable(index)">
                ×
              </button>
            </div>
          </div>
          <p v-else class="hint">
            {{ t('tabletop.pack_template_variables_empty') }}
          </p>
        </div>

        <div v-if="selectedTemplateEffectiveVariables.length > 0" class="section-block">
          <div class="explorer__title">
            <span>{{ t('tabletop.pack_template_resolved') }}</span>
          </div>
          <div class="resolved-vars">
            <div v-for="variable in selectedTemplateEffectiveVariables" :key="variable.key" class="resolved-var">
              <code>{{ variable.key }}</code>
              <span>→ {{ resolvedValueText(variable.key) }}</span>
            </div>
          </div>
          <p class="hint">
            {{ t('tabletop.pack_template_resolved_hint') }}
          </p>
        </div>

        <div class="section-block">
          <div class="explorer__title">
            <span>{{ t('tabletop.pack_template_appearance') }}</span>
            <div class="side-tabs">
              <button
                type="button"
                class="ghost-btn"
                :class="{ 'primary-btn': sideTab === 'front' }"
                @click="selectSideTab('front')"
              >
                {{ t('tabletop.pack_side_front') }}
              </button>
              <button
                v-if="selectedTemplate.isTwoSided"
                type="button"
                class="ghost-btn"
                :class="{ 'primary-btn': sideTab === 'back' }"
                @click="selectSideTab('back')"
              >
                {{ t('tabletop.pack_side_back') }}
              </button>
            </div>
          </div>
          <p class="hint">
            {{ t('tabletop.pack_side_hint') }}
          </p>
          <div v-if="sideDraft" class="side-draft">
            <div class="form-grid side-size-grid">
              <label class="field">
                <span>{{ t('tabletop.width_w') }}</span>
                <input v-model.number="sideDraft.config.aspectW" type="number" min="1" max="10">
              </label>
              <label class="field">
                <span>{{ t('tabletop.height_h') }}</span>
                <input v-model.number="sideDraft.config.aspectH" type="number" min="1" max="10">
              </label>
              <label class="field">
                <span>{{ t('tabletop.scale_multiplier') }}</span>
                <input v-model.number="sideDraft.config.scale" type="number" min="1" max="8">
              </label>
            </div>
            <TemplateSideEditor
              v-if="sideTab === 'front'"
              :side="sideDraft.config.front"
              :aspect-w="sideDraft.config.aspectW"
              :aspect-h="sideDraft.config.aspectH"
            />
            <TemplateSideEditor
              v-else-if="sideDraft.backConfig"
              :side="sideDraft.backConfig"
              :aspect-w="sideDraft.config.aspectW"
              :aspect-h="sideDraft.config.aspectH"
            />
            <div class="side-light">
              <label class="check-row">
                <input type="checkbox" :checked="sideDraft.config.light?.enabled === true" @change="toggleDraftLight">
                {{ t('tabletop.chip_light_enabled') }}
              </label>
              <template v-if="sideDraft.config.light">
                <div class="form-grid">
                  <label class="field">
                    <span>{{ t('tabletop.chip_light_level') }}</span>
                    <select v-model="sideDraft.config.light.level">
                      <option value="bright">{{ t('tabletop.chip_light_bright') }}</option>
                      <option value="dim">{{ t('tabletop.chip_light_dim') }}</option>
                    </select>
                  </label>
                  <label class="field">
                    <span>{{ t('tabletop.chip_light_radius') }}</span>
                    <input v-model.number="sideDraft.config.light.radius" type="number" min="0" max="200" step="0.5">
                  </label>
                  <label class="field">
                    <span>{{ t('tabletop.chip_light_intensity') }}</span>
                    <input v-model.number="sideDraft.config.light.intensity" type="number" min="0" max="100" step="1">
                  </label>
                  <label class="field">
                    <span>{{ t('tabletop.chip_light_color') }}</span>
                    <input v-model="sideDraft.config.light.color" type="color">
                  </label>
                </div>
              </template>
            </div>
          </div>
          <div class="side-actions">
            <span v-if="sideDraftDirty" class="hint">{{ t('tabletop.pack_side_dirty') }}</span>
            <button type="button" class="ghost-btn" @click="resetSideDraft">
              {{ t('tabletop.pack_side_reset') }}
            </button>
            <button type="button" class="primary-btn" :disabled="!sideDraftDirty" @click="applySideDraft">
              {{ t('tabletop.pack_side_apply') }}
            </button>
          </div>
        </div>

        <div class="danger-row">
          <button type="button" class="ghost-btn" @click="removeTemplate">
            {{ t('tabletop.pack_template_delete') }}
          </button>
        </div>
      </template>

      <template v-else-if="selection.kind === 'deck' && selectedDeck">
        <h1 class="content-title">
          {{ selectedDeck.name }}
        </h1>
        <div class="form-grid">
          <label class="field">
            <span>{{ t('tabletop.title') }}</span>
            <input v-model="selectedDeck.name" type="text" maxlength="120">
          </label>
          <label class="field">
            <span>{{ t('tabletop.pack_deck_palette') }}</span>
            <select :value="selectedDeck.paletteId ?? ''" @change="deckPaletteChange">
              <option value="">{{ t('tabletop.pack_deck_none') }}</option>
              <option v-for="palette in pack.palettes" :key="palette.id" :value="palette.id">{{ palette.name }}</option>
            </select>
          </label>
        </div>
        <p class="hint">
          {{ t('tabletop.pack_deck_palette_hint') }}
        </p>
        <div class="section-block">
          <div class="explorer__title">
            <span>{{ t('tabletop.pack_deck_variants') }} · {{ deckVariantRows.length }}</span>
            <button type="button" class="ghost-btn" @click="openGenerator">
              {{ t('tabletop.pack_variants_generate') }}
            </button>
          </div>
          <div v-if="generatorOpen" class="generator">
            <label class="field">
              <span>{{ t('tabletop.pack_generator_template') }}</span>
              <select :value="generatorTemplateId" @change="setGeneratorTemplate">
                <option value="">{{ t('tabletop.pack_generator_choose_template') }}</option>
                <option v-for="template in pack.templates" :key="template.id" :value="template.id">{{ template.name }}</option>
              </select>
            </label>
            <p class="hint">
              {{ t('tabletop.pack_generator_template_hint') }}
            </p>
            <p class="hint">
              {{ t('tabletop.pack_generator_axis_hint') }}
            </p>
            <div v-for="variable in generatorVariables" :key="variable.key" class="generator-axis">
              <code>{{ variable.key }}</code>
              <input
                type="text"
                :value="generatorAxes[variable.key] ?? ''"
                :placeholder="variableDefaultText(variable.defaultValue)"
                @input="setGeneratorAxis(variable.key, $event)"
              >
            </div>
            <div class="generator-samples">
              <span class="hint">{{ t('tabletop.pack_generator_samples') }}</span>
              <div v-for="(sample, index) in generatorSampleRows" :key="index" class="generator-sample">
                <span>{{ index + 1 }}. {{ sample.name }}</span>
                <small>{{ sample.valuesText }}</small>
              </div>
            </div>
            <div class="form-grid">
              <label class="field field--wide">
                <span>{{ t('tabletop.pack_generator_name') }}</span>
                <input v-model="generatorNamePattern" type="text">
              </label>
            </div>
            <div class="generator-actions">
              <span class="hint">{{ t('tabletop.pack_generator_count', { count: generatorCombinationCount }) }}</span>
              <button type="button" class="ghost-btn" @click="generatorOpen = false">
                {{ t('common.cancel') }}
              </button>
              <button type="button" class="primary-btn" @click="generateVariants">
                {{ t('tabletop.pack_generator_create') }}
              </button>
            </div>
          </div>
          <div class="variant-table">
            <div class="variant-row variant-row--head">
              <span>{{ t('tabletop.pack_variant_preview') }}</span>
              <span>{{ t('tabletop.pack_deck_order_auto') }}</span>
              <span>{{ t('tabletop.title') }}</span>
              <span>{{ t('tabletop.pack_deck_values') }}</span>
            </div>
            <div v-for="(row, index) in deckVariantRows" :key="row.variant.id" class="variant-row">
              <span class="micro-preview micro-preview--row" v-html="row.preview" />
              <span class="variant-index">{{ index + 1 }}</span>
              <input v-model="row.variant.name" type="text" maxlength="120">
              <span class="variant-values">{{ row.valuesText }}</span>
            </div>
          </div>
        </div>
      </template>

      <template v-else-if="selection.kind === 'palette' && selectedPalette">
        <h1 class="content-title">
          {{ selectedPalette.name }}
        </h1>
        <div class="form-grid">
          <label class="field">
            <span>{{ t('tabletop.title') }}</span>
            <input v-model="selectedPalette.name" type="text" maxlength="120">
          </label>
        </div>
        <div class="section-block">
          <div class="explorer__title">
            <span>{{ t('tabletop.pack_palette_values') }}</span>
          </div>
          <div class="palette-table">
            <div v-for="(value, key) in selectedPalette.values" :key="key" class="palette-row">
              <code>{{ key }}</code>
              <input v-model="selectedPalette.values[key]" type="text">
              <button type="button" class="icon-btn" @click="removePaletteValue(key)">
                ×
              </button>
            </div>
          </div>
          <div class="palette-add">
            <input v-model="newPaletteKey" type="text" maxlength="60" :placeholder="t('tabletop.pack_palette_new_key')" @keydown.enter="addPaletteValue">
            <button type="button" class="ghost-btn" @click="addPaletteValue">
              {{ t('tabletop.pack_palette_add_value') }}
            </button>
          </div>
          <p class="hint">
            {{ t('tabletop.pack_palette_hint') }}
          </p>
        </div>
      </template>

      <template v-else>
        <p class="hint">
          {{ t('tabletop.pack_select_node_hint') }}
        </p>
      </template>
    </main>
    <div v-if="confirmMessage" class="confirm-backdrop" @click.self="cancelConfirmation">
      <div class="confirm-card">
        <p>{{ confirmMessage }}</p>
        <div class="confirm-actions">
          <button type="button" class="ghost-btn" @click="cancelConfirmation">
            {{ t('common.cancel') }}
          </button>
          <button type="button" class="primary-btn" @click="acceptConfirmation">
            {{ t('tabletop.delete') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pack-editor {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  height: 100%;
  min-height: 0;
  color: var(--tt-text);
  background: var(--tt-bg);
}

.pack-sidebar {
  overflow-y: auto;
  padding: 16px;
  border-right: 1px solid var(--tt-border);
}

.pack-sidebar__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.section-title {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.pack-select {
  width: 100%;
  margin-bottom: 8px;
}

.pack-actions {
  display: flex;
  gap: 6px;
  margin-bottom: 14px;
}

.icon-btn,
.ghost-btn,
.primary-btn {
  padding: 3px 8px;
  color: var(--tt-text);
  font: inherit;
  font-size: 12px;
  background: transparent;
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.primary-btn {
  color: var(--tt-on-accent);
  background: var(--tt-accent);
  border-color: var(--tt-accent);
}

.explorer {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.explorer__section {
  margin-top: 12px;
}

.explorer__title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
  color: var(--tt-text-muted);
  font-size: 11px;
  font-weight: 600;
}

.explorer__node {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 3px 6px;
  color: var(--tt-text);
  font: inherit;
  font-size: 12px;
  text-align: left;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--tt-radius-sm);
  cursor: pointer;
}

.explorer__node:hover,
.explorer__node.active {
  background: var(--tt-surface);
  border-color: var(--tt-border);
}

.explorer__node.active {
  border-color: var(--tt-accent);
}

.explorer__name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.explorer__empty {
  margin: 4px 0;
  color: var(--tt-text-muted);
  font-size: 11px;
}

.badge {
  min-width: 16px;
  padding: 0 4px;
  color: var(--tt-text-muted);
  font-size: 10px;
  text-align: center;
  background: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: 8px;
}

.micro-preview {
  display: inline-flex;
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
  overflow: hidden;
  align-items: center;
  justify-content: center;
}

.micro-preview :deep(svg) {
  width: 100%;
  height: 100%;
}

.pack-content {
  overflow: auto;
  padding: 24px 28px 48px;
}

.content-title {
  margin: 0 0 12px;
  font-size: 22px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 260px));
  gap: 10px 18px;
  margin-bottom: 16px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
}

.field--wide {
  grid-column: 1 / -1;
  max-width: 538px;
}

.field input,
.field textarea,
.field select,
.variable-row input,
.variable-row select,
.variant-row input,
.palette-row input {
  width: 100%;
  padding: 4px 6px;
  color: var(--tt-text);
  font: inherit;
  font-size: 12px;
  background: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.field-pair {
  display: flex;
  gap: 10px;
}

.field-pair .field {
  flex: 1;
}

.check-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  grid-column: 1 / -1;
  font-size: 12px;
}

.node-head {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-bottom: 16px;
}

.big-preview {
  display: flex;
  width: 130px;
  height: 130px;
  align-items: center;
  justify-content: center;
  flex: 0 0 130px;
  padding: 8px;
  background: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
}

.big-preview :deep(svg) {
  width: 100%;
  height: 100%;
}

.section-block {
  max-width: 760px;
  margin-top: 18px;
}

.variable-table,
.variant-table,
.palette-table {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.variable-row {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr 1.4fr 28px;
  align-items: center;
  gap: 6px;
}

.variant-row {
  display: grid;
  grid-template-columns: 58px 26px 1.2fr 1.6fr;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}

.variant-row--head,
.variable-row--head {
  color: var(--tt-text-muted);
  font-size: 11px;
  font-weight: 600;
}

.micro-preview--row {
  width: 24px;
  height: 24px;
}

.variant-values {
  color: var(--tt-text-muted);
}

.palette-row {
  display: grid;
  grid-template-columns: 140px 1fr 28px;
  align-items: center;
  gap: 8px;
}

.palette-row code {
  font-size: 12px;
}

.stat-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin: 18px 0 8px;
  color: var(--tt-text-secondary);
  font-size: 13px;
}

.hint {
  max-width: 700px;
  margin: 8px 0;
  color: var(--tt-text-muted);
  font-size: 12px;
  line-height: 1.45;
}

.danger-row {
  margin-top: 24px;
}

.confirm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.55);
}

.confirm-card {
  width: min(360px, 90vw);
  padding: 16px;
  background: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
}

.confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}

.generator {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 760px;
  margin: 8px 0 14px;
  padding: 12px;
  background: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
}

.generator-axis {
  display: grid;
  grid-template-columns: 140px 1fr;
  align-items: center;
  gap: 8px;
}

.generator-axis input {
  width: 100%;
  padding: 4px 6px;
  color: var(--tt-text);
  font: inherit;
  font-size: 12px;
  background: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.generator-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.generator-actions .hint {
  flex: 1;
  margin: 0;
}

.side-tabs {
  display: flex;
  gap: 4px;
}

.side-draft {
  margin-top: 8px;
}

.side-size-grid {
  max-width: 540px;
}

.side-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 10px;
}

.side-actions .hint {
  flex: 1;
  margin: 0;
}

.side-actions button:disabled {
  opacity: 0.45;
  cursor: default;
}

.side-light {
  max-width: 760px;
  margin-top: 12px;
  padding: 10px;
  background: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
}

.side-light .check-row {
  margin-bottom: 8px;
}

.palette-add {
  display: flex;
  gap: 6px;
  max-width: 420px;
  margin-top: 10px;
}

.palette-add input {
  flex: 1;
}

.team-row {
  display: grid;
  grid-template-columns: 34px minmax(140px, 280px) 1fr 28px;
  align-items: center;
  gap: 8px;
  max-width: 640px;
  margin-bottom: 5px;
  font-size: 12px;
}

.team-row input[type='text'] {
  padding: 4px 6px;
  color: var(--tt-text);
  font: inherit;
  background: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.team-check {
  display: flex;
  align-items: center;
  gap: 5px;
}

.dice-list,
.dice-groups,
.dice-add-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 8px 0;
}

.dice-editor {
  max-width: 620px;
  margin-top: 12px;
  padding: 12px;
  background: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-md);
}

.dice-group-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.dice-group-row input {
  width: 70px;
  padding: 3px 5px;
  color: var(--tt-text);
  font: inherit;
  background: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.variant-index {
  color: var(--tt-text-muted);
  font-variant-numeric: tabular-nums;
}

.generator-samples {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 7px 9px;
  background: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
}

.generator-sample {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
}

.generator-sample small {
  color: var(--tt-text-muted);
}

.resolved-vars {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  max-width: 720px;
  padding: 8px 10px;
  background: var(--tt-surface);
  border: 1px solid var(--tt-border);
  border-radius: var(--tt-radius-sm);
  font-size: 12px;
}

.resolved-var code {
  margin-right: 4px;
  color: var(--tt-text-secondary);
}
</style>
