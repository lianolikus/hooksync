// Keep values in the author's column order. Only resolve lists with matching arity.
const aliases = {
  SMALL: 'S',
  MEDIUM: 'M',
  LARGE: 'L',
  'EXTRA SMALL': 'XS',
  'EXTRA LARGE': 'XL',
  XXL: '2XL',
  XXXL: '3XL',
};
export function sizeKey(label) {
  const upper = String(label || '')
    .toUpperCase()
    .trim()
    .replace(/\s+/g, ' ');
  return aliases[upper] || upper;
}
export function sizesFrom(source) {
  const header = String(source || '').match(
    /(?:^|\n)\s*(?:(?:available|pattern|garment)\s+)?(?:sizes?|размер(?:ы)?|розмір(?:и)?)\s*(?:[:–—-]\s*)?([^\n]{1,155})/i
  );
  if (
    !header ||
    /^\d+(?:\.\d+)?\s*(?:mm\b|hook|yarn|light|sport|worsted|гачок|крючок|мм)/i.test(header[1])
  )
    return [];
  const names = header[1].split(/bust|chest|hook|measure|length|width|[.;]/i)[0];
  if (/^\s*(?:[XSLM0-9]+\s*\/\s*){2,}[XSLM0-9]+\s*$/i.test(names))
    return names.split('/').map(sizeKey);
  const labels = names.match(
    /\b(?:extra (?:small|large)|small|medium|large|\d{1,2}XL?|X{1,5}[SL]|[SML])(?:\/(?:\d{1,2}XL?|X{1,5}[SL]|[SML]))?\b/gi
  );
  const values = labels || names.match(/\b\d{1,3}(?:[-/]\d{1,3})?(?:mo|m|y|t)?\b/gi) || [];
  return [...new Set(values.map(sizeKey))].slice(0, 24);
}
export function resolveSource(text, sizes, target) {
  const i = sizes.map(sizeKey).indexOf(sizeKey(target));
  if (i < 0)
    throw Error(
      'Size ' + target + ' is not listed in this pattern. Choose one of the original sizes.'
    );
  if (sizes.length === 1) return text;
  const values =
    /\b\d+(?:\.\d+)?(?:[ \t]*[\[(][ \t]*\d+(?:\.\d+)?(?:[ \t]*[,/;–-]?[ \t]+\d+(?:\.\d+)?|[,/;–-]\d+(?:\.\d+)?)*[ \t]*[\])])+(?:[ \t]+\d+(?:\.\d+)?(?=[ \t]+(?:st|sc|dc|hdc|ch|cm|rows|g)\b))?|\b\d+(?:\.\d+)?(?:[ \t]*\/[ \t]*\d+(?:\.\d+)?)+\b/gi;
  return text
    .split('\n')
    .map((line) => {
      if (
        /^\s*(?:(?:available|pattern|garment) )?(?:sizes?\b|размер(?:ы)?|розмір(?:и)?)/i.test(
          line
        )
      )
        return 'Selected size: ' + target;
      return line.replace(values, (match) => {
        const parts = match.match(/\d+(?:\.\d+)?/g);
        return parts.length === sizes.length ? parts[i] : match;
      });
    })
    .join('\n');
}

export function videoId(s) {
  try {
    const raw = s.trim();
    const url = new URL(
      /^(?:(?:m|www)\.)?(?:youtu\.be|youtube\.com)\//i.test(raw) ? 'https://' + raw : raw
    );
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port)
      return '';
    const host = url.hostname.replace(/^(www\.|m\.)/, '');
    const id =
      host === 'youtu.be'
        ? url.pathname.slice(1).replace(/\/$/, '')
        : host === 'youtube.com'
          ? (url.pathname === '/watch' && url.searchParams.get('v')) ||
            url.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)\/?$/)?.[1]
          : '';
    if (/^[\w-]{11}$/.test(id || '')) return id;
  } catch {}
  return '';
}

export function timeLabel(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

export function captionText(input) {
  const lines = String(input || '')
    .replace(/\r|\uFEFF/g, '')
    .split('\n');
  let time = '',
    previous = '';
  const out = [];
  let inNote = false;
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].trim();
    if (!line) { inNote = false; continue; }
    if (/^(NOTE\b|STYLE$|REGION$)/.test(line)) inNote = true;
    if (inNote || /^(WEBVTT|Kind:|Language:)/.test(line) ||
        (/^\d+$/.test(line) && lines[i + 1]?.includes('-->'))) continue;
    const manual = line.match(/^\[?((?:\d{1,2}:)?\d{1,4}:[0-5]\d)\]?(?:\s+|$)(.*)$/);
    if (manual && !line.includes('-->')) {
      time = '[' + manual[1] + '] ';
      line = manual[2].trim();
      if (!line) continue;
    }
    if (line.includes('-->')) {
      const match = line.match(/^((?:\d+:)?\d{1,2}:\d\d)/);
      time = match ? '[' + match[1] + '] ' : '';
      continue;
    }
    const clean = line
      .replace(/<[^>]*>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .trim();
    if (!clean || (clean === previous && !time)) continue;
    const fresh =
      previous && clean.startsWith(previous + ' ') ? clean.slice(previous.length + 1) : clean;
    out.push(time + fresh);
    previous = clean;
    time = '';
  }
  return out.join('\n');
}

