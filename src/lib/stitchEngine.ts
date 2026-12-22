import type { CrochetProject, HookAcousticProfile } from '../types/hooksync';

export function clampRow(project: CrochetProject, rowNumber: number): number {
  const maxRow = Math.max(1, project.rows.length);
  return Math.max(1, Math.min(maxRow, Math.floor(rowNumber)));
}

export function getRowTargetStitches(project: CrochetProject, rowNumber: number): number {
  const row = project.rows.find((r) => r.rowNumber === rowNumber);
  return row ? Math.max(1, row.stitches) : 1;
}

export function computeRemainingStitches(project: CrochetProject): number {
  const target = getRowTargetStitches(project, project.currentRow);
  return Math.max(0, target - project.currentStitch);
}

export function computeProjectProgress(project: CrochetProject): {
  totalPlannedStitches: number;
  completedStitches: number;
  percent: number;
  rowPercent: number;
} {
  const totalPlannedStitches = Math.max(
    1,
    project.rows.reduce((sum, r) => sum + Math.max(1, r.stitches), 0)
  );
  const completedRowsSet = new Set(project.completedRows);
  let completedStitches = 0;
  for (const r of project.rows) {
    if (completedRowsSet.has(r.rowNumber)) {
      completedStitches += Math.max(1, r.stitches);
    } else if (r.rowNumber === project.currentRow) {
      completedStitches += Math.min(r.stitches, Math.max(0, project.currentStitch));
    }
  }
  const target = getRowTargetStitches(project, project.currentRow);
  const rowPercent = Math.min(100, Math.round((project.currentStitch / target) * 100));
  const percent = Math.min(100, Math.round((completedStitches / totalPlannedStitches) * 100));
  return { totalPlannedStitches, completedStitches, percent, rowPercent };
}

export function incrementStitch(project: CrochetProject, amount = 1): {
  project: CrochetProject;
  rowCompleted: boolean;
  finishedProject: boolean;
} {
  const delta = Math.max(1, Math.floor(amount));
  const target = getRowTargetStitches(project, project.currentRow);
  const nextStitch = project.currentStitch + delta;
  const now = new Date().toISOString();

  if (nextStitch >= target) {
    const completedRows = project.completedRows.includes(project.currentRow)
      ? project.completedRows
      : [...project.completedRows, project.currentRow].sort((a, b) => a - b);
    const hasNextRow = project.currentRow < project.rows.length;
    return {
      project: {
        ...project,
        currentRow: hasNextRow ? project.currentRow + 1 : project.currentRow,
        currentStitch: hasNextRow ? 0 : target,
        completedRows,
        totalStitchesLogged: project.totalStitchesLogged + delta,
        updatedAt: now,
      },
      rowCompleted: true,
      finishedProject: !hasNextRow && completedRows.length >= project.rows.length,
    };
  }

  return {
    project: {
      ...project,
      currentStitch: nextStitch,
      totalStitchesLogged: project.totalStitchesLogged + delta,
      updatedAt: now,
    },
    rowCompleted: false,
    finishedProject: false,
  };
}

export function decrementStitch(project: CrochetProject, amount = 1): CrochetProject {
  const delta = Math.max(1, Math.floor(amount));
  const nextStitch = Math.max(0, project.currentStitch - delta);
  return {
    ...project,
    currentStitch: nextStitch,
    totalStitchesLogged: Math.max(0, project.totalStitchesLogged - (project.currentStitch - nextStitch)),
    updatedAt: new Date().toISOString(),
  };
}

