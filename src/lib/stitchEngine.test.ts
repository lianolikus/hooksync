import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calibrateHookProfile,
  computeAdaptiveSpeechRate,
  computeProjectProgress,
  computeRemainingStitches,
  computeStitchesPerMinute,
  decrementStitch,
  detectHookPeak,
  incrementStitch,
  jumpToRow,
} from './stitchEngine';
import { parseVoiceCommand } from './voiceCommands';
import { createStarterProjects } from './seedData';

test('incrementStitch rolls into next row and logs completion accurately', () => {
  const project = createStarterProjects('en')[2]; // Coaster: row 1 has 8 stitches
  const step1 = incrementStitch(project, 5);
  assert.equal(step1.rowCompleted, false);
  assert.equal(step1.project.currentStitch, 5);
  assert.equal(computeRemainingStitches(step1.project), 3);

  const step2 = incrementStitch(step1.project, 3);
  assert.equal(step2.rowCompleted, true);
  assert.equal(step2.project.currentRow, 2);
  assert.equal(step2.project.currentStitch, 0);
  assert.deepEqual(step2.project.completedRows, [1]);
});

test('decrementStitch never drops below zero', () => {
  const project = createStarterProjects('en')[2];
  const after = decrementStitch(project, 5);
  assert.equal(after.currentStitch, 0);
  assert.equal(after.totalStitchesLogged, 0);
});

test('jumpToRow clamps safely within pattern row bounds', () => {
  const project = createStarterProjects('en')[2]; // 4 rows
  assert.equal(jumpToRow(project, 99).currentRow, 4);
  assert.equal(jumpToRow(project, -3).currentRow, 1);
  assert.equal(jumpToRow(project, 3).currentRow, 3);
});

test('computeProjectProgress calculates overall percentage', () => {
  const project = createStarterProjects('en')[2]; // rows: 8 + 16 + 24 + 40 = 88
  const moved = { ...project, completedRows: [1], currentRow: 2, currentStitch: 8 };
  const prog = computeProjectProgress(moved);
  assert.equal(prog.totalPlannedStitches, 88);
  assert.equal(prog.completedStitches, 16);
  assert.equal(prog.rowPercent, 50);
});

test('computeStitchesPerMinute and adaptive speech rate scale with pace', () => {
  const slowStamps = [0, 10000, 20000, 30000]; // 6 spm
  const fastStamps = [0, 1000, 2000, 3000, 4000, 5000]; // 60 spm
  assert.equal(computeStitchesPerMinute(slowStamps), 6);
  assert.equal(computeStitchesPerMinute(fastStamps), 60);

  const slowRate = computeAdaptiveSpeechRate(8);
  const fastRate = computeAdaptiveSpeechRate(62);
  assert.ok(slowRate < fastRate, `Expected slowRate (${slowRate}) < fastRate (${fastRate})`);
  assert.ok(slowRate >= 0.65 && fastRate <= 1.5);
});

test('acoustic calibration & peak detection honor cooldown and threshold', () => {
  const profile = calibrateHookProfile(
    [
      { rmsEnergy: 0.22, centroidHz: 2400 },
      { rmsEnergy: 0.25, centroidHz: 2600 },
      { rmsEnergy: 0.21, centroidHz: 2500 },
    ],
    0.03
  );
  assert.equal(profile.calibrated, true);
  assert.equal(
    detectHookPeak({ rmsEnergy: 0.26, centroidHz: 2500 }, profile, 60, 0, 1000),
    true
  );
  // Within cooldown window -> rejected
  assert.equal(
    detectHookPeak({ rmsEnergy: 0.3, centroidHz: 2500 }, profile, 60, 900, 1000),
    false
  );
  // Too quiet -> rejected
  assert.equal(
    detectHookPeak({ rmsEnergy: 0.02, centroidHz: 2500 }, profile, 60, 0, 1000),
    false
  );
});

test('voice command parser works across English, Russian, and Ukrainian', () => {
  assert.deepEqual(parseVoiceCommand('HookSync, start row 5'), { type: 'START_ROW', row: 5 });
  assert.deepEqual(parseVoiceCommand('HookSync, how many stitches left?'), { type: 'STITCHES_LEFT' });
  assert.deepEqual(parseVoiceCommand('ХакСинк, начни ряд 3'), { type: 'START_ROW', row: 3 });
  assert.deepEqual(parseVoiceCommand('ХакСинк, сколько петель осталось?'), { type: 'STITCHES_LEFT' });
  assert.deepEqual(parseVoiceCommand('ХакСінк, почни ряд 2'), { type: 'START_ROW', row: 2 });
  assert.deepEqual(parseVoiceCommand('скільки петель залишилось?'), { type: 'STITCHES_LEFT' });
  assert.deepEqual(parseVoiceCommand('ХакСинк, следующий ряд'), { type: 'NEXT_ROW' });
  assert.deepEqual(parseVoiceCommand('repeat instruction'), { type: 'READ_INSTRUCTION' });
  assert.deepEqual(parseVoiceCommand('отменить'), { type: 'UNDO' });
});
