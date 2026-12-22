import type { ChipSideConfig, TabletopChipConfig } from '@/features/tabletop/types/chipEditor'
import type {
  CardVariant,
  ChipTemplateConfigPatch,
  ChipTemplateDef,
  GamepackChipTemplate,
  GamepackPalette,
  LocalizedPackValue,
  PackVariableDef,
  PackVariableValue,
  TabletopGamepack,
} from '@/features/tabletop/types/gamepack'
import { createDefaultSideConfig } from '@/features/tabletop/engine/chipsDefaults'
import { normalizeChipLight } from '@/features/tabletop/model/dungeon'

function cloneJson<T>(value: T): T {
  if (value === undefined)
    return value
  return JSON.parse(JSON.stringify(value)) as T
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export function isLocalizedPackValue(value: unknown): value is LocalizedPackValue {
  return isPlainObject(value) && ('universal' in value || 'byLocale' in value)
}

/** Выбор текста значения для локали: переопределение → универсальное → любое доступное. */
export function selectLocalizedText(value: PackVariableValue | undefined, locale?: string): string {
  if (value === undefined || value === null)
    return ''
  if (isLocalizedPackValue(value)) {
    if (locale && value.byLocale?.[locale] !== undefined)
      return value.byLocale[locale]!
    if (value.universal !== undefined)
      return value.universal
    if (value.byLocale) {
      const first = Object.values(value.byLocale).find(item => item !== undefined)
      if (first !== undefined)
        return first
    }
    return ''
  }
  return String(value)
}

function isIdArray(value: unknown): value is Array<Record<string, unknown>> {
  return Array.isArray(value) && value.length > 0 && value.every(item => isPlainObject(item) && typeof item.id === 'string')
}

/** Глубокий merge; массивы объектов с id (штампы) сливаются по id, остальные массивы заменяются. */
export function mergeTemplateConfig(base: unknown, patch: unknown): unknown {
  if (patch === undefined)
    return cloneJson(base)
  if (patch === null)
    return null
  if (Array.isArray(patch)) {
    if (Array.isArray(base) && isIdArray(base) && isIdArray(patch)) {
      const result = base.map(item => cloneJson(item))
      for (const item of patch) {
        if (item.$delete === true) {
          const index = result.findIndex(entry => entry.id === item.id)
          if (index >= 0)
            result.splice(index, 1)
          continue
        }
        const index = result.findIndex(entry => entry.id === item.id)
        if (index >= 0)
          result[index] = mergeTemplateConfig(result[index], item) as Record<string, unknown>
        else
          result.push(cloneJson(item))
      }
      return result
    }
    return cloneJson(patch)
  }
  if (isPlainObject(patch)) {
    const result: Record<string, unknown> = isPlainObject(base)
      ? cloneJson(base)
      : {}
    for (const [key, value] of Object.entries(patch))
      result[key] = mergeTemplateConfig(result[key], value)
    return result
  }
  return cloneJson(patch)
}

/** Цепочка наследования от корня к запрошенному шаблону. */
export function getTemplateChain(pack: TabletopGamepack, templateId: string): ChipTemplateDef[] {
  const chain: ChipTemplateDef[] = []
  const seen = new Set<string>()
  let current = pack.templates.find(item => item.id === templateId)
  while (current && !seen.has(current.id)) {
    chain.unshift(current)
    seen.add(current.id)
    current = current.parentId
      ? pack.templates.find(item => item.id === current!.parentId)
      : undefined
  }
  return chain
}

export function getTemplateVariables(pack: TabletopGamepack, templateId: string): PackVariableDef[] {
  return collectVariableDefs(getTemplateChain(pack, templateId))
}

/** Конфиг шаблона с наследованием, но БЕЗ подстановки переменных (для чтения привязок). */
export function getMergedTemplateConfig(pack: TabletopGamepack, templateId: string): ChipTemplateConfigPatch {
  let merged: ChipTemplateConfigPatch = {}
  for (const template of getTemplateChain(pack, templateId))
    merged = mergeTemplateConfig(merged, template.config) as ChipTemplateConfigPatch
  return merged
}

function collectVariableDefs(chain: ChipTemplateDef[]): PackVariableDef[] {
  const result = new Map<string, PackVariableDef>()
  for (const template of chain) {
    for (const def of template.variables ?? []) {
      result.set(def.key, {
        ...result.get(def.key),
        ...def,
      })
    }
  }
  return [
    ...result.values(),
  ]
}

function selectLocalized(value: PackVariableValue, locale?: string): string | number | boolean {
  if (isLocalizedPackValue(value))
    return selectLocalizedText(value, locale)
  return value
}

function resolveTokenScalar(
  value: PackVariableValue,
  values: Record<string, PackVariableValue>,
  locale: string | undefined,
  depth = 0,
): PackVariableValue {
  if (depth > 12)
    return value
  const selected = selectLocalized(value, locale)
  if (typeof selected !== 'string')
    return selected
  const token = /^\$([\w.-]+)$/.exec(selected.trim())
  if (token && token[1]! in values)
    return resolveTokenScalar(values[token[1]!]!, values, locale, depth + 1)
  return selected
}

function resolveConfigStrings(value: unknown, values: Record<string, PackVariableValue>, locale: string | undefined): unknown {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    const token = /^\$([\w.-]+)$/.exec(trimmed)
    if (token && token[1]! in values)
      return String(resolveTokenScalar(values[token[1]!]!, values, locale))
    if (!value.includes('{{'))
      return value
    return value.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (match, key: string) => {
      if (!(key in values))
        return match
      return selectLocalizedText(values[key], locale)
    })
  }
  if (Array.isArray(value))
    return value.map(item => resolveConfigStrings(item, values, locale))
  if (isPlainObject(value)) {
    const result: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value))
      result[key] = resolveConfigStrings(item, values, locale)
    return result
  }
  return value
}

