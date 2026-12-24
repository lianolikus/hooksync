import React, { useMemo, useState } from 'react';
import { AlertTriangle, CopyPlus, Ruler, Scaling, X } from 'lucide-react';
import type { Translations } from '../lib/i18n';
import { scalePatternWithMeasurements } from '../lib/patternIntelligence';
import type {
  CrochetProject,
  PatternRow,
  SizePresetKey,
  SizeWarning,
} from '../types/hooksync';

interface PatternScalerPanelProps {
  t: Translations;
  project: CrochetProject;
  onApplyRows: (rows: PatternRow[], label: string) => void;
  onSaveCopy: (title: string, rows: PatternRow[]) => void;
  onClose: () => void;
}

const SIZES: SizePresetKey[] = ['xs', 's', 'm', 'l', 'xl'];

function formatWarningText(t: Translations, w: SizeWarning): string {
  const raw =
    w.code === 'large-scale'
      ? t.patterns.warnLargeScale
      : w.code === 'shaping-risk'
      ? t.patterns.warnShapingRisk
      : w.code === 'aspect-drift'
      ? t.patterns.warnAspectDrift
      : t.patterns.warnSymmetryShift;
  let out = raw;
  for (const [k, v] of Object.entries(w.params ?? {})) {
    out = out.replace(`{${k}}`, String(v));
  }
  return out;
}

