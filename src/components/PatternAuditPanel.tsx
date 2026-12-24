import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { Translations } from '../lib/i18n';
import { applyPatternCorrections, auditPatternMath } from '../lib/patternIntelligence';
import type {
  CrochetProject,
  Language,
  PatternAuditReport,
} from '../types/hooksync';

interface PatternAuditPanelProps {
  t: Translations;
  lang: Language;
  project: CrochetProject;
  onClose: () => void;
  onSaveCorrectedCopy: (rows: CrochetProject['rows']) => void;
}

export const PatternAuditPanel: React.FC<PatternAuditPanelProps> = ({
  t,
  lang,
  project,
  onClose,
  onSaveCorrectedCopy,
}) => {
  const mathReport = useMemo(() => auditPatternMath(project.rows), [project.rows]);
  const [aiReport, setAiReport] = useState<PatternAuditReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const report = useMemo(() => {
    if (!aiReport) return mathReport;
    const issues = [
      ...new Map(
        [...mathReport.issues, ...aiReport.issues].map((issue) => [
          `${issue.category}:${issue.rowNumber}:${issue.title}`,
          issue,
        ])
      ).values(),
    ];
    const hasHigh = issues.some((issue) => issue.severity === 'high');
    const hasMedium = issues.some((issue) => issue.severity === 'medium');
    return {
      ...aiReport,
      issues,
      status: hasHigh ? 'fix' : hasMedium ? 'check' : 'ready',
      score: Math.min(aiReport.score, mathReport.score),
      summary: mathReport.issues.length > 0
        ? t.patterns.auditIssuesSummary.replace('{count}', String(issues.length))
        : aiReport.summary,
    };
  }, [aiReport, mathReport, t.patterns.auditIssuesSummary]);

  const runDeepAudit = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const resp = await fetch('/api/patterns/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: project.title,
          hookSize: project.hookSize,
          yarnWeight: project.yarnWeight,
          skillLevel: project.skillLevel,
          rows: project.rows.map((r) => ({
            rowNumber: r.rowNumber,
            stitches: r.stitches,
            instruction: r.instruction,
          })),
          language: lang,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || t.common.errorGeneric);
        return;
      }
      setAiReport(data.report);
    } catch {
      setErrorMsg(t.common.errorGeneric);
    } finally {
      setLoading(false);
    }
  };

  const statusTone =
    report.status === 'ready'
      ? {
          border: 'border-[#00F5A0]/40',
          bg: 'bg-[#00F5A0]/[0.08]',
          text: 'text-[#00F5A0]',
          label: t.patterns.auditStatusReady,
          Icon: CheckCircle2,
        }
      : report.status === 'check'
      ? {
          border: 'border-[#FFB020]/45',
          bg: 'bg-[#FFB020]/[0.08]',
          text: 'text-[#FFB020]',
          label: t.patterns.auditStatusCheck,
          Icon: AlertTriangle,
        }
      : {
          border: 'border-[#FF4D6D]/45',
          bg: 'bg-[#FF4D6D]/[0.08]',
          text: 'text-[#FF4D6D]',
          label: t.patterns.auditStatusFix,
          Icon: AlertTriangle,
        };

  const StatusIcon = statusTone.Icon;

  return (
    <div
      data-testid="pattern-audit-panel"
      className="rounded-[8px] border border-[#FF2E93]/35 bg-[#111018] p-5 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#FF2E93]" />
            <span>{t.patterns.auditTitle}</span>
          </h3>
          <p className="text-xs text-[#F5F3F7]/65 leading-relaxed">
            {t.patterns.auditSubtitle}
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

      {/* Verdict Summary Banner */}
      <div
        className={`rounded-[6px] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${statusTone.border} ${statusTone.bg}`}
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`font-mono text-xs font-bold uppercase tracking-[0.06em] inline-flex items-center gap-1.5 ${statusTone.text}`}>
              <StatusIcon className="w-4 h-4" />
              <span>{statusTone.label}</span>
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#F5F3F7]/60 px-2 py-0.5 rounded-[3px] bg-black/25">
              {report.checkedByAi ? t.patterns.auditAiTag : t.patterns.auditMathTag}
            </span>
          </div>
          <p className="text-xs text-[#F5F3F7]/85 leading-relaxed">
            {report.issues.length === 0 ? t.patterns.auditNoIssues : report.summary}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right font-mono tabular-nums">
            <span className="block text-[10px] uppercase text-[#F5F3F7]/55">
              {t.patterns.auditScoreLabel}
            </span>
            <span className={`text-xl font-bold ${statusTone.text}`}>
              {report.score}%
            </span>
          </div>
          <button
            type="button"
            data-testid="audit-run-ai-btn"
            disabled={loading}
            aria-live="polite"
            onClick={runDeepAudit}
            className="min-h-[38px] px-3.5 rounded-[4px] bg-[#FF2E93] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-1.5 hover:bg-[#E01F7D] disabled:opacity-60 transition whitespace-nowrap cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{t.patterns.auditRunning}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t.patterns.auditRunAiBtn}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs text-[#FF85A1] bg-[#FF2E93]/10 border border-[#FF2E93]/30 rounded-[4px] p-2.5">
          {errorMsg}
        </p>
      )}

      {/* Issues List */}
      {report.issues.length > 0 && (
        <div className="space-y-2">
          {report.issues.map((issue, idx) => {
            const sevColor =
              issue.severity === 'high'
                ? 'border-[#FF4D6D]/40 bg-[#FF4D6D]/[0.06]'
                : issue.severity === 'medium'
                ? 'border-[#FFB020]/35 bg-[#FFB020]/[0.05]'
                : 'border-white/[0.08] bg-[#16151E]';
            const tagColor =
              issue.severity === 'high'
                ? 'text-[#FF4D6D]'
                : issue.severity === 'medium'
                ? 'text-[#FFB020]'
                : 'text-[#F5F3F7]/70';
            return (
              <div key={idx} className={`rounded-[6px] border p-3.5 space-y-1 ${sevColor}`}>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  {issue.rowNumber !== null && (
                    <span className="font-bold text-white uppercase">
                      {t.patterns.auditRowTag} {issue.rowNumber}
                    </span>
                  )}
                  <span className={`uppercase font-bold ${tagColor}`}>
                    {issue.severity}
                  </span>
                </div>
                <p className="text-xs text-[#F5F3F7]/90 leading-relaxed">{issue.detail}</p>
                <p className="text-[11px] text-[#00F5A0]/90 leading-relaxed">
                  <span className="font-mono font-bold uppercase mr-1">
                    {t.patterns.auditSuggestionLabel}:
                  </span>
                  {issue.suggestion}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {aiReport?.correctedRows && aiReport.correctedRows.length > 0 && (
        <div className="space-y-3 rounded-[6px] border border-[#00F5A0]/25 bg-[#00F5A0]/[0.04] p-3.5">
          <h4 className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#00F5A0]">
            {t.patterns.correctedChangesLabel}
          </h4>
          <ul className="space-y-2 text-xs text-[#F5F3F7]/85">
            {aiReport.correctedRows.map((correction) => (
              <li key={correction.rowNumber} className="break-words">
                <span className="font-mono font-bold">
                  {t.patterns.auditRowTag} {correction.rowNumber} · {correction.stitches} {t.tracker.stitches}
                </span>
                <p className="mt-1">{correction.instruction}</p>
              </li>
            ))}
          </ul>
          <button
            type="button"
            data-testid="audit-save-corrected-copy-btn"
            onClick={() => {
              try {
                onSaveCorrectedCopy(applyPatternCorrections(project.rows, aiReport.correctedRows ?? []));
              } catch {
                setErrorMsg(t.common.errorGeneric);
              }
            }}
            className="min-h-[40px] px-4 rounded-[4px] bg-[#00F5A0] text-[#0F0E13] font-mono text-[11px] font-bold uppercase tracking-[0.05em] hover:bg-[#00DC8F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00F5A0] transition cursor-pointer"
          >
            {t.patterns.saveCorrectedCopyBtn}
          </button>
        </div>
      )}
    </div>
  );
};
