import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyScaledPatternRows,
  applyPatternCorrections,
  auditPatternMath,
  computeGarmentMaterials,
  createProjectSnapshot,
  extractExplicitRowTotal,
  restoreProjectFromSnapshot,
  scalePatternWithMeasurements,
} from './patternIntelligence.ts';
import type { CrochetProject, PatternRow } from '../types/hooksync.ts';

const baseRows: PatternRow[] = [
  { rowNumber: 1, stitches: 12, instruction: '6 сбн в КА, затем приб в каждую = 12', recoveryTip: '' },
  { rowNumber: 2, stitches: 18, instruction: '(1 сбн, приб) × 6 (18)', recoveryTip: '' },
  { rowNumber: 3, stitches: 18, instruction: '18 сбн ровно', recoveryTip: '' },
];

test('extractExplicitRowTotal parses equals and trailing parenthetical totals', () => {
  assert.equal(extractExplicitRowTotal('6 sc in ring = 12'), 12);
  assert.equal(extractExplicitRowTotal('(sc, inc) x 6 (18)'), 18);
  assert.equal(extractExplicitRowTotal('1 ch, turn, work 24 hdc [24 п.]'), 24);
  assert.equal(extractExplicitRowTotal('Repeat row 2 twice'), null);
});

test('auditPatternMath passes clean shaping patterns and catches mismatches & silent jumps', () => {
  const clean = auditPatternMath(baseRows);
  assert.equal(clean.status, 'ready');
  assert.equal(clean.issues.length, 0);
  assert.equal(clean.score, 100);

  const flawed = auditPatternMath([
    { rowNumber: 1, stitches: 20, instruction: '20 sc across (24)', recoveryTip: '' },
    { rowNumber: 2, stitches: 30, instruction: 'Work evenly across row', recoveryTip: '' },
    { rowNumber: 4, stitches: 30, instruction: '', recoveryTip: '' },
  ]);
  assert.equal(flawed.status, 'fix');
  assert.ok(flawed.issues.some((i) => i.category === 'count-mismatch' && i.rowNumber === 1));
  assert.ok(flawed.issues.some((i) => i.category === 'shaping-jump' && i.rowNumber === 2));
  assert.ok(flawed.issues.some((i) => i.category === 'sequence' && i.rowNumber === 4));
  assert.ok(flawed.issues.some((i) => i.category === 'missing-info' && i.rowNumber === 4));
});

test('applyPatternCorrections updates only proposed rows and rejects invalid proposals', () => {
  const corrected = applyPatternCorrections(baseRows, [
    { rowNumber: 2, stitches: 17, instruction: '(1 sc, inc) × 5 + 2 sc (17)' },
  ]);
  assert.equal(corrected[0].stitches, baseRows[0].stitches);
  assert.equal(corrected[1].stitches, 17);
  assert.equal(corrected[1].instruction, '(1 sc, inc) × 5 + 2 sc (17)');
  assert.throws(
    () =>
      applyPatternCorrections(baseRows, [
        { rowNumber: 9, stitches: 17, instruction: '17 sc' },
      ]),
    /row that does not exist/
  );
});

test('computeGarmentMaterials adds garment-specific notions for tote, cardigan, and beanie', () => {
  const tote = computeGarmentMaterials('tote', 'worsted', '5.0 mm', 1200, 2);
  assert.ok(tote.some((m) => m.key === 'bagLining'));
  assert.ok(tote.some((m) => m.key === 'hook' && m.qty === '5.0 mm'));

  const cardigan = computeGarmentMaterials('cardigan', 'dk', '4.0 mm', 3200, 3);
  assert.ok(cardigan.some((m) => m.key === 'buttons'));
  assert.ok(cardigan.some((m) => m.key === 'blockingMats'));

  const beanie = computeGarmentMaterials('beanie', 'worsted', '5.0 mm', 600, 1);
  assert.ok(beanie.some((m) => m.key === 'pomPom'));
});

