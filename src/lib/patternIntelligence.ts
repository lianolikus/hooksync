import type {
  CrochetProject,
  MeasurementScaleOptions,
  MeasurementScaleResult,
  PatternAuditIssue,
  PatternAuditReport,
  PatternRow,
  ProjectSnapshot,
  ProjectSnapshotEvent,
  RecommendedMaterial,
  SizePresetKey,
  SizeWarning,
  YarnWeightKey,
} from '../types/hooksync';
import type { YarnPreset } from './yarnEstimator';

export const GARMENT_SIZE_MULTIPLIERS: Record<SizePresetKey, number> = {
  xs: 0.85,
  s: 0.92,
  m: 1.0,
  l: 1.1,
  xl: 1.22,
};

const SHAPING_KEYWORDS_REGEX =
  /(приб|уб|прибав|убав|inc|dec|2\s*в\s*1|2\s*ст\s*в|2\s*sc\s*in|sc2tog|dc2tog|hdc2tog|вместе|разом|по\s*2\s*в|увелич|зменш|збільш|decrease|increase|shape|shaping|raglan|реглан|пройма|armhole|горловин|neck)/i;

const INCREASE_TOKEN_REGEX = /(\binc\b|приб\.?|збільш\.?)/gi;
const DECREASE_TOKEN_REGEX = /(\bdec\b|уб\.?|зменш\.?)/gi;

function clampPositive(value: number, fallback: number, min = 0.1, max = 1000): number {
  if (!Number.isFinite(value) || value < min) return fallback;
  return Math.min(max, value);
}

/**
 * Extracts an explicit final stitch count mentioned in a row instruction (e.g. "= 36", "(36)", "[36]").
 */
export function extractExplicitRowTotal(instruction: string): number | null {
  const text = instruction.trim();
  if (!text) return null;

  // Match "= 36" or "итого 36" / "total 36" / "всього 36"
  const eqMatch = text.match(/(?:=|итого|всього|разом|total)\s*:?\s*(\d{1,4})/i);
  if (eqMatch) return Number(eqMatch[1]);

  // Match trailing "(36)" or "[36]" or "(36 st)" / "(36 п.)"
  const trailMatch = text.match(/[(\[]\s*(\d{1,4})(?:\s*(?:st|sts|п|п\.|петель|петлі|петли|ст|сбн|псн|ссн|sc|hdc|dc))?\s*[)\]]\s*\.?$/i);
  if (trailMatch) return Number(trailMatch[1]);

  return null;
}

export function applyPatternCorrections(
  rows: PatternRow[],
  corrections: Array<Pick<PatternRow, 'rowNumber' | 'stitches' | 'instruction'>>
): PatternRow[] {
  const correctionsByRow = new Map<number, (typeof corrections)[number]>();
  for (const correction of corrections) {
    if (
      !Number.isInteger(correction.rowNumber) ||
      correction.rowNumber < 1 ||
      !Number.isInteger(correction.stitches) ||
      correction.stitches < 1 ||
      correction.stitches > 2000 ||
      !correction.instruction.trim() ||
      correction.instruction.length > 1200 ||
      correctionsByRow.has(correction.rowNumber)
    ) {
      throw new RangeError('Pattern corrections contain an invalid or duplicate row.');
    }
    correctionsByRow.set(correction.rowNumber, correction);
  }

  if ([...correctionsByRow.keys()].some((rowNumber) => !rows.some((row) => row.rowNumber === rowNumber))) {
    throw new RangeError('Pattern corrections reference a row that does not exist.');
  }

  return rows.map((row) => {
    const correction = correctionsByRow.get(row.rowNumber);
    return correction
      ? { ...row, stitches: correction.stitches, instruction: correction.instruction }
      : { ...row };
  });
}

/**
 * Deterministic pre-flight stitch math auditor for a crochet pattern.
 * Checks sequence numbering, empty instructions, declared vs. explicit totals, and unexplained shaping jumps.
 */
