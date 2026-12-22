import type { CrochetProject, Language, RescueReport } from '../types/hooksync';

export const HERO_IMAGE = '/src/assets/images/hooksync_hero_studio_1797960309490.jpg';
export const RESCUE_DEMO_IMAGE = '/src/assets/images/hooksync_rescue_demo_1797960310114.jpg';

const BEANIE_IMAGE = '/src/assets/images/hooksync_pattern_beanie_1797960310369.jpg';
const TOTE_IMAGE = '/src/assets/images/hooksync_pattern_tote_1797960311741.jpg';
const COASTER_IMAGE = '/src/assets/images/hooksync_pattern_coaster_1797960311496.jpg';

const nowIso = () => new Date().toISOString();

export function createStarterProjects(lang: Language): CrochetProject[] {
  const ts = nowIso();
  if (lang === 'en') {
    return [
      {
        id: 'starter-beanie',
        title: 'Raspberry Ribbed Beanie',
        subtitle: 'Stretchy back-loop half-double crochet brim hat',
        skillLevel: 'beginner',
        hookSize: '5.0 mm',
        yarnWeight: 'Bulky cotton-wool blend',
        imageUrl: BEANIE_IMAGE,
        sourceType: 'starter',
        materials: ['120 g hot pink bulky yarn', '5.0 mm ergonomic hook', '2 locking stitch markers', 'Yarn needle'],
        glossary: [
          { abbr: 'ch', name: 'Chain', description: 'Yarn over and pull through loop on hook.' },
          { abbr: 'hdc', name: 'Half Double Crochet', description: 'YO, insert, YO pull up, YO pull through 3 loops.' },
          { abbr: 'BLO', name: 'Back Loop Only', description: 'Work into the loop farthest from you for ribbing.' },
        ],
        rows: [
          { rowNumber: 1, stitches: 36, instruction: 'Chain 37. Starting in 2nd ch from hook, work 36 hdc across. Turn.', recoveryTip: 'If you end with 35 hdc, add 1 turning ch and work an extra hdc into the base knot.' },
          { rowNumber: 2, stitches: 36, instruction: 'Ch 1, work 36 hdc in BLO across. Mark the very last stitch.', recoveryTip: 'Slanted edge? Check that you caught both loops of the very last stitch.' },
          { rowNumber: 3, stitches: 36, instruction: 'Ch 1, 36 hdc in BLO. Keep consistent tension on the crown edge.', recoveryTip: 'One tight spot? Gently steam-block or pull a tiny extra ease into the adjacent stitch.' },
          { rowNumber: 4, stitches: 36, instruction: 'Ch 1, 36 hdc in BLO. Turn.', recoveryTip: 'Missed a rib bump? Add a slip stitch surface line later so it looks intentional.' },
          { rowNumber: 5, stitches: 36, instruction: 'Ch 1, 32 hdc in BLO, then 4 sl st in BLO for gentle crown shaping.', recoveryTip: 'Forgot the sl st shift? Keep going — you can cinch the crown slightly tighter at assembly.' },
          { rowNumber: 6, stitches: 36, instruction: 'Ch 1, 4 sl st in BLO, 32 hdc in BLO across. Turn.', recoveryTip: 'Uneven fold line? Pin the brim 1 cm lower when finishing for a slouchy cuff.' },
        ],
        currentRow: 2,
        currentStitch: 14,
        completedRows: [1],
        totalStitchesLogged: 50,
        rescuesCount: 1,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'starter-tote',
        title: 'Pink Granny Market Tote',
        subtitle: 'Bold color-block square bag for yarn & groceries',
        skillLevel: 'intermediate',
        hookSize: '4.0 mm',
        yarnWeight: 'DK 100% Cotton',
        imageUrl: TOTE_IMAGE,
        sourceType: 'starter',
        materials: ['200 g magenta, coral & ivory cotton', '4.0 mm hook', 'Tapestry needle'],
        glossary: [
          { abbr: 'MR', name: 'Magic Ring', description: 'Adjustable starting loop for tight centers.' },
          { abbr: 'dc', name: 'Double Crochet', description: 'Tall classic cluster stitch.' },
          { abbr: 'sl st', name: 'Slip Stitch', description: 'Joins rounds cleanly without height.' },
        ],
        rows: [
          { rowNumber: 1, stitches: 12, instruction: 'In MR, ch 3 (counts as dc), work 11 dc. Pull ring tight and join.', recoveryTip: 'Center opening slightly wide? Weave the tail around twice and cinch firmly.' },
          { rowNumber: 2, stitches: 24, instruction: 'Switch to coral. Ch 2, work 2 dc puff clusters in every stitch space around.', recoveryTip: 'Ended with 22 stitches? Tuck 2 dc into the final gap — the granny texture hides it.' },
          { rowNumber: 3, stitches: 36, instruction: 'Switch to hot pink. Form 4 corners: (3 dc, ch 2, 3 dc) in corner spaces.', recoveryTip: 'Corner looks rounded? Add an extra ch 1 inside the corner when blocking.' },
          { rowNumber: 4, stitches: 48, instruction: 'Switch to ivory. Work 3 dc in every side space and full corners.', recoveryTip: 'Square cupping? Step up one hook size (4.5 mm) for the outer border round.' },
        ],
        currentRow: 1,
        currentStitch: 0,
        completedRows: [],
        totalStitchesLogged: 0,
        rescuesCount: 0,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'starter-coaster',
        title: 'Sunny Petal Mug Coaster',
        subtitle: 'Quick 20-minute flower coaster with scalloped rim',
        skillLevel: 'beginner',
        hookSize: '3.5 mm',
        yarnWeight: 'Worsted Cotton',
        imageUrl: COASTER_IMAGE,
        sourceType: 'starter',
        materials: ['25 g sunny yellow, blush & hot pink cotton', '3.5 mm hook', 'Scissors'],
        glossary: [
          { abbr: 'sc', name: 'Single Crochet', description: 'Dense stitch for flat, sturdy centers.' },
          { abbr: 'inc', name: 'Increase', description: '2 stitches in the same base stitch.' },
        ],
        rows: [
          { rowNumber: 1, stitches: 8, instruction: 'With sunny yellow, work 8 sc in a magic ring. Join with sl st.', recoveryTip: 'Too tight? Use ch 3 joined in a loop instead of a magic ring.' },
          { rowNumber: 2, stitches: 16, instruction: 'Ch 1, work 1 inc (2 sc) in each stitch around (16).', recoveryTip: 'Ruffling slightly? Relax your wrist tension on the loop pull-through.' },
          { rowNumber: 3, stitches: 24, instruction: 'Ch 1, repeat (sc, inc) 8 times around (24). Fasten off yellow.', recoveryTip: 'Lost count? Place a marker at stitch 1, 9, and 17.' },
          { rowNumber: 4, stitches: 40, instruction: 'Join hot pink. In each petal space work (sc, 3 dc, sc) to form 8 petals.', recoveryTip: '7 petals instead of 8? Add a tiny button stem and call it an asymmetric daisy.' },
        ],
        currentRow: 1,
        currentStitch: 0,
        completedRows: [],
        totalStitchesLogged: 0,
        rescuesCount: 0,
        createdAt: ts,
        updatedAt: ts,
      },
    ];
  }

  if (lang === 'uk') {
    return [
      {
        id: 'starter-beanie',
        title: 'Малинова шапка-резинка',
        subtitle: 'Еластична шапка напівстовпчиками за задню стінку',
        skillLevel: 'beginner',
        hookSize: '5.0 мм',
        yarnWeight: 'Напівбавовна / товста пряжа',
        imageUrl: BEANIE_IMAGE,
        sourceType: 'starter',
        materials: ['120 г яскраво-рожевої пряжі', 'Гачок 5.0 мм', '2 маркери для петель', 'Голка для пряжі'],
        glossary: [
          { abbr: 'пп', name: 'Повітряна петля', description: 'Базовий набірний ланцюжок.' },
          { abbr: 'нпст', name: 'Напівстовпчик з накидом', description: 'Накид, гачок у петлю, пров’язати всі 3 петлі разом.' },
          { abbr: 'ЗС', name: 'Задня стінка петлі', description: 'Дає еластичний рельєфний візерунок резинки.' },
        ],
        rows: [
          { rowNumber: 1, stitches: 36, instruction: 'Наберіть 37 пп. З 2-ї петлі від гачка пров’яжіть 36 нпст. Поверніть.', recoveryTip: 'Вийшло 35 петель? Додайте 1 повітряну петлю підйому й ще один нпст в основу.' },
          { rowNumber: 2, stitches: 36, instruction: '1 пп, 36 нпст за задню стінку. Позначте останню петлю маркером.', recoveryTip: 'Край косить? Перевірте, що захопили обидві стінки останньої петлі.' },
          { rowNumber: 3, stitches: 36, instruction: '1 пп, 36 нпст за ЗС. Тримайте рівне натягнення біля верхівки.', recoveryTip: 'Стягнута ділянка? Акуратно розрівняйте пряжу парою після завершення.' },
          { rowNumber: 4, stitches: 36, instruction: '1 пп, 36 нпст за ЗС. Поверніть роботу.', recoveryTip: 'Пропустили рельєф? Додайте декоративну строчку з’єднувальними петлями.' },
          { rowNumber: 5, stitches: 36, instruction: '1 пп, 32 нпст за ЗС, далі 4 з’єдн. ст за ЗС для звуження верхівки.', recoveryTip: 'Забули про перехід? Верх легко стягується голкою під час зшивання.' },
          { rowNumber: 6, stitches: 36, instruction: '1 пп, 4 з’єдн. ст за ЗС, 32 нпст за ЗС. Поверніть.', recoveryTip: 'Нерівний відворот? Підколіть край на 1 см нижче для модного об’єму.' },
        ],
        currentRow: 2,
        currentStitch: 14,
        completedRows: [1],
        totalStitchesLogged: 50,
        rescuesCount: 1,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'starter-tote',
        title: 'Рожевий шопер із квадратів',
        subtitle: 'Яскрава сумка у стилі color-block із бавовни',
        skillLevel: 'intermediate',
        hookSize: '4.0 мм',
        yarnWeight: '100% бавовна DK',
        imageUrl: TOTE_IMAGE,
        sourceType: 'starter',
        materials: ['200 г малинової, коралової та кремової бавовни', 'Гачок 4.0 мм', 'Голка'],
        glossary: [
          { abbr: 'КА', name: 'Кільце амігурумі', description: 'Регульоване кільце для щільного центру.' },
          { abbr: 'ст з/н', name: 'Стовпчик з накидом', description: 'Високий класичний елемент бабусиного квадрата.' },
        ],
        rows: [
          { rowNumber: 1, stitches: 12, instruction: 'У КА: 3 пп, 11 ст з/н. Щільно стягніть центр і з’єднайте.', recoveryTip: 'Дірочка в центрі? Обведіть кінчик нитки двічі й зафіксуйте.' },
          { rowNumber: 2, stitches: 24, instruction: 'Кораловий колір. По 2 ст з/н у кожну проміжну арку по колу.', recoveryTip: 'Вийшло 22 замість 24? Пров’яжіть 2 додаткові ст з/н в останній проміжок.' },
          { rowNumber: 3, stitches: 36, instruction: 'Малиновий. Сформуйте 4 кути: (3 ст з/н, 2 пп, 3 ст з/н).', recoveryTip: 'Кут закругляється? Додайте ще 1 пп у кут при блокуванні.' },
          { rowNumber: 4, stitches: 48, instruction: 'Кремовий. По 3 ст з/н у бічні арки та повні кути.', recoveryTip: 'Квадрат загинається? Візьміть гачок 4.5 мм для фінального ряду.' },
        ],
        currentRow: 1,
        currentStitch: 0,
        completedRows: [],
        totalStitchesLogged: 0,
        rescuesCount: 0,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'starter-coaster',
        title: 'Квіткова підставка під чашку',
        subtitle: 'Швидкий проєкт на 20 хвилин із хвилястим краєм',
        skillLevel: 'beginner',
        hookSize: '3.5 мм',
        yarnWeight: 'Щільна бавовна',
        imageUrl: COASTER_IMAGE,
        sourceType: 'starter',
        materials: ['25 г жовтої, ніжно-рожевої та фуксії пряжі', 'Гачок 3.5 мм', 'Ножиці'],
        glossary: [
          { abbr: 'ст б/н', name: 'Стовпчик без накиду', description: 'Щільний елемент для рівної середини.' },
          { abbr: 'пр', name: 'Прибавка', description: '2 стовпчики в одну петлю основи.' },
        ],
        rows: [
          { rowNumber: 1, stitches: 8, instruction: 'Жовтим кольором: 8 ст б/н у кільце амігурумі.', recoveryTip: 'Стягує центр? Зробіть 3 пп у кільце замість КА.' },
          { rowNumber: 2, stitches: 16, instruction: '1 пп, по 1 пр у кожну петлю (16).', recoveryTip: 'Хвилюється край? Трохи послабте натягнення робочої нитки.' },
          { rowNumber: 3, stitches: 24, instruction: '1 пп, повторити (ст б/н, пр) 8 разів (24).', recoveryTip: 'Збилися в рахунку? Поставте маркери на 1, 9 та 17 петлях.' },
          { rowNumber: 4, stitches: 40, instruction: 'Фуксія: у кожну арку (ст б/н, 3 ст з/н, ст б/н) — 8 пелюсток.', recoveryTip: 'Вийшло 7 пелюсток? Додайте листочок збоку як акцент.' },
        ],
        currentRow: 1,
        currentStitch: 0,
        completedRows: [],
        totalStitchesLogged: 0,
        rescuesCount: 0,
        createdAt: ts,
        updatedAt: ts,
      },
    ];
  }

  return [
    {
      id: 'starter-beanie',
      title: 'Малиновая шапка-резинка',
      subtitle: 'Эластичная шапка полустолбиками за заднюю стенку',
      skillLevel: 'beginner',
      hookSize: '5.0 мм',
      yarnWeight: 'Полухлопок / толстая пряжа',
      imageUrl: BEANIE_IMAGE,
      sourceType: 'starter',
      materials: ['120 г ярко-розовой пряжи', 'Крючок 5.0 мм', '2 маркера для петель', 'Игла для пряжи'],
      glossary: [
        { abbr: 'вп', name: 'Воздушная петля', description: 'Базовая цепочка набора.' },
        { abbr: 'псн', name: 'Полустолбик с накидом', description: 'Накид, крючок в петлю, провязать все 3 петли сразу.' },
        { abbr: 'ЗС', name: 'Задняя стенка петли', description: 'Создаёт мягкую и тянущуюся резинку.' },
      ],
      rows: [
        { rowNumber: 1, stitches: 36, instruction: 'Наберите 37 вп. Со 2-й петли от крючка провяжите 36 псн. Поверните.', recoveryTip: 'Получилось 35 петель? Добавьте 1 петлю подъёма и ещё один псн в основание.' },
        { rowNumber: 2, stitches: 36, instruction: '1 вп, 36 псн за заднюю стенку. Поставьте маркер на самую последнюю петлю.', recoveryTip: 'Край косит? Убедитесь, что подхватили обе стенки последней петли.' },
        { rowNumber: 3, stitches: 36, instruction: '1 вп, 36 псн за ЗС. Держите ровное натяжение у макушки.', recoveryTip: 'Есть стянутая петля? Выровняется мягким отпариванием после сборки.' },
        { rowNumber: 4, stitches: 36, instruction: '1 вп, 36 псн за ЗС. Поверните работу.', recoveryTip: 'Сбилась бороздка? Позже проложите декоративную строчку сс поверх.' },
        { rowNumber: 5, stitches: 36, instruction: '1 вп, 32 псн за ЗС, затем 4 сс за ЗС для мягкого сужения макушки.', recoveryTip: 'Пропустили переход? Макушка всё равно красиво стягивается иглой при сшивке.' },
        { rowNumber: 6, stitches: 36, instruction: '1 вп, 4 сс за ЗС, 32 псн за ЗС. Поверните.', recoveryTip: 'Неровный отворот? Сделайте подгиб на 1 см ниже — получится модный объём.' },
      ],
      currentRow: 2,
      currentStitch: 14,
      completedRows: [1],
      totalStitchesLogged: 50,
      rescuesCount: 1,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'starter-tote',
      title: 'Розовый шопер из квадратов',
      subtitle: 'Яркая сумка в стиле color-block из плотного хлопка',
      skillLevel: 'intermediate',
      hookSize: '4.0 мм',
      yarnWeight: '100% хлопок DK',
      imageUrl: TOTE_IMAGE,
      sourceType: 'starter',
      materials: ['200 г малинового, кораллового и кремового хлопка', 'Крючок 4.0 мм', 'Игла'],
      glossary: [
        { abbr: 'КА', name: 'Кольцо амигуруми', description: 'Регулируемая петля для плотного центра.' },
        { abbr: 'ссн', name: 'Столбик с накидом', description: 'Высокий классический элемент квадрата.' },
      ],
      rows: [
        { rowNumber: 1, stitches: 12, instruction: 'В КА: 3 вп (как ссн), ещё 11 ссн. Плотно затяните кольцо и соедините.', recoveryTip: 'Дырочка в центре? Обвейте хвостик дважды по кругу и затяните.' },
        { rowNumber: 2, stitches: 24, instruction: 'Коралловый цвет. По 2 ссн в каждый промежуток по кругу.', recoveryTip: 'Получилось 22 вместо 24? Добавьте 2 ссн в последнюю арку — узор скроет.' },
        { rowNumber: 3, stitches: 36, instruction: 'Малиновый. Сформируйте 4 угла: (3 ссн, 2 вп, 3 ссн).', recoveryTip: 'Угол округляется? Добавьте ещё 1 вп в угол при блокировке.' },
        { rowNumber: 4, stitches: 48, instruction: 'Кремовый. По 3 ссн в боковые арки и полные углы.', recoveryTip: 'Квадрат сворачивается? Возьмите крючок 4.5 мм на финальный ряд.' },
      ],
      currentRow: 1,
      currentStitch: 0,
      completedRows: [],
      totalStitchesLogged: 0,
      rescuesCount: 0,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'starter-coaster',
      title: 'Цветочная подставка под кружку',
      subtitle: 'Быстрый проект на 20 минут с волнистым краем',
      skillLevel: 'beginner',
      hookSize: '3.5 мм',
      yarnWeight: 'Плотный хлопок',
      imageUrl: COASTER_IMAGE,
      sourceType: 'starter',
      materials: ['25 г жёлтого, нежно-розового и фуксии хлопка', 'Крючок 3.5 мм', 'Ножницы'],
      glossary: [
        { abbr: 'сбн', name: 'Столбик без накида', description: 'Плотная петля для ровного центра.' },
        { abbr: 'пр', name: 'Прибавка', description: '2 столбика в одну петлю основания.' },
      ],
      rows: [
        { rowNumber: 1, stitches: 8, instruction: 'Жёлтым цветом: 8 сбн в кольцо амигуруми.', recoveryTip: 'Тяжело затянуть? Начните с 3 вп, замкнутых в кольцо.' },
        { rowNumber: 2, stitches: 16, instruction: '1 вп, по 1 пр в каждую петлю (16).', recoveryTip: 'Пошло волной? Чуть ослабьте натяжение рабочей нити.' },
        { rowNumber: 3, stitches: 24, instruction: '1 вп, повторите (сбн, пр) 8 раз (24).', recoveryTip: 'Сбились со счёта? Поставьте маркеры на 1, 9 и 17 петле.' },
        { rowNumber: 4, stitches: 40, instruction: 'Фуксия: в каждую арку (сбн, 3 ссн, сбн) — 8 лепестков.', recoveryTip: 'Получилось 7 лепестков? Добавьте крошечный листик сбоку как акцент.' },
      ],
      currentRow: 1,
      currentStitch: 0,
      completedRows: [],
      totalStitchesLogged: 0,
      rescuesCount: 0,
      createdAt: ts,
      updatedAt: ts,
    },
  ];
}