export interface ResolveTemplateOptions {
  values?: Record<string, PackVariableValue>
  paletteId?: string | null
  locale?: string
  overrides?: ChipTemplateConfigPatch
  name?: string
}

export function resolveTemplate(
  pack: TabletopGamepack,
  templateId: string,
  options: ResolveTemplateOptions = {},
): GamepackChipTemplate | null {
  const chain = getTemplateChain(pack, templateId)
  if (chain.length === 0)
    return null
  const leaf = chain[chain.length - 1]!
  const locale = options.locale ?? pack.meta?.locale ?? undefined

  let mergedConfig: ChipTemplateConfigPatch = {}
  let kind = ''
  let entityType = leaf.entityType
  let isTwoSided = false
  let canTakeToHand = true
  let recommendedHandSize: number | undefined
  for (const template of chain) {
    mergedConfig = mergeTemplateConfig(mergedConfig, template.config) as ChipTemplateConfigPatch
    kind = template.kind || kind
    entityType = template.entityType
    if (template.isTwoSided !== undefined)
      isTwoSided = template.isTwoSided
    if (template.canTakeToHand !== undefined)
      canTakeToHand = template.canTakeToHand
    if (template.recommendedHandSize !== undefined)
      recommendedHandSize = template.recommendedHandSize
  }
  if (options.overrides)
    mergedConfig = mergeTemplateConfig(mergedConfig, options.overrides) as ChipTemplateConfigPatch

  const variableDefs = collectVariableDefs(chain)
  const values: Record<string, PackVariableValue> = {}
  for (const def of variableDefs) {
    if (def.defaultValue !== undefined)
      values[def.key] = cloneJson(def.defaultValue)
  }
  const palette = options.paletteId
    ? pack.palettes?.find(item => item.id === options.paletteId)
    : undefined
  if (palette) {
    for (const [key, value] of Object.entries(palette.values))
      values[key] = value
  }
  if (options.values) {
    for (const [key, value] of Object.entries(options.values))
      values[key] = cloneJson(value)
  }
  const resolvedValues: Record<string, PackVariableValue> = {}
  for (const key of Object.keys(values))
    resolvedValues[key] = resolveTokenScalar(values[key]!, values, locale)

  const frontShape = (mergedConfig.front as { base?: { shapeId?: string } } | undefined)?.base?.shapeId
  const baseFront = createDefaultSideConfig(typeof frontShape === 'string' && !frontShape.startsWith('$')
    ? frontShape
    : 'circle')
  const front = mergeTemplateConfig(baseFront, mergedConfig.front ?? {}) as ChipSideConfig
  const frontResolved = resolveConfigStrings(front, values, locale) as ChipSideConfig
  const config: TabletopChipConfig = {
    aspectW: mergedConfig.aspectW ?? 1,
    aspectH: mergedConfig.aspectH ?? 1,
    scale: mergedConfig.scale ?? 1,
    front: frontResolved,
  }
  const light = normalizeChipLight(mergedConfig.light as never)
  if (light)
    config.light = light

  let backConfig: ChipSideConfig | undefined
  if (isTwoSided) {
    const baseBack = createDefaultSideConfig('card_rect')
    const back = mergeTemplateConfig(baseBack, mergedConfig.back ?? {}) as ChipSideConfig
    backConfig = resolveConfigStrings(back, values, locale) as ChipSideConfig
  }

  return {
    id: leaf.id,
    templateId: leaf.id,
    name: options.name ?? leaf.name,
    entityType,
    kind,
    isTwoSided,
    canTakeToHand,
    ...(recommendedHandSize !== undefined
      ? { recommendedHandSize }
      : {}),
    config,
    ...(backConfig
      ? { backConfig }
      : {}),
    variableValues: resolvedValues,
  }
}

