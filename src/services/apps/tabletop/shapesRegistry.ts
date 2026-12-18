// services/apps/tabletop/shapesRegistry.ts

export interface BaseShapeDef {
  id: string
  name: string
  innerSvg: string // только внутренние теги (<path>, <circle>, <rect>) без корневого <svg>
}

// Автоподхват твоих SVG из папки ассетов (если папка пока пустая — вернет пустой объект без ошибок)
const rawSvgModules = import.meta.glob('@/assets/tabletop/shapes/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

function extractInnerSvg(rawSvg: string): string {
  // Вырезаем тег <svg ...> и </svg>, а также убираем случайные белые фоны и хардкодные fill/stroke
  return rawSvg
    .replace(/<svg[^>]*>/i, '')
    .replace(/<\/svg>/i, '')
    .replace(/<rect[^>]*width="200"[^>]*height="200"[^>]*fill="white"[^>]*>/gi, '')
    .replace(/\s(fill|stroke)="[^"]*"/gi, '')
    .trim()
}

// Встроенные базовые формы (200x200), чтобы шахматы, покер и редактор работали из коробки
const BUILTIN_SHAPES: BaseShapeDef[] = [
  {
    id: 'circle',
    name: 'Круг',
    innerSvg: '<circle cx="100" cy="100" r="88" />',
  },
  {
    id: 'card_rect',
    name: 'Карта (скругленная)',
    innerSvg: '<rect x="12" y="12" width="176" height="176" rx="18" ry="18" />',
  },
  {
    id: 'square',
    name: 'Квадрат',
    innerSvg: '<rect x="14" y="14" width="172" height="172" rx="6" />',
  },
  {
    id: 'diamond',
    name: 'Ромб',
    innerSvg: '<polygon points="100,10 190,100 100,190 10,100" />',
  },
  {
    id: 'eight_star',
    name: 'Восьмиконечная звезда',
    innerSvg: '<path d="M121.7 47.6L163.6 36.4L152.4 78.3L190 100L152.4 121.7L163.6 163.6L121.7 152.4L100 190L78.3 152.4L36.4 163.6L47.6 121.7L10 100L47.6 78.3L36.4 36.4L78.3 47.6L100 10Z" />',
  },
  {
    id: 'sword',
    name: 'Меч',
    innerSvg: '<path d="M104 36V58H122V66L116 64H110L106 84V142L100 164L94 142V84L90 64H84L78 66V58H96V36L94 32H106L104 36Z" />',
  },
  {
    id: 'crown',
    name: 'Корона (Ферзь/Король)',
    innerSvg: '<path d="M35 145H165L175 65L135 95L100 50L65 95L25 65L35 145ZM35 155H165V168H35V155Z" />',
  },
  {
    id: 'heart',
    name: 'Червы',
    innerSvg: '<path d="M100 165C100 165 30 118 30 72C30 48 48 32 70 32C84 32 95 40 100 50C105 40 116 32 130 32C152 32 170 48 170 72C170 118 100 165 100 165Z" />',
  },
  {
    id: 'spade',
    name: 'Пики',
    innerSvg: '<path d="M100 28C100 28 32 78 32 118C32 140 48 154 68 154C80 154 90 148 95 140L86 172H114L105 140C110 148 120 154 132 154C152 154 168 140 168 118C168 78 100 28 100 28Z" />',
  },
  {
    id: 'club',
    name: 'Трефы',
    innerSvg: '<path d="M100 32C80 32 65 47 65 66C65 77 70 86 78 92C68 89 58 91 50 97C36 108 34 128 45 142C56 155 76 156 89 145L83 172H117L111 145C124 156 144 155 155 142C166 128 164 108 150 97C142 91 132 89 122 92C130 86 135 77 135 66C135 47 120 32 100 32Z" />',
  },
]

const shapesMap = new Map<string, BaseShapeDef>()

for (const shape of BUILTIN_SHAPES) {
  shapesMap.set(shape.id, shape)
}

for (const [path, raw] of Object.entries(rawSvgModules)) {
  const fileName = path.split('/').pop()?.replace(/\.svg$/i, '') || path
  shapesMap.set(fileName, {
    id: fileName,
    name: fileName,
    innerSvg: extractInnerSvg(raw),
  })
}

export function getShapeDef(id: string): BaseShapeDef {
  return shapesMap.get(id) ?? BUILTIN_SHAPES[0]!
}

export function getAllShapes(): BaseShapeDef[] {
  return Array.from(shapesMap.values())
}