export function auditPatternMath(rows: PatternRow[]): PatternAuditReport {
  const issues: PatternAuditIssue[] = [];

  if (rows.length === 0) {
    return {
      status: 'fix',
      score: 0,
      summary: 'No rows found in pattern.',
      issues: [
        {
          rowNumber: null,
          category: 'missing-info',
          severity: 'high',
          title: 'empty-pattern',
          detail: 'Pattern has 0 rows.',
          suggestion: 'Add at least one row before starting.',
        },
      ],
      checkedByAi: false,
      checkedAt: new Date().toISOString(),
    };
  }

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const prev = i > 0 ? rows[i - 1] : null;

    if (row.rowNumber !== i + 1) {
      issues.push({
        rowNumber: row.rowNumber,
        category: 'sequence',
        severity: 'low',
        title: `row-sequence-${row.rowNumber}`,
        detail: `Expected row ${i + 1}, got ${row.rowNumber}.`,
        suggestion: `Renumber row to ${i + 1}.`,
      });
    }

    if (!row.instruction.trim()) {
      issues.push({
        rowNumber: row.rowNumber,
        category: 'missing-info',
        severity: 'medium',
        title: `empty-instruction-${row.rowNumber}`,
        detail: `Row ${row.rowNumber} has no stitch instruction.`,
        suggestion: 'Add stitch instructions for this row.',
      });
      continue;
    }

    const explicitTotal = extractExplicitRowTotal(row.instruction);
    if (explicitTotal !== null && explicitTotal !== row.stitches) {
      issues.push({
        rowNumber: row.rowNumber,
        category: 'count-mismatch',
        severity: 'high',
        title: `mismatch-${row.rowNumber}`,
        detail: `Row ${row.rowNumber} says ${explicitTotal} stitches in text, but counter target is ${row.stitches}.`,
        suggestion: `Align the row target (${row.stitches}) and instruction total (${explicitTotal}).`,
      });
    }

    if (prev) {
      const delta = row.stitches - prev.stitches;
      const absDelta = Math.abs(delta);
      const mentionsShaping = SHAPING_KEYWORDS_REGEX.test(row.instruction);

      if (absDelta > 0 && !mentionsShaping) {
        const pct = prev.stitches > 0 ? absDelta / prev.stitches : 1;
        if (absDelta >= 2 || pct >= 0.1) {
          issues.push({
            rowNumber: row.rowNumber,
            category: 'shaping-jump',
            severity: pct >= 0.25 || absDelta >= 8 ? 'high' : 'medium',
            title: `unexplained-jump-${row.rowNumber}`,
            detail: `Stitch count changes from ${prev.stitches} to ${row.stitches} (${delta > 0 ? '+' : ''}${delta}) without mentioning inc/dec.`,
            suggestion: `Confirm whether row ${row.rowNumber} needs ${Math.abs(delta)} ${delta > 0 ? 'increases' : 'decreases'}.`,
          });
        }
      } else if (delta > 0 && prev.stitches > 0 && delta > prev.stitches * 1.15) {
        // Even with shaping mentioned, more than doubling+15% is suspicious in most crochet rows
        issues.push({
          rowNumber: row.rowNumber,
          category: 'shaping-jump',
          severity: 'medium',
          title: `extreme-increase-${row.rowNumber}`,
          detail: `Stitch count jumps steeply from ${prev.stitches} to ${row.stitches} (+${delta}).`,
          suggestion: 'Double-check whether the pattern repeats an increase sequence twice by mistake.',
        });
      }
    }
  }

  const highCount = issues.filter((x) => x.severity === 'high').length;
  const medCount = issues.filter((x) => x.severity === 'medium').length;
  const lowCount = issues.filter((x) => x.severity === 'low').length;

  const penalty = highCount * 22 + medCount * 10 + lowCount * 4;
  const score = Math.max(15, Math.min(100, 100 - penalty));
  const status = highCount > 0 ? 'fix' : medCount > 0 ? 'check' : 'ready';

  return {
    status,
    score,
    summary:
      issues.length === 0
        ? 'No stitch count or sequence contradictions detected.'
        : `Detected ${issues.length} potential item(s): ${highCount} high, ${medCount} medium, ${lowCount} low.`,
    issues,
    checkedByAi: false,
    checkedAt: new Date().toISOString(),
  };
}