export const PatternScalerPanel: React.FC<PatternScalerPanelProps> = ({
  t,
  project,
  onApplyRows,
  onSaveCopy,
  onClose,
}) => {
  const [useCustom, setUseCustom] = useState(false);
  const [sizePreset, setSizePreset] = useState<SizePresetKey>('m');
  const [baseSt, setBaseSt] = useState(16);
  const [baseRows, setBaseRows] = useState(18);
  const [newSt, setNewSt] = useState(16);
  const [newRows, setNewRows] = useState(18);
  const [baseWidthCm, setBaseWidthCm] = useState(50);
  const [targetWidthCm, setTargetWidthCm] = useState(54);
  const [baseLengthCm, setBaseLengthCm] = useState(24);
  const [targetLengthCm, setTargetLengthCm] = useState(24);
  const [scaleRowCount, setScaleRowCount] = useState(false);
  const originalSizeRows = !useCustom ? project.sizeOptions?.[sizePreset] : undefined;

  const preview = useMemo(
    () =>
      scalePatternWithMeasurements(
        project.rows,
        {
          baseStitchesPer10cm: baseSt,
          baseRowsPer10cm: baseRows,
          newStitchesPer10cm: newSt,
          newRowsPer10cm: newRows,
          sizePreset,
          useCustomMeasurements: useCustom,
          baseWidthCm,
          targetWidthCm,
          baseLengthCm,
          targetLengthCm,
          scaleRowCount,
        },
        t.tracker.stitches,
        originalSizeRows
      ),
    [
      project.rows,
      baseSt,
      baseRows,
      newSt,
      newRows,
      sizePreset,
      useCustom,
      baseWidthCm,
      targetWidthCm,
      baseLengthCm,
      targetLengthCm,
      scaleRowCount,
      t.tracker.stitches,
      originalSizeRows,
    ]
  );

  const deltaSt = preview.scaledTotalStitches - preview.originalTotalStitches;
  const deltaSign = deltaSt > 0 ? '+' : '';
  const modeTag = useCustom
    ? `${targetWidthCm}×${targetLengthCm} cm`
    : sizePreset.toUpperCase();

  return (
    <div
      data-testid="pattern-scaler-panel"
      className="rounded-[8px] border border-[#00F5A0]/30 bg-[#111018] p-5 space-y-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Scaling className="w-4 h-4 text-[#00F5A0]" />
            <span>{t.patterns.scaleTitle}</span>
          </h3>
          <p className="text-xs text-[#F5F3F7]/65 leading-relaxed">
            {t.patterns.scaleSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="w-8 h-8 rounded-[4px] border border-white/[0.1] text-[#F5F3F7]/65 hover:text-white grid place-items-center shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Sizing mode switch */}
      <div className="inline-flex p-0.5 rounded-[4px] bg-[#16151E] border border-white/[0.08]">
        <button
          type="button"
          data-testid="scale-mode-preset"
          onClick={() => setUseCustom(false)}
          className={`min-h-[34px] px-3 rounded-[3px] font-mono text-[11px] font-bold uppercase transition cursor-pointer ${
            !useCustom ? 'bg-[#FF2E93] text-white' : 'text-[#F5F3F7]/65 hover:text-white'
          }`}
        >
          {t.patterns.scaleModePreset}
        </button>
        <button
          type="button"
          data-testid="scale-mode-custom"
          onClick={() => setUseCustom(true)}
          className={`min-h-[34px] px-3 rounded-[3px] font-mono text-[11px] font-bold uppercase inline-flex items-center gap-1.5 transition cursor-pointer ${
            useCustom ? 'bg-[#FF2E93] text-white' : 'text-[#F5F3F7]/65 hover:text-white'
          }`}
        >
          <Ruler className="w-3.5 h-3.5" />
          <span>{t.patterns.scaleModeCustom}</span>
        </button>
      </div>

      {!useCustom ? (
        <div className="space-y-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#F5F3F7]/60">
            {t.patterns.sizePresetLabel}
          </span>
          <div className="flex flex-wrap gap-2">
            {SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                data-testid={`scale-size-${sz}`}
                onClick={() => setSizePreset(sz)}
                className={`min-h-[36px] min-w-[52px] px-3 rounded-[4px] font-mono text-xs font-bold uppercase border transition cursor-pointer ${
                  sizePreset === sz
                    ? 'bg-[#FF2E93] border-[#FF2E93] text-white'
                    : 'bg-[#1A1824] border-white/[0.08] text-[#F5F3F7]/75 hover:border-white/25 hover:text-white'
                }`}
                aria-label={`${sz.toUpperCase()}${project.sizeOptions?.[sz] ? ` — ${t.patterns.sizeExactSource}` : ''}`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {sz.toUpperCase()}
                  {project.sizeOptions?.[sz] && (
                    <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#00F5A0]" />
                  )}
                </span>
              </button>
            ))}
          </div>
          <p role="status" className={`text-xs leading-relaxed ${originalSizeRows ? 'text-[#00F5A0]' : 'text-[#FFB020]'}`}>
            {originalSizeRows ? t.patterns.sizeExactSource : t.patterns.sizeEstimatedSource}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-[6px] border border-[#FF2E93]/25 bg-[#16151E] p-3.5">
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[#F5F3F7]/60">
              {t.patterns.baseWidthLabel}
            </span>
            <input
              type="number"
              name="baseWidthCm"
              autoComplete="off"
              min={5}
              max={400}
              value={baseWidthCm}
              onChange={(e) => setBaseWidthCm(Math.max(5, Number(e.target.value) || 5))}
              className="w-full min-h-[38px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-2.5 font-mono text-sm text-white tabular-nums outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[#00F5A0]">
              {t.patterns.targetWidthLabel}
            </span>
            <input
              type="number"
              name="targetWidthCm"
              autoComplete="off"
              min={5}
              max={400}
              data-testid="scale-target-width"
              value={targetWidthCm}
              onChange={(e) => setTargetWidthCm(Math.max(5, Number(e.target.value) || 5))}
              className="w-full min-h-[38px] rounded-[4px] border border-[#00F5A0]/40 bg-[#1A1824] px-2.5 font-mono text-sm text-[#00F5A0] tabular-nums outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[#F5F3F7]/60">
              {t.patterns.baseLengthLabel}
            </span>
            <input
              type="number"
              name="baseLengthCm"
              autoComplete="off"
              min={5}
              max={400}
              value={baseLengthCm}
              onChange={(e) => setBaseLengthCm(Math.max(5, Number(e.target.value) || 5))}
              className="w-full min-h-[38px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-2.5 font-mono text-sm text-white tabular-nums outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[#00F5A0]">
              {t.patterns.targetLengthLabel}
            </span>
            <input
              type="number"
              name="targetLengthCm"
              autoComplete="off"
              min={5}
              max={400}
              data-testid="scale-target-length"
              value={targetLengthCm}
              onChange={(e) => setTargetLengthCm(Math.max(5, Number(e.target.value) || 5))}
              className="w-full min-h-[38px] rounded-[4px] border border-[#00F5A0]/40 bg-[#1A1824] px-2.5 font-mono text-sm text-[#00F5A0] tabular-nums outline-none"
            />
          </label>
        </div>
      )}

      {/* Gauge Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-[6px] border border-white/[0.08] bg-[#16151E] p-3.5 space-y-2.5">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#F5F3F7]/70">
            {t.patterns.baseGaugeLabel}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block space-y-1">
              <span className="font-mono text-[10px] uppercase text-[#F5F3F7]/55">
                {t.patterns.scaleStitchesPer10}
              </span>
              <input
                type="number"
                name="baseStitchesPer10cm"
                autoComplete="off"
                min={2}
                max={80}
                value={baseSt}
                onChange={(e) => setBaseSt(Math.max(2, Number(e.target.value) || 2))}
                className="w-full min-h-[38px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-2.5 font-mono text-sm text-white tabular-nums focus:border-[#FF2E93] outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-mono text-[10px] uppercase text-[#F5F3F7]/55">
                {t.patterns.scaleRowsPer10}
              </span>
              <input
                type="number"
                name="baseRowsPer10cm"
                autoComplete="off"
                min={2}
                max={80}
                value={baseRows}
                onChange={(e) => setBaseRows(Math.max(2, Number(e.target.value) || 2))}
                className="w-full min-h-[38px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-2.5 font-mono text-sm text-white tabular-nums focus:border-[#FF2E93] outline-none"
              />
            </label>
          </div>
        </div>

        <div className="rounded-[6px] border border-[#00F5A0]/25 bg-[#16151E] p-3.5 space-y-2.5">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#00F5A0]">
            {t.patterns.newGaugeLabel}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block space-y-1">
              <span className="font-mono text-[10px] uppercase text-[#F5F3F7]/55">
                {t.patterns.scaleStitchesPer10}
              </span>
              <input
                type="number"
                name="newStitchesPer10cm"
                autoComplete="off"
                min={2}
                max={80}
                data-testid="scale-new-stitches"
                value={newSt}
                onChange={(e) => setNewSt(Math.max(2, Number(e.target.value) || 2))}
                className="w-full min-h-[38px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-2.5 font-mono text-sm text-[#00F5A0] tabular-nums focus:border-[#00F5A0] outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-mono text-[10px] uppercase text-[#F5F3F7]/55">
                {t.patterns.scaleRowsPer10}
              </span>
              <input
                type="number"
                name="newRowsPer10cm"
                autoComplete="off"
                min={2}
                max={80}
                value={newRows}
                onChange={(e) => setNewRows(Math.max(2, Number(e.target.value) || 2))}
                className="w-full min-h-[38px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-2.5 font-mono text-sm text-[#00F5A0] tabular-nums focus:border-[#00F5A0] outline-none"
              />
            </label>
          </div>
        </div>
      </div>

      <label className="inline-flex items-center gap-2.5 text-xs text-[#F5F3F7]/80 cursor-pointer">
        <input
          type="checkbox"
          checked={scaleRowCount}
          onChange={(e) => setScaleRowCount(e.target.checked)}
          className="accent-[#00F5A0] w-4 h-4 cursor-pointer"
        />
        <span>{t.patterns.scaleRowCountToggle}</span>
      </label>

      {/* Non-linear Geometry Warnings */}
      {preview.warnings.length > 0 && (
        <div
          data-testid="scale-geometry-warnings"
          className="rounded-[6px] border border-[#FFB020]/40 bg-[#FFB020]/[0.07] p-3.5 space-y-2"
        >
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#FFB020] inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>{t.patterns.sizeWarningTitle}</span>
          </p>
          <ul className="space-y-1 text-xs text-[#F5F3F7]/85 list-disc list-inside leading-relaxed">
            {preview.warnings.map((w, idx) => (
              <li key={idx}>{formatWarningText(t, w)}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Preview strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-4">
        <div className="font-mono text-xs tabular-nums space-y-0.5">
          <p className="text-[#F5F3F7]/60 uppercase text-[10px]">
            {t.patterns.scalePreviewLabel} · ×{preview.stitchFactor}
            {preview.shapingRowsAdjusted > 0
              ? ` · ${t.patterns.shapingAdjustedLabel}: ${preview.shapingRowsAdjusted}`
              : ''}
          </p>
          <p className="text-white font-bold">
            {preview.originalRowCount} → {preview.scaledRowCount} {t.patterns.rowsCount} ·{' '}
            {preview.originalTotalStitches} →{' '}
            <span className="text-[#00F5A0]">{preview.scaledTotalStitches}</span>{' '}
            {t.tracker.stitches}{' '}
            <span className="text-[#FF2E93]">({deltaSign}{deltaSt})</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="scale-apply-btn"
            onClick={() => onApplyRows(preview.rows, `${modeTag} (${newSt}×${newRows})`)}
            className="min-h-[40px] px-4 rounded-[4px] bg-[#00F5A0] text-[#0F0E13] font-mono text-[11px] font-bold uppercase tracking-[0.05em] hover:bg-[#00DC8F] transition cursor-pointer whitespace-nowrap"
          >
            {t.patterns.applyScaleBtn}
          </button>
          <button
            type="button"
            data-testid="scale-save-copy-btn"
            onClick={() =>
              onSaveCopy(
                `${project.title} (${modeTag} ${t.patterns.scaledCopySuffix})`,
                preview.rows
              )
            }
            className="min-h-[40px] px-4 rounded-[4px] bg-[#1F1D2B] border border-white/[0.14] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-1.5 hover:border-[#FF2E93] transition cursor-pointer whitespace-nowrap"
          >
            <CopyPlus className="w-3.5 h-3.5" />
            <span>{t.patterns.saveScaledCopyBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