test('scalePatternWithMeasurements uses custom dimensions, adjusts shaping, and warns on risky scaling', () => {
  const scaled = scalePatternWithMeasurements(
    baseRows,
    {
      baseStitchesPer10cm: 16,
      baseRowsPer10cm: 18,
      newStitchesPer10cm: 20,
      newRowsPer10cm: 14,
      sizePreset: 'm',
      useCustomMeasurements: true,
      baseWidthCm: 40,
      targetWidthCm: 54,
      baseLengthCm: 40,
      targetLengthCm: 40,
      scaleRowCount: true,
    },
    'st'
  );

  assert.ok(scaled.scaledTotalStitches > scaled.originalTotalStitches);
  assert.ok(scaled.shapingRowsAdjusted >= 1);
  assert.ok(scaled.warnings.some((w) => w.code === 'large-scale'));
  assert.ok(scaled.warnings.some((w) => w.code === 'shaping-risk'));
  assert.ok(scaled.warnings.some((w) => w.code === 'aspect-drift'));
});

test('scalePatternWithMeasurements uses exact imported size rows instead of size multipliers', () => {
  const exactLargeRows: PatternRow[] = [
    { rowNumber: 1, stitches: 24, instruction: '24 sc', recoveryTip: '' },
    { rowNumber: 2, stitches: 30, instruction: '30 sc', recoveryTip: '' },
  ];
  const scaled = scalePatternWithMeasurements(
    baseRows,
    {
      baseStitchesPer10cm: 16,
      baseRowsPer10cm: 18,
      newStitchesPer10cm: 16,
      newRowsPer10cm: 18,
      sizePreset: 'l',
      useCustomMeasurements: false,
      baseWidthCm: 50,
      targetWidthCm: 54,
      baseLengthCm: 24,
      targetLengthCm: 24,
      scaleRowCount: false,
    },
    'st',
    exactLargeRows
  );

  assert.deepEqual(scaled.rows.map((row) => row.stitches), [24, 30]);
  assert.equal(scaled.originalRowCount, 2);
  assert.equal(scaled.stitchFactor, 1);
});

test('applyScaledPatternRows resets tracking and removes stale imported size options', () => {
  const project: CrochetProject = {
    id: 'p-size',
    title: 'Sized project',
    subtitle: 'Imported · M',
    skillLevel: 'beginner',
    hookSize: '5.0 mm',
    yarnWeight: 'Worsted',
    sourceType: 'pdf',
    materials: [],
    glossary: [],
    rows: baseRows,
    sizeOptions: { l: baseRows },
    currentRow: 3,
    currentStitch: 7,
    completedRows: [1, 2],
    totalStitchesLogged: 31,
    rescuesCount: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  const scaled = applyScaledPatternRows(project, baseRows.slice(0, 2), 'L');
  assert.equal(scaled.currentRow, 1);
  assert.equal(scaled.currentStitch, 0);
  assert.deepEqual(scaled.completedRows, []);
  assert.equal(scaled.totalStitchesLogged, 0);
  assert.equal(scaled.sizeOptions, undefined);
  assert.equal(scaled.subtitle, 'Imported · L');
});

test('createProjectSnapshot and restoreProjectFromSnapshot preserve and revert state safely', () => {
  const project: CrochetProject = {
    id: 'p1',
    title: 'Original Beanie',
    subtitle: 'M size',
    skillLevel: 'beginner',
    hookSize: '5.0 mm',
    yarnWeight: 'Worsted',
    sourceType: 'starter',
    materials: [],
    glossary: [],
    rows: baseRows,
    sizeOptions: { l: [{ rowNumber: 1, stitches: 24, instruction: '24 sc', recoveryTip: '' }] },
    currentRow: 2,
    currentStitch: 7,
    completedRows: [1],
    totalStitchesLogged: 19,
    rescuesCount: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  const snap = createProjectSnapshot(project, 'manual', {
    label: 'Checkpoint 1',
    gauge: '16×18 / 10cm',
    note: 'Switched hook slightly looser',
  });

  const mutated: CrochetProject = {
    ...project,
    title: 'Resized Beanie',
    hookSize: '6.0 mm',
    currentRow: 3,
    currentStitch: 10,
    completedRows: [1, 2],
    rows: [...baseRows, { rowNumber: 4, stitches: 18, instruction: '18 sc', recoveryTip: '' }],
    sizeOptions: undefined,
  };

  const restored = restoreProjectFromSnapshot(mutated, snap);
  assert.equal(restored.title, 'Original Beanie');
  assert.equal(restored.hookSize, '5.0 mm');
  assert.equal(restored.currentRow, 2);
  assert.equal(restored.currentStitch, 7);
  assert.deepEqual(restored.completedRows, [1]);
  assert.equal(restored.rows.length, 3);
  assert.deepEqual(restored.sizeOptions, project.sizeOptions);
});
