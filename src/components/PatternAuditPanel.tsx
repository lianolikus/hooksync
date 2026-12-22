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
import { auditPatternMath } from '../lib/patternIntelligence';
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
}

export const PatternAuditPanel: React.FC<PatternAuditPanelProps> = ({
  t,
  lang,
  project,
  onClose,
}) => {
  const mathReport = useMemo(() => auditPatternMath(project.rows), [project.rows]);
  const [aiReport, setAiReport] = useState<PatternAuditReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const report = aiReport ?? mathReport;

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
    </div>
  );
};
