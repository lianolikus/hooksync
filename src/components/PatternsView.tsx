import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  FileUp,
  Loader2,
  Play,
  Trash2,
  Volume2,
  Youtube,
} from 'lucide-react';
import { SPEECH_LOCALES, type Translations } from '../lib/i18n';
import type { CrochetProject, Language } from '../types/hooksync';

interface PatternsViewProps {
  t: Translations;
  lang: Language;
  projects: CrochetProject[];
  onAddProject: (project: CrochetProject) => void;
  onDeleteProject: (id: string) => void;
  onOpenInTracker: (id: string) => void;
  onToggleRowDone: (projectId: string, rowNumber: number) => void;
}

type StudioTab = 'library' | 'idea' | 'media' | 'youtube';

export const PatternsView: React.FC<PatternsViewProps> = ({
  t,
  lang,
  projects,
  onAddProject,
  onDeleteProject,
  onOpenInTracker,
  onToggleRowDone,
}) => {
  const [tab, setTab] = useState<StudioTab>('library');
  const [tutorialId, setTutorialId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Form states
  const [ideaText, setIdeaText] = useState('');
  const [skillLevel, setSkillLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [hookSize, setHookSize] = useState('4.0 mm');
  const [yarnWeight, setYarnWeight] = useState('Cotton DK');
  const [mediaFileName, setMediaFileName] = useState('');
  const [mediaBase64, setMediaBase64] = useState('');
  const [mediaMimeType, setMediaMimeType] = useState('');
  const [mediaNote, setMediaNote] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [rawText, setRawText] = useState('');
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const tutorialProject = projects.find((p) => p.id === tutorialId) ?? null;

  const speakStep = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = SPEECH_LOCALES[lang];
      window.speechSynthesis.speak(u);
    } catch {
      // ignore
    }
  };

  const handleMediaFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setMediaFileName(file.name);
    setMediaMimeType(file.type || (file.name.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'));
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMediaBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async (mode: 'idea' | 'media' | 'youtube') => {
    setErrorMsg(null);
    let body: Record<string, unknown> = {
      skillLevel,
      hookSize,
      yarnWeight,
      language: lang,
    };

    if (mode === 'idea') {
      if (!ideaText.trim()) {
        setErrorMsg(t.patterns.errorInputRequired);
        return;
      }
      body = { ...body, mode: 'idea', prompt: ideaText.trim() };
    } else if (mode === 'media') {
      if (!mediaBase64) {
        setErrorMsg(t.patterns.errorInputRequired);
        return;
      }
      body = {
        ...body,
        mode: 'media',
        mediaBase64,
        mediaMimeType,
        prompt: mediaNote.trim() || undefined,
      };
    } else {
      if (!youtubeUrl.trim() && !rawText.trim()) {
        setErrorMsg(t.patterns.errorInputRequired);
        return;
      }
      body = {
        ...body,
        mode: youtubeUrl.trim() ? 'youtube' : 'text',
        url: youtubeUrl.trim() || undefined,
        prompt: rawText.trim() || undefined,
      };
    }

    setGenerating(true);
    try {
      const resp = await fetch('/api/patterns/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || t.common.errorGeneric);
        return;
      }

      const now = new Date().toISOString();
      const sourceType: CrochetProject['sourceType'] =
        mode === 'idea'
          ? 'ai-idea'
          : mode === 'media'
          ? mediaMimeType === 'application/pdf'
            ? 'pdf'
            : 'photo'
          : youtubeUrl.trim()
          ? 'youtube'
          : 'text';

      const newProject: CrochetProject = {
        id: `pat-${Date.now()}`,
        title: data.pattern.title,
        subtitle: data.pattern.subtitle,
        skillLevel: data.pattern.skillLevel || skillLevel,
        hookSize: data.pattern.hookSize || hookSize,
        yarnWeight: data.pattern.yarnWeight || yarnWeight,
        sourceType,
        sourceUrl: youtubeUrl.trim() || undefined,
        materials: data.pattern.materials || [],
        glossary: data.pattern.glossary || [],
        rows: (data.pattern.rows || []).map((r: any, idx: number) => ({
          rowNumber: Number(r.rowNumber || idx + 1),
          stitches: Math.max(1, Number(r.stitches || 1)),
          instruction: String(r.instruction || ''),
          recoveryTip: String(r.recoveryTip || ''),
          abbreviationHint: r.abbreviationHint,
        })),
        currentRow: 1,
        currentStitch: 0,
        completedRows: [],
        totalStitchesLogged: 0,
        rescuesCount: 0,
        createdAt: now,
        updatedAt: now,
      };

      onAddProject(newProject);
      setTutorialId(newProject.id);
      setTab('library');
      setIdeaText('');
      setMediaBase64('');
      setMediaFileName('');
      setMediaNote('');
      setYoutubeUrl('');
      setRawText('');
    } catch {
      setErrorMsg(t.common.errorGeneric);
    } finally {
      setGenerating(false);
    }
  };

  if (tutorialProject) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setTutorialId(null)}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#FFE8F1] text-[#B80055] text-sm font-semibold hover:bg-[#FFD6E6] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.patterns.tutorialBack}</span>
        </button>

        <div className="bg-white border border-[#F3C6DA] rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#FBE3EE]">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#644052]">
                {t.patterns.sourceLabels[tutorialProject.sourceType]} ·{' '}
                {t.patterns.skillLabels[tutorialProject.skillLevel]} ·{' '}
                {t.common.hook}: {tutorialProject.hookSize} ·{' '}
                {tutorialProject.rows.length} {t.patterns.rowsCount}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F0F17]">
                {tutorialProject.title}
              </h1>
              <p className="text-sm text-[#644052] leading-relaxed">
                {tutorialProject.subtitle}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenInTracker(tutorialProject.id)}
                className="min-h-[46px] px-5 rounded-xl bg-[#E6006B] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#B80055] transition whitespace-nowrap"
              >
                <Play className="w-4 h-4" />
                <span>{t.patterns.startTracking}</span>
              </button>
              {projects.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteProject(tutorialProject.id);
                    setTutorialId(null);
                  }}
                  aria-label={t.patterns.deletePattern}
                  className="min-h-[46px] min-w-[46px] rounded-xl border border-[#F3C6DA] text-[#644052] hover:bg-[#FFE8F1] hover:text-[#B80055] inline-flex items-center justify-center transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {tutorialProject.materials.length > 0 && (
              <div className="space-y-2.5">
                <h2 className="font-display text-base font-bold text-[#1F0F17]">
                  {t.patterns.materialsTitle}
                </h2>
                <ul className="space-y-1.5 text-sm text-[#644052] list-disc list-inside">
                  {tutorialProject.materials.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
            {tutorialProject.glossary.length > 0 && (
              <div className="space-y-2.5">
                <h2 className="font-display text-base font-bold text-[#1F0F17]">
                  {t.patterns.glossaryTitle}
                </h2>
                <div className="divide-y divide-[#FBE3EE] text-sm">
                  {tutorialProject.glossary.map((g, i) => (
                    <div key={i} className="py-1.5 flex gap-2">
                      <span className="font-mono font-semibold text-[#B80055] shrink-0">
                        {g.abbr}
                      </span>
                      <span className="text-[#1F0F17] font-medium shrink-0">{g.name}:</span>
                      <span className="text-[#644052]">{g.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-2">
            <h2 className="font-display text-lg font-bold text-[#1F0F17]">
              {t.patterns.stepsTitle}
            </h2>
            <div className="divide-y divide-[#FBE3EE] border border-[#F3C6DA] rounded-2xl overflow-hidden">
              {tutorialProject.rows.map((row) => {
                const done = tutorialProject.completedRows.includes(row.rowNumber);
                return (
                  <div
                    key={row.rowNumber}
                    className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start gap-4 transition ${
                      done ? 'bg-[#F2FBF8]' : 'bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleRowDone(tutorialProject.id, row.rowNumber)}
                      aria-label={`${t.patterns.markDone} ${t.tracker.row} ${row.rowNumber}`}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-mono text-sm font-semibold transition ${
                        done
                          ? 'bg-[#00A884] text-white'
                          : 'bg-[#FFE8F1] text-[#B80055] hover:bg-[#FFD6E6]'
                      }`}
                    >
                      {done ? <Check className="w-5 h-5" /> : row.rowNumber}
                    </button>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#644052] tabular-nums">
                        <span className="font-bold text-[#1F0F17]">
                          {t.tracker.row} {row.rowNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {row.stitches} {t.tracker.stitches}
                        </span>
                      </div>
                      <p className="text-[15px] text-[#1F0F17] leading-relaxed">
                        {row.instruction}
                      </p>
                      <p className="text-xs text-[#644052] leading-relaxed">
                        <span className="font-semibold text-[#B80055]">
                          {t.tracker.recoveryTipLabel}:{' '}
                        </span>
                        {row.recoveryTip}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakStep(`${t.tracker.row} ${row.rowNumber}. ${row.instruction}`)}
                      className="min-h-[40px] px-3.5 rounded-xl border border-[#F3C6DA] text-xs font-semibold text-[#B80055] inline-flex items-center gap-1.5 hover:bg-[#FFF0F6] transition shrink-0 self-start"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>{t.patterns.readStep}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="max-w-2xl space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F0F17]">
          {t.patterns.title}
        </h1>
        <p className="text-sm sm:text-base text-[#644052] leading-relaxed">
          {t.patterns.subtitle}
        </p>
      </div>

      {/* Mode Tabs */}
      <div
        role="tablist"
        className="inline-flex flex-wrap gap-1 p-1.5 bg-[#FFE8F1] rounded-2xl"
      >
        {(
          [
            ['library', t.patterns.tabs.library],
            ['idea', t.patterns.tabs.idea],
            ['media', t.patterns.tabs.media],
            ['youtube', t.patterns.tabs.youtube],
          ] as Array<[StudioTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={tab === key}
            onClick={() => {
              setTab(key);
              setErrorMsg(null);
            }}
            className={`min-h-[40px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition ${
              tab === key
                ? 'bg-white text-[#B80055] shadow-sm'
                : 'text-[#644052] hover:text-[#1F0F17]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'library' && (
        <div className="space-y-4">
          <p className="text-sm text-[#644052]">{t.patterns.librarySubtitle}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((p) => (
              <article
                key={p.id}
                className="bg-white border border-[#F3C6DA] rounded-3xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#FFE8F1] overflow-hidden">
                  {p.imageUrl && !failedImages[p.id] ? (
                    <img
                      src={p.imageUrl}
                      alt={p.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [p.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#FFF0F6] to-[#FFC8E0] text-[#B80055] p-6 text-center">
                      <BookOpen className="w-8 h-8" />
                      <span className="font-display font-bold text-sm">{p.hookSize}</span>
                    </div>
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs text-[#644052] tabular-nums">
                      {t.patterns.sourceLabels[p.sourceType]} · {p.rows.length}{' '}
                      {t.patterns.rowsCount} · {t.patterns.skillLabels[p.skillLevel]}
                    </p>
                    <h2 className="font-display text-lg font-bold text-[#1F0F17] leading-snug">
                      {p.title}
                    </h2>
                    <p className="text-sm text-[#644052] leading-relaxed line-clamp-2">
                      {p.subtitle}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTutorialId(p.id)}
                      className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#FFE8F1] text-[#B80055] text-sm font-semibold hover:bg-[#FFD6E6] transition whitespace-nowrap"
                    >
                      {t.patterns.viewTutorial}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenInTracker(p.id)}
                      className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#E6006B] text-white text-sm font-semibold hover:bg-[#B80055] transition whitespace-nowrap"
                    >
                      {t.patterns.openInTracker}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab !== 'library' && (
        <div className="max-w-2xl bg-white border border-[#F3C6DA] rounded-3xl p-6 sm:p-8 space-y-5">
          {tab === 'idea' && (
            <label className="block space-y-1.5">
              <span className="text-sm font-bold text-[#1F0F17]">{t.patterns.ideaLabel}</span>
              <textarea
                rows={4}
                value={ideaText}
                onChange={(e) => setIdeaText(e.target.value)}
                placeholder={t.patterns.ideaPlaceholder}
                className="w-full rounded-2xl border border-[#F3C6DA] bg-[#FFF7FA] p-4 text-sm text-[#1F0F17] placeholder:text-[#9A6F83]"
              />
            </label>
          )}

          {tab === 'media' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#1F0F17]">{t.patterns.mediaLabel}</p>
                <p className="text-xs text-[#644052]">{t.patterns.mediaHint}</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf"
                onChange={handleMediaFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[120px] rounded-2xl border-2 border-dashed border-[#F3C6DA] bg-[#FFF7FA] hover:bg-[#FFF0F6] flex flex-col items-center justify-center gap-2 p-4 transition"
              >
                <FileUp className="w-8 h-8 text-[#E6006B]" />
                <span className="text-sm font-semibold text-[#B80055]">
                  {mediaFileName || t.patterns.mediaChoose}
                </span>
              </button>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#1F0F17]">
                  {t.patterns.mediaNoteLabel}
                </span>
                <input
                  type="text"
                  value={mediaNote}
                  onChange={(e) => setMediaNote(e.target.value)}
                  placeholder={t.patterns.mediaNotePlaceholder}
                  className="w-full min-h-[44px] rounded-xl border border-[#F3C6DA] bg-[#FFF7FA] px-3.5 text-sm text-[#1F0F17]"
                />
              </label>
            </div>
          )}

          {tab === 'youtube' && (
            <div className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-sm font-bold text-[#1F0F17] inline-flex items-center gap-2">
                  <Youtube className="w-4 h-4 text-[#E6006B]" />
                  <span>{t.patterns.youtubeLabel}</span>
                </span>
                <input
                  type="url"
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder={t.patterns.youtubePlaceholder}
                  className="w-full min-h-[46px] rounded-xl border border-[#F3C6DA] bg-[#FFF7FA] px-3.5 text-sm text-[#1F0F17]"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#1F0F17]">
                  {t.patterns.textPasteLabel}
                </span>
                <textarea
                  rows={5}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder={t.patterns.textPastePlaceholder}
                  className="w-full rounded-2xl border border-[#F3C6DA] bg-[#FFF7FA] p-3.5 text-sm text-[#1F0F17] placeholder:text-[#9A6F83]"
                />
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#644052]">{t.patterns.skillLabel}</span>
              <select
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
                className="w-full min-h-[44px] rounded-xl border border-[#F3C6DA] bg-[#FFF7FA] px-3 text-sm text-[#1F0F17]"
              >
                <option value="beginner">{t.patterns.skillLabels.beginner}</option>
                <option value="intermediate">{t.patterns.skillLabels.intermediate}</option>
                <option value="advanced">{t.patterns.skillLabels.advanced}</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#644052]">{t.patterns.hookLabel}</span>
              <input
                type="text"
                value={hookSize}
                onChange={(e) => setHookSize(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#F3C6DA] bg-[#FFF7FA] px-3 text-sm text-[#1F0F17]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#644052]">{t.patterns.yarnLabel}</span>
              <input
                type="text"
                value={yarnWeight}
                onChange={(e) => setYarnWeight(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#F3C6DA] bg-[#FFF7FA] px-3 text-sm text-[#1F0F17]"
              />
            </label>
          </div>

          {errorMsg && (
            <p role="alert" className="text-sm text-[#C62828] bg-[#FFEBEE] rounded-xl p-3">
              {errorMsg}
            </p>
          )}

          <button
            type="button"
            disabled={generating}
            onClick={() => handleGenerate(tab)}
            className="w-full min-h-[50px] rounded-2xl bg-[#E6006B] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#B80055] disabled:opacity-60 transition"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.patterns.generating}</span>
              </>
            ) : (
              <span>{t.patterns.generateCta}</span>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
