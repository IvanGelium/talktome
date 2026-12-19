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

  // Контекстные штампы: фэнтези, элементы, предметы, пули, сёги и современные символы
  {
    id: 'dagger',
    name: 'Кинжал',
    innerSvg: '<path d="M100 10L119 48V102H132V118H110V154H90V118H68V102H81V48Z" />',
  },
  {
    id: 'battle_axe',
    name: 'Боевой топор',
    innerSvg: '<path d="M95 20H111V172H89V20ZM111 48C138 38 178 45 184 78C178 111 138 118 111 108Z" />',
  },
  {
    id: 'bow',
    name: 'Лук',
    innerSvg: '<path d="M32 18C132 46 170 70 170 100C170 130 132 154 32 182C76 145 92 122 92 100C92 78 76 55 32 18Z" /><rect x="30" y="98" width="148" height="4" />',
  },
  {
    id: 'arrow',
    name: 'Стрела',
    innerSvg: '<g transform="rotate(45 100 100)"><polygon points="82,188 82,88 40,88 100,10 160,88 118,88 118,188" /><polygon points="66,154 82,170 82,188 66,172" /><polygon points="134,154 118,170 118,188 134,172" /></g>',
  },
  {
    id: 'spear',
    name: 'Копьё',
    innerSvg: '<path d="M96 188H104V64H96ZM100 10L126 62H74Z" />',
  },
  {
    id: 'halberd',
    name: 'Алебарда',
    innerSvg: '<path d="M96 188H104V72H96ZM100 10L120 56H80ZM104 68L154 58L162 94L104 86ZM96 68L62 84L96 98Z" />',
  },
  {
    id: 'mace',
    name: 'Булава',
    innerSvg: '<rect x="94" y="90" width="12" height="94" rx="4" /><circle cx="100" cy="62" r="32" /><rect x="94" y="14" width="12" height="32" rx="4" /><rect x="52" y="56" width="32" height="12" rx="4" /><rect x="116" y="56" width="32" height="12" rx="4" />',
  },
  {
    id: 'warhammer',
    name: 'Боевой молот',
    innerSvg: '<rect x="93" y="64" width="14" height="116" rx="4" /><path d="M44 24H156V74H44ZM30 30H44V68H30ZM156 30H170V68H156Z" />',
  },
  {
    id: 'staff',
    name: 'Посох',
    innerSvg: '<rect x="95" y="42" width="10" height="142" rx="5" /><circle cx="100" cy="30" r="22" /><circle cx="100" cy="88" r="9" />',
  },
  {
    id: 'wand',
    name: 'Волшебная палочка',
    innerSvg: '<g transform="rotate(35 100 100)"><rect x="96" y="52" width="8" height="130" rx="4" /><polygon points="100,8 111,38 143,38 117,58 127,90 100,70 73,90 83,58 57,38 89,38" /></g>',
  },
  {
    id: 'quiver',
    name: 'Колчан',
    innerSvg: '<path d="M55 80L145 64V154L125 182H70L55 80Z" /><path d="M90 70L94 18L106 18L108 66ZM120 66L130 22L142 28L134 64ZM63 70L60 24L72 22L77 70Z" />',
  },
  {
    id: 'd20',
    name: 'Дайс d20',
    innerSvg: '<path fill-rule="evenodd" d="M100 10L188 60V140L100 190L12 140V60ZM100 42L50 70V130L100 158L150 130V70Z" /><path d="M100 42L72 100L100 158L128 100Z" />',
  },
  {
    id: 'water_wave',
    name: 'Волна',
    innerSvg: '<path d="M10 58C40 32 70 32 100 58C130 84 160 84 190 58V96C160 122 130 122 100 96C70 70 40 70 10 96ZM10 118C40 92 70 92 100 118C130 144 160 144 190 118V156C160 182 130 182 100 156C70 130 40 130 10 156Z" />',
  },
  {
    id: 'ice_crystal',
    name: 'Ледяная снежинка',
    innerSvg: '<g><rect x="92" y="12" width="16" height="176" rx="7" /><rect x="12" y="92" width="176" height="16" rx="7" /><rect x="92" y="12" width="16" height="176" rx="7" transform="rotate(45 100 100)" /><rect x="12" y="92" width="176" height="16" rx="7" transform="rotate(45 100 100)" /></g>',
  },
  {
    id: 'mountain',
    name: 'Гора',
    innerSvg: '<path d="M6 174L72 54L100 94L126 42L194 174ZM72 54L60 82L78 74L86 90L100 70Z" />',
  },
  {
    id: 'wind',
    name: 'Ветер',
    innerSvg: '<path d="M18 66H112C138 66 138 28 112 28C94 28 86 42 88 54H108C108 46 121 43 122 52C123 58 118 60 112 60H18ZM18 98H156C184 98 184 136 158 136C140 136 132 122 134 110H154C154 119 167 121 168 113C169 107 164 104 158 104H18ZM18 132H102C120 132 120 164 100 164C86 164 79 154 82 144H100C100 150 111 151 111 145C111 140 106 138 100 138H18Z" />',
  },
  {
    id: 'poison',
    name: 'Яд',
    innerSvg: '<path d="M100 12C78 52 42 88 42 126C42 158 68 184 100 184C132 184 158 158 158 126C158 88 122 52 100 12Z" /><circle cx="82" cy="120" r="10" /><circle cx="118" cy="120" r="10" /><path d="M82 144C90 155 110 155 118 144V158C110 168 90 168 82 158Z" />',
  },
  {
    id: 'holy',
    name: 'Святое знамение',
    innerSvg: '<g><rect x="90" y="28" width="20" height="144" rx="5" /><rect x="42" y="78" width="116" height="20" rx="5" /><rect x="90" y="28" width="20" height="144" rx="5" transform="rotate(45 100 100)" /><rect x="42" y="78" width="116" height="20" rx="5" transform="rotate(45 100 100)" /></g>',
  },
  {
    id: 'ankh',
    name: 'Анх',
    innerSvg: '<path fill-rule="evenodd" d="M100 12A40 40 0 1 0 100 92A40 40 0 1 0 100 12ZM100 28A24 24 0 1 1 100 76A24 24 0 1 1 100 28Z" /><rect x="91" y="76" width="18" height="112" rx="4" /><rect x="58" y="92" width="84" height="14" rx="4" />',
  },
  {
    id: 'infinity',
    name: 'Бесконечность',
    innerSvg: '<path fill-rule="evenodd" d="M100 100C78 66 38 58 20 82C0 110 35 146 64 136C84 129 94 114 100 100C106 114 116 129 136 136C165 146 200 110 180 82C162 58 122 66 100 100ZM50 82C70 78 86 88 98 100C86 112 70 122 50 118C29 114 30 86 50 82ZM150 82C171 86 172 114 150 118C130 122 114 112 102 100C114 88 130 78 150 82Z" />',
  },
  {
    id: 'rune_algiz',
    name: 'Руна Альгиз',
    innerSvg: '<path d="M96 190V72H42L78 24L100 60L122 24L158 72H104V190Z" />',
  },
  {
    id: 'rune_kenaz',
    name: 'Руна Кано',
    innerSvg: '<path d="M58 22L146 100L58 178H90L178 100L90 22Z" />',
  },
  {
    id: 'rune_thurisaz',
    name: 'Руна Турисаз',
    innerSvg: '<path d="M70 18H92V182H70ZM92 32L154 64V108L92 128Z" />',
  },
  {
    id: 'rune_ingwaz',
    name: 'Руна Ингуз',
    innerSvg: '<path fill-rule="evenodd" d="M100 18L172 100L100 182L28 100ZM100 50L58 100L100 150L142 100Z" />',
  },
  {
    id: 'torch',
    name: 'Факел',
    innerSvg: '<rect x="92" y="86" width="16" height="98" rx="4" /><path d="M100 10C118 46 139 60 130 92C124 112 112 120 100 120C87 120 72 111 66 92C58 66 84 49 84 34C90 47 99 53 100 61C102 44 95 27 100 10Z" />',
  },
  {
    id: 'campfire',
    name: 'Костёр',
    innerSvg: '<rect x="32" y="140" width="136" height="16" rx="8" transform="rotate(18 100 148)" /><rect x="32" y="140" width="136" height="16" rx="8" transform="rotate(-18 100 148)" /><path d="M100 26C116 56 136 72 128 102C123 122 112 132 100 132C86 132 70 121 66 102C60 80 84 64 86 50C92 66 104 68 100 26Z" />',
  },
  {
    id: 'tent',
    name: 'Палатка',
    innerSvg: '<path fill-rule="evenodd" d="M100 18L188 174H12ZM100 70L64 174H136Z" />',
  },
  {
    id: 'compass',
    name: 'Компас',
    innerSvg: '<path fill-rule="evenodd" d="M100 8A92 92 0 1 0 100 192A92 92 0 1 0 100 8ZM100 28A72 72 0 1 1 100 172A72 72 0 1 1 100 28Z" /><polygon points="100,40 116,100 100,160 84,100" /><circle cx="100" cy="100" r="10" />',
  },
  {
    id: 'map',
    name: 'Карта',
    innerSvg: '<path d="M18 40L66 22V158L18 178ZM74 27L128 45V178L74 160ZM136 46L182 24V160L136 178Z" />',
  },
  {
    id: 'scroll',
    name: 'Свиток',
    innerSvg: '<path d="M36 28H164V64H148V158C148 172 138 180 124 180H64C50 180 40 172 40 158V64H36Z" />',
  },
  {
    id: 'book',
    name: 'Книга',
    innerSvg: '<path d="M100 42C78 28 50 26 24 34V162C50 154 78 156 100 172ZM100 42C122 28 150 26 176 34V162C150 154 122 156 100 172Z" />',
  },
  {
    id: 'potion',
    name: 'Зелье',
    innerSvg: '<circle cx="100" cy="126" r="56" /><rect x="82" y="24" width="36" height="60" rx="8" /><rect x="70" y="16" width="60" height="20" rx="7" />',
  },
  {
    id: 'key',
    name: 'Ключ',
    innerSvg: '<path fill-rule="evenodd" d="M60 56a32 32 0 1 0 0 64a32 32 0 1 0 0-64ZM60 72a16 16 0 1 1 0 32a16 16 0 1 1 0-32Z" /><rect x="82" y="82" width="100" height="14" rx="4" /><rect x="138" y="96" width="14" height="28" rx="3" /><rect x="164" y="96" width="14" height="24" rx="3" />',
  },
  {
    id: 'lock',
    name: 'Замок',
    innerSvg: '<rect x="46" y="84" width="108" height="96" rx="14" /><path d="M68 88V64C68 28 132 28 132 64V88H116V64C116 46 84 46 84 64V88Z" />',
  },
  {
    id: 'chest',
    name: 'Сундук',
    innerSvg: '<rect x="38" y="82" width="124" height="82" rx="8" /><path d="M38 82C38 48 66 34 100 34C134 34 162 48 162 82Z" /><rect x="91" y="94" width="18" height="28" rx="4" />',
  },
  {
    id: 'hourglass',
    name: 'Песочные часы',
    innerSvg: '<path d="M46 18H154V42C154 70 134 88 110 100C134 112 154 130 154 158V182H46V158C46 130 66 112 90 100C66 88 46 70 46 42Z" />',
  },
  {
    id: 'anchor',
    name: 'Якорь',
    innerSvg: '<circle cx="100" cy="30" r="18" /><rect x="92" y="44" width="16" height="126" rx="6" /><rect x="52" y="74" width="96" height="16" rx="6" /><path d="M28 102C40 150 68 174 100 182C132 174 160 150 172 102H152C144 134 124 150 100 156C76 150 56 134 48 102Z" />',
  },
  {
    id: 'footprint',
    name: 'След',
    innerSvg: '<path d="M70 28C92 28 104 46 104 70C104 88 96 99 88 112C82 133 81 154 73 168C61 183 35 177 37 154C40 120 55 101 57 78C58 52 55 28 70 28ZM131 31C150 31 155 53 152 75C150 98 135 113 132 138C129 158 113 176 98 168C83 159 93 138 95 124C100 99 105 85 105 66C108 44 115 31 131 31Z" />',
  },
  {
    id: 'helmet',
    name: 'Шлем',
    innerSvg: '<path fill-rule="evenodd" d="M30 111C30 57 61 24 100 24C139 24 170 57 170 111V126H140V154C140 164 132 170 122 170H78C68 170 60 164 60 154V126H30ZM75 96H125V56C108 53 92 53 75 56Z" />',
  },
  {
    id: 'armor',
    name: 'Броня',
    innerSvg: '<path d="M60 26L20 48L40 84L60 76V174H140V76L160 84L180 48L140 26L100 50Z" />',
  },
  {
    id: 'feather',
    name: 'Перо',
    innerSvg: '<path fill-rule="evenodd" d="M158 20C98 30 62 68 54 130L34 164L47 160L64 182L72 158C102 150 134 112 158 20ZM88 118C99 86 116 63 139 44C118 70 105 98 100 130Z" />',
  },
  {
    id: 'map_pin',
    name: 'Метка на карте',
    innerSvg: '<path fill-rule="evenodd" d="M100 12C58 12 34 44 34 77C34 123 100 190 100 190C100 190 166 123 166 77C166 44 142 12 100 12ZM100 50a30 30 0 1 0 0 60a30 30 0 1 0 0-60Z" />',
  },
  {
    id: 'target',
    name: 'Мишень',
    innerSvg: '<path fill-rule="evenodd" d="M100 10a90 90 0 1 0 0 180a90 90 0 1 0 0-180ZM100 30a70 70 0 1 1 0 140a70 70 0 1 1 0-140Z" /><circle cx="100" cy="100" r="20" />',
  },
  {
    id: 'bullet',
    name: 'Пуля',
    innerSvg: '<path d="M100 24C122 44 128 62 128 80V146H72V80C72 62 78 44 100 24ZM72 146H128V164C128 176 118 184 106 184H94C82 184 72 176 72 164Z" />',
  },
  {
    id: 'bullets',
    name: 'Пули',
    innerSvg: '<path d="M40 50C52 64 56 76 56 88V150H24V88C24 76 28 64 40 50ZM24 150H56V168H24ZM95 36C107 50 111 62 111 74V150H79V74C79 62 83 50 95 36ZM79 150H111V168H79ZM150 50C162 64 166 76 166 88V150H134V88C134 76 138 64 150 50ZM134 150H166V168H134Z" />',
  },
  {
    id: 'bomb',
    name: 'Бомба',
    innerSvg: '<circle cx="100" cy="122" r="56" /><rect x="122" y="58" width="46" height="18" rx="6" transform="rotate(-35 145 67)" /><path d="M156 42L174 24L184 34L166 52Z" /><rect x="93" y="34" width="14" height="34" rx="5" />',
  },
  {
    id: 'shield_heater',
    name: 'Щит (каплевидный)',
    innerSvg: '<path d="M24 26H176V98C176 138 146 170 100 187C54 170 24 138 24 98Z" />',
  },
  {
    id: 'shield_kite',
    name: 'Щит (воздушный змей)',
    innerSvg: '<path d="M100 12L168 42C168 95 151 146 100 188C49 146 32 95 32 42Z" />',
  },
  {
    id: 'shield_crest',
    name: 'Щит с вырезом',
    innerSvg: '<path fill-rule="evenodd" d="M28 30H172V101C172 146 140 176 100 190C60 176 28 146 28 101ZM100 62A38 38 0 1 0 100 138A38 38 0 1 0 100 62Z" />',
  },
  {
    id: 'heart_cracked',
    name: 'Разбитое сердце',
    innerSvg: '<path fill-rule="evenodd" d="M100 165C100 165 30 118 30 72C30 48 48 32 70 32C84 32 95 40 100 50C105 40 116 32 130 32C152 32 170 48 170 72C170 118 100 165 100 165ZM102 52L90 77L103 88L94 104L106 118L96 132L104 148L111 128L103 115L112 102L101 89L112 68Z" />',
  },
  {
    id: 'heart_double',
    name: 'Два сердца',
    innerSvg: '<g transform="translate(-38 -10) scale(.78)"><path d="M100 165C100 165 30 118 30 72C30 48 48 32 70 32C84 32 95 40 100 50C105 40 116 32 130 32C152 32 170 48 170 72C170 118 100 165 100 165Z" /></g><g transform="translate(70 28) scale(.62)"><path d="M100 165C100 165 30 118 30 72C30 48 48 32 70 32C84 32 95 40 100 50C105 40 116 32 130 32C152 32 170 48 170 72C170 118 100 165 100 165Z" /></g>',
  },
  {
    id: 'drop_outline',
    name: 'Капля (контур)',
    innerSvg: '<path fill-rule="evenodd" d="M100 8C75 55 38 92 38 128C38 162 66 190 100 190C134 190 162 162 162 128C162 92 125 55 100 8ZM100 44C114 73 130 101 130 128C130 149 116 164 100 164C84 164 70 149 70 128C70 101 86 73 100 44Z" />',
  },
  {
    id: 'drop_round',
    name: 'Капля (круглая)',
    innerSvg: '<path d="M100 18C90 46 46 86 46 130C46 163 70 186 100 186C130 186 154 163 154 130C154 86 110 46 100 18Z" />',
  },
  {
    id: 'drop_slim',
    name: 'Капля (узкая)',
    innerSvg: '<path d="M100 8C88 56 58 98 58 132C58 164 76 186 100 186C124 186 142 164 142 132C142 98 112 56 100 8Z" />',
  },
  {
    id: 'spark4',
    name: 'Искра',
    innerSvg: '<path d="M100 10C108 62 138 92 190 100C138 108 108 138 100 190C92 138 62 108 10 100C62 92 92 62 100 10Z" />',
  },
  {
    id: 'cloud',
    name: 'Облако',
    innerSvg: '<path d="M42 152C22 152 8 138 8 119C8 100 23 84 43 84C48 55 73 33 105 33C134 33 158 52 166 78C184 84 194 100 194 118C194 138 178 152 158 152Z" />',
  },
  {
    id: 'bubble',
    name: 'Облачко речи',
    innerSvg: '<path d="M24 30H176V142H110L66 184V142H24Z" />',
  },
  {
    id: 'flower',
    name: 'Цветок',
    innerSvg: '<g><circle cx="100" cy="60" r="28" /><circle cx="140" cy="80" r="28" /><circle cx="140" cy="120" r="28" /><circle cx="100" cy="140" r="28" /><circle cx="60" cy="120" r="28" /><circle cx="60" cy="80" r="28" /><circle cx="100" cy="100" r="22" /></g>',
  },
  {
    id: 'chevron',
    name: 'Шеврон',
    innerSvg: '<path d="M24 44L100 120L176 44V92L100 168L24 92Z" />',
  },
  {
    id: 'capsule',
    name: 'Капсула',
    innerSvg: '<rect x="20" y="65" width="160" height="70" rx="35" />',
  },
  {
    id: 'shogi_piece',
    name: 'Сёги: фишка',
    innerSvg: '<path d="M100 10L172 56L154 186H46L28 56Z" />',
  },
  {
    id: 'shogi_king',
    name: 'Сёги: король (王)',
    innerSvg: '<text x="100" y="106" font-family="serif" font-weight="700" font-size="128" text-anchor="middle" dominant-baseline="central">王</text>',
  },
  {
    id: 'shogi_rook',
    name: 'Сёги: ладья (飛)',
    innerSvg: '<text x="100" y="106" font-family="serif" font-weight="700" font-size="128" text-anchor="middle" dominant-baseline="central">飛</text>',
  },
  {
    id: 'shogi_bishop',
    name: 'Сёги: слон (角)',
    innerSvg: '<text x="100" y="106" font-family="serif" font-weight="700" font-size="128" text-anchor="middle" dominant-baseline="central">角</text>',
  },
  {
    id: 'shogi_gold',
    name: 'Сёги: золото (金)',
    innerSvg: '<text x="100" y="106" font-family="serif" font-weight="700" font-size="128" text-anchor="middle" dominant-baseline="central">金</text>',
  },
  {
    id: 'shogi_silver',
    name: 'Сёги: серебро (銀)',
    innerSvg: '<text x="100" y="106" font-family="serif" font-weight="700" font-size="128" text-anchor="middle" dominant-baseline="central">銀</text>',
  },
  {
    id: 'shogi_knight',
    name: 'Сёги: конь (桂)',
    innerSvg: '<text x="100" y="106" font-family="serif" font-weight="700" font-size="128" text-anchor="middle" dominant-baseline="central">桂</text>',
  },
  {
    id: 'shogi_lance',
    name: 'Сёги: стрелка (香)',
    innerSvg: '<text x="100" y="106" font-family="serif" font-weight="700" font-size="128" text-anchor="middle" dominant-baseline="central">香</text>',
  },
  {
    id: 'shogi_pawn',
    name: 'Сёги: пешка (歩)',
    innerSvg: '<text x="100" y="106" font-family="serif" font-weight="700" font-size="128" text-anchor="middle" dominant-baseline="central">歩</text>',
  },
  {
    id: 'rocket',
    name: 'Ракета',
    innerSvg: '<path fill-rule="evenodd" d="M100 8C128 32 144 62 144 98V150L116 174V150H84V174L56 150V98C56 62 72 32 100 8ZM100 64A24 24 0 1 0 100 112A24 24 0 1 0 100 64ZM84 178L70 192H130L116 178Z" />',
  },
  {
    id: 'planet',
    name: 'Планета',
    innerSvg: '<circle cx="100" cy="96" r="56" /><path d="M20 122C42 154 132 174 184 112C155 135 78 136 20 122Z" />',
  },
  {
    id: 'robot',
    name: 'Робот',
    innerSvg: '<rect x="50" y="52" width="100" height="80" rx="14" /><circle cx="76" cy="88" r="10" /><circle cx="124" cy="88" r="10" /><rect x="78" y="104" width="44" height="8" rx="4" /><rect x="96" y="18" width="8" height="34" rx="3" /><circle cx="100" cy="16" r="10" /><rect x="28" y="72" width="22" height="38" rx="8" /><rect x="150" y="72" width="22" height="38" rx="8" /><rect x="68" y="132" width="64" height="52" rx="10" />',
  },
  {
    id: 'warning',
    name: 'Осторожно',
    innerSvg: '<path fill-rule="evenodd" d="M100 12L192 178H8ZM100 54L46 154H154ZM92 76H108L104 124H96ZM92 134H108V150H92Z" />',
  },
  {
    id: 'radiation',
    name: 'Радиация',
    innerSvg: '<g><path d="M100 100L100 10A90 90 0 0 1 178 145Z" /><path d="M100 100L100 10A90 90 0 0 1 178 145Z" transform="rotate(120 100 100)" /><path d="M100 100L100 10A90 90 0 0 1 178 145Z" transform="rotate(240 100 100)" /><circle cx="100" cy="100" r="20" /></g>',
  },
  {
    id: 'arrow_left',
    name: 'Стрелка влево',
    innerSvg: '<g transform="rotate(180 100 100)"><polygon points="10,82 112,82 112,40 190,100 112,160 112,118 10,118" /></g>',
  },
  {
    id: 'arrow_down',
    name: 'Стрелка вниз',
    innerSvg: '<g transform="rotate(180 100 100)"><polygon points="82,190 82,88 40,88 100,10 160,88 118,88 118,190" /></g>',
  },

  // Города, постройки и обитатели для D&D-паков
  {
    id: 'house',
    name: 'Дом',
    innerSvg: '<path d="M100 22L188 94H168V178H118V124H82V178H32V94H12Z" />',
  },
  {
    id: 'tower',
    name: 'Башня',
    innerSvg: '<path fill-rule="evenodd" d="M62 22H82V42H96V22H104V42H118V22H138V56H128V178H72V56H62ZM84 92H116V108H84ZM84 132H116V148H84Z" />',
  },
  {
    id: 'castle',
    name: 'Замок',
    innerSvg: '<path fill-rule="evenodd" d="M18 64H38V40H58V64H72V88H88V64H112V88H128V64H142V40H162V64H182V180H18ZM82 180V128C82 118 90 110 100 104C110 110 118 118 118 128V180Z" />',
  },
  {
    id: 'bridge',
    name: 'Мост',
    innerSvg: '<path d="M8 108H192V148H148V112C148 84 128 64 100 56C72 64 52 84 52 112V148H8Z" />',
  },
  {
    id: 'gear',
    name: 'Шестерёнка',
    innerSvg: '<path fill-rule="evenodd" d="M100 8L123 38L160 24L150 64L190 84L162 110L188 144L148 148L136 186L100 164L64 186L52 148L12 144L38 110L10 84L50 64L40 24L77 38ZM100 68A32 32 0 1 0 100 132A32 32 0 1 0 100 68Z" />',
  },
  {
    id: 'fist',
    name: 'Кулак',
    innerSvg: '<path d="M60 104C46 96 38 108 44 120L58 150C66 168 80 178 98 178H128C154 178 172 160 172 132V106C172 94 156 92 148 102C142 92 126 94 122 104C114 94 100 96 96 108C88 98 72 100 70 110V62C70 48 50 48 50 62V104Z" />',
  },
  {
    id: 'dragon',
    name: 'Дракон',
    innerSvg: '<path fill-rule="evenodd" d="M22 110L58 98L78 68L108 52L138 54L126 74L158 86L184 68L178 112L150 132L160 168L118 152L92 176L88 138L50 148L64 120ZM112 82A8 8 0 1 0 112 98A8 8 0 1 0 112 82Z" />',
  },
  {
    id: 'goblin',
    name: 'Гоблин',
    innerSvg: '<path fill-rule="evenodd" d="M24 78L52 96C58 60 78 34 100 34C122 34 142 60 148 96L176 78L162 120C156 150 130 176 100 176C70 176 44 150 38 120ZM74 88H86V104H74ZM114 88H126V104H114ZM84 132C92 142 108 142 116 132Z" />',
  },
  {
    id: 'ghost',
    name: 'Призрак',
    innerSvg: '<path fill-rule="evenodd" d="M100 16C55 16 30 52 30 96V182L56 160L80 182L100 160L120 182L144 160L170 182V96C170 52 145 16 100 16ZM74 84A10 10 0 1 0 74 104A10 10 0 1 0 74 84ZM126 84A10 10 0 1 0 126 104A10 10 0 1 0 126 84Z" />',
  },
  {
    id: 'slime',
    name: 'Слизь',
    innerSvg: '<path d="M100 22C74 22 25 98 25 132C25 164 58 184 100 184C142 184 175 164 175 132C175 98 126 22 100 22Z" /><circle cx="70" cy="112" r="10" /><circle cx="130" cy="112" r="10" /><path d="M82 140C90 152 110 152 118 140V154C110 164 90 164 82 152Z" />',
  },
  {
    id: 'bat',
    name: 'Летучая мышь',
    innerSvg: '<path d="M100 88C88 64 70 40 22 28C32 58 42 80 72 98C56 106 48 122 38 142C62 138 82 126 100 112C118 126 138 138 162 142C152 122 144 106 128 98C158 80 168 58 178 28C130 40 112 64 100 88Z" />',
  },
  {
    id: 'spider',
    name: 'Паук',
    innerSvg: '<circle cx="100" cy="116" r="36" /><circle cx="100" cy="68" r="24" /><rect x="30" y="104" width="70" height="12" rx="6" transform="rotate(-25 100 100)" /><rect x="30" y="104" width="70" height="12" rx="6" transform="rotate(25 100 100)" /><rect x="30" y="126" width="70" height="12" rx="6" transform="rotate(12 100 100)" /><rect x="30" y="140" width="70" height="12" rx="6" transform="rotate(42 100 100)" /><rect x="100" y="104" width="70" height="12" rx="6" transform="rotate(-25 100 100)" /><rect x="100" y="104" width="70" height="12" rx="6" transform="rotate(25 100 100)" /><rect x="100" y="126" width="70" height="12" rx="6" transform="rotate(168 100 100)" /><rect x="100" y="140" width="70" height="12" rx="6" transform="rotate(138 100 100)" />',
  },
  {
    id: 'snake',
    name: 'Змея',
    innerSvg: '<path d="M38 168C70 148 58 118 82 104C104 91 120 116 146 102C167 91 172 67 156 50C144 37 123 41 116 57L138 62C145 57 148 68 141 73C122 85 107 62 84 74C60 86 68 116 48 132C31 146 22 157 24 176Z" />',
  },
  {
    id: 'fish',
    name: 'Рыба',
    innerSvg: '<path fill-rule="evenodd" d="M22 100C48 60 92 42 130 52C150 57 164 70 177 86L190 68V132L177 114C164 130 150 143 130 148C92 158 48 140 22 100ZM126 84A8 8 0 1 0 126 100A8 8 0 1 0 126 84Z" />',
  },
  {
    id: 'frog',
    name: 'Лягушка',
    innerSvg: '<circle cx="100" cy="116" r="62" /><circle cx="62" cy="68" r="28" /><circle cx="138" cy="68" r="28" /><circle cx="100" cy="120" r="24" /><path d="M78 150C88 162 112 162 122 150V166C112 178 88 178 78 166Z" />',
  },
  {
    id: 'tree',
    name: 'Дерево',
    innerSvg: '<path d="M100 16L164 88H130L176 132H122V186H78V132H24L70 88H36Z" />',
  },
  {
    id: 'mushroom',
    name: 'Гриб',
    innerSvg: '<path d="M100 28C58 28 24 62 24 100H176C176 62 142 28 100 28ZM82 100V162C82 174 90 184 100 184C110 184 118 174 118 162V100Z" />',
  },
  {
    id: 'bird',
    name: 'Птица',
    innerSvg: '<path d="M22 136L68 100L60 62L94 88L138 48L132 94L180 78L144 112L154 152L112 130L80 174L90 134Z" />',
  },
  {
    id: 'horse',
    name: 'Лошадь',
    innerSvg: '<path d="M60 172V98C50 86 40 67 46 43L66 24L80 43L112 47L154 66L144 94L124 86L118 116L158 133L168 174H134L124 137L102 128L80 149V172Z" />',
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