/**
 * Computes garment-aware materials checklist (hook, markers, needle, notions) for the calculator.
 */
export function computeGarmentMaterials(
  presetKey: YarnPreset['key'] | null,
  yarnWeight: YarnWeightKey,
  hookSizeLabel: string,
  totalStitches: number,
  pieces: number
): RecommendedMaterial[] {
  const markerCount = Math.max(2, Math.min(20, Math.round(pieces * 2 + (totalStitches > 1500 ? 4 : 2))));
  const needsBlocking = presetKey === 'cardigan' || presetKey === 'babyBlanket' || presetKey === 'throw' || presetKey === 'scarf';

  const list: RecommendedMaterial[] = [
    { key: 'hook', qty: hookSizeLabel },
    { key: 'markers', qty: `×${markerCount}` },
    { key: 'tapestryNeedle', qty: yarnWeight === 'bulky' ? 'XL' : '×1–2' },
    { key: 'scissors', qty: '×1' },
    { key: 'tapeMeasure', qty: '×1' },
  ];

  if (needsBlocking) {
    list.push({ key: 'blockingMats', qty: presetKey === 'throw' ? 'XL' : '×1' });
  }
  if (presetKey === 'tote') {
    list.push({ key: 'bagLining', qty: '0.5–0.7 м' });
  }
  if (presetKey === 'cardigan') {
    list.push({ key: 'buttons', qty: '×5–7' });
  }
  if (presetKey === 'beanie') {
    list.push({ key: 'pomPom', qty: '×1' });
  }

  return list;
}

/**
 * Scales pattern stitches, rows, and inline shaping markers using either size presets or custom body/project measurements.
 * Also emits warnings whenever simple linear scaling may distort garment geometry.
 */
