import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effect } from 'vue'
import { LIGHT_FLICKER_OPTIONS } from '@/features/tabletop/model/lighting'
import { importLocaleFile, localeState, removeCustomLocale, serializeLocaleFile, setLocale, t, tPlural } from '@/i18n'
import enRaw from '@/i18n/locales/en.json?raw'
import ruRaw from '@/i18n/locales/ru.json?raw'
import { validateLocaleText } from '@/i18n/localeValidation'

vi.mock('@/i18n/localeDb', () => ({
  loadCustomLocales: vi.fn(async () => []),
  saveCustomLocale: vi.fn(async () => {}),
  deleteCustomLocale: vi.fn(async () => {}),
}))

function readLocale(locale: 'ru' | 'en') {
  return JSON.parse(locale === 'ru'
    ? ruRaw
    : enRaw)
}

describe('i18n core', () => {
  beforeEach(() => {
    setLocale('ru')
  })

  afterEach(async () => {
    if (localeState.locales.some(item => item.locale === 'de' && !item.builtin))
      await removeCustomLocale('de')
    setLocale('ru')
  })

  it('keeps the built-in en/ru key sets in sync and has all plural forms required by Intl', () => {
    const ru = readLocale('ru')
    const en = readLocale('en')
    expect(Object.keys(en.messages).sort()).toEqual(Object.keys(ru.messages).sort())
    for (const messages of [ru.messages, en.messages]) {
      for (const value of Object.values(messages)) {
        if (typeof value === 'object')
          expect(value).toHaveProperty('other')
      }
    }

    const placeholders = (value: unknown) => {
      const texts = typeof value === 'string'
        ? [value]
        : Object.values(value as Record<string, string>)
      return [
        ...new Set(texts.flatMap(text => [
          ...text.matchAll(/\{(\w+)\}/g),
        ].map(match => match[1]))),
      ].sort()
    }
    for (const key of Object.keys(ru.messages))
      expect(placeholders(en.messages[key])).toEqual(placeholders(ru.messages[key]))
  })

  it('switches locales and falls back to Russian for missing keys', () => {
    expect(t('settings.header.title')).toBe('Настройки профиля и звука')
    expect(setLocale('en')).toBe(true)
    expect(t('settings.header.title')).toBe('Profile and sound settings')
    expect(t('settings.audio.microphoneFallback', { number: 3 })).toBe('Microphone 3')
    expect(t('no.such.key')).toBe('no.such.key')

    localeState.locales.push({
      locale: 'partial',
      name: 'Partial',
      messages: { 'settings.header.title': 'Partial header' },
      builtin: false,
    })
    setLocale('partial')
    expect(t('settings.header.title')).toBe('Partial header')
    expect(t('settings.audio.inputDevice')).toBe('Микрофон (ввод)')
    localeState.locales = localeState.locales.filter(item => item.locale !== 'partial')
    setLocale('ru')
  })

  it('recomputes module-level option labels after a language switch', () => {
    expect(LIGHT_FLICKER_OPTIONS.value[0]?.label).toBe('Ровный')
    setLocale('en')
    expect(LIGHT_FLICKER_OPTIONS.value[0]?.label).toBe('Steady')
  })

  it('reactively updates subscribers when the locale changes', () => {
    let title = ''
    const stop = effect(() => {
      title = t('settings.header.title')
    })
    expect(title).toBe('Настройки профиля и звука')
    setLocale('en')
    expect(title).toBe('Profile and sound settings')
    stop()
  })

  it('selects Russian and English plural forms', () => {
    expect(tPlural('settings.language.imported', 1, { name: 'Test' })).toContain('строка')
    expect(tPlural('settings.language.imported', 2, { name: 'Test' })).toContain('строки')
    expect(tPlural('settings.language.imported', 5, { name: 'Test' })).toContain('строк')
    setLocale('en')
    expect(tPlural('settings.language.imported', 1, { name: 'Test' })).toContain('1 string')
    expect(tPlural('settings.language.imported', 5, { name: 'Test' })).toContain('5 strings')
  })

  it('validates custom locales and reports missing source keys', () => {
    const good = validateLocaleText(JSON.stringify({
      locale: 'de',
      name: 'Deutsch',
      messages: { 'settings.header.title': 'Einstellungen' },
    }))
    expect(good.ok).toBe(true)
    expect(good.locale?.locale).toBe('de')
    expect(good.messageCount).toBe(1)
    expect(good.missingKeys?.length).toBeGreaterThan(0)

    expect(validateLocaleText('{bad')).toMatchObject({ ok: false, error: 'invalidJson' })
    expect(validateLocaleText(JSON.stringify({
      locale: 'ru',
      name: 'Ru',
      messages: { x: 'y' },
    })))
      .toMatchObject({ ok: false, error: 'reservedLocale' })
    expect(validateLocaleText(JSON.stringify({
      locale: 'de',
      name: 'De',
      messages: { x: 42 },
    })))
      .toMatchObject({ ok: false, error: 'invalidMessage' })
  })

  it('imports, activates, serializes and removes a custom locale', async () => {
    const raw = JSON.stringify({
      locale: 'de',
      name: 'Deutsch',
      messages: { 'settings.header.title': 'Einstellungen' },
    })
    const result = await importLocaleFile(raw)
    expect(result.ok).toBe(true)
    expect(localeState.current).toBe('de')
    expect(t('settings.header.title')).toBe('Einstellungen')
    expect(t('settings.language.title')).toBe('Язык интерфейса')
    expect(serializeLocaleFile('de')).toContain('Einstellungen')

    expect(await removeCustomLocale('de')).toBe(true)
    expect(localeState.current).toBe('ru')
    expect(localeState.locales.some(item => item.locale === 'de')).toBe(false)
  })
})
