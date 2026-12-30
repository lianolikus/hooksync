// Yarn and materials calculator: estimates stitch consumption from gauge and
// project size, then converts it to meters and skeins with a safety margin.
// All numbers are estimates and rounded up, never down.

export const stitchWeights = [
  { id: 'sc', factor: 1 },
  { id: 'hdc', factor: 1.5 },
  { id: 'dc', factor: 2 },
  { id: 'tr', factor: 2.7 },
];

// A simple stitch estimate cannot know shaping, shells or puff stitches, so a
// little slack is left for weaving in ends and tension differences.
export const WASTE_MARGIN = 0.12;

function positive(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function stitchLength(st, factor) {
  // A stitch consumes roughly its width times a factor (sc ~ height).
  // 2.2 is an empirical multiplier for yarn used per stitch at a given gauge.
  return positive(st) * 2.2 * factor;
}

export function estimateMeters({ rows = [], widthCm = 0, lengthCm = 0, stitches, stitchFactor = 1 }) {
  // Preferred: total stitches from the pattern (rows expanded), per-stitch length.
  const stitchRows = rows.filter((r) => positive(r.count));
  if (!widthCm || !lengthCm) {
    let total = 0;
    if (stitchRows.length) total = stitchRows.reduce((sum, r) => sum + r.count * (r.repeat || 1), 0);
    else total = positive(stitches);
    if (!total) return null;
    return Math.ceil(total * stitchLength(1, stitchFactor) * (1 + WASTE_MARGIN));
  }
  // Given dimensions only: approximate by area using a 10x10 cm gauge baseline.
  const area = positive(widthCm) * positive(lengthCm);
  if (!area) return null;
  // Rough area-to-yarn ratio: ~1 m per 2.4 cm² for worsted at average density.
  return Math.ceil((area / 2.4) * stitchFactor * (1 + WASTE_MARGIN));
}

export function meterageToSkeins(meters, skeinMeters) {
  const per = positive(skeinMeters);
  if (!per || !positive(meters)) return null;
  return Math.ceil(positive(meters) / per);
}

export function estimateWeight(meters, metersPer100g) {
  const m100 = positive(metersPer100g);
  if (!m100 || !positive(meters)) return null;
  return Math.round((positive(meters) / m100) * 100);
}
