export type Group = {
  count: number; repeat: number; instruction: string; page: number; cue?: number; seconds?: number;
};
type Issue = { row: number; count: number; instruction: string; reason: string };

function local(lang: string | undefined, en: string, ru: string, uk: string) {
  return lang === 'uk' ? uk : lang === 'ru' ? ru : en;
}

// Use a lower bound only for a single contiguous, explicit sequence. Do not
// combine independently numbered sleeves/panels or infer steps from prose.
export function requiredRows(text: string) {
  const marks = text.matchAll(/(?:^|[\s.])(?:rows?|rounds?|ряд(?:ы|и)?|круг(?:и)?|коло)\s*#?(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?\s*(?:\([^)\n]{1,55}\)\s*)?[:.]/gi);
  let last = 0, blocks = 0;
  for (const mark of marks) {
    const start = +mark[1], end = +(mark[2] || mark[1]);
    if (start !== last + 1 || end < start) return 0;
    last = end;
    blocks++;
  }
  if (!blocks || (last < 2 && blocks === 1)) return 0;
  if (/(?:^|\n)\s*(?:final row|последний ряд|останній ряд)\s*:/i.test(text)) last++;
  return last;
}

export function incomplete(lang?: string) {
  return local(lang,
    'The guide omitted numbered rows. Import a smaller section and compare it with the original.',
    'В инструкции пропущены пронумерованные ряды. Импортируйте меньший фрагмент и сверьте его с оригиналом.',
    'В інструкції пропущено пронумеровані ряди. Імпортуйте менший фрагмент і звірте його з оригіналом.');
}

// Check a simple one-for-one row even when the model misses it. Keep the
// source text intact. Do not infer the target of an increase or partial row.
export function checkStraightRows(source: string, issues: Issue[], lang?: string) {
  let rows;
  try { rows = JSON.parse(source); } catch { return issues; }
  if (!Array.isArray(rows) || !rows.every(x => Array.isArray(x) &&
      Number.isSafeInteger(x[0]) && Number.isSafeInteger(x[1]) && typeof x[2] === 'string')) return issues;
  const results = new Map(issues.map(i => [i.row, i]));
  for (let i = 1; i < rows.length; i++) {
    const [row, count, instruction] = rows[i];
    const [priorRow, expected] = rows[i - 1];
    if (row !== priorRow + 1 || count <= 0 || expected <= 0 || expected > 5000 ||
        count === expected || results.has(row)) continue;
    const flat = instruction.replace(/\s+/g, ' ').trim();
    // Intentionally narrow grammar. Examples: "Ch 1, 1 sc in each sc across. Turn."
    if (!/^(?:(?:ch(?:ain)? 1|turn)[., ]+){0,2}(?:1 )?(?:sc|hdc|dc|single crochet|half double crochet|double crochet) (?:in|into) (?:each|every) (?:sc|dc|hdc|st|stitch)(?: across)?(?:[., ]+(?:turn|fasten off))?[.!]?$/i.test(flat) &&
        !/^(?:1 в\.?\s*п\.?[., ]+)?(?:по )?(?:1 )?(?:сбн|ссн|столбик без накида|стовпчик без накиду) (?:в|у) (?:каждую петлю|кожну петлю)(?:[., ]+(?:поворот|повернуть|повернути))?[.!]?$/i.test(flat)) continue;
    results.set(row, {
      row, count: expected, instruction,
      reason: local(lang,
        'One stitch per stitch keeps the previous total of ' + expected + '.',
        'По одному столбику в каждую петлю. Сохраняется число петель предыдущего ряда (' + expected + ').',
        'По одному стовпчику в кожну петлю. Зберігається кількість петель попереднього ряду (' + expected + ').'),
    });
  }
  return [...results.values()].sort((a,b) => a.row - b.row);
}

// A cluster of three is not a round of three. Only enable automatic row
// completion when a total is actually stated within that section of the captions.
export function verifyVideo(result: {groups: Group[]; sizes: string[]; size: string; issues: Issue[]}, indexed: string) {
  const chunks = indexed.split(/\[cue \d+\]/g);
  let expanded = 0;
  const unknown = new Set<number>();
  for (let i = 0; i < result.groups.length; i++) {
    const group = result.groups[i];
    const start = group.cue || 0;
    const next = result.groups[i + 1]?.cue || chunks.length;
    const segment = start > 0 && start < chunks.length && next > start
      ? chunks.slice(start, next).join(' ').replace(/\s+/g, ' ') : '';
    const number = group.count;
    const explicit = new RegExp(
      '(?:total (?:of )?|you (?:should |now )?have |всего |итого |усього |всього |разом )' +
      number + '\\s+(?:stitches|sts\\b|dc\\b|sc\\b|hdc\\b|double crochets?|single crochets?|пет|столб|стовп)' +
      '|\\b' + number + '\\s+(?:stitches|sts|dc|sc|hdc) (?:in total|altogether)', 'i');
    if (!number || !explicit.test(segment)) {
      group.count = 0;
      for (let n = 1; n <= group.repeat; n++) unknown.add(expanded + n);
    }
    expanded += group.repeat;
  }
  result.issues = result.issues.filter(issue => !unknown.has(issue.row) && !unknown.has(issue.row - 1));
  // Only a size offered by the author is selectable. A hook size or a number of rounds is not a garment size.
  result.sizes = result.sizes.filter(size => {
    if (!size.trim() || /rows?|rounds?|круг|ряд|mm|мм|коло/i.test(size)) return false;
    const cleaned = size.toLowerCase().trim();
    return indexed.toLowerCase().split(/(?:\bsizes?\b|размер|розмір)/i).slice(1)
      .some(part => part.slice(0,90).split(/[\s,;:/()]+/).includes(cleaned));
  });
  if (!result.sizes.includes(result.size)) result.size = '';
}
