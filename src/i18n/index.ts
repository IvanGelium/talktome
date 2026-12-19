import type { LocaleDefinition, LocaleImportError, LocaleMessages, LocaleMessageValue, PluralForms } from './types'
import { reactive } from 'vue'
import { deleteCustomLocale, loadCustomLocales, saveCustomLocale } from './localeDb'
import enRaw from './locales/en.json?raw'
import ruRaw from './locales/ru.json?raw'
import { validateLocaleText } from './localeValidation'

const STORAGE_KEY = 'talktome:locale'
const DEFAULT_LOCALE = 'ru'

interface BuiltinLocaleJson {
  locale: string
  name: string
  messages: LocaleMessages
}

function parseBuiltin(raw: string, builtin: boolean): LocaleDefinition {
  const parsed = JSON.parse(raw) as BuiltinLocaleJson
  return {
    locale: parsed.locale,
    name: parsed.name,
    messages: parsed.messages,
    builtin,
  }
}

const ruDefinition = parseBuiltin(ruRaw, true)
const enDefinition = parseBuiltin(enRaw, true)

export const localeState = reactive<{
  current: string
  locales: LocaleDefinition[]
}>({
  current: DEFAULT_LOCALE,
  locales: [ruDefinition, enDefinition],
})

let initializePromise: Promise<void> | null = null

function findLocale(locale: string): LocaleDefinition | undefined {
  return localeState.locales.find(item => item.locale === locale)
}

function fallbackValue(key: string): LocaleMessageValue | undefined {
  return ruDefinition.messages[key]
}

function activeValue(key: string): LocaleMessageValue | undefined {
  return findLocale(localeState.current)?.messages[key] ?? fallbackValue(key)
}

function interpolate(template: string, params?: Record<string, string | number | boolean | null | undefined>): string {
  if (!params)
    return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name]
    return value === undefined || value === null
      ? match
      : String(value)
  })
}

function pluralFor(locale: string, count: number): string {
  try {
    return new Intl.PluralRules(locale).select(count)
  }
  catch {
    return 'other'
  }
}

/**
 * Переводит семантический ключ. Если в текущей локали строки нет,
 * используется русская строка (fallback), а если нет и её — сам ключ.
 */
export function t(key: string, params?: Record<string, string | number | boolean | null | undefined>): string {
  const value = activeValue(key)
  if (typeof value === 'string')
    return interpolate(value, params)
  if (value) {
    const count = Number(params?.count ?? 0)
    return tPlural(key, count, params)
  }
  return key
}

/**
 * Плюрализация через Intl.PluralRules. Значение ключа — объект форм:
 * { one, few, many, other }. Для языков с другими категориями добавляйте их
 * по необходимости; при отсутствии подходящей формы берётся other/one.
 */
export function tPlural(
  key: string,
  count: number,
  params?: Record<string, string | number | boolean | null | undefined>,
): string {
  const value = activeValue(key)
  if (typeof value === 'string')
    return interpolate(value, { ...params, count })
  if (!value)
    return key
  const forms = value as PluralForms
  const category = pluralFor(localeState.current, count)
  const template = forms[category as keyof PluralForms] ?? forms.other ?? forms.one ?? Object.values(forms)[0]
  return template
    ? interpolate(template, { ...params, count })
    : key
}

export function getLocaleOptions(): Array<{ label: string, value: string }> {
  return localeState.locales.map(locale => ({ label: locale.name, value: locale.locale }))
}

export function getCustomLocales(): LocaleDefinition[] {
  return localeState.locales.filter(locale => !locale.builtin)
}

export function setLocale(locale: string): boolean {
  if (!findLocale(locale))
    return false
  localeState.current = locale
  try {
    if (typeof localStorage !== 'undefined')
      localStorage.setItem(STORAGE_KEY, locale)
  }
  catch {}
  if (typeof document !== 'undefined')
    document.documentElement.lang = locale
  return true
}

export function missingKeysCount(locale: string): number {
  const definition = findLocale(locale)
  if (!definition)
    return 0
  return Object.keys(ruDefinition.messages).filter(key => !(key in definition.messages)).length
}

export function serializeLocaleFile(locale: string): string | null {
  const definition = findLocale(locale)
  if (!definition)
    return null
  return JSON.stringify({
    locale: definition.locale,
    name: definition.name,
    version: 1,
    messages: definition.messages,
  }, null, 2)
}

export function downloadLocaleFile(locale: string): boolean {
  const text = serializeLocaleFile(locale)
  if (!text || typeof document === 'undefined')
    return false
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${locale}.json`
  link.click()
  URL.revokeObjectURL(url)
  return true
}

export type ImportLocaleResult
  = | { ok: true, locale: LocaleDefinition, messageCount: number, missingCount: number }
    | { ok: false, error: LocaleImportError | 'save' }

export async function importLocaleFile(raw: string): Promise<ImportLocaleResult> {
  const result = validateLocaleText(raw)
  if (!result.ok || !result.locale)
    return { ok: false, error: result.error ?? 'invalidFormat' }
  const definition: LocaleDefinition = { ...result.locale, builtin: false }
  try {
    await saveCustomLocale({
      locale: definition.locale,
      name: definition.name,
      messages: definition.messages,
      updatedAt: Date.now(),
    })
  }
  catch (error) {
    console.warn('[i18n] Не удалось сохранить локаль:', error)
    return { ok: false, error: 'save' }
  }
  const existingIndex = localeState.locales.findIndex(item => item.locale === definition.locale)
  if (existingIndex >= 0)
    localeState.locales.splice(existingIndex, 1, definition)
  else
    localeState.locales.push(definition)
  setLocale(definition.locale)
  return {
    ok: true,
    locale: definition,
    messageCount: result.messageCount ?? 0,
    missingCount: result.missingKeys?.length ?? 0,
  }
}

export async function removeCustomLocale(locale: string): Promise<boolean> {
  const target = findLocale(locale)
  if (!target || target.builtin)
    return false
  try {
    await deleteCustomLocale(locale)
  }
  catch (error) {
    console.warn('[i18n] Не удалось удалить локаль:', error)
    return false
  }
  localeState.locales = localeState.locales.filter(item => item.locale !== locale)
  if (localeState.current === locale)
    setLocale(DEFAULT_LOCALE)
  return true
}

export function initializeI18n(): Promise<void> {
  if (initializePromise)
    return initializePromise
  initializePromise = (async () => {
    const records = await loadCustomLocales()
    for (const record of records) {
      if (record.locale === 'ru' || record.locale === 'en' || findLocale(record.locale))
        continue
      localeState.locales.push({
        locale: record.locale,
        name: record.name,
        messages: record.messages,
        builtin: false,
      })
    }
    let requested: string | null = null
    try {
      if (typeof localStorage !== 'undefined')
        requested = localStorage.getItem(STORAGE_KEY)
    }
    catch {}
    if (requested && findLocale(requested))
      setLocale(requested)
    else
      setLocale(DEFAULT_LOCALE)
  })()
  return initializePromise
}