export function localRows(text) {
  const rows = new Map();
  for (const line of text.split('\n')) {
    const entry = line.match(
      /^\s*(?:rows?|rounds?|rnds?\.?|r|ряд(?:ы|и)?|круг(?:и)?|коло)\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*[:.)–-]\s*(.*)/i
    );
    if (!entry) continue;
    const body = entry[3].trim();
    const match =
      body.match(
        /(?:[\[(]\s*|[-–—=:]\s*|^)(\d+)\s*(?:st(?:s|itches)?\.?|sc|dc|hdc|tr|сбн|ссн|петель|петли|петлі|стовпчиків|столбиков)?\s*[\])\.!]?\s*$/i
      ) ||
      body.match(/\b(\d+)\s+(?:sts?|stitches)\s*[.]?$/i) ||
      body.match(
        /^(?:work\s+)?(\d+)\s+(?:sc|dc|hdc|tr|single crochet|double crochet)\b(?!\s+(?:in|into|per|around|across|each|then|and)\b|,)/i
      );
    const end = Number(entry[2] || entry[1]);
    if (end > 600) continue;
    for (let i = Number(entry[1]); i <= end; i++) {
      if (rows.has(i)) return new Map();
      rows.set(i, { body, count: match ? +match[1] : null });
    }
  }
  return rows;
}

// Stated totals take precedence over an AI estimate on unambiguous numbered rows.
export function restoreCounts(rows, source) {
  const lines = localRows(source);
  if (lines.size !== rows.length || !lines.has(1) || !lines.has(rows.length)) return rows;
  return rows.map((r, i) => {
    const found = lines.get(i + 1);
    return found?.count > 0 && found.count <= 5000 ? { ...r, count: found.count } : r;
  });
}

export function inspectRows(rows) {
  const issues = [];
  for (let i = 1; i < rows.length; i++) {
    const prior = rows[i - 1].count;
    const { count, instruction } = rows[i];
    if (!prior || !count) continue;
    const line = instruction
      .toLowerCase()
      .replace(
        /\b(?:no|without) (?:increases?|decreases?)(?: (?:or|and) (?:increases?|decreases?))?\b/g,
        ''
      );
    const shaping =
      /прибав|додав|збільш|убав|зменш|разом|вместе|пропуст|з’єдн|соедин|арку|кільц|кольц|(?:^|\s)2 (?:сбн|ссн|стовпчик|столбик)|\b(?:inc(?:rease)?s?|dec(?:rease)?s?|sk(?:ip)?|join|clusters?|shells?|spaces?|chain space|new panel|new piece|foundation|magic (?:ring|circle)|turn short|\w*2tog|together|corners?|every other|leave|bind off|sl st in next|fasten on|across two)\b|\b[23]\s+(?:sc|hdc|dc|tr|single crochet|double crochet)\s+(?:in|into)/i.test(
        line
      );
    let expected = prior;
    if (shaping) {
      const change = line.match(/\b(increase|decrease)(?: evenly)? by (\d+)\b/);
      if (change) expected += Number(change[2]) * (change[1] === 'decrease' ? -1 : 1);
      else if (
        /\b(?:inc(?:rease)?|2 (?:sc|dc|hdc|tr|single crochet|double crochet)) in (?:each|every) (?:st|stitch)\b/.test(
          line
        )
      )
        expected *= 2;
      else if (/(?:sc|dc|hdc)2tog (?:across|around)/.test(line) && prior % 2 === 0)
        expected /= 2;
      else continue;
    }
    if (expected < 1 || expected > 5000 || count === expected) continue;
    const reason = shaping
      ? 'The stated shaping gives ' + expected + ' stitches.'
      : 'No increase or decrease explains the change from ' + prior + ' to ' + count + '.';
    const revised = instruction.replace(
      new RegExp(
        '\\b' +
          count +
          '(?=\\s*(?:stitches|sts?\\b|sc\\b|dc\\b|hdc\\b|single crochet|double crochet|петель|петли|петлі|сбн|ссн|стовпчик|столбик|[)\\]]|$))',
        'gi'
      ),
      String(expected)
    );
    issues.push({
      row: i + 1,
      count: expected,
      reason,
      instruction: revised,
      origin: 'Count check',
    });
  }
  return issues;
}

export function aiIssues(rows, issues) {
  if (!Array.isArray(issues)) return [];
  return issues
    .filter(
      (x) =>
        Number.isInteger(x?.row) &&
        x.row >= 2 &&
        x.row <= rows.length &&
        Number.isInteger(x.count) &&
        x.count > 0 &&
        x.count <= 5000 &&
        typeof x.reason === 'string' &&
        typeof x.instruction === 'string' &&
        x.instruction.trim() &&
        (x.count !== rows[x.row - 1].count || x.instruction !== rows[x.row - 1].instruction)
    )
    .map((x) => ({ ...x, origin: 'AI check' }));
}

