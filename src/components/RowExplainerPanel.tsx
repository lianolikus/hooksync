import React, { useState } from 'react';
import { HelpCircle, Loader2, Sparkles, X } from 'lucide-react';
import type { Translations } from '../lib/i18n';
import type { CrochetProject, Language, RowExplanation } from '../types/hooksync';

interface RowExplanationCardProps {
  t: Translations;
  explanation: RowExplanation;
  onClose?: () => void;
}

export const RowExplanationCard: React.FC<RowExplanationCardProps> = ({
  t,
  explanation,
  onClose,
}) => (
  <div
    data-testid="row-explanation-card"
    className="mt-3 rounded-[6px] border border-[#00F5A0]/30 bg-[#16151E] p-4 space-y-3"
  >
    <div className="flex items-start justify-between gap-2">
      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#00F5A0] inline-flex items-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5" />
        <span>{t.patterns.explainTitle}</span>
      </p>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="text-[#F5F3F7]/55 hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>

    <div className="space-y-1">
      <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#F5F3F7]/55">
        {t.patterns.explainSummaryLabel}
      </p>
      <p className="text-sm text-white leading-relaxed">{explanation.plainSummary}</p>
    </div>

    {explanation.steps.length > 0 && (
      <div className="space-y-1">
        <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#F5F3F7]/55">
          {t.patterns.explainStepsLabel}
        </p>
        <ol className="list-decimal list-inside text-xs text-[#F5F3F7]/85 space-y-1 leading-relaxed">
          {explanation.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </div>
    )}

    <div className="rounded-[4px] bg-[#111018] border border-white/[0.08] p-3 space-y-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#FF2E93]">
          {t.patterns.explainCountLabel}
        </span>
        {explanation.stitchTotalExpected !== null && (
          <span className="font-mono text-[11px] font-bold text-[#00F5A0] tabular-nums">
            {t.patterns.explainExpectedTotal}: {explanation.stitchTotalExpected}
          </span>
        )}
      </div>
      <p className="font-mono text-xs text-[#F5F3F7]/90 leading-relaxed">
        {explanation.countExample}
      </p>
    </div>

    {explanation.watchOut && (
      <p className="text-xs text-[#FFB020] leading-relaxed">
        <span className="font-mono font-bold uppercase text-[10px] mr-1.5">
          {t.patterns.explainWatchOutLabel}:
        </span>
        {explanation.watchOut}
      </p>
    )}
  </div>
);

interface CustomLineExplainerProps {
  t: Translations;
  lang: Language;
  project?: CrochetProject;
}

export const CustomLineExplainer: React.FC<CustomLineExplainerProps> = ({
  t,
  lang,
  project,
}) => {
  const [line, setLine] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<RowExplanation | null>(null);

  const handleExplain = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = line.trim();
    if (trimmed.length < 2) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const glossaryText = project?.glossary
        .map((g) => `${g.abbr}: ${g.name} — ${g.description}`)
        .join('\n');
      const resp = await fetch('/api/patterns/explain-row', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          line: trimmed,
          projectTitle: project?.title,
          glossaryText: glossaryText || undefined,
          language: lang,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || t.common.errorGeneric);
        return;
      }
      setResult(data.explanation);
    } catch {
      setErrorMsg(t.common.errorGeneric);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-testid="custom-line-explainer"
      className="rounded-[8px] border border-white/[0.08] bg-[#111018] p-4 space-y-3"
    >
      <p className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-white inline-flex items-center gap-2">
        <HelpCircle className="w-4 h-4 text-[#00F5A0]" />
        <span>{t.patterns.explainCustomTitle}</span>
      </p>
      <form onSubmit={handleExplain} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          data-testid="explain-custom-input"
          value={line}
          onChange={(e) => setLine(e.target.value)}
          placeholder={t.patterns.explainCustomPlaceholder}
          className="flex-1 min-h-[40px] rounded-[4px] border border-white/[0.1] bg-[#1A1824] px-3 text-sm text-white placeholder:text-[#F5F3F7]/35 focus:border-[#00F5A0] outline-none"
        />
        <button
          type="submit"
          data-testid="explain-custom-submit"
          disabled={loading || line.trim().length < 2}
          className="min-h-[40px] px-4 rounded-[4px] bg-[#00F5A0] text-[#0F0E13] font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center justify-center gap-1.5 hover:bg-[#00DC8F] disabled:opacity-50 transition whitespace-nowrap cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{t.patterns.explainLoading}</span>
            </>
          ) : (
            <span>{t.patterns.explainCustomBtn}</span>
          )}
        </button>
      </form>
      {errorMsg && (
        <p role="alert" className="text-xs text-[#FF85A1]">
          {errorMsg}
        </p>
      )}
      {result && (
        <RowExplanationCard
          t={t}
          explanation={result}
          onClose={() => setResult(null)}
        />
      )}
    </div>
  );
};
