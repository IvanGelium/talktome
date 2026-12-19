export type PluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other'

export type PluralForms = Partial<Record<PluralCategory, string>>

export type LocaleMessageValue = string | PluralForms

export type LocaleMessages = Record<string, LocaleMessageValue>

export interface LocaleDefinition {
  locale: string
  name: string
  messages: LocaleMessages
  builtin: boolean
}

export interface CustomLocaleRecord {
  locale: string
  name: string
  messages: LocaleMessages
  updatedAt: number
}

export type LocaleImportError
  = | 'invalidJson'
    | 'invalidFormat'
    | 'invalidLocale'
    | 'reservedLocale'
    | 'invalidName'
    | 'invalidMessage'
    | 'emptyMessages'
    | 'tooLarge'

export interface LocaleValidationResult {
  ok: boolean
  error?: LocaleImportError
  locale?: Omit<LocaleDefinition, 'builtin'>
  missingKeys?: string[]
  messageCount?: number
}