export function assignPhotos(media, assignments, rows) {
  return media.map(({ id, page, hint, row, finished }) => {
    const answer = assignments?.find((a) => a.id === id);
    const pageStart =
      rows.findIndex((r) => r.page === page) + 1 ||
      (page ? rows.findIndex((r) => r.page > page) + 1 || rows.length : 1);
    let dest = finished ? 0 : row || answer?.row;
    if (!Number.isInteger(dest) || dest > rows.length || dest < 0) dest = pageStart || 1;
    return { id, page, hint, row: dest };
  });
}

// A sizing block may be repeated for different yarn weights and hook sizes.
export function sizingTables(text) {
  const groups = [];
  let group = { title: '', sizes: [] },
    record;
  for (const l of String(text).split('\n')) {
    const line = l.replace(/\s+/g, ' ').trim();
    if (/^using\b/i.test(line) && /\b(?:yarn|hook)\b/i.test(line)) {
      group = { title: line.replace(/^using /i, ''), sizes: [] };
      record = null;
      continue;
    }
    const match = line.match(
      /^(XS|S|M|L|XL|[2-9]XL|Small|Medium|Large|Extra Large|XXL)\s*:\s*(.+)$/i
    );
    if (match) {
      if (!groups.includes(group)) groups.push(group);
      record = { size: sizeKey(match[1]), bust: match[2].split('(')[0].trim(), lines: [line] };
      group.sizes.push(record);
      continue;
    }
    if (!record) continue;
    if (/^Chain\s+\d/i.test(line))
      record.chain = +(line.match(/=\s*(\d+)/) || line.match(/chain\s+(\d+)/i))[1];
    else if (/^total of \d+ (?:DC|SC|HDC|stitches)/i.test(line))
      record.count = +line.match(/\d+/)[0];
    else if (/^center:\s*\d/i.test(line)) record.center = +line.match(/\d+/)[0];
    else if (/^count \d+ stitches/i.test(line)) record.offset = +line.match(/\d+/)[0];
    else if (/^total of (?:\d+ )?rows/i.test(line) && /\d/.test(line))
      record.rows = +line.match(/\d+/)[0];
    else {
      if (line) record = null;
      continue;
    }
    record.lines.push(line);
  }
  return groups.filter(
    (g) => g.sizes.length > 1 && g.sizes.some((s) => s.count || s.chain || s.rows)
  );
}

export function bodyConflict(text, profile) {
  if (!profile?.rows) return 0;
  for (const m of text.matchAll(
    /\b(XS|S|M|L|XL)(?:\s*[-–]\s*(XS|S|M|L|XL))?\s*=\s*up to (\d+)(?:th|rd|nd|st)? row/gi
  )) {
    if ([m[1], m[2]].includes(profile.size) && +m[3] !== profile.rows) return +m[3];
  }
  return 0;
}

export function sizeInfo(input, table = 0) {
  const groups = sizingTables(input?.source || '');
  const group = groups[table];
  return {
    groups,
    group,
    sizes: group
      ? group.sizes.map((r) => r.size)
      : input?.sizes?.length
        ? input.sizes
        : sizesFrom(input?.source),
  };
}

// Offline continuity when the pattern service is unavailable. Do not infer stitch counts.
export function captionSteps(text) {
  const cues = [];
  for (const line of text.split('\n')) {
    const match = line.match(/^\[(?:(\d{1,2}):)?(\d+):([0-5]\d)\]\s*(.+)$/);
    if (!match) continue;
    const [, h, m, s, body] = match;
    const clean = body.trim();
    if (!clean || /^\[[^\]]+\]$/.test(clean)) continue;
    cues.push({ seconds: Number(h || 0) * 3600 + Number(m) * 60 + Number(s), text: clean });
  }
  if (
    !cues.some((c) =>
      /crochet|stitch|yarn|knitting|chain\s+\d|в'яж|вяж|крюч|гач[ок]|столбик|стовпчик|петл/i.test(
        c.text
      )
    )
  )
    return [];
  const rows = [];
  const span = cues.length > 18 ? 36 : 8;
  for (const cue of cues) {
    const prev = rows.at(-1);
    const newStep =
      /^(?:now |so |for |the )*(?:row|round|step|ряд|коло|круг|крок|шаг)\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)/i.test(
        cue.text
      );
    if (
      !prev ||
      newStep ||
      cue.seconds - prev.seconds >= span ||
      prev.instruction.length + cue.text.length > 400
    ) {
      rows.push({ instruction: cue.text, seconds: cue.seconds, count: 0 });
    } else {
      prev.instruction += ' ' + cue.text;
    }
  }
  return rows.length <= 600 ? rows : [];
}
