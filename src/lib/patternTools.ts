import type {
  CrochetProject,
  CrochetSession,
  PatternRow,
  PatternScaleOptions,
  RescueReport,
  RescueVerdict,
  SizePresetKey,
} from '../types/hooksync';

export const SIZE_PRESET_FACTORS: Record<SizePresetKey, number> = {
  xs: 0.85,
  s: 0.92,
  m: 1.0,
  l: 1.1,
  xl: 1.22,
};

function positive(n: number, fallback: number, max = 500): number {
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(max, n);
}

/**
 * Computes stitch and row multipliers from a gauge swatch comparison and garment size preset.
 * When your new gauge has MORE stitches per 10cm, you need MORE stitches to hit the same physical width.
 */
export function computeScaleFactors(opts: PatternScaleOptions): {
  stitchFactor: number;
  rowFactor: number;
} {
  const baseSt = positive(opts.baseStitchesPer10cm, 16, 200);
  const baseRows = positive(opts.baseRowsPer10cm, 18, 200);
  const newSt = positive(opts.newStitchesPer10cm, baseSt, 200);
  const newRows = positive(opts.newRowsPer10cm, baseRows, 200);
  const sizeFactor = SIZE_PRESET_FACTORS[opts.sizePreset] ?? 1.0;

  return {
    stitchFactor: (newSt / baseSt) * sizeFactor,
    rowFactor: (newRows / baseRows) * sizeFactor,
  };
}

export function renumberPatternRows(rows: PatternRow[]): PatternRow[] {
  return rows.map((row, idx) => ({
    ...row,
    rowNumber: idx + 1,
    stitches: Math.max(1, Math.round(positive(row.stitches, 1, 1000))),
  }));
}

export interface ScalePreviewResult {
  rows: PatternRow[];
  originalTotalStitches: number;
  scaledTotalStitches: number;
  originalRowCount: number;
  scaledRowCount: number;
  stitchFactor: number;
  rowFactor: number;
}

/**
 * Scales a pattern's stitch counts (and optionally row count) using gauge ratio and size preset.
 */
export function scalePatternRows(
  rows: PatternRow[],
  opts: PatternScaleOptions,
  targetCountLabel = 'st'
): ScalePreviewResult {
  const safeRows = rows.length > 0 ? rows : [];
  const { stitchFactor, rowFactor } = computeScaleFactors(opts);
  const originalTotalStitches = safeRows.reduce((s, r) => s + Math.max(0, r.stitches), 0);

  let workingRows: PatternRow[] = safeRows.map((r) => ({ ...r }));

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

  const scaledRows: PatternRow[] = workingRows.map((row, idx) => {
    const nextStitches = Math.max(1, Math.round(row.stitches * stitchFactor));
    const prevStitches = row.stitches;
    const updatedInstruction =
      nextStitches === prevStitches
        ? row.instruction
        : updateInstructionCount(row.instruction, prevStitches, nextStitches, targetCountLabel);

    return {
      ...row,
      rowNumber: idx + 1,
      stitches: nextStitches,
      instruction: updatedInstruction,
    };
  });

  const scaledTotalStitches = scaledRows.reduce((s, r) => s + r.stitches, 0);

  return {
    rows: scaledRows,
    originalTotalStitches,
    scaledTotalStitches,
    originalRowCount: safeRows.length,
    scaledRowCount: scaledRows.length,
    stitchFactor: Math.round(stitchFactor * 100) / 100,
    rowFactor: Math.round(rowFactor * 100) / 100,
  };
}

function updateInstructionCount(
  instruction: string,
  prevCount: number,
  nextCount: number,
  unitLabel: string
): string {
  const escapedPrev = String(prevCount);
  const parenRegex = new RegExp(`\\(${escapedPrev}\\)`);
  if (parenRegex.test(instruction)) {
    return instruction.replace(parenRegex, `(${nextCount})`);
  }
  const exactToken = new RegExp(`\\b${escapedPrev}\\b`);
  if (exactToken.test(instruction)) {
    return instruction.replace(exactToken, String(nextCount));
  }
  return `${instruction} [${nextCount} ${unitLabel}]`;
}

