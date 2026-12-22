import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, Printer, X } from 'lucide-react';
import type { Translations } from '../lib/i18n';
import { buildPrintablePatternMarkdown } from '../lib/patternTools';
import type { CrochetProject } from '../types/hooksync';

interface PatternExportModalProps {
  t: Translations;
  project: CrochetProject;
  onClose: () => void;
}

export const PatternExportModal: React.FC<PatternExportModalProps> = ({
  t,
  project,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  const markdown = useMemo(
    () =>
      buildPrintablePatternMarkdown(project, {
        hook: t.common.hook,
        yarn: t.common.yarn,
        rows: t.patterns.rowsCount,
        stitches: t.tracker.stitches,
        materials: t.patterns.materialsTitle,
        glossary: t.patterns.glossaryTitle,
        steps: t.patterns.stepsTitle,
        recovery: t.tracker.recoveryTipLabel,
        row: t.tracker.row,
      }),
    [project, t]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored safely in restricted iframes
    }
  };

  const handleDownloadMd = () => {
    const slug = project.title
      .toLowerCase()
      .replace(/[^a-z0-9а-яёїієґ]+/gi, '-')
      .replace(/^-|-$/g, '') || 'hooksync-pattern';
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const content = (
    <>
      {/* Modal overlay hidden during print */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.patterns.exportTitle}
        className="no-print fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="w-full max-w-3xl bg-[#16151E] border border-white/[0.12] rounded-[10px] overflow-hidden shadow-2xl flex flex-col max-h-[88vh]">
          <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-white">
              {t.patterns.exportTitle}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="w-9 h-9 rounded-[4px] border border-white/[0.1] text-[#F5F3F7]/70 hover:text-white hover:border-white/30 grid place-items-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-4 overflow-y-auto">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                data-testid="export-print-pdf"
                onClick={handlePrintPdf}
                className="flex-1 min-h-[44px] px-4 rounded-[4px] bg-[#FF2E93] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center justify-center gap-2 hover:bg-[#E01F7D] transition whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span>{t.patterns.printPdfBtn}</span>
              </button>
              <button
                type="button"
                data-testid="export-download-md"
                onClick={handleDownloadMd}
                className="flex-1 min-h-[44px] px-4 rounded-[4px] bg-[#1F1D2B] border border-white/[0.12] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center justify-center gap-2 hover:border-[#00F5A0] hover:text-[#00F5A0] transition whitespace-nowrap cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{t.patterns.downloadMdBtn}</span>
              </button>
              <button
                type="button"
                data-testid="export-copy-md"
                onClick={handleCopy}
                className="flex-1 min-h-[44px] px-4 rounded-[4px] bg-[#1F1D2B] border border-white/[0.12] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center justify-center gap-2 hover:border-white/30 transition whitespace-nowrap cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#00F5A0] shrink-0" />
                    <span className="text-[#00F5A0]">{t.patterns.copiedNotice}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 shrink-0" />
                    <span>{t.patterns.copyMdBtn}</span>
                  </>
                )}
              </button>
            </div>

            <pre className="w-full rounded-[6px] border border-white/[0.08] bg-[#111018] p-4 font-mono text-xs text-[#F5F3F7]/80 whitespace-pre-wrap leading-relaxed max-h-[50vh] overflow-y-auto">
              {markdown}
            </pre>
          </div>
        </div>
      </div>

      {/* Dedicated clean white-paper printable sheet (visible only in @media print) */}
      <article className="print-only-sheet hidden bg-white text-black p-8 space-y-5 font-sans">
        <header className="border-b-2 border-black pb-3 space-y-1">
          <p className="text-xs font-mono uppercase tracking-widest text-neutral-600">HookSync Pattern Sheet</p>
          <h1 className="text-3xl font-bold">{project.title}</h1>
          <p className="text-sm text-neutral-700">{project.subtitle}</p>
          <p className="text-xs font-mono pt-1">
            {t.common.hook}: {project.hookSize} · {t.common.yarn}: {project.yarnWeight} ·{' '}
            {project.rows.length} {t.patterns.rowsCount}
          </p>
        </header>

        {project.materials.length > 0 && (
          <section className="space-y-1">
            <h2 className="text-base font-bold uppercase tracking-wide">{t.patterns.materialsTitle}</h2>
            <ul className="list-disc list-inside text-sm space-y-0.5">
              {project.materials.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </section>
        )}

        {project.glossary.length > 0 && (
          <section className="space-y-1">
            <h2 className="text-base font-bold uppercase tracking-wide">{t.patterns.glossaryTitle}</h2>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs">
              {project.glossary.map((g, i) => (
                <p key={i}>
                  <strong>{g.abbr}</strong> ({g.name}): {g.description}
                </p>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-2">
          <h2 className="text-base font-bold uppercase tracking-wide">{t.patterns.stepsTitle}</h2>
          <ol className="divide-y divide-neutral-300 border-t border-b border-neutral-300">
            {project.rows.map((row) => (
              <li key={row.rowNumber} className="py-2.5 space-y-0.5">
                <p className="text-sm font-bold">
                  ☐ {t.tracker.row} {row.rowNumber} — {row.stitches} {t.tracker.stitches}
                </p>
                <p className="text-sm">{row.instruction}</p>
                {row.recoveryTip && (
                  <p className="text-xs italic text-neutral-600">
                    {t.tracker.recoveryTipLabel}: {row.recoveryTip}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>
      </article>
    </>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