export function jumpToRow(project: CrochetProject, rowNumber: number): CrochetProject {
  const safeRow = clampRow(project, rowNumber);
  return {
    ...project,
    currentRow: safeRow,
    currentStitch: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function computeStitchesPerMinute(timestampsMs: number[], windowMs = 60000): number {
  if (timestampsMs.length < 2) return 0;
  const latest = timestampsMs[timestampsMs.length - 1];
  const recent = timestampsMs.filter((t) => latest - t <= windowMs);
  if (recent.length < 2) return 0;
  const spanMin = Math.max(0.05, (recent[recent.length - 1] - recent[0]) / 60000);
  return Math.min(180, Math.round(((recent.length - 1) / spanMin)));
}

/**
 * Dynamically tunes TTS reading speed to match the user's physical stitching pace.
 * Slower stitchers get calm, deliberate narration (~0.78x); faster crocheters get brisk cues (~1.25x).
 */
export function computeAdaptiveSpeechRate(spm: number, userOffset = 0): number {
  let baseRate = 0.96;
  if (spm > 0) {
    if (spm < 12) baseRate = 0.78;
    else if (spm < 24) baseRate = 0.9;
    else if (spm < 40) baseRate = 1.02;
    else if (spm < 60) baseRate = 1.14;
    else baseRate = 1.24;
  }
  const adjusted = baseRate + userOffset;
  return Math.round(Math.max(0.65, Math.min(1.5, adjusted)) * 100) / 100;
}

export const DEFAULT_ACOUSTIC_PROFILE: HookAcousticProfile = {
  calibrated: false,
  baselineEnergy: 0.03,
  swishThreshold: 0.14,
  centroidMinHz: 900,
  centroidMaxHz: 6200,
  samplesCollected: 0,
  avgEnergy: 0.14,
};

export interface SpectralSample {
  rmsEnergy: number;
  centroidHz: number;
}

export function computeSpectralFeatures(
  freqData: Uint8Array,
  sampleRate: number
): SpectralSample {
  const n = freqData.length;
  if (n === 0 || sampleRate <= 0) return { rmsEnergy: 0, centroidHz: 0 };
  const binHz = sampleRate / (n * 2);
  let sumSq = 0;
  let magSum = 0;
  let weightedHzSum = 0;

  for (let i = 0; i < n; i++) {
    const mag = freqData[i] / 255;
    sumSq += mag * mag;
    magSum += mag;
    weightedHzSum += mag * (i * binHz);
  }

  const rmsEnergy = Math.sqrt(sumSq / n);
  const centroidHz = magSum > 0.0001 ? weightedHzSum / magSum : 0;
  return { rmsEnergy, centroidHz };
}

export function calibrateHookProfile(
  samples: SpectralSample[],
  baselineEnergy = 0.03
): HookAcousticProfile {
  if (samples.length === 0) return DEFAULT_ACOUSTIC_PROFILE;
  const energies = samples.map((s) => s.rmsEnergy);
  const centroids = samples.map((s) => s.centroidHz);
  const avgEnergy = energies.reduce((a, b) => a + b, 0) / energies.length;
  const avgCentroid = centroids.reduce((a, b) => a + b, 0) / centroids.length;
  const swishThreshold = Math.max(baselineEnergy * 2.1, avgEnergy * 0.62, 0.06);
  const spread = Math.max(1100, avgCentroid * 0.45);
  return {
    calibrated: true,
    baselineEnergy,
    swishThreshold: Math.min(0.85, Number(swishThreshold.toFixed(4))),
    centroidMinHz: Math.max(300, Math.round(avgCentroid - spread)),
    centroidMaxHz: Math.min(10000, Math.round(avgCentroid + spread)),
    samplesCollected: samples.length,
    avgEnergy: Number(avgEnergy.toFixed(4)),
  };
}

export function detectHookPeak(
  sample: SpectralSample,
  profile: HookAcousticProfile,
  sensitivity: number,
  lastPeakAtMs: number,
  nowMs: number,
  cooldownMs = 420
): boolean {
  if (nowMs - lastPeakAtMs < cooldownMs) return false;
  // sensitivity 0..100: higher sensitivity lowers required threshold
  const factor = 1.45 - Math.max(0, Math.min(100, sensitivity)) / 120;
  const threshold = Math.max(0.035, profile.swishThreshold * factor);
  const energyOk = sample.rmsEnergy >= threshold;
  const centroidOk =
    !profile.calibrated ||
    (sample.centroidHz >= profile.centroidMinHz && sample.centroidHz <= profile.centroidMaxHz);
  return energyOk && centroidOk;
}
