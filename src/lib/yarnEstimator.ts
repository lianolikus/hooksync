import type {
  DimensionUnit,
  StitchTypeKey,
  YarnEstimateInput,
  YarnEstimateResult,
  YarnWeightKey,
} from '../types/hooksync';

export const CM_PER_INCH = 2.54;
export const YARDS_PER_METER = 1.09361;

export const STITCH_CONSUMPTION_MULTIPLIERS: Record<StitchTypeKey, number> = {
  sc: 1.0,
  hdc: 1.18,
  dc: 1.36,
  tr: 1.54,
  shell: 1.72,
};

export const YARN_WEIGHT_MULTIPLIERS: Record<YarnWeightKey, number> = {
  lace: 0.88,
  sport: 0.94,
  dk: 1.0,
  worsted: 1.1,
  bulky: 1.25,
};

export interface YarnPreset {
  key: 'scarf' | 'beanie' | 'tote' | 'babyBlanket' | 'throw' | 'cardigan';
  widthCm: number;
  lengthCm: number;
  pieces: number;
  swatchStitches: number;
  swatchRows: number;
  stitchType: StitchTypeKey;
  yarnWeight: YarnWeightKey;
  metersPerBall: number;
  gramsPerBall: number;
}

export const YARN_PRESETS: YarnPreset[] = [
  {
    key: 'scarf',
    widthCm: 20,
    lengthCm: 150,
    pieces: 1,
    swatchStitches: 16,
    swatchRows: 18,
    stitchType: 'sc',
    yarnWeight: 'dk',
    metersPerBall: 200,
    gramsPerBall: 100,
  },
  {
    key: 'beanie',
    widthCm: 54,
    lengthCm: 24,
    pieces: 1,
    swatchStitches: 13,
    swatchRows: 15,
    stitchType: 'hdc',
    yarnWeight: 'worsted',
    metersPerBall: 180,
    gramsPerBall: 100,
  },
  {
    key: 'tote',
    widthCm: 35,
    lengthCm: 38,
    pieces: 2,
    swatchStitches: 15,
    swatchRows: 16,
    stitchType: 'sc',
    yarnWeight: 'worsted',
    metersPerBall: 120,
    gramsPerBall: 50,
  },
  {
    key: 'babyBlanket',
    widthCm: 80,
    lengthCm: 100,
    pieces: 1,
    swatchStitches: 10,
    swatchRows: 10,
    stitchType: 'dc',
    yarnWeight: 'bulky',
    metersPerBall: 140,
    gramsPerBall: 100,
  },
  {
    key: 'throw',
    widthCm: 130,
    lengthCm: 170,
    pieces: 1,
    swatchStitches: 14,
    swatchRows: 14,
    stitchType: 'dc',
    yarnWeight: 'worsted',
    metersPerBall: 200,
    gramsPerBall: 100,
  },
  {
    key: 'cardigan',
    widthCm: 50,
    lengthCm: 65,
    pieces: 3,
    swatchStitches: 16,
    swatchRows: 16,
    stitchType: 'hdc',
    yarnWeight: 'dk',
    metersPerBall: 220,
    gramsPerBall: 100,
  },
];

export const DEFAULT_YARN_INPUT: YarnEstimateInput = {
  unit: 'cm',
  width: 20,
  length: 150,
  pieces: 1,
  swatchWidth: 10,
  swatchHeight: 10,
  swatchStitches: 16,
  swatchRows: 18,
  stitchType: 'sc',
  yarnWeight: 'dk',
  metersPerBall: 200,
  gramsPerBall: 100,
  bufferPercent: 10,
  measuredSwatchMeters: undefined,
};

function toPositive(value: number, fallback: number, max = 10000): number {
  if (!Number.isFinite(value) || value <= 0) return fallback;
  return Math.min(max, value);
}

export function convertLength(value: number, from: DimensionUnit, to: DimensionUnit): number {
  if (from === to) return value;
  const converted = from === 'cm' ? value / CM_PER_INCH : value * CM_PER_INCH;
  return Math.round(converted * 10) / 10;
}

/**
 * Pure crochet yarn meterage calculation from gauge swatch and project dimensions.
 * If measuredSwatchMeters is provided (> 0), computes exact area-scaled consumption.
 * Otherwise uses stitch loop geometry calibrated to standard crochet swatches.
 */