export function scalePatternWithMeasurements(
  rows: PatternRow[],
  opts: MeasurementScaleOptions,
  targetCountLabel = 'st',
  originalSizeRows?: PatternRow[]
): MeasurementScaleResult {
  const baseSt = clampPositive(opts.baseStitchesPer10cm, 16, 2, 120);
  const baseRows = clampPositive(opts.baseRowsPer10cm, 18, 2, 120);
  const newSt = clampPositive(opts.newStitchesPer10cm, baseSt, 2, 120);
  const newRows = clampPositive(opts.newRowsPer10cm, baseRows, 2, 120);

  const hasOriginalSize = !opts.useCustomMeasurements && Boolean(originalSizeRows?.length);
  const widthFactor = opts.useCustomMeasurements
    ? clampPositive(opts.targetWidthCm, 50, 5, 400) / clampPositive(opts.baseWidthCm, 50, 5, 400)
    : hasOriginalSize
      ? 1
      : GARMENT_SIZE_MULTIPLIERS[opts.sizePreset] ?? 1.0;

  const lengthFactor = opts.useCustomMeasurements
    ? clampPositive(opts.targetLengthCm, 50, 5, 400) / clampPositive(opts.baseLengthCm, 50, 5, 400)
    : hasOriginalSize
      ? 1
      : GARMENT_SIZE_MULTIPLIERS[opts.sizePreset] ?? 1.0;

  const stitchFactor = (newSt / baseSt) * widthFactor;
  const rowFactor = (newRows / baseRows) * lengthFactor;

  const sourceRows =
    !opts.useCustomMeasurements && originalSizeRows?.length ? originalSizeRows : rows;
  const safeRows = sourceRows.length > 0 ? sourceRows : [];
  const originalTotalStitches = safeRows.reduce((sum, r) => sum + Math.max(0, r.stitches), 0);

  let workingRows: PatternRow[] = safeRows.map((r) => ({ ...r }));
  let shapingCountInOriginal = 0;
  for (const r of safeRows) {
    if (SHAPING_KEYWORDS_REGEX.test(r.instruction)) {
      shapingCountInOriginal++;
    }
  }

  if (opts.scaleRowCount && workingRows.length >= 2 && Math.abs(rowFactor - 1) > 0.04) {
    const desiredLen = Math.max(2, Math.min(200, Math.round(workingRows.length * rowFactor)));
    if (desiredLen !== workingRows.length) {
      const resampled: PatternRow[] = [];
      for (let i = 0; i < desiredLen; i++) {
        const srcIdx = Math.min(
          workingRows.length - 1,
          Math.round((i / Math.max(1, desiredLen - 1)) * (workingRows.length - 1))
        );
        resampled.push({ ...workingRows[srcIdx] });
      }
      workingRows = resampled;
    }
  }

  let shapingRowsAdjusted = 0;
  let parityChangedCount = 0;

  const scaledRows: PatternRow[] = workingRows.map((row, idx) => {
    const prevStitches = row.stitches;
    const prevDelta = idx > 0 ? row.stitches - workingRows[idx - 1].stitches : 0;
    const nextStitches = Math.max(1, Math.round(row.stitches * stitchFactor));
    const hasShaping =
      SHAPING_KEYWORDS_REGEX.test(row.instruction) ||
      INCREASE_TOKEN_REGEX.test(row.instruction) ||
      DECREASE_TOKEN_REGEX.test(row.instruction);

    INCREASE_TOKEN_REGEX.lastIndex = 0;
    DECREASE_TOKEN_REGEX.lastIndex = 0;

    if (hasShaping && Math.abs(stitchFactor - 1) > 0.04) {
      shapingRowsAdjusted++;
    }

    if (prevStitches % 2 === 0 && nextStitches % 2 !== 0 && nextStitches !== prevStitches) {
      parityChangedCount++;
    }

    let updatedInstruction = row.instruction;
    if (nextStitches !== prevStitches) {
      updatedInstruction = replaceInstructionCount(updatedInstruction, prevStitches, nextStitches, targetCountLabel);
      // Annotate shaping delta guidance if this row explicitly increases/decreases
      if (hasShaping && prevDelta !== 0) {
        const prevScaled = Math.max(1, Math.round(workingRows[idx - 1].stitches * stitchFactor));
        const newDelta = nextStitches - prevScaled;
        if (Math.abs(newDelta) !== Math.abs(prevDelta) && newDelta !== 0) {
          const sign = newDelta > 0 ? '+' : '';
          updatedInstruction = `${updatedInstruction} [${sign}${newDelta}]`;
        }
      }
    }

    return {
      ...row,
      rowNumber: idx + 1,
      stitches: nextStitches,
      instruction: updatedInstruction,
    };
  });

  const scaledTotalStitches = scaledRows.reduce((sum, r) => sum + r.stitches, 0);

  // Assess risks where simple linear scaling is NOT enough
  const warnings: SizeWarning[] = [];
  const widthPct = Math.round(Math.abs(widthFactor - 1) * 100);
  const lengthPct = Math.round(Math.abs(lengthFactor - 1) * 100);
  const maxDimDeltaPct = Math.max(widthPct, lengthPct);

  if (maxDimDeltaPct >= 22 || Math.abs(stitchFactor - 1) >= 0.3) {
    warnings.push({
      code: 'large-scale',
      severity: 'warn',
      params: { pct: Math.round(Math.max(maxDimDeltaPct, Math.abs(stitchFactor - 1) * 100)) },
    });
  }

  if (shapingCountInOriginal > 0 && (Math.abs(stitchFactor - 1) >= 0.12 || Math.abs(rowFactor - 1) >= 0.15)) {
    warnings.push({
      code: 'shaping-risk',
      severity: 'warn',
      params: { count: shapingCountInOriginal },
    });
  }

  const gaugeAspectRatio = (newSt / baseSt) / Math.max(0.01, newRows / baseRows);
  const dimensionAspectRatio = widthFactor / Math.max(0.01, lengthFactor);
  const aspectDrift = Math.abs(gaugeAspectRatio - dimensionAspectRatio);
  if (aspectDrift >= 0.18) {
    warnings.push({
      code: 'aspect-drift',
      severity: 'warn',
      params: { pct: Math.round(aspectDrift * 100) },
    });
  }

  if (parityChangedCount > 0 && Math.abs(stitchFactor - 1) > 0.04) {
    warnings.push({
      code: 'symmetry-shift',
      severity: 'info',
      params: { count: parityChangedCount },
    });
  }

  return {
    rows: scaledRows,
    originalTotalStitches,
    scaledTotalStitches,
    originalRowCount: safeRows.length,
    scaledRowCount: scaledRows.length,
    widthFactor: Math.round(widthFactor * 100) / 100,
    lengthFactor: Math.round(lengthFactor * 100) / 100,
    stitchFactor: Math.round(stitchFactor * 100) / 100,
    rowFactor: Math.round(rowFactor * 100) / 100,
    shapingRowsAdjusted,
    warnings,
  };
}