export function resolveVariant(
  pack: TabletopGamepack,
  variantId: string,
  options: { paletteId?: string | null, locale?: string } = {},
): GamepackChipTemplate | null {
  const variant = pack.variants?.find(item => item.id === variantId)
  if (!variant)
    return null
  const resolved = resolveTemplate(pack, variant.templateId, {
    values: variant.values,
    paletteId: options.paletteId ?? variant.paletteId,
    locale: options.locale,
    overrides: variant.overrides,
    name: variant.name,
  })
  if (!resolved)
    return null
  return {
    ...resolved,
    id: variant.id,
    templateId: variant.templateId,
    variantId: variant.id,
  }
}

export function getSortedDeckVariants(pack: TabletopGamepack, deckId: string): CardVariant[] {
  const deck = pack.decks?.find(item => item.id === deckId)
  if (!deck)
    return []
  const variants = deck.variantIds
    .map(id => pack.variants.find(item => item.id === id))
    .filter((item): item is CardVariant => Boolean(item))
  return variants.sort((a, b) => a.sortOrder - b.sortOrder || (a.name ?? '').localeCompare(b.name ?? ''))
}

export function resolveDeck(pack: TabletopGamepack, deckId: string): GamepackChipTemplate[] {
  const deck = pack.decks?.find(item => item.id === deckId)
  if (!deck)
    return []
  return getSortedDeckVariants(pack, deckId)
    .map(variant => resolveVariant(pack, variant.id, { paletteId: deck.paletteId }))
    .filter((item): item is GamepackChipTemplate => item !== null)
}

/** Найти и развернуть спавнабельную сущность: вариант или самостоятельный шаблон. */
export function resolvePackTemplateForSpawn(pack: TabletopGamepack, id: string): GamepackChipTemplate | null {
  if (pack.variants?.some(item => item.id === id))
    return resolveVariant(pack, id)
  if (pack.templates?.some(item => item.id === id))
    return resolveTemplate(pack, id)
  return null
}

export function hasPackChipTemplate(pack: TabletopGamepack, id: string): boolean {
  return Boolean(pack.variants?.some(item => item.id === id) || pack.templates?.some(item => item.id === id))
}

/** Все сущности для каталога «Добавить на стол»: неабстрактные шаблоны и все варианты. */
export function getPackSpawnableTemplates(pack: TabletopGamepack): GamepackChipTemplate[] {
  const result: GamepackChipTemplate[] = []
  for (const template of pack.templates ?? []) {
    if (template.abstract)
      continue
    const resolved = resolveTemplate(pack, template.id)
    if (resolved)
      result.push(resolved)
  }
  for (const variant of pack.variants ?? []) {
    const resolved = resolveVariant(pack, variant.id)
    if (resolved)
      result.push(resolved)
  }
  return result
}

export function findPalette(pack: TabletopGamepack, paletteId?: string | null): GamepackPalette | undefined {
  return paletteId
    ? pack.palettes?.find(item => item.id === paletteId)
    : undefined
}

export function createTemplateDefaults(): Pick<ChipTemplateDef, 'entityType' | 'kind' | 'isTwoSided' | 'canTakeToHand' | 'recommendedHandSize'> {
  return {
    entityType: 'chip',
    kind: 'chip',
    isTwoSided: false,
    canTakeToHand: true,
    recommendedHandSize: 6,
  }
}

export function getChildTemplates(pack: TabletopGamepack, parentId?: string | null): ChipTemplateDef[] {
  return (pack.templates ?? []).filter(item => (item.parentId ?? null) === (parentId ?? null))
}

export interface GenerateVariantsOptions {
  sortStart: number
  sortStep: number
  namePattern: string
  paletteId?: string | null
}

