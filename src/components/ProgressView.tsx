import React, { useState } from 'react';
import { Cloud, CloudOff, Plus, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { Translations } from '../lib/i18n';
import { computeProjectProgress } from '../lib/stitchEngine';
import type { CrochetProject, RescueReport } from '../types/hooksync';
import { PWAInstallButton } from './PWAInstallButton';

interface ProgressViewProps {
  t: Translations;
  projects: CrochetProject[];
  rescues: RescueReport[];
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
  projects,
  rescues,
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateBlankProject(name.trim(), Math.max(1, rows), Math.max(1, stitches));
    setName('');
  };

  return (
    <div className="space-y-8">
      <div className="max-w-2xl space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F0F17]">
          {t.progress.title}
        </h1>
        <p className="text-sm sm:text-base text-[#644052] leading-relaxed">
          {t.progress.subtitle}
        </p>
      </div>

      {/* 4-column Tabular KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.progress.kpis.stitches, value: totalStitches, color: 'text-[#E6006B]' },
          { label: t.progress.kpis.rows, value: totalRowsDone, color: 'text-[#1F0F17]' },
          { label: t.progress.kpis.rescues, value: totalRescues, color: 'text-[#00A884]' },
          { label: t.progress.kpis.projects, value: projects.length, color: 'text-[#1F0F17]' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border border-[#F3C6DA] rounded-3xl p-5 space-y-1"
          >
            <p className="text-xs font-medium text-[#644052]">{kpi.label}</p>
            <p className={`font-mono text-3xl font-semibold tabular-nums ${kpi.color}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Saved Projects List */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#1F0F17]">
            {t.progress.projectsTitle}
          </h2>
          {projects.length === 0 ? (
            <p className="text-sm text-[#644052]">{t.progress.emptyProjects}</p>
          ) : (
            <div className="divide-y divide-[#FBE3EE] bg-white border border-[#F3C6DA] rounded-3xl overflow-hidden">
              {projects.map((p) => {
                const prog = computeProjectProgress(p);
                return (
                  <div key={p.id} className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-[#1F0F17] truncate">
                          {p.title}
                        </h3>
                        <p className="text-xs text-[#644052] tabular-nums">
                          {t.tracker.row} {p.currentRow}/{p.rows.length} · {prog.percent}% ·{' '}
                          {p.totalStitchesLogged} {t.tracker.stitches}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenProject(p.id)}
                          className="min-h-[40px] px-4 rounded-xl bg-[#FFE8F1] text-[#B80055] text-xs font-semibold hover:bg-[#FFD6E6] transition"
                        >
                          {t.progress.openBtn}
                        </button>
                        {projects.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteProject(p.id)}
                            aria-label={`${t.progress.deleteBtn} ${p.title}`}
                            className="min-h-[40px] min-w-[40px] rounded-xl text-[#644052] hover:bg-[#FFE8F1] hover:text-[#B80055] flex items-center justify-center transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="h-2 w-full bg-[#FFE8F1] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#E6006B] rounded-full transition-all duration-300"
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Quick Blank Counter Form */}
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-[#F3C6DA] rounded-3xl p-6 space-y-4"
          >
            <h3 className="font-display text-base font-bold text-[#1F0F17]">
              {t.progress.newProjectTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <label className="sm:col-span-6 block space-y-1">
                <span className="text-xs font-semibold text-[#644052]">
                  {t.progress.newProjectName}
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#F3C6DA] bg-[#FFF7FA] px-3 text-sm text-[#1F0F17]"
                />
              </label>
              <label className="sm:col-span-3 block space-y-1">
                <span className="text-xs font-semibold text-[#644052]">
                  {t.progress.newProjectRows}
                </span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={rows}
                  onChange={(e) => setRows(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-[#F3C6DA] bg-[#FFF7FA] px-3 text-sm font-mono tabular-nums text-[#1F0F17]"
                />
              </label>
              <label className="sm:col-span-3 block space-y-1">
                <span className="text-xs font-semibold text-[#644052]">
                  {t.progress.newProjectStitches}
                </span>
                <input
                  type="number"
                  min={1}
                  max={400}
                  value={stitches}
                  onChange={(e) => setStitches(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-[#F3C6DA] bg-[#FFF7FA] px-3 text-sm font-mono tabular-nums text-[#1F0F17]"
                />
              </label>
            </div>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#E6006B] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#B80055] transition"
            >
              <Plus className="w-4 h-4" />
              <span>{t.progress.createProjectBtn}</span>
            </button>
          </form>
        </div>

        {/* Right: Cloud Sync + PWA Install */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#F3C6DA] rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              {user ? (
                <Cloud className="w-5 h-5 text-[#00A884] shrink-0" />
              ) : (
                <CloudOff className="w-5 h-5 text-[#644052] shrink-0" />
              )}
              <h2 className="font-display text-base font-bold text-[#1F0F17]">
                {t.progress.syncTitle}
              </h2>
            </div>

            {user ? (
              <div className="space-y-3">
                <p className="text-sm text-[#644052]">
                  {t.progress.syncSignedIn}{' '}
                  <span className="font-semibold text-[#1F0F17]">
                    {user.email || user.displayName}
                  </span>
                  {syncing ? ` · ${t.progress.syncing}` : ''}
                </p>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[44px] px-5 rounded-xl border border-[#F3C6DA] text-sm font-semibold text-[#1F0F17] hover:bg-[#FFF0F6] transition"
                >
                  {t.progress.signOutBtn}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-[#644052] leading-relaxed">
                  {t.progress.syncSignedOut}
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="min-h-[44px] px-5 rounded-xl bg-[#1F0F17] text-white text-sm font-semibold hover:bg-[#3A1E2C] transition"
                >
                  {t.progress.signInBtn}
                </button>
              </div>
            )}

            {syncError && (
              <p role="alert" className="text-xs text-[#C62828] bg-[#FFEBEE] rounded-xl p-3">
                {syncError}
              </p>
            )}
          </div>

          <div className="bg-[#FFE8F1] rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#1F0F17]">
              {t.progress.installTitle}
            </h2>
            <p className="text-sm text-[#644052] leading-relaxed">
              {t.progress.installBody}
            </p>
            <PWAInstallButton t={t} />
          </div>
        </div>
      </div>
    </div>
  );
};
