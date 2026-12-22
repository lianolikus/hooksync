import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  History,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type { Translations } from '../lib/i18n';
import type {
  CrochetProject,
  Language,
  ProjectSnapshot,
} from '../types/hooksync';

interface ProjectJournalPanelProps {
  t: Translations;
  lang: Language;
  project: CrochetProject;
  snapshots: ProjectSnapshot[];
  onSaveSnapshot: (opts: {
    label?: string;
    note?: string;
    gauge?: string;
    photoPreview?: string;
  }) => void;
  onRestoreSnapshot: (snapshot: ProjectSnapshot) => void;
  onDeleteSnapshot: (snapshotId: string) => void;
  onClose: () => void;
}

export const ProjectJournalPanel: React.FC<ProjectJournalPanelProps> = ({
  t,
  lang,
  project,
  snapshots,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onClose,
}) => {
  const [gauge, setGauge] = useState('');
  const [note, setNote] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(undefined);
  const [restoredNotice, setRestoredNotice] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const projectSnapshots = snapshots
    .filter((s) => s.projectId === project.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSnapshot({
      label: note.trim().slice(0, 48) || `${t.tracker.row} ${project.currentRow}`,
      note: note.trim() || undefined,
      gauge: gauge.trim() || undefined,
      photoPreview,
    });
    setNote('');
    setPhotoPreview(undefined);
    if (fileRef.current) fileRef.current.value = '';
  };

  const localeTag = lang === 'ru' ? 'ru-RU' : lang === 'uk' ? 'uk-UA' : 'en-US';

  return (
    <div
      data-testid="project-journal-panel"
      className="rounded-[8px] border border-white/[0.12] bg-[#111018] p-5 space-y-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
            <History className="w-4 h-4 text-[#FF2E93]" />
            <span>{t.patterns.journalTitle}</span>
          </h3>
          <p className="text-xs text-[#F5F3F7]/65 leading-relaxed">
            {t.patterns.journalSubtitle}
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

      {/* Save Checkpoint Form */}
      <form
        onSubmit={handleSave}
        className="rounded-[6px] border border-white/[0.08] bg-[#16151E] p-4 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#F5F3F7]/60">
              {t.patterns.journalGaugeLabel}
            </span>
            <input
              type="text"
              value={gauge}
              onChange={(e) => setGauge(e.target.value)}
              placeholder={t.patterns.journalGaugePlaceholder}
              className="w-full min-h-[38px] rounded-[4px] border border-white/[0.1] bg-[#1A1824] px-3 text-xs text-white placeholder:text-[#F5F3F7]/35 outline-none focus:border-[#FF2E93]"
            />
          </label>
          <div className="space-y-1">
            <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#F5F3F7]/60 block">
              {t.patterns.journalAddPhoto}
            </span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full min-h-[38px] px-3 rounded-[4px] border border-dashed border-white/[0.18] bg-[#1A1824] font-mono text-[11px] font-bold text-[#F5F3F7]/80 hover:border-[#00F5A0] hover:text-[#00F5A0] inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {photoPreview ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#00F5A0]" />
                  <span className="text-[#00F5A0]">{t.patterns.journalPhotoAttached}</span>
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5" />
                  <span>{t.patterns.journalAddPhoto}</span>
                </>
              )}
            </button>
          </div>
        </div>

        <label className="block space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#F5F3F7]/60">
            {t.patterns.journalNoteLabel}
          </span>
          <input
            type="text"
            data-testid="journal-note-input"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t.patterns.journalNotePlaceholder}
            className="w-full min-h-[38px] rounded-[4px] border border-white/[0.1] bg-[#1A1824] px-3 text-sm text-white placeholder:text-[#F5F3F7]/35 outline-none focus:border-[#FF2E93]"
          />
        </label>

        {photoPreview && (
          <div className="relative inline-block rounded-[4px] overflow-hidden border border-white/[0.12]">
            <img
              src={photoPreview}
              alt="Progress preview"
              className="h-20 w-20 object-cover"
            />
            <button
              type="button"
              onClick={() => setPhotoPreview(undefined)}
              aria-label={t.common.close}
              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 text-white grid place-items-center cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="font-mono text-[11px] text-[#F5F3F7]/55">
            {t.tracker.row} {project.currentRow}/{project.rows.length} · {project.hookSize} · {project.yarnWeight}
          </p>
          <button
            type="submit"
            data-testid="journal-save-btn"
            className="min-h-[38px] px-4 rounded-[4px] bg-[#FF2E93] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-1.5 hover:bg-[#E01F7D] transition cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{t.patterns.journalSaveBtn}</span>
          </button>
        </div>
      </form>

      {restoredNotice && (
        <p className="text-xs font-mono text-[#00F5A0] bg-[#00F5A0]/[0.08] border border-[#00F5A0]/30 rounded-[4px] px-3 py-2">
          {t.patterns.journalRestoredNotice}
        </p>
      )}

      {/* Timeline List */}
      {projectSnapshots.length === 0 ? (
        <p className="text-xs text-[#F5F3F7]/55 py-4 text-center">
          {t.patterns.journalEmpty}
        </p>
      ) : (
        <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
          {projectSnapshots.map((snap) => {
            const eventLabel = t.patterns.journalEvents[snap.event] || snap.event;
            const dateText = new Date(snap.createdAt).toLocaleString(localeTag, {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });
            const eventTone =
              snap.event === 'rescued'
                ? 'text-[#00F5A0] border-[#00F5A0]/35 bg-[#00F5A0]/10'
                : snap.event === 'scaled' || snap.event === 'edited'
                ? 'text-[#FFB020] border-[#FFB020]/35 bg-[#FFB020]/10'
                : snap.event === 'restored'
                ? 'text-[#FF2E93] border-[#FF2E93]/35 bg-[#FF2E93]/10'
                : 'text-[#F5F3F7]/80 border-white/[0.12] bg-white/[0.04]';
            return (
              <div
                key={snap.id}
                data-testid="journal-snapshot-item"
                className="rounded-[6px] border border-white/[0.08] bg-[#16151E] p-3.5 flex flex-col sm:flex-row gap-3 items-start justify-between"
              >
                <div className="flex gap-3 min-w-0 flex-1">
                  {snap.photoPreview && (
                    <img
                      src={snap.photoPreview}
                      alt={snap.label}
                      className="w-16 h-16 rounded-[4px] object-cover border border-white/[0.1] shrink-0"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                      <span className={`uppercase font-bold px-2 py-0.5 rounded-[3px] border ${eventTone}`}>
                        {eventLabel}
                      </span>
                      <span className="text-[#F5F3F7]/55">{dateText}</span>
                    </div>
                    <p className="text-sm font-bold text-white truncate">
                      {snap.title} · {t.tracker.row} {snap.currentRow}/{snap.rows.length}
                    </p>
                    <p className="font-mono text-[11px] text-[#F5F3F7]/65">
                      {snap.hookSize} · {snap.yarnWeight}
                      {snap.gauge ? ` · ${snap.gauge}` : ''}
                    </p>
                    {snap.note && (
                      <p className="text-xs text-[#F5F3F7]/80 leading-relaxed">{snap.note}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid="journal-restore-btn"
                    onClick={() => {
                      onRestoreSnapshot(snap);
                      setRestoredNotice(true);
                      window.setTimeout(() => setRestoredNotice(false), 3500);
                    }}
                    className="min-h-[34px] px-3 rounded-[4px] bg-[#1F1D2B] border border-white/[0.12] text-white font-mono text-[10px] font-bold uppercase tracking-[0.04em] inline-flex items-center gap-1 hover:border-[#00F5A0] hover:text-[#00F5A0] transition whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t.patterns.journalRestoreBtn}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={t.common.close}
                    onClick={() => onDeleteSnapshot(snap.id)}
                    className="w-8 h-8 rounded-[4px] border border-white/[0.08] text-[#F5F3F7]/50 hover:text-[#FF2E93] hover:border-[#FF2E93]/40 grid place-items-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
