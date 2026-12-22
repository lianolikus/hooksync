import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calculator,
  Check,
  FileUp,
  Loader2,
  Play,
  RotateCcw,
  Trash2,
  Volume2,
  Youtube,
} from 'lucide-react';
import { SPEECH_LOCALES, type Translations } from '../lib/i18n';
import { inferYarnWeightFromText } from '../lib/yarnEstimator';
import type { CrochetProject, Language, YarnWeightKey } from '../types/hooksync';
import { YarnEstimatorView } from './YarnEstimatorView';

interface PatternsViewProps {
  t: Translations;
  lang: Language;
  projects: CrochetProject[];
  onAddProject: (project: CrochetProject) => void;
  onDeleteProject: (id: string) => void;
  onStartProject: (id: string, resetProgress?: boolean) => void;
  onCreateFromEstimate: (
    title: string,
    rows: number,
    stitchesPerRow: number,
    hookSize: string,
    yarnWeightLabel: string
  ) => void;
  onToggleRowDone: (projectId: string, rowNumber: number) => void;
}

type StudioTab = 'library' | 'idea' | 'media' | 'youtube' | 'estimator';

export const PatternsView: React.FC<PatternsViewProps> = ({
  t,
  lang,
  projects,
  onAddProject,
  onDeleteProject,
  onStartProject,
  onCreateFromEstimate,
  onToggleRowDone,
}) => {
  const [tab, setTab] = useState<StudioTab>('library');
  const [tutorialId, setTutorialId] = useState<string | null>(null);
  const [justCreatedId, setJustCreatedId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [estimatorSeed, setEstimatorSeed] = useState<{
    yarnWeight?: YarnWeightKey;
    hookSize?: string;
    title?: string;
    key: number;
  }>({ key: 0 });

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

  const handleGenerate = async (mode: 'idea' | 'media' | 'youtube', autoStart = false) => {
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
      setIdeaText('');
      setMediaBase64('');
      setMediaFileName('');
      setMediaNote('');
      setYoutubeUrl('');
      setRawText('');
      if (autoStart) {
        setJustCreatedId(null);
        setTutorialId(null);
        onStartProject(newProject.id, false);
      } else {
        setJustCreatedId(newProject.id);
        setTutorialId(newProject.id);
        setTab('library');
      }
    } catch {
      setErrorMsg(t.common.errorGeneric);
    } finally {
      setGenerating(false);
    }
  };

  if (tutorialProject) {
    const hasProgress =
      tutorialProject.completedRows.length > 0 ||
      tutorialProject.currentRow > 1 ||
      tutorialProject.currentStitch > 0;
    const isJustCreated = justCreatedId === tutorialProject.id;

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => {
            setTutorialId(null);
            setJustCreatedId(null);
          }}
          className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-[4px] bg-[#1F1D2B] border border-white/[0.08] text-white font-mono text-xs font-bold uppercase tracking-[0.05em] hover:border-[#FF2E93] hover:text-[#FF2E93] transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.patterns.tutorialBack}</span>
        </button>

        {isJustCreated && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[8px] border border-[#00F5A0]/35 bg-[#00F5A0]/[0.08] px-5 py-3.5">
            <p className="font-mono text-xs font-bold text-[#00F5A0]">
              {t.patterns.readyToStartBanner}
            </p>
            <button
              type="button"
              onClick={() => onStartProject(tutorialProject.id, false)}
              className="min-h-[38px] px-4 rounded-[4px] bg-[#00F5A0] text-[#0F0E13] font-mono text-[11px] font-bold uppercase tracking-[0.06em] inline-flex items-center justify-center gap-1.5 hover:bg-[#00DC8F] transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{t.patterns.startBtn}</span>
            </button>
          </div>
        )}

        <div className="bg-[#16151E] border border-white/[0.08] rounded-[10px] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#F5F3F7]/65">
                {t.patterns.sourceLabels[tutorialProject.sourceType]} ·{' '}
                {t.patterns.skillLabels[tutorialProject.skillLevel]} ·{' '}
                {t.common.hook}: {tutorialProject.hookSize} ·{' '}
                {tutorialProject.rows.length} {t.patterns.rowsCount}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-white">
                {tutorialProject.title}
              </h1>
              <p className="text-sm text-[#F5F3F7]/70 leading-relaxed">
                {tutorialProject.subtitle}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                data-testid="tutorial-start-btn"
                onClick={() => onStartProject(tutorialProject.id, false)}
                className="min-h-[44px] px-5 rounded-[4px] bg-[#FF2E93] text-white font-mono text-xs font-bold uppercase tracking-[0.06em] inline-flex items-center gap-2 hover:bg-[#E01F7D] transition whitespace-nowrap cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>{hasProgress ? t.patterns.continueTracking : t.patterns.startTracking}</span>
              </button>
              {hasProgress && (
                <button
                  type="button"
                  onClick={() => onStartProject(tutorialProject.id, true)}
                  className="min-h-[44px] px-4 rounded-[4px] bg-[#1F1D2B] border border-white/[0.08] text-[#F5F3F7] font-mono text-xs font-bold uppercase tracking-[0.05em] inline-flex items-center gap-2 hover:border-white/30 transition whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.patterns.startOver}</span>
                </button>
              )}
              <button
                type="button"
                data-testid="tutorial-estimate-btn"
                onClick={() => {
                  const inferred = inferYarnWeightFromText(
                    tutorialProject.yarnWeight,
                    tutorialProject.hookSize
                  );
                  setEstimatorSeed({
                    yarnWeight: inferred,
                    hookSize: tutorialProject.hookSize,
                    title: tutorialProject.title,
                    key: Date.now(),
                  });
                  setTutorialId(null);
                  setJustCreatedId(null);
                  setTab('estimator');
                }}
                className="min-h-[44px] px-4 rounded-[4px] bg-[#1F1D2B] border border-[#00F5A0]/35 text-[#00F5A0] font-mono text-xs font-bold uppercase tracking-[0.05em] inline-flex items-center gap-2 hover:bg-[#00F5A0]/10 transition whitespace-nowrap cursor-pointer"
              >
                <Calculator className="w-4 h-4" />
                <span>{t.patterns.estimateFromPattern}</span>
              </button>
              {projects.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteProject(tutorialProject.id);
                    setTutorialId(null);
                  }}
                  aria-label={t.patterns.deletePattern}
                  className="min-h-[44px] min-w-[44px] rounded-[4px] border border-white/[0.08] text-[#F5F3F7]/65 hover:border-[#FF2E93]/50 hover:text-[#FF2E93] inline-flex items-center justify-center transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {tutorialProject.materials.length > 0 && (
              <div className="space-y-2.5">
                <h2 className="font-display text-base font-bold text-white">
                  {t.patterns.materialsTitle}
                </h2>
                <ul className="space-y-1.5 text-sm text-[#F5F3F7]/70 list-disc list-inside">
                  {tutorialProject.materials.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
            {tutorialProject.glossary.length > 0 && (
              <div className="space-y-2.5">
                <h2 className="font-display text-base font-bold text-white">
                  {t.patterns.glossaryTitle}
                </h2>
                <div className="divide-y divide-white/[0.08] text-sm">
                  {tutorialProject.glossary.map((g, i) => (
                    <div key={i} className="py-1.5 flex gap-2">
                      <span className="font-mono font-bold text-[#FF2E93] shrink-0">
                        {g.abbr}
                      </span>
                      <span className="text-white font-medium shrink-0">{g.name}:</span>
                      <span className="text-[#F5F3F7]/65">{g.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-2">
            <h2 className="font-display text-lg font-bold text-white">
              {t.patterns.stepsTitle}
            </h2>
            <div className="divide-y divide-white/[0.08] border border-white/[0.08] rounded-[8px] overflow-hidden">
              {tutorialProject.rows.map((row) => {
                const done = tutorialProject.completedRows.includes(row.rowNumber);
                return (
                  <div
                    key={row.rowNumber}
                    className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start gap-4 transition ${
                      done ? 'bg-[#00F5A0]/[0.06]' : 'bg-[#111018]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleRowDone(tutorialProject.id, row.rowNumber)}
                      aria-label={`${t.patterns.markDone} ${t.tracker.row} ${row.rowNumber}`}
                      className={`w-10 h-10 rounded-[4px] flex items-center justify-center shrink-0 font-mono text-sm font-bold transition cursor-pointer ${
                        done
                          ? 'bg-[#00F5A0] text-[#0F0E13]'
                          : 'bg-[#FF2E93]/15 border border-[#FF2E93]/40 text-[#FF2E93] hover:bg-[#FF2E93]/25'
                      }`}
                    >
                      {done ? <Check className="w-5 h-5" /> : row.rowNumber}
                    </button>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#F5F3F7]/65 tabular-nums">
                        <span className="font-bold text-white">
                          {t.tracker.row} {row.rowNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {row.stitches} {t.tracker.stitches}
                        </span>
                      </div>
                      <p className="text-[15px] text-[#F5F3F7] leading-relaxed">
                        {row.instruction}
                      </p>
                      <p className="text-xs text-[#F5F3F7]/65 leading-relaxed">
                        <span className="font-mono font-bold text-[#FF2E93]">
                          {t.tracker.recoveryTipLabel}:{' '}
                        </span>
                        {row.recoveryTip}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakStep(`${t.tracker.row} ${row.rowNumber}. ${row.instruction}`)}
                      className="min-h-[38px] px-3.5 rounded-[4px] border border-white/[0.08] bg-[#1F1D2B] font-mono text-[11px] font-bold uppercase tracking-[0.04em] text-[#F5F3F7] inline-flex items-center gap-1.5 hover:border-[#FF2E93] hover:text-[#FF2E93] transition shrink-0 self-start cursor-pointer"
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
    <div className="space-y-6">
      <div className="border-b border-white/[0.08] pb-5 space-y-2">
        <h1 className="font-display text-3xl sm:text-[2.4rem] font-extrabold tracking-[-0.04em] leading-none text-white">
          {t.patterns.title}
        </h1>
        <p className="text-sm text-[#F5F3F7]/65 max-w-[650px] leading-relaxed">
          {t.patterns.subtitle}
        </p>
      </div>

      {/* Mode Tabs */}
      <div
        role="tablist"
        className="inline-flex flex-wrap gap-1 p-1 bg-[#16151E] border border-white/[0.08] rounded-[6px]"
      >
        {(
          [
            ['library', t.patterns.tabs.library],
            ['idea', t.patterns.tabs.idea],
            ['media', t.patterns.tabs.media],
            ['youtube', t.patterns.tabs.youtube],
            ['estimator', t.patterns.tabs.estimator],
          ] as Array<[StudioTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            type="button"
            data-testid={`patterns-tab-${key}`}
            aria-selected={tab === key}
            onClick={() => {
              setTab(key);
              setErrorMsg(null);
            }}
            className={`min-h-[38px] px-4 rounded-[4px] font-mono text-xs font-bold uppercase tracking-[0.05em] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition cursor-pointer ${
              tab === key
                ? 'bg-[#FF2E93] text-white'
                : 'text-[#F5F3F7]/65 hover:text-white'
            }`}
          >
            {key === 'estimator' && <Calculator className="w-3.5 h-3.5" />}
            <span>{label}</span>
          </button>
        ))}
      </div>

      {tab === 'library' && (
        <div className="space-y-4">
          <p className="text-sm text-[#F5F3F7]/65">{t.patterns.librarySubtitle}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((p) => (
              <article
                key={p.id}
                className="bg-[#16151E] border border-white/[0.08] rounded-[10px] overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#111018] overflow-hidden border-b border-white/[0.08]">
                  {p.imageUrl && !failedImages[p.id] ? (
                    <img
                      src={p.imageUrl}
                      alt={p.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [p.id]: true }))
                      }
                      className="w-full h-full object-cover brightness-90 contrast-105"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#1A1320] to-[#261224] text-[#FF2E93] p-6 text-center">
                      <BookOpen className="w-8 h-8" />
                      <span className="font-mono font-bold text-xs uppercase tracking-[0.08em] text-white">
                        {p.hookSize}
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#F5F3F7]/60 tabular-nums">
                      {t.patterns.sourceLabels[p.sourceType]} · {p.rows.length}{' '}
                      {t.patterns.rowsCount} · {t.patterns.skillLabels[p.skillLevel]}
                    </p>
                    <h2 className="font-display text-lg font-bold text-white leading-snug">
                      {p.title}
                    </h2>
                    <p className="text-sm text-[#F5F3F7]/65 leading-relaxed line-clamp-2">
                      {p.subtitle}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTutorialId(p.id)}
                      className="flex-1 min-h-[40px] px-3 rounded-[4px] bg-[#1F1D2B] border border-white/[0.08] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] hover:border-white/30 transition whitespace-nowrap cursor-pointer"
                    >
                      {t.patterns.viewTutorial}
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartProject(p.id, false)}
                      className="flex-1 min-h-[40px] px-3 rounded-[4px] bg-[#FF2E93]/15 border border-[#FF2E93] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] hover:bg-[#FF2E93]/30 transition whitespace-nowrap cursor-pointer"
                    >
                      {p.completedRows.length > 0 || p.currentRow > 1 || p.currentStitch > 0
                        ? t.patterns.continueTracking
                        : t.patterns.startBtn}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'estimator' && (
        <YarnEstimatorView
          key={estimatorSeed.key}
          t={t}
          initialYarnWeight={estimatorSeed.yarnWeight}
          initialHookSize={estimatorSeed.hookSize}
          initialTitle={estimatorSeed.title}
          onCreateProject={onCreateFromEstimate}
        />
      )}

      {tab !== 'library' && tab !== 'estimator' && (
        <div className="max-w-2xl bg-[#16151E] border border-white/[0.08] rounded-[10px] p-6 sm:p-7 space-y-5">
          {tab === 'idea' && (
            <label className="block space-y-1.5">
              <span className="font-mono text-xs uppercase tracking-[0.06em] font-bold text-[#F5F3F7]/80">
                {t.patterns.ideaLabel}
              </span>
              <textarea
                rows={4}
                value={ideaText}
                onChange={(e) => setIdeaText(e.target.value)}
                placeholder={t.patterns.ideaPlaceholder}
                className="w-full rounded-[4px] border border-white/[0.08] bg-[#1A1824] p-4 text-sm text-white placeholder:text-[#F5F3F7]/35 focus:border-[#FF2E93] outline-none"
              />
            </label>
          )}

          {tab === 'media' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <p className="font-mono text-xs uppercase tracking-[0.06em] font-bold text-[#F5F3F7]/80">
                  {t.patterns.mediaLabel}
                </p>
                <p className="text-xs text-[#F5F3F7]/65">{t.patterns.mediaHint}</p>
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
                className="w-full min-h-[120px] rounded-[8px] border border-dashed border-[#FF2E93]/40 bg-[#111018] hover:border-[#FF2E93] flex flex-col items-center justify-center gap-2 p-4 transition cursor-pointer"
              >
                <FileUp className="w-8 h-8 text-[#FF2E93]" />
                <span className="font-mono text-xs font-bold uppercase tracking-[0.05em] text-white">
                  {mediaFileName || t.patterns.mediaChoose}
                </span>
              </button>
              <label className="block space-y-1.5">
                <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#F5F3F7]/65">
                  {t.patterns.mediaNoteLabel}
                </span>
                <input
                  type="text"
                  value={mediaNote}
                  onChange={(e) => setMediaNote(e.target.value)}
                  placeholder={t.patterns.mediaNotePlaceholder}
                  className="w-full min-h-[42px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3.5 text-sm text-white placeholder:text-[#F5F3F7]/35 focus:border-[#FF2E93] outline-none"
                />
              </label>
            </div>
          )}

          {tab === 'youtube' && (
            <div className="space-y-4">
              <label className="block space-y-1.5">
                <span className="font-mono text-xs uppercase tracking-[0.06em] font-bold text-[#F5F3F7]/80 inline-flex items-center gap-2">
                  <Youtube className="w-4 h-4 text-[#FF2E93]" />
                  <span>{t.patterns.youtubeLabel}</span>
                </span>
                <input
                  type="url"
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder={t.patterns.youtubePlaceholder}
                  className="w-full min-h-[42px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3.5 text-sm text-white placeholder:text-[#F5F3F7]/35 focus:border-[#FF2E93] outline-none"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#F5F3F7]/65">
                  {t.patterns.textPasteLabel}
                </span>
                <textarea
                  rows={5}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder={t.patterns.textPastePlaceholder}
                  className="w-full rounded-[4px] border border-white/[0.08] bg-[#1A1824] p-3.5 text-sm text-white placeholder:text-[#F5F3F7]/35 focus:border-[#FF2E93] outline-none"
                />
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                {t.patterns.skillLabel}
              </span>
              <div className="relative flex items-center">
                <select
                  value={skillLevel}
                  onChange={(e) => setSkillLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
                  className="appearance-none w-full min-h-[40px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] pl-3 pr-8 text-sm text-white focus:border-[#FF2E93] outline-none cursor-pointer"
                >
                  <option value="beginner" className="bg-[#1A1824] text-white">{t.patterns.skillLabels.beginner}</option>
                  <option value="intermediate" className="bg-[#1A1824] text-white">{t.patterns.skillLabels.intermediate}</option>
                  <option value="advanced" className="bg-[#1A1824] text-white">{t.patterns.skillLabels.advanced}</option>
                </select>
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
              </div>
            </label>
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                {t.patterns.hookLabel}
              </span>
              <input
                type="text"
                value={hookSize}
                onChange={(e) => setHookSize(e.target.value)}
                className="w-full min-h-[40px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3 text-sm font-mono text-white focus:border-[#FF2E93] outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase text-[#F5F3F7]/65">
                {t.patterns.yarnLabel}
              </span>
              <input
                type="text"
                value={yarnWeight}
                onChange={(e) => setYarnWeight(e.target.value)}
                className="w-full min-h-[40px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3 text-sm text-white focus:border-[#FF2E93] outline-none"
              />
            </label>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="text-sm text-[#FF85A1] bg-[#FF2E93]/10 border border-[#FF2E93]/30 rounded-[4px] p-3"
            >
              {errorMsg}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              data-testid="patterns-generate-btn"
              disabled={generating}
              onClick={() => handleGenerate(tab, false)}
              className="w-full min-h-[46px] rounded-[4px] bg-[#1F1D2B] border border-white/[0.14] text-white font-mono text-xs font-bold uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 hover:border-[#FF2E93] hover:text-[#FF2E93] disabled:opacity-60 transition cursor-pointer"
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
            <button
              type="button"
              data-testid="patterns-generate-start-btn"
              disabled={generating}
              onClick={() => handleGenerate(tab, true)}
              className="w-full min-h-[46px] rounded-[4px] bg-[#FF2E93] text-white font-mono text-xs font-bold uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 hover:bg-[#E01F7D] disabled:opacity-60 transition shadow-[0_0_20px_rgba(255,46,147,0.2)] cursor-pointer"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>{t.patterns.generateAndStartCta}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