export function createSampleRescueReport(lang: Language): RescueReport {
  const ts = nowIso();
  if (lang === 'en') {
    return {
      id: 'sample-rescue-1',
      projectId: 'starter-beanie',
      projectTitle: 'Raspberry Ribbed Beanie',
      summary: 'Skipped stitch gap near the color-change edge leaving one elongated ivory loop.',
      confidenceLabel: 'Visual match: likely skipped stitch + loose tension',
      errors: [
        {
          type: 'Missed stitch',
          location: 'Top ivory row, ~3 stitches from the coral marker',
          severity: 'medium',
          explanation: 'One base stitch was bypassed during the stripe transition, creating a small eyelet gap and pulling the next loop loose.',
        },
        {
          type: 'Uneven tension',
          location: 'Active working loop beside marker',
          severity: 'low',
          explanation: 'The unanchored ivory loop stretched taller than surrounding single crochets.',
        },
      ],
      unravelPlan: {
        rowsToUnravel: 0,
        stitchesToUnravel: 4,
        safeStopMarker: 'Place the coral marker into the clean pink V directly beneath the gap.',
        steps: [
          'Pull back only 4 ivory stitches to reach the stitch just before the gap.',
          'Insert your hook into the skipped pink stitch and tighten the working loop smoothly.',
          'Work 1 sc into the skipped stitch, then resume normally across the last 3 stitches.',
        ],
      },
      creativeTwists: [
        {
          title: 'Turn it into a decorative eyelet stripe',
          technique: 'Mirror the gap by chaining 1 & skipping 1 every 6 stitches across the ivory row.',
          whyItWorks: 'Creates a crisp airy accent band between pink stripes—zero unraveling needed.',
          difficulty: 'easy',
        },
        {
          title: 'Coral French-knot accent',
          technique: 'Tack a tiny coral yarn bow or satin knot right over the stretched loop.',
          whyItWorks: 'Reinforces the loose loop while turning the spot into a playful signature mark.',
          difficulty: 'medium',
        },
      ],
      preventionTip: 'Clip a locking marker into the very last stitch of every row before changing yarn colors.',
      imagePreview: RESCUE_DEMO_IMAGE,
      language: 'en',
      createdAt: ts,
    };
  }
  if (lang === 'uk') {
    return {
      id: 'sample-rescue-1',
      projectId: 'starter-beanie',
      projectTitle: 'Малинова шапка-резинка',
      summary: 'Пропущена петля біля переходу кольору утворила невеликий отвір і витягнуту петлю.',
      confidenceLabel: 'Візуальний аналіз: пропуск петлі + вільне натягнення',
      errors: [
        {
          type: 'Пропущена петля',
          location: 'Верхній світлий ряд, ~3 петлі від коралового маркера',
          severity: 'medium',
          explanation: 'При зміні кольору одна петля основи була пропущена, тому утворилась ажурна дірочка.',
        },
      ],
      unravelPlan: {
        rowsToUnravel: 0,
        stitchesToUnravel: 4,
        safeStopMarker: 'Залиште маркер у чистій рожевій петлі прямо під проміжком.',
        steps: [
          'Розпустіть лише 4 світлі петлі до місця пропуску.',
          'Введіть гачок у пропущену рожеву петлю та вирівняйте робочу нитку.',
          'Пров’яжіть ст б/н у пропущене місце й завершіть ряд.',
        ],
      },
      creativeTwists: [
        {
          title: 'Ажурна смужка по всьому ряду',
          technique: 'Повторіть такий самий пропуск (1 пп, пропустити 1 петлю) кожні 6 петель.',
          whyItWorks: 'Отвір виглядатиме як задумане мереживо між смужками.',
          difficulty: 'easy',
        },
      ],
      preventionTip: 'Завжди позначайте маркером останню петлю перед зміною кольору.',
      imagePreview: RESCUE_DEMO_IMAGE,
      language: 'uk',
      createdAt: ts,
    };
  }
  return {
    id: 'sample-rescue-1',
    projectId: 'starter-beanie',
    projectTitle: 'Малиновая шапка-резинка',
    summary: 'Пропущена петля у перехода цвета: образовалась небольшая дырочка и вытянутая молочная петля.',
    confidenceLabel: 'Визуальный разбор: пропуск петли + слабое натяжение',
    errors: [
      {
        type: 'Пропущенная петля',
        location: 'Верхний молочный ряд, ~3 петли от кораллового маркера',
        severity: 'medium',
        explanation: 'Во время смены цвета одна петля основания осталась непровязанной, из-за чего появился зазор и растянулась соседняя нить.',
      },
      {
        type: 'Неровное натяжение',
        location: 'Рабочая петля рядом с маркером',
        severity: 'low',
        explanation: 'Свободный хвостик вытянулся выше остальных столбиков без накида.',
      },
    ],
    unravelPlan: {
      rowsToUnravel: 0,
      stitchesToUnravel: 4,
      safeStopMarker: 'Оставьте коралловый маркер в ровной розовой петле прямо под зазором.',
      steps: [
        'Распустите всего 4 молочные петли — весь ряд трогать не нужно.',
        'Подхватите пропущенную розовую петлю и мягко подтяните рабочую нить.',
        'Провяжите 1 сбн в пропущенное основание и спокойно завершите край.',
      ],
    },
    creativeTwists: [
      {
        title: 'Ажурная полоса вместо дырочки',
        technique: 'Повторите пропуск (1 вп, пропустить 1 петлю) через каждые 6 петель по всему ряду.',
        whyItWorks: 'Случайный просвет мгновенно превращается в ритмичный декоративный бордюр.',
        difficulty: 'easy',
      },
      {
        title: 'Коралловый мини-узелок',
        technique: 'Прихватите растянутую петлю контрастной коралловой нитью в виде маленького стежка-бантика.',
        whyItWorks: 'Закрепляет петлю от распускания и добавляет авторский акцент.',
        difficulty: 'medium',
      },
    ],
    preventionTip: 'Ставьте блокируемый маркер в самую первую и последнюю петлю перед каждой сменой цвета.',
    imagePreview: RESCUE_DEMO_IMAGE,
    language: 'ru',
    createdAt: ts,
  };
}
