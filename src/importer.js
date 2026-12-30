import { expand } from './core';
import { lang, t } from './i18n';
import {
  sizeInfo,
  sizeKey,
  bodyConflict,
  assignPhotos,
  resolveSource,
  restoreCounts,
  aiIssues,
} from './pattern';

export async function request(path, data) {
  let response;
  try {
    response = await fetch('/api/' + path, {
      method: 'POST', redirect: 'error', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, lang: lang() }),
    });
    const payload = await response.json();
    if (!response.ok && !payload?.issue) throw Error();
    response = payload;
  } catch {
    throw Error(
      t('Could not reach the assistant. Your input is still here. Please try again.')
    );
  }
  if (response?.issue) {
    const failure = Error(t(response.issue));
    failure.unavailable = !!response.unavailable;
    throw failure;
  }
  return response;
}

export function selectedData(input, size, table = 0) {
  const { sizes, group } = sizeInfo(input, table);
  if (size && sizes.length && !sizes.includes(sizeKey(size)))
    throw Error(t('Size unavailable. Choose an original size or request an estimate.'));
  const target = sizeKey(size) || sizes[0] || '';
  const record = group?.sizes.find((o) => o.size === target);
  let source = input.source || '';
  const conflict = bodyConflict(source, record);
  if (record) {
    const profile = group.title + '\n' + record.lines.join('\n');
    // Retain any materials and notes, removing the other size blocks.
    const start = source.indexOf('Using ' + group.title);
    source = source.replace(
      /Using Size [^\n]*hook\s*\n(?:[^\n]+\n)*?(?=Using Size |[*]|The Pattern is|[[]Source page|$)/gi,
      ''
    );
    if (start < 0 || !source.trim()) source = input.source;
    source = 'SELECTED SIZE ' + target + ' (authoritative)\n' + profile + '\n' + source;
    if (record.rows && record.count && record.chain) {
      source = source
        .replace(/(\d+(?:st|nd|rd|th) Row:\s*)\(\w+:\s*Chain [^)]*\)/i, '$1' + record.lines[1])
        .replace(
          /a total of \d+ DC\s*for \w+/i,
          'a total of ' + record.count + ' DC for ' + target
        );
      // Use a single unambiguous endpoint for a body repeated to a size-dependent row.
      if (conflict)
        source = source
          .replace(
            /\((?:XS|S|M|L|XL)(?:\s*[-–]\s*\w+)?\s*=\s*up to [^)]*row\.?\)/gi,
            '(Continue through body row ' + record.rows + ' for ' + target + '.)'
          )
          .replace(
            /\d+(?:th|rd|nd|st)[-–]\d+\w* Row for [^\n]+/gi,
            'Continue to body row ' + record.rows + ' for ' + target + '.'
          );
      if (record.center)
        source = source.replace(/Center is the \d+\w*/i, 'Center is stitch ' + record.center);
      if (record.offset)
        source = source.replace(
          /located the center, count \d+/i,
          'located the center, count ' + record.offset
        );
    }
  } else if (target && sizes.length) source = resolveSource(source, sizes, target);
  return { source, target, sizes, record, conflict, group };
}

export async function makeGuide(input, size = '', table = 0, estimate = '') {
  const { source, target, sizes, record, conflict, group } = selectedData(
    input,
    estimate ? '' : size,
    table
  );
  const notes = [
    input.notes,
    estimate
      ? 'Explicitly estimate for ' + estimate
      : target
        ? 'Use size ' + target + ' only. Do not invent missing sizes.'
        : '',
    record
      ? 'Use the selected size table as authoritative over the example. ' +
        group.title +
        '. ' +
        record.lines.join(' ')
      : '',
    record?.rows
      ? 'Produce exactly ' +
        record.rows +
        ' body rows including repeats before separate edging, straps and ties. Keep each assembly stage as a separate guide step with an unknown count of 0 when necessary. Preserve all pages.'
      : '',
  ].join('\n');
  if (source.length > 45000 || JSON.stringify(input.images || []).length > 3790000)
    throw Error(t('Select a shorter section or fewer scans.'));
  const { result: r } = await request('assist', {
    source,
    notes,
    mode: estimate ? 'estimate' : input.mode || 'import',
    images: input.images,
    video: input.video,
  });
  if (!r?.groups?.length)
    throw Error(t('No clear instructions found. Try a more detailed source.'));
  const list = sizes.length
    ? sizes
    : [...new Set((r.sizes || []).map(sizeKey).filter(Boolean))];
  if (
    !estimate &&
    target &&
    (!list.includes(target) || (r.size && sizeKey(r.size) !== target))
  ) {
    throw Error(t('Size unavailable. Choose an original size or request an estimate.'));
  }
  let rows = expand(r.groups);
  if (!rows.length) throw Error(t('Choose a section of up to 600 rows.'));
  if (!estimate && input.mode !== 'generate') {
    rows = restoreCounts(rows, source);
    if (record?.count && record?.chain) rows[0] = { ...rows[0], count: record.count };
  }
  const refs = assignPhotos(input.media || [], r.photos, rows);
  return {
    name: r.name || t('New pattern'),
    kind: input.mode === 'generate' ? 'generate' : 'import',
    custom: true,
    hook: (!estimate && group?.title.match(/[\d.]+\s*mm/i)?.[0]) || r.hook || '',
    yarn: (!estimate && group?.title.split(';')[0]) || r.yarn || '',
    notes: r.notes || '',
    rows,
    video: input.video,
    size: estimate || target || sizeKey(r.size),
    sizes: estimate ? sizes : list,
    table,
    estimate: !!estimate,
    approximate: !!(input.images?.length && !input.pdf && !input.video && !estimate),
    lang: lang(),
    profile: !estimate && record ? record : null,
    conflict: (!estimate && conflict) || 0,
    refs,
    issues: aiIssues(rows, r.issues),
    checked: Array.isArray(r.issues),
    sourcePages: input.pages || 0,
  };
}

export async function explainRow(row, context = '') {
  const { result } = await request('assist', {
    mode: 'explain',
    source: String(row || '').slice(0, 4000),
    notes: String(context || '').slice(0, 1800),
  });
  if (!result?.explanation?.trim() || !Array.isArray(result?.steps))
    throw Error(t('Check failed. Try again.'));
  return result;
}

export async function checkGuide(rows) {
  const issues = [];
  let start = 0;
  while (start < rows.length - 1) {
    let end = start + 1;
    const batch = [];
    let length = 0;
    while (end <= rows.length && batch.length < 65 && length < 37000) {
      const r = rows[end - 1];
      const line = [end, r.count, r.instruction];
      if (r.instruction.length > 12000)
        throw Error(t('Select a shorter section or fewer scans.'));
      batch.push(line);
      length += JSON.stringify(line).length;
      end++;
    }
    if (batch.length < 2 || JSON.stringify(batch).length > 45000)
      throw Error(t('Select a shorter section or fewer scans.'));
    const { result } = await request('assist', {
      mode: 'check',
      source: JSON.stringify(batch),
      notes:
        'Each row is [absolute one-based row, target count, instruction]. Use absolute row numbers in your response.',
    });
    if (!Array.isArray(result?.issues)) throw Error(t('Check failed. Try again.'));
    issues.push(
      ...aiIssues(rows, result.issues).filter((x) => x.row > start + 1 && x.row < end)
    );
    start = end - 2;
  }
  return issues;
}