function replaceInstructionCount(
  instruction: string,
  prevCount: number,
  nextCount: number,
  unitLabel: string
): string {
  const escaped = String(prevCount);
  const parenRegex = new RegExp(`\\(${escaped}\\)`);
  if (parenRegex.test(instruction)) {
    return instruction.replace(parenRegex, `(${nextCount})`);
  }
  const exactToken = new RegExp(`\\b${escaped}\\b`);
  if (exactToken.test(instruction)) {
    return instruction.replace(exactToken, String(nextCount));
  }
  return `${instruction} [${nextCount} ${unitLabel}]`;
}

export function createProjectSnapshot(
  project: CrochetProject,
  event: ProjectSnapshotEvent,
  options?: {
    label?: string;
    note?: string;
    gauge?: string;
    photoPreview?: string;
  }
): ProjectSnapshot {
  return {
    id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    projectId: project.id,
    event,
    label: options?.label || `${event} · R${project.currentRow}`,
    note: options?.note,
    gauge: options?.gauge,
    photoPreview: options?.photoPreview,
    currentRow: project.currentRow,
    currentStitch: project.currentStitch,
    completedRows: [...project.completedRows],
    hookSize: project.hookSize,
    yarnWeight: project.yarnWeight,
    title: project.title,
    subtitle: project.subtitle,
    rows: project.rows.map((r) => ({ ...r })),
    sizeOptions: project.sizeOptions
      ? Object.fromEntries(
          Object.entries(project.sizeOptions).map(([size, rows]) => [
            size,
            rows?.map((row) => ({ ...row })),
          ])
        ) as Partial<Record<SizePresetKey, PatternRow[]>>
      : undefined,
    createdAt: new Date().toISOString(),
  };
}

export function applyScaledPatternRows(
  project: CrochetProject,
  rows: PatternRow[],
  label: string
): CrochetProject {
  return {
    ...project,
    rows,
    sizeOptions: undefined,
    subtitle: `${project.subtitle.split(' · ')[0]} · ${label}`,
    currentRow: 1,
    currentStitch: 0,
    completedRows: [],
    totalStitchesLogged: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function restoreProjectFromSnapshot(
  current: CrochetProject,
  snapshot: ProjectSnapshot
): CrochetProject {
  const restoredRows = snapshot.rows.length > 0 ? snapshot.rows.map((r) => ({ ...r })) : current.rows;
  return {
    ...current,
    title: snapshot.title || current.title,
    subtitle: snapshot.subtitle ?? current.subtitle,
    hookSize: snapshot.hookSize || current.hookSize,
    yarnWeight: snapshot.yarnWeight || current.yarnWeight,
    rows: restoredRows,
    sizeOptions: snapshot.sizeOptions
      ? Object.fromEntries(
          Object.entries(snapshot.sizeOptions).map(([size, rows]) => [
            size,
            rows?.map((row) => ({ ...row })),
          ])
        ) as Partial<Record<SizePresetKey, PatternRow[]>>
      : undefined,
    currentRow: Math.min(Math.max(1, snapshot.currentRow), restoredRows.length),
    currentStitch: Math.max(0, snapshot.currentStitch),
    completedRows: snapshot.completedRows.filter((n) => n >= 1 && n <= restoredRows.length),
    updatedAt: new Date().toISOString(),
  };
}