/** Разворачивает значения-оси (строки из UI через запятую) в варианты и добавляет их в колоду. */
/** Все комбинации заполненных осей (значения через запятую/строку). Пустые оси = default. */
export function getVariantCombinations(
  pack: TabletopGamepack,
  templateId: string,
  axes: Record<string, string>,
): Array<Record<string, string | number>> {
  const variables = getTemplateVariables(pack, templateId)
  let combinations: Array<Record<string, string | number>> = [{}]
  for (const variable of variables) {
    const raw = (axes[variable.key] ?? '').trim()
    if (!raw)
      continue
    const list = raw.split(/[,\n]/).map(item => item.trim()).filter(Boolean)
    if (list.length === 0)
      continue
    combinations = combinations.flatMap(combo => list.map((value) => {
      const normalized = variable.type === 'number' && Number.isFinite(Number(value))
        ? Number(value)
        : value
      return { ...combo, [variable.key]: normalized }
    }))
  }
  return combinations
}

export function formatVariantName(
  templateName: string,
  values: Record<string, string | number | boolean>,
  pattern: string,
): string {
  const valuesText = Object.values(values).map(value => String(value)).join(' — ')
  return (pattern || '{{template}} {{values}}')
    .replace(/\{\{\s*template\s*\}\}/g, templateName)
    .replace(/\{\{\s*values\s*\}\}/g, valuesText)
    .replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (match, key: string) => key in values
      ? String(values[key])
      : match)
    .trim() || templateName
}

/** Разворачивает значения-оси (строки из UI через запятую) в варианты и добавляет их в колоду. */
export function generateVariantsForDeck(
  pack: TabletopGamepack,
  deckId: string,
  templateId: string,
  axes: Record<string, string>,
  options: GenerateVariantsOptions,
): number {
  const deck = pack.decks?.find(item => item.id === deckId)
  const template = pack.templates?.find(item => item.id === templateId)
  if (!deck || !template)
    return 0
  const combinations = getVariantCombinations(pack, templateId, axes)
  const start = Number.isFinite(Number(options.sortStart))
    ? Number(options.sortStart)
    : 1
  const step = Number(options.sortStep) || 1
  const valueKey = (values: Record<string, unknown>) => JSON.stringify(Object.keys(values).sort().map(key => [key, values[key]]))
  let added = 0
  for (let index = 0; index < combinations.length; index++) {
    const values = combinations[index]!
    const existing = pack.variants.find(item => item.templateId === template.id && valueKey(item.values) === valueKey(values))
    let variant = existing
    if (!variant) {
      const name = formatVariantName(template.name, values, options.namePattern)
      variant = {
        id: crypto.randomUUID(),
        templateId: template.id,
        name,
        values,
        sortOrder: start + index * step,
        ...(options.paletteId
          ? { paletteId: options.paletteId }
          : {}),
      }
      pack.variants.push(variant)
      added++
    }
    if (!deck.variantIds.includes(variant.id))
      deck.variantIds.push(variant.id)
  }
  return added
}

function isDeepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b))
    return true
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((item, index) => isDeepEqual(item, b[index]))
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = Object.keys(a)
    return keys.length === Object.keys(b).length && keys.every(key => key in b && isDeepEqual(a[key], b[key]))
  }
  return false
}

/**
 * Минимальный патч для template.config: изменённые скаляры/объекты и штампы по id.
 * Удалённые элементы массивов с id кодируются как { id, $delete: true }.
 */
export function diffTemplatePatch(base: unknown, next: unknown): unknown | undefined {
  if (isDeepEqual(base, next))
    return undefined
  if (Array.isArray(base) && Array.isArray(next) && isIdArray(base) && (isIdArray(next) || next.length === 0)) {
    const patch: unknown[] = []
    for (const old of base) {
      if (!next.some(item => item.id === old.id))
        patch.push({ id: old.id, $delete: true })
    }
    for (const item of next) {
      const old = base.find(entry => entry.id === item.id)
      if (!old) {
        patch.push(cloneJson(item))
        continue
      }
      const diff = diffTemplatePatch(old, item)
      if (diff !== undefined)
        patch.push({ ...(diff as Record<string, unknown>), id: item.id })
    }
    return patch.length > 0
      ? patch
      : undefined
  }
  if (isPlainObject(base) && isPlainObject(next)) {
    const result: Record<string, unknown> = {}
    for (const key of Object.keys(next)) {
      const diff = diffTemplatePatch(base[key], next[key])
      if (diff !== undefined)
        result[key] = diff
    }
    return Object.keys(result).length > 0
      ? result
      : undefined
  }
  return cloneJson(next)
}