export function estimateYarnMeterage(input: YarnEstimateInput): YarnEstimateResult {
  const factor = input.unit === 'in' ? CM_PER_INCH : 1;
  const widthCm = toPositive(input.width, 1, 2000) * factor;
  const lengthCm = toPositive(input.length, 1, 2000) * factor;
  const pieces = Math.max(1, Math.min(50, Math.round(toPositive(input.pieces, 1, 50))));
  const swatchWidthCm = toPositive(input.swatchWidth, input.unit === 'in' ? 4 : 10, 100) * factor;
  const swatchHeightCm = toPositive(input.swatchHeight, input.unit === 'in' ? 4 : 10, 100) * factor;
  const swatchStitches = toPositive(input.swatchStitches, 16, 200);
  const swatchRows = toPositive(input.swatchRows, 18, 200);
  const metersPerBall = toPositive(input.metersPerBall, 200, 5000);
  const gramsPerBall = toPositive(input.gramsPerBall, 100, 2000);
  const bufferPercent = Math.max(0, Math.min(50, Number.isFinite(input.bufferPercent) ? input.bufferPercent : 10));

  const singlePieceAreaCm2 = widthCm * lengthCm;
  const areaCm2 = singlePieceAreaCm2 * pieces;
  const swatchAreaCm2 = Math.max(1, swatchWidthCm * swatchHeightCm);

  const stitchesPerRow = Math.max(1, Math.round((widthCm / swatchWidthCm) * swatchStitches));
  const rowsPerPiece = Math.max(1, Math.round((lengthCm / swatchHeightCm) * swatchRows));
  const totalRows = rowsPerPiece * pieces;
  const totalStitches = stitchesPerRow * totalRows;

  const measured =
    typeof input.measuredSwatchMeters === 'number' &&
    Number.isFinite(input.measuredSwatchMeters) &&
    input.measuredSwatchMeters > 0
      ? input.measuredSwatchMeters
      : null;

  let baseMeters: number;
  let metersPerSwatch10cm: number;
  let usedMeasuredSwatch = false;

  if (measured !== null) {
    usedMeasuredSwatch = true;
    const metersPerCm2 = measured / swatchAreaCm2;
    baseMeters = areaCm2 * metersPerCm2;
    metersPerSwatch10cm = metersPerCm2 * 100;
  } else {
    // Stitch cell dimensions in cm
    const cellW = swatchWidthCm / swatchStitches;
    const cellH = swatchHeightCm / swatchRows;
    // Calibrated SC yarn loop path (~4.1 * (cellW + cellH) cm per stitch)
    const stitchBaseCm = 4.1 * (cellW + cellH);
    const stitchFactor = STITCH_CONSUMPTION_MULTIPLIERS[input.stitchType] ?? 1.0;
    const weightFactor = YARN_WEIGHT_MULTIPLIERS[input.yarnWeight] ?? 1.0;
    const metersPerStitch = (stitchBaseCm * stitchFactor * weightFactor) / 100;

    baseMeters = totalStitches * metersPerStitch;
    const stitchesPer100Cm2 = (swatchStitches * swatchRows * 100) / swatchAreaCm2;
    metersPerSwatch10cm = stitchesPer100Cm2 * metersPerStitch;
  }

  const bufferMeters = baseMeters * (bufferPercent / 100);
  const totalMeters = baseMeters + bufferMeters;
  const totalYards = totalMeters * YARDS_PER_METER;
  const ballsNeeded = Math.max(1, Math.ceil(totalMeters / metersPerBall));
  const estimatedGrams = (totalMeters / metersPerBall) * gramsPerBall;

  return {
    areaCm2: Math.round(areaCm2),
    widthCm: Math.round(widthCm * 10) / 10,
    lengthCm: Math.round(lengthCm * 10) / 10,
    stitchesPerRow,
    totalRows,
    totalStitches,
    baseMeters: Math.round(baseMeters),
    bufferMeters: Math.round(bufferMeters),
    totalMeters: Math.round(totalMeters),
    totalYards: Math.round(totalYards),
    estimatedGrams: Math.round(estimatedGrams),
    ballsNeeded,
    metersPerSwatch10cm: Math.round(metersPerSwatch10cm * 10) / 10,
    usedMeasuredSwatch,
  };
}

/**
 * Infers the best matching YarnWeightKey from a free-text yarn weight or hook size string.
 */
export function inferYarnWeightFromText(yarnWeight: string, hookSize: string): YarnWeightKey {
  const combined = `${yarnWeight} ${hookSize}`.toLowerCase();
  if (/(bulky|chunky|толст|товст|super|6\.|7\.|8\.|9|10)/.test(combined)) return 'bulky';
  if (/(worsted|aran|medium|полухлопок|напівбавовн|5\.0|5\.5|5 мм|5mm)/.test(combined)) return 'worsted';
  if (/(sport|baby|fine|тонк|3\.0|3\.5|3 мм|3mm)/.test(combined)) return 'sport';
  if (/(lace|thread|ирис|ірис|кружев|2\.0|2\.5|1\.5)/.test(combined)) return 'lace';
  return 'dk';
}
