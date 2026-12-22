import type { VoiceCommandAction } from '../types/hooksync';

const WORD_NUMBERS: Record<string, number> = {
  // English
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20,
  // Russian
  один: 1, одна: 1, первый: 1, первую: 1, два: 2, две: 2, второй: 2, три: 3, третий: 3,
  четыре: 4, четвёртый: 4, четвертый: 4, пять: 5, пятый: 5, шесть: 6, шестой: 6,
  семь: 7, седьмой: 7, восемь: 8, восьмой: 8, девять: 9, девятый: 9, десять: 10, десятый: 10,
  // Ukrainian
  одина: 1, перший: 1, другий: 2, третій: 3, чотири: 4, четвертий: 4,
  "п'ять": 5, "п’ять": 5, пятий: 5, шість: 6, шостий: 6, сім: 7, сьомий: 7,
  вісім: 8, восьмий: 8, "дев'ять": 9, "дев’ять": 9, девьятий: 9, "дев’ятий": 9,
};

function stripWakeWord(input: string): string {
  return input
    .toLowerCase()
    .replace(/[,.:;!?]+/g, ' ')
    .replace(/\b(hooksync|hook sync|хаксинк|хак синк|хаксінк|хак сінк|хуксинк|хуксінк)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractNumber(text: string): number | null {
  const digitMatch = text.match(/\b(\d{1,3})\b/);
  if (digitMatch) {
    const val = parseInt(digitMatch[1], 10);
    if (Number.isFinite(val) && val > 0) return val;
  }
  const tokens = text.split(' ');
  for (const t of tokens) {
    if (WORD_NUMBERS[t] !== undefined) return WORD_NUMBERS[t];
  }
  return null;
}

export function parseVoiceCommand(rawInput: string): VoiceCommandAction {
  const raw = rawInput.trim();
  if (!raw) return { type: 'UNKNOWN', raw };

  const text = stripWakeWord(raw);

  // Remaining stitches query (EN / RU / UK)
  if (
    /(how many.*left|stitches left|remaining|сколько петель|скільки петель|осталось петель|залишилось петель|залишилося петель)/.test(
      text
    )
  ) {
    return { type: 'STITCHES_LEFT' };
  }

  // Start/jump to specific row
  if (/(start|go to|jump to|set|начни|перейди|почни|відкрий|став|рядок|ряд|row)/.test(text)) {
    const isNext = /(next|следующ|след|наступн)/.test(text);
    const isPrev = /(prev|previous|back|предыдущ|пред|назад|попередн)/.test(text);
    if (isNext) return { type: 'NEXT_ROW' };
    if (isPrev) return { type: 'PREV_ROW' };
    const num = extractNumber(text);
    if (num !== null) {
      return { type: 'START_ROW', row: num };
    }
  }

  // Next / previous row without keyword
  if (/(next row|следующий ряд|наступний ряд|finish row|конец ряда|кінець ряду)/.test(text)) {
    return { type: 'NEXT_ROW' };
  }
  if (/(previous row|prev row|предыдущий ряд|попередній ряд)/.test(text)) {
    return { type: 'PREV_ROW' };
  }

  // Repeat / read instruction aloud
  if (/(repeat|read|instruction|повтори|прочитай|озвучь|озвуч|інструкці|инструкц|что дальше|що далі)/.test(text)) {
    return { type: 'READ_INSTRUCTION' };
  }

  // Undo / mistake rescue
  if (/(undo|cancel|отмен|скасуй|верни|поверни)/.test(text)) {
    return { type: 'UNDO' };
  }
  if (/(mistake|rescue|error|ошибк|спас|помилк|порятун|распустит|розпустит)/.test(text)) {
    return { type: 'OPEN_RESCUE' };
  }

  // Pause / resume
  if (/(pause|stop|пауза|стоп|зупини|останови)/.test(text)) {
    return { type: 'PAUSE' };
  }
  if (/(resume|continue|продолж|продовж|дальше|далі)/.test(text)) {
    return { type: 'RESUME' };
  }

  // Speed adjustment
  if (/(faster|speed up|быстрее|швидше)/.test(text)) {
    return { type: 'FASTER' };
  }
  if (/(slower|slow down|медленнее|повільніше)/.test(text)) {
    return { type: 'SLOWER' };
  }

  // Increment / decrement stitch
  if (/(plus|add|\+1|плюс|добавь|додай)/.test(text)) {
    return { type: 'INCREMENT_STITCH', amount: extractNumber(text) ?? 1 };
  }
  if (/(minus|subtract|-1|минус|мінус|убери|прибери)/.test(text)) {
    return { type: 'DECREMENT_STITCH', amount: extractNumber(text) ?? 1 };
  }

  return { type: 'UNKNOWN', raw };
}
