import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPrintablePatternMarkdown,
  computeScaleFactors,
  computeSessionStats,
  deriveRescueVerdict,
  formatDuration,
  renumberPatternRows,
  scalePatternRows,
} from './patternTools.ts';
import type { CrochetProject, CrochetSession, RescueReport } from '../types/hooksync.ts';

test('computeScaleFactors scales upward when gauge is tighter and size is larger', () => {
  const { stitchFactor, rowFactor } = computeScaleFactors({
    baseStitchesPer10cm: 16,
    baseRowsPer10cm: 18,
    newStitchesPer10cm: 20,
    newRowsPer10cm: 22,
    sizePreset: 'l',
    scaleRowCount: true,
  });
  assert.ok(stitchFactor > 1.3);
  assert.ok(rowFactor > 1.3);
});

test('scalePatternRows updates stitch counts, instruction counts, and row numbers', () => {
  const rows = [
    { rowNumber: 1, stitches: 10, instruction: 'Chain 10, sc across (10)', recoveryTip: 'Count loops' },
    { rowNumber: 2, stitches: 10, instruction: '10 sc across', recoveryTip: 'Use markers' },
    { rowNumber: 3, stitches: 12, instruction: 'Inc edges (12)', recoveryTip: 'Check ends' },
  ];
  const result = scalePatternRows(
    rows,
    {
      baseStitchesPer10cm: 10,
      baseRowsPer10cm: 10,
      newStitchesPer10cm: 15,
      newRowsPer10cm: 10,
      sizePreset: 'm',
      scaleRowCount: false,
    },
    'st'
  );
  assert.equal(result.rows.length, 3);
  assert.equal(result.rows[0].stitches, 15);
  assert.ok(result.rows[0].instruction.includes('(15)'));
  assert.ok(result.rows[1].instruction.includes('15 sc across'));
  assert.equal(result.rows[2].stitches, 18);
  assert.equal(result.scaledTotalStitches, 48);
});

test('scalePatternRows resamples row count when scaleRowCount is enabled', () => {
  const rows = Array.from({ length: 10 }, (_, idx) => ({
    rowNumber: idx + 1,
    stitches: 20,
    instruction: `Row ${idx + 1}: 20 sc`,
    recoveryTip: 'Tip',
  }));
  const res = scalePatternRows(rows, {
    baseStitchesPer10cm: 16,
    baseRowsPer10cm: 16,
    newStitchesPer10cm: 16,
    newRowsPer10cm: 24,
    sizePreset: 'm',
    scaleRowCount: true,
  });
  assert.equal(res.rows.length, 15);
  assert.equal(res.rows[14].rowNumber, 15);
});

test('renumberPatternRows reindexes sequentially and clamps stitches >= 1', () => {
  const out = renumberPatternRows([
    { rowNumber: 5, stitches: 0, instruction: 'A', recoveryTip: '' },
    { rowNumber: 9, stitches: 14, instruction: 'B', recoveryTip: '' },
  ]);
  assert.equal(out[0].rowNumber, 1);
  assert.equal(out[0].stitches, 1);
  assert.equal(out[1].rowNumber, 2);
  assert.equal(out[1].stitches, 14);
});

test('buildPrintablePatternMarkdown outputs structured headings and recovery tips', () => {
  const project: CrochetProject = {
    id: 'p1',
    title: 'Berry Beanie',
    subtitle: 'Soft ribbed hat',
    skillLevel: 'beginner',
    hookSize: '5.0 mm',
    yarnWeight: 'Worsted',
    sourceType: 'starter',
    materials: ['120g yarn'],
    glossary: [{ abbr: 'hdc', name: 'Half double', description: 'Yarn over, pull through 3' }],
    rows: [{ rowNumber: 1, stitches: 36, instruction: '36 hdc', recoveryTip: 'Mark last stitch' }],
    currentRow: 1,
    currentStitch: 0,
    completedRows: [],
    totalStitchesLogged: 0,
    rescuesCount: 0,
    createdAt: '',
    updatedAt: '',
  };
  const md = buildPrintablePatternMarkdown(project, {
    hook: 'Hook',
    yarn: 'Yarn',
    rows: 'Rows',
    stitches: 'st',
    materials: 'Materials',
    glossary: 'Abbreviations',
    steps: 'Instructions',
    recovery: 'Recovery',
    row: 'Row',
  });
  assert.ok(md.includes('# Berry Beanie'));
  assert.ok(md.includes('## Materials'));
  assert.ok(md.includes('### Row 1 (36 st)'));
  assert.ok(md.includes('Mark last stitch'));
});

test('formatDuration and computeSessionStats aggregate crochet pace accurately', () => {
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(125), '02:05');
  assert.equal(formatDuration(3661), '1:01:01');

  const sessions: CrochetSession[] = [
    { id: '1', projectId: 'p1', projectTitle: 'A', durationSec: 600, stitchesLogged: 120, avgSpm: 12, endedAt: '2026-12-20T10:00:00Z' },
    { id: '2', projectId: 'p1', projectTitle: 'A', durationSec: 600, stitchesLogged: 180, avgSpm: 18, endedAt: '2026-12-21T10:00:00Z' },
  ];
  const stats = computeSessionStats(sessions);
  assert.equal(stats.totalDurationSec, 1200);
  assert.equal(stats.totalStitches, 300);
  assert.equal(stats.avgSpm, 15);
  assert.equal(stats.bestSpm, 18);
});

test('deriveRescueVerdict handles frog, keep, and hybrid fallback states', () => {
  const base: RescueReport = {
    id: 'r1',
    summary: 'Minor edge bump',
    confidenceLabel: 'High',
    errors: [{ type: 'Skip', location: 'R2', severity: 'low', explanation: '' }],
    unravelPlan: { rowsToUnravel: 1, stitchesToUnravel: 4, safeStopMarker: 'R1', steps: [] },
    creativeTwists: [{ title: 'Add picot edge', technique: '', whyItWorks: '', difficulty: 'easy' }],
    preventionTip: '',
    language: 'en',
    createdAt: '',
  };
  assert.equal(deriveRescueVerdict(base).decision, 'keep');
  assert.equal(
    deriveRescueVerdict({
      ...base,
      errors: [{ type: 'Hole', location: 'R3', severity: 'high', explanation: '' }],
      unravelPlan: { rowsToUnravel: 4, stitchesToUnravel: 40, safeStopMarker: 'R1', steps: [] },
    }).decision,
    'frog'
  );
  assert.equal(
    deriveRescueVerdict({
      ...base,
      unravelPlan: { rowsToUnravel: 2, stitchesToUnravel: 12, safeStopMarker: 'R1', steps: [] },
    }).decision,
    'hybrid'
  );
});
