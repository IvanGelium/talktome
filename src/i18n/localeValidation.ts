import type { LocaleImportError, LocaleMessages, LocaleMessageValue, LocaleValidationResult, PluralCategory } from './types'
import ruRaw from './locales/ru.json?raw'

const MAX_LOCALE_FILE_CHARS = 1_000_000
const MAX_MESSAGES = 10_000
const MAX_MESSAGE_LENGTH = 10_000
const MAX_LOCALE_NAME_LENGTH = 60
const PLURAL_CATEGORIES: readonly PluralCategory[] = [
  'zero',
  'one',
  'two',
  'few',
  'many',
  'other',
]
const LOCALE_PATTERN = /^[A-Z]{2,3}(?:-[A-Z0-9]{2,8})*$/i

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function fail(error: LocaleImportError): LocaleValidationResult {
  return { ok: false, error }
}

function validateMessage(value: unknown): value is LocaleMessageValue {
  if (typeof value === 'string')
    return value.length <= MAX_MESSAGE_LENGTH
  if (!isRecord(value))
    return false
  const keys = Object.keys(value)
  if (keys.length === 0)
    return false
  for (const key of keys) {
    if (!PLURAL_CATEGORIES.includes(key as PluralCategory))
      return false
    const form = value[key]
    if (typeof form !== 'string' || form.length === 0 || form.length > MAX_MESSAGE_LENGTH)
      return false
  }
  return true
}

/**
 * Валидирует и нормализует пользовательский файл локали.
 * Формат: { locale, name, messages, (optional) version }.
 */
export function validateLocaleText(raw: string): LocaleValidationResult {
  if (raw.length > MAX_LOCALE_FILE_CHARS)
    return fail('tooLarge')
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  }
  catch {
    return fail('invalidJson')
  }
  if (!isRecord(parsed))
    return fail('invalidFormat')

  if (typeof parsed.locale !== 'string' || !LOCALE_PATTERN.test(parsed.locale.trim()))
    return fail('invalidLocale')
  const locale = parsed.locale.trim()
  if (locale === 'ru' || locale === 'en')
    return fail('reservedLocale')
  if (typeof parsed.name !== 'string' || !parsed.name.trim() || parsed.name.trim().length > MAX_LOCALE_NAME_LENGTH)
    return fail('invalidName')
  if (!isRecord(parsed.messages))
    return fail('invalidFormat')

  const rawMessages = parsed.messages
  const keys = Object.keys(rawMessages)
  if (keys.length === 0)
    return fail('emptyMessages')
  if (keys.length > MAX_MESSAGES)
    return fail('tooLarge')

  const messages: LocaleMessages = {}
  for (const key of keys) {
    if (!key || key.length > 300 || key === '__proto__' || key === 'constructor' || key === 'prototype')
      return fail('invalidMessage')
    const value = rawMessages[key]
    if (!validateMessage(value))
      return fail('invalidMessage')
    messages[key] = value
  }

  const sourceKeys = new Set(Object.keys((JSON.parse(ruRaw) as { messages: LocaleMessages }).messages))
  const missingKeys = [...sourceKeys].filter(key => !(key in messages))
  return {
    ok: true,
    locale: {
      locale,
      name: parsed.name.trim(),
      messages,
    },
    missingKeys,
    messageCount: keys.length,
  }
}
