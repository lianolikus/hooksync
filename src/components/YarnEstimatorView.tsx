import React, { useMemo, useState } from 'react';
import { Calculator, CheckCircle2, Play, RotateCcw, Ruler } from 'lucide-react';
import type { Translations } from '../lib/i18n';
import {
  GARMENT_SIZE_MULTIPLIERS,
  computeGarmentMaterials,
} from '../lib/patternIntelligence';
import {
  DEFAULT_YARN_INPUT,
  YARN_PRESETS,
  convertLength,
  estimateYarnMeterage,
  type YarnPreset,
} from '../lib/yarnEstimator';
import type {
  DimensionUnit,
  SizePresetKey,
  StitchTypeKey,
  YarnEstimateInput,
  YarnWeightKey,
} from '../types/hooksync';

interface YarnEstimatorViewProps {
  t: Translations;
  initialYarnWeight?: YarnWeightKey;
  initialHookSize?: string;
  initialTitle?: string;
  onCreateProject: (
    title: string,
    rows: number,
    stitchesPerRow: number,
    hookSize: string,
    yarnWeightLabel: string
  ) => void;
}

const SELECT_CHEVRON = (
  <svg
    className="pointer-events-none w-3.5 h-3.5 text-[#F5F3F7]/65 absolute right-2.5"
    viewBox="0 0 20 20"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
      clipRule="evenodd"
    />
  </svg>
);

const DEFAULT_HOOK_BY_WEIGHT: Record<YarnWeightKey, string> = {
  lace: '2.0 mm',
  sport: '3.0 mm',
  dk: '4.0 mm',
  worsted: '5.0 mm',
  bulky: '6.5 mm',
};

