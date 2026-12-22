import React, { useMemo, useState } from 'react';
import { Clock, Cloud, CloudOff, Plus, Trash2, Zap } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { Translations } from '../lib/i18n';
import { computeSessionStats, formatDuration } from '../lib/patternTools';
import { computeProjectProgress } from '../lib/stitchEngine';
import type { CrochetProject, CrochetSession, Language, RescueReport } from '../types/hooksync';
import { PWAInstallButton } from './PWAInstallButton';

interface ProgressViewProps {
  t: Translations;
  lang: Language;
  projects: CrochetProject[];
  rescues: RescueReport[];
  sessions: CrochetSession[];
  user: User | null;
  syncing: boolean;
  syncError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onCreateBlankProject: (title: string, rows: number, stitchesPerRow: number) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  t,
  lang,
  projects,
  rescues,
  sessions,
  user,
  syncing,
  syncError,
  onSignIn,
  onSignOut,
  onOpenProject,
  onDeleteProject,
  onCreateBlankProject,
}) => {
  const [name, setName] = useState('');
  const [rows, setRows] = useState(10);
  const [stitches, setStitches] = useState(24);

  const totalStitches = projects.reduce((sum, p) => sum + p.totalStitchesLogged, 0);
  const totalRowsDone = projects.reduce((sum, p) => sum + p.completedRows.length, 0);
  const totalRescues = rescues.length;
  const sessionStats = useMemo(() => computeSessionStats(sessions), [sessions]);
  const maxChartSpm = Math.max(
    10,
    ...sessionStats.recentSessions.map((s) => s.avgSpm)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateBlankProject(name.trim(), Math.max(1, rows), Math.max(1, stitches));
    setName('');
  };

  const formattedCount = String(projects.length).padStart(2, '0');

  return (
    <div className="space-y-6">
      {/* Hero Strip matching Variation 1 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/[0.08] pb-5">
        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-[2.4rem] font-extrabold tracking-[-0.04em] leading-none text-white">
            {t.progress.title}
          </h1>
          <p className="text-sm text-[#F5F3F7]/65 max-w-[650px] leading-relaxed">
            {t.progress.subtitle}
          </p>
        </div>
      </div>

      {/* 4-column Stat Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: t.progress.kpis.stitches,
            value: totalStitches,
            color: 'text-[#FF2E93] [text-shadow:0_0_20px_rgba(255,46,147,0.4)]',
          },
          {
            label: t.progress.kpis.rows,
            value: totalRowsDone,
            color: 'text-white',
          },
          {
            label: t.progress.kpis.rescues,
            value: totalRescues,
            color: 'text-[#00F5A0] [text-shadow:0_0_20px_rgba(0,245,160,0.4)]',
          },
          {
            label: t.progress.kpis.projects,
            value: projects.length,
            color: 'text-white',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="relative bg-[#16151E] border border-white/[0.08] rounded-[8px] px-5 py-4"
          >
            <span
              aria-hidden="true"
              className="absolute top-0 left-0 w-6 h-[2px] bg-white/20"
            />
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#F5F3F7]/65 mb-1.5">
              {kpi.label}
            </p>
            <p className={`font-mono text-[2.2rem] font-bold leading-none tabular-nums ${kpi.color}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Pace & Session Duration Chart */}
      <section
        data-testid="pace-chart-section"
        className="bg-[#16151E] border border-white/[0.08] rounded-[10px] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
          <h2 className="font-display text-[1.05rem] font-bold text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#00F5A0]" />
            <span>{t.progress.paceChartTitle}</span>
          </h2>
          <div className="flex flex-wrap gap-4 font-mono text-xs tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-[#F5F3F7]/75">
              <Clock className="w-3.5 h-3.5 text-[#FF2E93]" />
              {t.progress.totalTimeLabel}:{' '}
              <strong className="text-white">{formatDuration(sessionStats.totalDurationSec)}</strong>
            </span>
            <span className="text-[#F5F3F7]/75">
              {t.progress.avgPaceLabel}:{' '}
              <strong className="text-[#00F5A0]">
                {sessionStats.avgSpm} {t.tracker.spmUnit}
              </strong>
            </span>
            <span className="text-[#F5F3F7]/75">
              {t.progress.bestPaceLabel}:{' '}
              <strong className="text-white">
                {sessionStats.bestSpm} {t.tracker.spmUnit}
              </strong>
            </span>
            <span className="text-[#F5F3F7]/65">
              {t.progress.sessionsCountLabel}: <strong className="text-white">{sessions.length}</strong>
            </span>
          </div>
        </div>

        {sessionStats.recentSessions.length === 0 ? (
          <p className="text-sm text-[#F5F3F7]/60 py-6 text-center">
            {t.progress.paceChartEmpty}
          </p>
        ) : (
          <div className="grid grid-flow-col auto-cols-fr gap-2 sm:gap-3 items-end h-[148px] pt-4">
            {sessionStats.recentSessions.map((sess) => {
              const barPct = Math.max(12, Math.round((sess.avgSpm / maxChartSpm) * 100));
              const localeTag = lang === 'ru' ? 'ru-RU' : lang === 'uk' ? 'uk-UA' : 'en-US';
              const shortDate = new Date(sess.endedAt).toLocaleDateString(localeTag, {
                month: 'short',
                day: 'numeric',
              });
              return (
                <div
                  key={sess.id}
                  title={`${sess.projectTitle} · ${sess.stitchesLogged} st · ${formatDuration(sess.durationSec)}`}
                  className="flex flex-col items-center gap-1.5 h-full justify-end min-w-0"
                >
                  <span className="font-mono text-[10px] font-bold text-[#00F5A0] tabular-nums">
                    {sess.avgSpm}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end bg-white/[0.04] rounded-[3px] overflow-hidden">
                    <div
                      className="w-full bg-gradient-to-t from-[#FF2E93] to-[#FF6EB4] rounded-t-[3px] transition-all duration-300"
                      style={{ height: `${barPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-[#F5F3F7]/55 truncate max-w-full">
                    {shortDate}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Workspace Grid: Projects + Quick Add | Sync + Mobile App */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-6 items-start">
        {/* Left Panel: Saved Projects & Quick Add Form */}
        <section className="bg-[#16151E] border border-white/[0.08] rounded-[10px] overflow-hidden flex flex-col">
          <div className="px-5 py-4 flex items-center justify-between border-b border-white/[0.08]">
            <h2 className="font-display text-[1.05rem] font-bold tracking-[-0.01em] text-white flex items-center gap-2.5">
              <span>{t.progress.projectsTitle}</span>
              <span className="font-mono text-[11px] font-normal text-[#F5F3F7]/60 tabular-nums">
                · {formattedCount}
              </span>
            </h2>
          </div>

          {projects.length === 0 ? (
            <p className="p-6 text-sm text-[#F5F3F7]/65">{t.progress.emptyProjects}</p>
          ) : (
            <div className="divide-y divide-white/[0.08]">
              {projects.map((p) => {
                const prog = computeProjectProgress(p);
                return (
                  <div key={p.id} className="px-5 py-[18px] space-y-2.5 bg-[#16151E]">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-[0.95rem] text-white truncate">
                          {p.title}
                        </h3>
                        <p className="font-mono text-[11px] text-[#F5F3F7]/65 mt-0.5 tabular-nums">
                          {t.tracker.row} {p.currentRow}/{p.rows.length} · {prog.percent}% ·{' '}
                          {p.totalStitchesLogged} {t.tracker.stitches}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenProject(p.id)}
                          className="min-h-[34px] px-3.5 rounded-[4px] bg-[#FF2E93]/10 border border-[#FF2E93] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] hover:bg-[#FF2E93]/25 transition cursor-pointer whitespace-nowrap"
                        >
                          {t.progress.openBtn}
                        </button>
                        {projects.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteProject(p.id)}
                            aria-label={`${t.progress.deleteBtn} ${p.title}`}
                            className="w-8 h-8 rounded-[4px] border border-white/[0.08] text-[#F5F3F7]/60 hover:border-[#FF2E93]/50 hover:text-[#FF2E93] grid place-items-center transition cursor-pointer"
                          >
                            <Trash2 className="w-[15px] h-[15px]" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="h-[4px] w-full bg-white/[0.07] rounded-[2px] overflow-hidden">
                      <div
                        className="h-full bg-[#FF2E93] shadow-[0_0_8px_#FF2E93] transition-[width] duration-300"
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Integrated Quick Blank Counter Form */}
          <form
            onSubmit={handleSubmit}
            className="px-5 py-4 border-t border-white/[0.08] bg-[#111018] space-y-3"
          >
            <h3 className="font-display text-[0.85rem] font-bold uppercase tracking-[0.05em] text-[#F5F3F7]/70">
              {t.progress.newProjectTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr_auto] gap-3 items-end">
              <label className="flex flex-col gap-1">
                <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                  {t.progress.newProjectName}
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-[38px] bg-[#1A1824] border border-white/[0.08] rounded-[4px] px-3 text-sm text-white focus:border-[#FF2E93] outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                  {t.progress.newProjectRows}
                </span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={rows}
                  onChange={(e) => setRows(Number(e.target.value))}
                  className="h-[38px] bg-[#1A1824] border border-white/[0.08] rounded-[4px] px-3 text-sm font-mono tabular-nums text-white focus:border-[#FF2E93] outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                  {t.progress.newProjectStitches}
                </span>
                <input
                  type="number"
                  min={1}
                  max={400}
                  value={stitches}
                  onChange={(e) => setStitches(Number(e.target.value))}
                  className="h-[38px] bg-[#1A1824] border border-white/[0.08] rounded-[4px] px-3 text-sm font-mono tabular-nums text-white focus:border-[#FF2E93] outline-none"
                />
              </label>
              <button
                type="submit"
                className="h-[38px] px-4 rounded-[4px] bg-[#FF2E93] text-white font-mono text-xs font-bold uppercase tracking-[0.05em] inline-flex items-center justify-center gap-1.5 hover:bg-[#E01F7D] transition cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.progress.createProjectBtn}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Right Column: Cloud Sync + Mobile App */}
        <div className="space-y-5">
          <div className="bg-[#16151E] border border-white/[0.08] rounded-[10px] p-6 space-y-3.5">
            <div className="flex items-center gap-2.5">
              {user ? (
                <Cloud className="w-5 h-5 text-[#00F5A0] shrink-0" />
              ) : (
                <CloudOff className="w-5 h-5 text-[#F5F3F7]/60 shrink-0" />
              )}
              <h2 className="font-display text-[1.05rem] font-bold text-white">
                {t.progress.syncTitle}
              </h2>
            </div>

            {user ? (
              <div className="space-y-3">
                <p className="text-sm text-[#F5F3F7]/70 leading-relaxed">
                  {t.progress.syncSignedIn}{' '}
                  <span className="font-semibold text-white">
                    {user.email || user.displayName}
                  </span>
                  {syncing ? ` · ${t.progress.syncing}` : ''}
                </p>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[40px] px-4 rounded-[4px] border border-white/[0.15] text-white font-mono text-xs font-bold uppercase tracking-[0.05em] hover:border-[#FF2E93] hover:text-[#FF2E93] transition cursor-pointer"
                >
                  {t.progress.signOutBtn}
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                <p className="text-sm text-[#F5F3F7]/65 leading-relaxed">
                  {t.progress.syncSignedOut}
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="min-h-[40px] px-5 rounded-[4px] bg-white text-[#0F0E13] font-mono text-xs font-bold uppercase tracking-[0.05em] hover:bg-[#F5F3F7]/90 transition cursor-pointer"
                >
                  {t.progress.signInBtn}
                </button>
              </div>
            )}

            {syncError && (
              <p
                role="alert"
                className="text-xs text-[#FF85A1] bg-[#FF2E93]/10 border border-[#FF2E93]/30 rounded-[4px] p-3"
              >
                {syncError}
              </p>
            )}
          </div>

          <div className="rounded-[10px] bg-gradient-to-br from-[#1A1320] to-[#15111B] border border-[#FF2E93]/30 p-6 space-y-3.5">
            <h2 className="font-display text-[1.05rem] font-bold text-white">
              {t.progress.installTitle}
            </h2>
            <p className="text-sm text-[#F5F3F7]/65 leading-relaxed">
              {t.progress.installBody}
            </p>
            <PWAInstallButton t={t} />
          </div>
        </div>
      </div>
    </div>
  );
};
