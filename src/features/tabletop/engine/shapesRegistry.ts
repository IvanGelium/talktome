export interface BaseShapeDef {
  id: string
  name: string
  /** Внутренние теги SVG в системе координат 200×200. */
  innerSvg: string
}

/**
 * Встроенная библиотека форм и штампов. Никаких внешних SVG-файлов:
 * всё рисуется готовыми path/polygon/rect/circle прямо из кода.
 */
const BUILTIN_SHAPES: BaseShapeDef[] = [
  // Базовые формы для фона фишек и карточек
  {
    id: 'circle',
    name: 'Круг',
    innerSvg: '<circle cx="100" cy="100" r="88" />',
  },
  {
    id: 'card_rect',
    name: 'Карта (скруглённая)',
    innerSvg: '<rect x="12" y="12" width="176" height="176" rx="18" ry="18" />',
  },
  {
    id: 'square',
    name: 'Квадрат',
    innerSvg: '<rect x="14" y="14" width="172" height="172" rx="6" />',
  },
  {
    id: 'rounded_square',
    name: 'Квадрат (сильно скруглённый)',
    innerSvg: '<rect x="8" y="8" width="184" height="184" rx="30" />',
  },
  {
    id: 'diamond',
    name: 'Ромб',
    innerSvg: '<polygon points="100,10 190,100 100,190 10,100" />',
  },
  {
    id: 'hexagon',
    name: 'Шестиугольник',
    innerSvg: '<polygon points="100,8 180,54 180,146 100,192 20,146 20,54" />',
  },
  {
    id: 'octagon',
    name: 'Восьмиугольник',
    innerSvg: '<polygon points="61,12 139,12 188,61 188,139 139,188 61,188 12,139 12,61" />',
  },
  {
    id: 'triangle',
    name: 'Треугольник',
    innerSvg: '<polygon points="100,14 190,182 10,182" />',
  },
  {
    id: 'pentagon',
    name: 'Пятиугольник',
    innerSvg: '<polygon points="100,10 190,75 160,180 40,180 10,75" />',
  },
  {
    id: 'oval',
    name: 'Овал',
    innerSvg: '<ellipse cx="100" cy="100" rx="90" ry="62" />',
  },
  {
    id: 'shield',
    name: 'Щит',
    innerSvg: '<path d="M100 12L178 42V102C178 145 145 173 100 190C55 173 22 145 22 102V42Z" />',
  },
  {
    id: 'banner',
    name: 'Вымпел',
    innerSvg: '<path d="M22 16H178V138L100 190L22 138Z" />',
  },
  {
    id: 'star5',
    name: 'Звезда (5 лучей)',
    innerSvg: '<polygon points="100,12 123,74 190,76 137,117 155,182 100,145 45,182 63,117 10,76 77,74" />',
  },
  {
    id: 'star6',
    name: 'Звезда (6 лучей)',
    innerSvg: '<polygon points="100,10 122.5,61 178,55 145,100 178,145 122.5,139 100,190 77.5,139 22,145 55,100 22,55 77.5,61" />',
  },
  {
    id: 'eight_star',
    name: 'Звезда (8 лучей)',
    innerSvg: '<path d="M121.7 47.6L163.6 36.4L152.4 78.3L190 100L152.4 121.7L163.6 163.6L121.7 152.4L100 190L78.3 152.4L36.4 163.6L47.6 121.7L10 100L47.6 78.3L36.4 36.4L78.3 47.6L100 10Z" />',
  },

  // Штампы и иконки
  {
    id: 'sword',
    name: 'Меч',
    innerSvg: '<path d="M104 36V58H122V66L116 64H110L106 84V142L100 164L94 142V84L90 64H84L78 66V58H96V36L94 32H106L104 36Z" />',
  },
  {
    id: 'crown',
    name: 'Корона',
    innerSvg: '<path d="M35 145H165L175 65L135 95L100 50L65 95L25 65L35 145ZM35 155H165V168H35V155Z" />',
  },
  {
    id: 'heart',
    name: 'Сердце',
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
  {
    id: 'bolt',
    name: 'Молния',
    innerSvg: '<path d="M112 8L42 112H92L80 192L158 82H108Z" />',
  },
  {
    id: 'flame',
    name: 'Пламя',
    innerSvg: '<path d="M100 12C124 50 156 70 150 114C146 150 124 186 100 190C72 186 50 150 50 116C48 91 63 70 80 50C84 75 94 86 98 94C96 64 96 36 100 12Z" />',
  },
  {
    id: 'drop',
    name: 'Капля',
    innerSvg: '<path d="M100 12C75 55 38 92 38 128C38 162 66 190 100 190C134 190 162 162 162 128C162 92 125 55 100 12Z" />',
  },
  {
    id: 'skull',
    name: 'Череп',
    innerSvg: '<path d="M100 18C55 18 32 52 32 88C32 111 45 127 60 137V166H140V137C155 127 168 111 168 88C168 52 145 18 100 18Z" />',
  },
  {
    id: 'check',
    name: 'Галочка',
    innerSvg: '<polygon points="82,160 20,98 42,76 82,116 158,40 180,62" />',
  },
  {
    id: 'cross',
    name: 'Плюс',
    innerSvg: '<polygon points="86,18 114,18 114,86 182,86 182,114 114,114 114,182 86,182 86,114 18,114 18,86 86,86" />',
  },
  {
    id: 'x_mark',
    name: 'Крест',
    innerSvg: '<path d="M30 48L48 30L100 82L152 30L170 48L118 100L170 152L152 170L100 118L48 170L30 152L82 100Z" />',
  },
  {
    id: 'flag',
    name: 'Флаг',
    innerSvg: '<path d="M42 18H72V182H42ZM72 32H172L142 68L172 104H72Z" />',
  },
  {
    id: 'arrow_right',
    name: 'Стрелка вправо',
    innerSvg: '<polygon points="10,82 112,82 112,40 190,100 112,160 112,118 10,118" />',
  },
  {
    id: 'arrow_up',
    name: 'Стрелка вверх',
    innerSvg: '<polygon points="82,190 82,88 40,88 100,10 160,88 118,88 118,190" />',
  },
  {
    id: 'moon',
    name: 'Луна',
    innerSvg: '<path d="M120 20C70 34 44 70 44 108C44 151 79 182 120 182C138 182 154 176 168 166C142 160 120 132 120 100C120 68 134 44 152 32C142 25 132 21 120 20Z" />',
  },
  {
    id: 'sun',
    name: 'Солнце',
    innerSvg: '<circle cx="100" cy="100" r="38" /><g><rect x="92" y="4" width="16" height="32" rx="6" /><rect x="92" y="164" width="16" height="32" rx="6" /><rect x="4" y="92" width="32" height="16" rx="6" /><rect x="164" y="92" width="32" height="16" rx="6" /><rect x="92" y="4" width="16" height="32" rx="6" transform="rotate(45 100 100)" /><rect x="92" y="164" width="16" height="32" rx="6" transform="rotate(45 100 100)" /><rect x="4" y="92" width="32" height="16" rx="6" transform="rotate(45 100 100)" /><rect x="164" y="92" width="32" height="16" rx="6" transform="rotate(45 100 100)" /></g>',
  },
  {
    id: 'gem',
    name: 'Кристалл',
    innerSvg: '<polygon points="100,18 162,62 145,170 55,170 38,62" />',
  },
  {
    id: 'leaf',
    name: 'Лист',
    innerSvg: '<path d="M30 166C38 90 78 35 170 22C166 106 119 158 30 166ZM52 146C88 115 111 91 137 62C108 80 79 106 52 146Z" fill-rule="evenodd" />',
  },
  {
    id: 'paw',
    name: 'Лапа',
    innerSvg: '<ellipse cx="100" cy="126" rx="46" ry="38" /><ellipse cx="48" cy="78" rx="20" ry="26" /><ellipse cx="82" cy="48" rx="19" ry="26" /><ellipse cx="118" cy="48" rx="19" ry="26" /><ellipse cx="152" cy="78" rx="20" ry="26" />',
  },
  {
    id: 'eye',
    name: 'Глаз',
    innerSvg: '<path fill-rule="evenodd" d="M12 100C44 44 156 44 188 100C156 156 44 156 12 100ZM100 68a32 32 0 1 0 0 64a32 32 0 1 0 0-64Z" /><circle cx="100" cy="100" r="18" />',
  },
  {
    id: 'coin',
    name: 'Монета',
    innerSvg: '<path fill-rule="evenodd" d="M100 12a88 88 0 1 0 0 176a88 88 0 1 0 0-176ZM100 42a58 58 0 1 1 0 116a58 58 0 0 1 0-116Z" />',
  },
]

const shapesMap = new Map<string, BaseShapeDef>()

for (const shape of BUILTIN_SHAPES) {
  shapesMap.set(shape.id, shape)
}

export function getShapeDef(id: string): BaseShapeDef {
  return shapesMap.get(id) ?? BUILTIN_SHAPES[0]!
}

export function getAllShapes(): BaseShapeDef[] {
  return Array.from(shapesMap.values())
}
