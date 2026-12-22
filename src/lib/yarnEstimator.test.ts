import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_YARN_INPUT,
  convertLength,
  estimateYarnMeterage,
  inferYarnWeightFromText,
} from './yarnEstimator';

test('estimateYarnMeterage computes realistic DK scarf meterage, weight, and skeins', () => {
  const res = estimateYarnMeterage(DEFAULT_YARN_INPUT);
  // 20 x 150 cm scarf in DK SC (16x18 per 10cm) is typically ~400-520m including 10% buffer
  assert.equal(res.usedMeasuredSwatch, false);
  assert.equal(res.areaCm2, 3000);
  assert.equal(res.stitchesPerRow, 32);
  assert.equal(res.totalRows, 270);
  assert.ok(res.baseMeters >= 360 && res.baseMeters <= 480, `Unexpected baseMeters: ${res.baseMeters}`);
  assert.equal(res.totalMeters, res.baseMeters + res.bufferMeters);
  assert.equal(res.ballsNeeded, Math.ceil(res.totalMeters / 200));
  assert.ok(res.totalYards > res.totalMeters);
});

test('estimateYarnMeterage uses exact measured swatch ratio when provided', () => {
  const res = estimateYarnMeterage({
    ...DEFAULT_YARN_INPUT,
    width: 20,
    length: 50,
    pieces: 2,
    swatchWidth: 10,
    swatchHeight: 10,
    bufferPercent: 10,
    measuredSwatchMeters: 15,
  });
  // Area = 20*50*2 = 2000 cm2 = 20 swatches * 15m = 300m base, 30m buffer, 330m total
  assert.equal(res.usedMeasuredSwatch, true);
  assert.equal(res.baseMeters, 300);
  assert.equal(res.bufferMeters, 30);
  assert.equal(res.totalMeters, 330);
  assert.equal(res.ballsNeeded, 2);
  assert.equal(res.estimatedGrams, 165);
});

test('estimateYarnMeterage scales accurately between cm and inches', () => {
  const metric = estimateYarnMeterage({
    ...DEFAULT_YARN_INPUT,
    unit: 'cm',
    width: 25.4,
    length: 101.6,
    swatchWidth: 10.16,
    swatchHeight: 10.16,
    measuredSwatchMeters: 12,
  });
  const imperial = estimateYarnMeterage({
    ...DEFAULT_YARN_INPUT,
    unit: 'in',
    width: 10,
    length: 40,
    swatchWidth: 4,
    swatchHeight: 4,
    measuredSwatchMeters: 12,
  });
  assert.equal(metric.baseMeters, imperial.baseMeters);
  assert.equal(metric.totalMeters, imperial.totalMeters);
});

test('stitch consumption and yarn weight multipliers increase meterage monotonically', () => {
  const sc = estimateYarnMeterage({ ...DEFAULT_YARN_INPUT, stitchType: 'sc' });
  const hdc = estimateYarnMeterage({ ...DEFAULT_YARN_INPUT, stitchType: 'hdc' });
  const dc = estimateYarnMeterage({ ...DEFAULT_YARN_INPUT, stitchType: 'dc' });
  const shell = estimateYarnMeterage({ ...DEFAULT_YARN_INPUT, stitchType: 'shell' });
  assert.ok(sc.baseMeters < hdc.baseMeters);
  assert.ok(hdc.baseMeters < dc.baseMeters);
  assert.ok(dc.baseMeters < shell.baseMeters);

  const dk = estimateYarnMeterage({ ...DEFAULT_YARN_INPUT, yarnWeight: 'dk' });
  const bulky = estimateYarnMeterage({ ...DEFAULT_YARN_INPUT, yarnWeight: 'bulky' });
  assert.ok(dk.baseMeters < bulky.baseMeters);
});

test('convertLength and inferYarnWeightFromText handle valid conversions', () => {
  assert.equal(convertLength(10, 'in', 'cm'), 25.4);
  assert.equal(convertLength(25.4, 'cm', 'in'), 10);
  assert.equal(inferYarnWeightFromText('Bulky wool', '6.5 mm'), 'bulky');
  assert.equal(inferYarnWeightFromText('Cotton DK', '4.0 mm'), 'dk');
  assert.equal(inferYarnWeightFromText('Полухлопок', '5.0 мм'), 'worsted');
});