export const YarnEstimatorView: React.FC<YarnEstimatorViewProps> = ({
  t,
  initialYarnWeight,
  initialHookSize,
  initialTitle,
  onCreateProject,
}) => {
  const [input, setInput] = useState<YarnEstimateInput>(() => ({
    ...DEFAULT_YARN_INPUT,
    yarnWeight: initialYarnWeight ?? DEFAULT_YARN_INPUT.yarnWeight,
  }));
  const [measuredRaw, setMeasuredRaw] = useState('');
  const [activePreset, setActivePreset] = useState<YarnPreset['key'] | null>(
    initialYarnWeight ? null : 'scarf'
  );
  const [garmentSize, setGarmentSize] = useState<SizePresetKey>('m');
  const [projectName, setProjectName] = useState(initialTitle ?? '');

  const result = useMemo(() => estimateYarnMeterage(input), [input]);
  const hookDisplay = initialHookSize || DEFAULT_HOOK_BY_WEIGHT[input.yarnWeight];
  const materials = useMemo(
    () =>
      computeGarmentMaterials(
        activePreset,
        input.yarnWeight,
        hookDisplay,
        result.totalStitches,
        input.pieces
      ),
    [activePreset, input.yarnWeight, hookDisplay, result.totalStitches, input.pieces]
  );

  const baseShare = result.totalMeters > 0 ? Math.min(100, (result.baseMeters / result.totalMeters) * 100) : 100;
  const bufferShare = Math.max(0, 100 - baseShare);

  const unitLabel = input.unit === 'cm' ? t.estimator.unitCm : t.estimator.unitIn;

  const updateField = <K extends keyof YarnEstimateInput>(
    key: K,
    value: YarnEstimateInput[K]
  ) => {
    setActivePreset(null);
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const handleNumberChange = (
    key: keyof YarnEstimateInput,
    raw: string,
    min = 0
  ) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    updateField(key, Math.max(min, parsed) as never);
  };

  const handleUnitSwitch = (nextUnit: DimensionUnit) => {
    if (nextUnit === input.unit) return;
    setInput((prev) => ({
      ...prev,
      unit: nextUnit,
      width: convertLength(prev.width, prev.unit, nextUnit),
      length: convertLength(prev.length, prev.unit, nextUnit),
      swatchWidth: convertLength(prev.swatchWidth, prev.unit, nextUnit),
      swatchHeight: convertLength(prev.swatchHeight, prev.unit, nextUnit),
    }));
  };

  const applyPreset = (preset: YarnPreset) => {
    setActivePreset(preset.key);
    setGarmentSize('m');
    setMeasuredRaw('');
    setInput((prev) => ({
      ...prev,
      width: prev.unit === 'cm' ? preset.widthCm : convertLength(preset.widthCm, 'cm', 'in'),
      length: prev.unit === 'cm' ? preset.lengthCm : convertLength(preset.lengthCm, 'cm', 'in'),
      pieces: preset.pieces,
      swatchWidth: prev.unit === 'cm' ? 10 : 4,
      swatchHeight: prev.unit === 'cm' ? 10 : 4,
      swatchStitches: preset.swatchStitches,
      swatchRows: preset.swatchRows,
      stitchType: preset.stitchType,
      yarnWeight: preset.yarnWeight,
      metersPerBall: preset.metersPerBall,
      gramsPerBall: preset.gramsPerBall,
      measuredSwatchMeters: undefined,
    }));
    setProjectName(t.estimator.presets[preset.key]);
  };

  const applyGarmentSize = (nextSize: SizePresetKey) => {
    if (nextSize === garmentSize) return;
    const prevMult = GARMENT_SIZE_MULTIPLIERS[garmentSize] ?? 1;
    const nextMult = GARMENT_SIZE_MULTIPLIERS[nextSize] ?? 1;
    const ratio = nextMult / prevMult;
    setGarmentSize(nextSize);
    setInput((prev) => ({
      ...prev,
      width: Math.max(1, Math.round(prev.width * ratio * 10) / 10),
      length: Math.max(1, Math.round(prev.length * (1 + (ratio - 1) * 0.65) * 10) / 10),
    }));
  };

  const handleMeasuredChange = (raw: string) => {
    setMeasuredRaw(raw);
    const trimmed = raw.trim();
    if (!trimmed) {
      setInput((prev) => ({ ...prev, measuredSwatchMeters: undefined }));
      return;
    }
    const parsed = Number(trimmed.replace(',', '.'));
    setInput((prev) => ({
      ...prev,
      measuredSwatchMeters: Number.isFinite(parsed) && parsed > 0 ? parsed : undefined,
    }));
  };

  const handleReset = () => {
    setActivePreset('scarf');
    setMeasuredRaw('');
    setProjectName('');
    setInput({ ...DEFAULT_YARN_INPUT });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedTitle =
      projectName.trim() ||
      (activePreset ? t.estimator.presets[activePreset] : t.estimator.defaultProjectName);
    const hookLabel = initialHookSize || DEFAULT_HOOK_BY_WEIGHT[input.yarnWeight];
    const yarnLabel = t.estimator.yarnWeights[input.yarnWeight];
    onCreateProject(
      resolvedTitle,
      Math.max(1, result.totalRows),
      Math.max(1, result.stitchesPerRow),
      hookLabel,
      yarnLabel
    );
  };

  const displayArea =
    input.unit === 'cm'
      ? `${result.areaCm2} ${t.estimator.unitCm}²`
      : `${Math.round(result.areaCm2 / (2.54 * 2.54))} ${t.estimator.unitIn}²`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-start">
      {/* Left: Inputs Panel */}
      <div className="bg-[#16151E] border border-white/[0.08] rounded-[10px] p-5 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div className="space-y-1 min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-[-0.03em] text-white flex items-center gap-2.5">
              <Calculator className="w-5 h-5 text-[#FF2E93] shrink-0" />
              <span>{t.estimator.title}</span>
            </h2>
            <p className="text-sm text-[#F5F3F7]/65 max-w-md leading-relaxed">
              {t.estimator.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start">
            <div
              role="group"
              aria-label="Units"
              className="inline-flex p-0.5 rounded-[4px] bg-[#111018] border border-white/[0.08]"
            >
              {(['cm', 'in'] as DimensionUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  data-testid={`estimator-unit-${u}`}
                  onClick={() => handleUnitSwitch(u)}
                  className={`min-h-[34px] px-3 rounded-[3px] font-mono text-[11px] font-bold uppercase tracking-[0.06em] transition cursor-pointer ${
                    input.unit === u
                      ? 'bg-[#FF2E93] text-white'
                      : 'text-[#F5F3F7]/65 hover:text-white'
                  }`}
                >
                  {u === 'cm' ? t.estimator.unitCm : t.estimator.unitIn}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleReset}
              aria-label={t.estimator.resetBtn}
              title={t.estimator.resetBtn}
              className="min-h-[38px] min-w-[38px] rounded-[4px] bg-[#1F1D2B] border border-white/[0.08] text-[#F5F3F7]/70 hover:text-white hover:border-white/25 inline-flex items-center justify-center transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Presets */}
        <div className="space-y-2.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#F5F3F7]/60">
            {t.estimator.presetsLabel}
          </p>
          <div className="flex flex-wrap gap-2">
            {YARN_PRESETS.map((preset) => {
              const selected = activePreset === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  data-testid={`preset-${preset.key}`}
                  onClick={() => applyPreset(preset)}
                  className={`min-h-[36px] px-3.5 rounded-[4px] font-mono text-[11px] font-bold uppercase tracking-[0.04em] border transition cursor-pointer ${
                    selected
                      ? 'bg-[#FF2E93]/15 border-[#FF2E93] text-white'
                      : 'bg-[#111018] border-white/[0.08] text-[#F5F3F7]/70 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {t.estimator.presets[preset.key]}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#F5F3F7]/55 mr-1">
              {t.estimator.sizeQuickLabel}:
            </span>
            {(['xs', 's', 'm', 'l', 'xl'] as SizePresetKey[]).map((sz) => (
              <button
                key={sz}
                type="button"
                data-testid={`estimator-size-${sz}`}
                onClick={() => applyGarmentSize(sz)}
                className={`min-h-[30px] min-w-[40px] px-2.5 rounded-[4px] font-mono text-[11px] font-bold uppercase border transition cursor-pointer ${
                  garmentSize === sz
                    ? 'bg-[#00F5A0] border-[#00F5A0] text-[#0F0E13]'
                    : 'bg-[#111018] border-white/[0.08] text-[#F5F3F7]/70 hover:border-white/30 hover:text-white'
                }`}
              >
                {sz.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Project Dimensions */}
        <section className="space-y-3 pt-2 border-t border-white/[0.08]">
          <h3 className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#F5F3F7]/85 inline-flex items-center gap-2">
            <Ruler className="w-4 h-4 text-[#00F5A0]" />
            <span>{t.estimator.dimensionsTitle}</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                {t.estimator.width} ({unitLabel})
              </span>
              <input
                type="number"
                min={1}
                step={0.5}
                data-testid="estimator-width"
                value={input.width}
                onChange={(e) => handleNumberChange('width', e.target.value, 1)}
                className="w-full min-h-[42px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3 font-mono text-sm text-white tabular-nums focus:border-[#FF2E93] outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                {t.estimator.length} ({unitLabel})
              </span>
              <input
                type="number"
                min={1}
                step={0.5}
                data-testid="estimator-length"
                value={input.length}
                onChange={(e) => handleNumberChange('length', e.target.value, 1)}
                className="w-full min-h-[42px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3 font-mono text-sm text-white tabular-nums focus:border-[#FF2E93] outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                {t.estimator.pieces}
              </span>
              <input
                type="number"
                min={1}
                max={50}
                step={1}
                data-testid="estimator-pieces"
                value={input.pieces}
                onChange={(e) => handleNumberChange('pieces', e.target.value, 1)}
                className="w-full min-h-[42px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3 font-mono text-sm text-white tabular-nums focus:border-[#FF2E93] outline-none"
              />
            </label>
          </div>
        </section>

        {/* Gauge Swatch */}
        <section className="space-y-3 pt-2 border-t border-white/[0.08]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#F5F3F7]/85">
              {t.estimator.gaugeTitle}
            </h3>
            <span
              className={`font-mono text-[10px] uppercase tracking-[0.06em] font-bold ${
                result.usedMeasuredSwatch ? 'text-[#00F5A0]' : 'text-[#F5F3F7]/55'
              }`}
            >
              {result.usedMeasuredSwatch ? t.estimator.exactModeTag : t.estimator.estimatedModeTag}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                {t.estimator.swatchWidth} ({unitLabel})
              </span>
              <input
                type="number"
                min={1}
                step={0.5}
                value={input.swatchWidth}
                onChange={(e) => handleNumberChange('swatchWidth', e.target.value, 1)}
                className="w-full min-h-[42px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3 font-mono text-sm text-white tabular-nums focus:border-[#FF2E93] outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                {t.estimator.swatchHeight} ({unitLabel})
              </span>
              <input
                type="number"
                min={1}
                step={0.5}
                value={input.swatchHeight}
                onChange={(e) => handleNumberChange('swatchHeight', e.target.value, 1)}
                className="w-full min-h-[42px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3 font-mono text-sm text-white tabular-nums focus:border-[#FF2E93] outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                {t.estimator.swatchStitches}
              </span>
              <input
                type="number"
                min={1}
                step={1}
                data-testid="estimator-swatch-stitches"
                value={input.swatchStitches}
                onChange={(e) => handleNumberChange('swatchStitches', e.target.value, 1)}
                className="w-full min-h-[42px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3 font-mono text-sm text-white tabular-nums focus:border-[#FF2E93] outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                {t.estimator.swatchRows}
              </span>
              <input
                type="number"
                min={1}
                step={1}
                data-testid="estimator-swatch-rows"
                value={input.swatchRows}
                onChange={(e) => handleNumberChange('swatchRows', e.target.value, 1)}
                className="w-full min-h-[42px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3 font-mono text-sm text-white tabular-nums focus:border-[#FF2E93] outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1 pt-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/75">
                {t.estimator.measuredSwatchLabel} ({t.estimator.unitMeters})
              </span>
              <span className="text-[11px] text-[#F5F3F7]/50">
                {t.estimator.measuredSwatchHint}
              </span>
            </div>
            <input
              type="number"
              min={0}
              step={0.1}
              data-testid="estimator-measured-meters"
              value={measuredRaw}
              onChange={(e) => handleMeasuredChange(e.target.value)}
              placeholder={t.estimator.measuredSwatchPlaceholder}
              className="w-full sm:max-w-xs min-h-[42px] rounded-[4px] border border-white/[0.08] bg-[#111018] px-3 font-mono text-sm text-[#00F5A0] placeholder:text-[#F5F3F7]/30 tabular-nums focus:border-[#00F5A0] outline-none"
            />
          </label>
        </section>

        {/* Yarn, Stitch & Skein Specs */}
        <section className="space-y-4 pt-2 border-t border-white/[0.08]">
          <h3 className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#F5F3F7]/85">
            {t.estimator.yarnTitle}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                {t.estimator.stitchType}
              </span>
              <div className="relative flex items-center">
                <select
                  value={input.stitchType}
                  onChange={(e) => updateField('stitchType', e.target.value as StitchTypeKey)}
                  className="appearance-none w-full min-h-[42px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] pl-3 pr-8 text-sm text-white focus:border-[#FF2E93] outline-none cursor-pointer"
                >
                  {(['sc', 'hdc', 'dc', 'tr', 'shell'] as StitchTypeKey[]).map((key) => (
                    <option key={key} value={key} className="bg-[#1A1824] text-white">
                      {t.estimator.stitchTypes[key]}
                    </option>
                  ))}
                </select>
                {SELECT_CHEVRON}
              </div>
            </label>
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                {t.estimator.yarnWeight}
              </span>
              <div className="relative flex items-center">
                <select
                  value={input.yarnWeight}
                  onChange={(e) => updateField('yarnWeight', e.target.value as YarnWeightKey)}
                  className="appearance-none w-full min-h-[42px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] pl-3 pr-8 text-sm text-white focus:border-[#FF2E93] outline-none cursor-pointer"
                >
                  {(['lace', 'sport', 'dk', 'worsted', 'bulky'] as YarnWeightKey[]).map((key) => (
                    <option key={key} value={key} className="bg-[#1A1824] text-white">
                      {t.estimator.yarnWeights[key]}
                    </option>
                  ))}
                </select>
                {SELECT_CHEVRON}
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                {t.estimator.metersPerBall} ({t.estimator.unitMeters})
              </span>
              <input
                type="number"
                min={10}
                step={10}
                value={input.metersPerBall}
                onChange={(e) => handleNumberChange('metersPerBall', e.target.value, 10)}
                className="w-full min-h-[42px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3 font-mono text-sm text-white tabular-nums focus:border-[#FF2E93] outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                {t.estimator.gramsPerBall} ({t.estimator.unitGrams})
              </span>
              <input
                type="number"
                min={10}
                step={5}
                value={input.gramsPerBall}
                onChange={(e) => handleNumberChange('gramsPerBall', e.target.value, 10)}
                className="w-full min-h-[42px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3 font-mono text-sm text-white tabular-nums focus:border-[#FF2E93] outline-none"
              />
            </label>
          </div>

          {/* Buffer slider */}
          <label className="block space-y-2 pt-1">
            <div className="flex items-center justify-between font-mono text-[11px] uppercase text-[#F5F3F7]/75">
              <span>{t.estimator.bufferPercent}</span>
              <span className="text-[#00F5A0] font-bold tabular-nums">+{input.bufferPercent}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              step={1}
              value={input.bufferPercent}
              onChange={(e) => updateField('bufferPercent', Number(e.target.value))}
              className="w-full accent-[#FF2E93] cursor-pointer"
            />
          </label>
        </section>
      </div>

      {/* Right: Results Panel */}
      <aside className="bg-[#16151E] border border-white/[0.08] rounded-[10px] p-5 sm:p-7 space-y-6 lg:sticky lg:top-[88px]">
        {/* Hero Meterage Readout */}
        <div className="space-y-1.5 border-b border-white/[0.08] pb-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#F5F3F7]/60">
            {t.estimator.totalRequired}
          </p>
          <div className="flex items-baseline gap-3 flex-wrap">
            <span
              data-testid="estimator-total-meters"
              className="font-display text-5xl sm:text-6xl font-extrabold tracking-[-0.04em] text-[#FF2E93] tabular-nums drop-shadow-[0_0_24px_rgba(255,46,147,0.35)]"
            >
              {result.totalMeters}
            </span>
            <span className="font-mono text-lg font-bold text-white/85 uppercase">
              {t.estimator.unitMeters}
            </span>
            <span className="font-mono text-sm text-[#F5F3F7]/55 tabular-nums ml-auto">
              ≈ {result.totalYards} {t.estimator.unitYards}
            </span>
          </div>
        </div>

        {/* Skeins & Weight */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-[#111018] border border-white/[0.08] rounded-[8px] p-4 space-y-1">
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#F5F3F7]/55">
              {t.estimator.ballsNeeded}
            </p>
            <p className="font-display text-3xl font-extrabold text-[#00F5A0] tabular-nums">
              {result.ballsNeeded}
              <span className="font-mono text-xs font-bold text-[#F5F3F7]/65 uppercase ml-1.5">
                {t.estimator.ballsUnit}
              </span>
            </p>
          </div>
          <div className="bg-[#111018] border border-white/[0.08] rounded-[8px] p-4 space-y-1">
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#F5F3F7]/55">
              {t.estimator.estimatedWeight}
            </p>
            <p className="font-display text-3xl font-extrabold text-white tabular-nums">
              {result.estimatedGrams}
              <span className="font-mono text-xs font-bold text-[#F5F3F7]/65 uppercase ml-1.5">
                {t.estimator.unitGrams}
              </span>
            </p>
          </div>
        </div>

        {/* Base vs Buffer Breakdown Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
            <span className="text-[#F5F3F7]/75">
              {t.estimator.baseMeterage}: <strong className="text-white">{result.baseMeters} {t.estimator.unitMeters}</strong>
            </span>
            <span className="text-[#00F5A0]">
              {t.estimator.bufferMeterage}: <strong>+{result.bufferMeters} {t.estimator.unitMeters}</strong>
            </span>
          </div>
          <div className="h-2.5 w-full rounded-[3px] bg-[#111018] overflow-hidden flex border border-white/[0.06]">
            <div
              className="h-full bg-[#FF2E93] transition-all duration-300"
              style={{ width: `${baseShare}%` }}
            />
            <div
              className="h-full bg-[#00F5A0] transition-all duration-300"
              style={{ width: `${bufferShare}%` }}
            />
          </div>
        </div>

        {/* 2x2 Technical Specs */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-2 border-t border-white/[0.08] font-mono text-xs tabular-nums">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] uppercase tracking-[0.06em] text-[#F5F3F7]/55">
              {t.estimator.stitchesPerRow}
            </span>
            <span className="text-white font-bold text-base">{result.stitchesPerRow}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] uppercase tracking-[0.06em] text-[#F5F3F7]/55">
              {t.estimator.totalRows}
            </span>
            <span className="text-white font-bold text-base">{result.totalRows}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] uppercase tracking-[0.06em] text-[#F5F3F7]/55">
              {t.estimator.totalStitches}
            </span>
            <span className="text-white font-bold text-base">
              {result.totalStitches.toLocaleString()}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] uppercase tracking-[0.06em] text-[#F5F3F7]/55">
              {t.estimator.per10cm} · {t.estimator.areaLabel}
            </span>
            <span className="text-white font-bold text-sm">
              {result.metersPerSwatch10cm} {t.estimator.unitMeters} · {displayArea}
            </span>
          </div>
        </div>

        {/* Materials Checklist */}
        <div
          data-testid="estimator-materials-list"
          className="border-t border-white/[0.08] pt-4 space-y-2.5"
        >
          <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#F5F3F7]/80">
            {t.estimator.materialsTitle}
          </h3>
          <ul className="space-y-1.5 text-xs">
            {materials.map((item) => (
              <li
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-[4px] bg-[#111018] border border-white/[0.06] px-3 py-2"
              >
                <span className="inline-flex items-center gap-2 text-[#F5F3F7]/85 min-w-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#00F5A0] shrink-0" />
                  <span>{t.estimator.materials[item.key]}</span>
                </span>
                <span className="font-mono text-[11px] text-[#FF2E93] font-bold shrink-0">
                  {item.key === 'bagLining' ? `0.5–0.7 ${t.estimator.unitMeters}` : item.qty}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-[#F5F3F7]/50 leading-relaxed pt-1">
            {result.usedMeasuredSwatch
              ? t.estimator.formulaNoteExact
              : t.estimator.formulaNoteEstimated}{' '}
            {t.estimator.recalcDeltaHint}
          </p>
        </div>

        {/* Create & Start Project CTA */}
        <form
          onSubmit={handleCreate}
          className="bg-[#111018] border border-white/[0.08] rounded-[8px] p-4 space-y-3"
        >
          <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-white">
            {t.estimator.createProjectTitle}
          </h3>
          <label className="block space-y-1">
            <span className="sr-only">{t.estimator.createProjectNameLabel}</span>
            <input
              type="text"
              data-testid="estimator-project-name"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder={
                activePreset ? t.estimator.presets[activePreset] : t.estimator.defaultProjectName
              }
              className="w-full min-h-[40px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3 text-sm text-white placeholder:text-[#F5F3F7]/40 focus:border-[#FF2E93] outline-none"
            />
          </label>
          <button
            type="submit"
            data-testid="estimator-create-start"
            className="w-full min-h-[44px] rounded-[4px] bg-[#FF2E93] text-white font-mono text-xs font-bold uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 hover:bg-[#E01F7D] transition shadow-[0_0_20px_rgba(255,46,147,0.2)] cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>{t.estimator.createProjectBtn}</span>
          </button>
        </form>
      </aside>
    </div>
  );
};