export interface PrintableLabels {
  hook: string;
  yarn: string;
  rows: string;
  stitches: string;
  materials: string;
  glossary: string;
  steps: string;
  recovery: string;
  row: string;
}

export function buildPrintablePatternMarkdown(
  project: CrochetProject,
  labels: PrintableLabels
): string {
  const lines: string[] = [];
  lines.push(`# ${project.title}`);
  if (project.subtitle) {
    lines.push('', project.subtitle);
  }
  const rowsLabel =
    labels.rows.length > 0 ? labels.rows[0].toUpperCase() + labels.rows.slice(1) : labels.rows;
  lines.push(
    '',
    `- **${labels.hook}:** ${project.hookSize}`,
    `- **${labels.yarn}:** ${project.yarnWeight}`,
    `- **${rowsLabel}:** ${project.rows.length}`
  );

  if (project.materials.length > 0) {
    lines.push('', `## ${labels.materials}`);
    for (const item of project.materials) {
      lines.push(`- ${item}`);
    }
  }

  if (project.glossary.length > 0) {
    lines.push('', `## ${labels.glossary}`);
    for (const g of project.glossary) {
      lines.push(`- **${g.abbr}** (${g.name}): ${g.description}`);
    }
  }

  lines.push('', `## ${labels.steps}`);
  for (const r of project.rows) {
    lines.push(`### ${labels.row} ${r.rowNumber} (${r.stitches} ${labels.stitches})`);
    lines.push(r.instruction);
    if (r.recoveryTip) {
      lines.push(`> *${labels.recovery}:* ${r.recoveryTip}`);
    }
    lines.push('');
  }

  return lines.join('\n').trim() + '\n';
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export interface SessionSummaryStats {
  totalDurationSec: number;
  totalStitches: number;
  avgSpm: number;
  bestSpm: number;
  recentSessions: CrochetSession[];
}

export function computeSessionStats(sessions: CrochetSession[]): SessionSummaryStats {
  if (sessions.length === 0) {
    return {
      totalDurationSec: 0,
      totalStitches: 0,
      avgSpm: 0,
      bestSpm: 0,
      recentSessions: [],
    };
  }
  const totalDurationSec = sessions.reduce((sum, s) => sum + Math.max(0, s.durationSec), 0);
  const totalStitches = sessions.reduce((sum, s) => sum + Math.max(0, s.stitchesLogged), 0);
  const avgSpm =
    totalDurationSec > 0 ? Math.round((totalStitches / (totalDurationSec / 60)) * 10) / 10 : 0;
  const bestSpm = sessions.reduce((max, s) => Math.max(max, s.avgSpm), 0);
  const recentSessions = [...sessions]
    .sort((a, b) => new Date(a.endedAt).getTime() - new Date(b.endedAt).getTime())
    .slice(-10);

  return {
    totalDurationSec,
    totalStitches,
    avgSpm,
    bestSpm: Math.round(bestSpm * 10) / 10,
    recentSessions,
  };
}

/**
 * Provides a deterministic Frog vs. Keep verdict for older/saved rescue reports without an AI verdict.
 */
export function deriveRescueVerdict(report: RescueReport): RescueVerdict {
  if (report.verdict) return report.verdict;
  const rowsUndo = report.unravelPlan?.rowsToUnravel ?? 0;
  const hasHigh = report.errors.some((e) => e.severity === 'high');
  if (rowsUndo <= 1 && !hasHigh) {
    return {
      decision: 'keep',
      headline: report.creativeTwists[0]?.title || 'Keep & Twist',
      reason: report.summary,
      effortScore: 1,
    };
  }
  if (rowsUndo >= 4 || (hasHigh && rowsUndo >= 2)) {
    return {
      decision: 'frog',
      headline: 'Minimal Frog',
      reason: report.unravelPlan?.safeStopMarker || report.summary,
      effortScore: Math.min(5, Math.max(3, rowsUndo)),
    };
  }
  return {
    decision: 'hybrid',
    headline: 'Quick Partial Fix',
    reason: report.unravelPlan?.safeStopMarker || report.summary,
    effortScore: 2,
  };
}
