# Локализация

Файл локали — JSON:

```json
{
  "locale": "de",
  "name": "Deutsch",
  "version": 1,
  "messages": {
    "settings.language.title": "Sprache der Oberfläche",
    "settings.language.missing": {
      "one": "Fehlt {count} Schlüssel",
      "other": "Fehlen {count} Schlüssel"
    }
  }
}
```

- Ключи семантические (`settings.language.title`).
- Параметры подставляются как `{name}`, `{count}`.
- Для множественного числа значение может быть объектом форм `Intl.PluralRules`: `zero`, `one`, `two`, `few`, `many`, `other`. Если нужной формы нет — используется `other`, затем `one`.
- Русский встроенный файл является fallback: если в выбранной локали ключа нет, показывается русская строка.
- Пользовательские локали хранятся в IndexedDB (`talktome-locales-v1`), выбор — в `localStorage` (`talktome:locale`).
- Встроенные `ru` и `en` заменить через импорт нельзя; для своего языка укажите другой код.
