import type { TabletopGamepack } from '@/features/tabletop/types/gamepack'
import type { AddedEntityKind } from '@/features/tabletop/types/session'
import { getPackSpawnableTemplates } from '@/features/tabletop/model/packTemplates'

export interface AddableEntity {
  key: string
  kind: AddedEntityKind
  source: 'pack' | 'field-template' | 'chip-template'
  packId: string
  templateId?: string
  name: string
  packName: string
  /** kind шаблона (для поиска и подписи в списке). */
  kindLabel: string
  searchText: string
}

function searchable(...parts: Array<string | undefined>): string {
  return parts.filter(Boolean).join(' ').toLowerCase()
}

/** Плоский каталог всех сущностей из сохранённых паков для модалки «Добавить». */
export function buildAddableEntities(packs: readonly TabletopGamepack[]): AddableEntity[] {
  const result: AddableEntity[] = []
  for (const pack of packs) {
    result.push({
      key: `pack:${pack.id}`,
      kind: 'pack',
      source: 'pack',
      packId: pack.id,
      name: pack.name,
      packName: pack.name,
      kindLabel: '',
      searchText: searchable(pack.name),
    })
    for (const template of pack.fieldTemplates ?? []) {
      result.push({
        key: `field:${pack.id}:${template.id}`,
        kind: 'field',
        source: 'field-template',
        packId: pack.id,
        templateId: template.id,
        name: template.name,
        packName: pack.name,
        kindLabel: template.patternType,
        searchText: searchable(template.name, template.patternType, pack.name),
      })
    }
    for (const template of getPackSpawnableTemplates(pack)) {
      const kind = template.entityType
      result.push({
        key: `item:${pack.id}:${template.id}`,
        kind,
        source: 'chip-template',
        packId: pack.id,
        templateId: template.id,
        name: template.name,
        packName: pack.name,
        kindLabel: template.kind ?? '',
        searchText: searchable(template.name, template.kind, pack.name),
      })
    }
  }
  return result
}

export function filterAddableEntities(
  options: readonly AddableEntity[],
  query: string,
  kind: AddedEntityKind | 'all',
): AddableEntity[] {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return options.filter(option => (kind === 'all' || option.kind === kind)
    && tokens.every(token => option.searchText.includes(token)))
}
