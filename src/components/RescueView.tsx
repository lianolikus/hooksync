import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  ImagePlus,
  Loader2,
  MessageSquare,
  Palette,
  Scale,
  Scissors,
  Send,
  Trash2,
} from 'lucide-react';
import type { Translations } from '../lib/i18n';
import { deriveRescueVerdict } from '../lib/patternTools';
import { RESCUE_DEMO_IMAGE } from '../lib/seedData';
import type { ChatTurn, CrochetProject, Language, RescueReport } from '../types/hooksync';

interface RescueViewProps {
  t: Translations;
  lang: Language;
  projects: CrochetProject[];
  rescues: RescueReport[];
  onSaveRescue: (report: RescueReport) => void;
  onUpdateRescue: (report: RescueReport) => void;
  onDeleteRescue: (id: string) => void;
}

export const RescueView: React.FC<RescueViewProps> = ({
  t,
  lang,
  projects,
  rescues,
  onSaveRescue,
  onUpdateRescue,
  onDeleteRescue,
}) => {
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/jpeg');
  const [note, setNote] = useState('');
  const [projectId, setProjectId] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<RescueReport | null>(
    rescues[0] ?? null
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [followupInput, setFollowupInput] = useState('');
  const [followupBusy, setFollowupBusy] = useState(false);
  const [followupError, setFollowupError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setImageMime(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUseSample = async () => {
    setErrorMsg(null);
    try {
      const resp = await fetch(RESCUE_DEMO_IMAGE);
      const blob = await resp.blob();
      setImageMime(blob.type || 'image/jpeg');
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImageDataUrl(reader.result);
        }
      };
      reader.readAsDataURL(blob);
    } catch {
      setImageDataUrl(RESCUE_DEMO_IMAGE);
      setImageMime('image/jpeg');
    }
  };

  const handleAnalyze = async () => {
    if (!imageDataUrl) {
      setErrorMsg(t.rescue.errorImageRequired);
      return;
    }
    setErrorMsg(null);
    setAnalyzing(true);
    setSavedNotice(false);

    try {
      // Ensure we send true base64 bytes even if sample image was set as a path fallback
      let payloadData = imageDataUrl;
      let payloadMime = imageMime;
      if (!payloadData.startsWith('data:')) {
        const resp = await fetch(payloadData);
        const blob = await resp.blob();
        payloadMime = blob.type || 'image/jpeg';
        payloadData = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result));
          r.onerror = () => reject(new Error('Failed to read image'));
          r.readAsDataURL(blob);
        });
      }

      const resp = await fetch('/api/rescue/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: payloadData,
          mimeType: payloadMime,
          note: note.trim() || undefined,
          language: lang,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || t.common.errorGeneric);
        return;
      }

      const linkedProject = projects.find((p) => p.id === projectId);
      const report: RescueReport = {
        id: `rescue-${Date.now()}`,
        projectId: linkedProject?.id,
        projectTitle: linkedProject?.title,
        ...data.report,
        imagePreview: payloadData,
        userNote: note.trim() || undefined,
        language: lang,
        createdAt: new Date().toISOString(),
      };
      setActiveReport(report);
    } catch {
      setErrorMsg(t.common.errorGeneric);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveCurrent = () => {
    if (!activeReport) return;
    onSaveRescue(activeReport);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const handleFollowup = async (rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q || !activeReport || followupBusy) return;
    setFollowupError(null);
    const existingTurns = activeReport.followUps ?? [];
    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: q,
      createdAt: new Date().toISOString(),
    };
    const nextWithUser: RescueReport = {
      ...activeReport,
      followUps: [...existingTurns, userTurn],
    };
    setActiveReport(nextWithUser);
    setFollowupInput('');
    setFollowupBusy(true);

    try {
      const resp = await fetch('/api/rescue/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportSummary: activeReport.summary,
          errorsSummary: activeReport.errors
            .map((e) => `${e.type} (${e.location}): ${e.explanation}`)
            .join('; '),
          unravelSummary: `${activeReport.unravelPlan.rowsToUnravel} rows / ${activeReport.unravelPlan.stitchesToUnravel} stitches. Marker: ${activeReport.unravelPlan.safeStopMarker}`,
          twistsSummary: activeReport.creativeTwists.map((tw) => tw.title).join(', '),
          history: existingTurns.slice(-8).map((turn) => ({ role: turn.role, text: turn.text })),
          question: q,
          language: lang,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setFollowupError(data.error || t.common.errorGeneric);
        return;
      }
      const assistantTurn: ChatTurn = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: String(data.reply || ''),
        createdAt: new Date().toISOString(),
      };
      const updatedReport: RescueReport = {
        ...nextWithUser,
        followUps: [...(nextWithUser.followUps ?? []), assistantTurn],
      };
      setActiveReport(updatedReport);
      if (rescues.some((r) => r.id === updatedReport.id)) {
        onUpdateRescue(updatedReport);
      }
    } catch {
      setFollowupError(t.common.errorGeneric);
    } finally {
      setFollowupBusy(false);
    }
  };

  const isAlreadySaved = activeReport
    ? rescues.some((r) => r.id === activeReport.id)
    : false;
  const activeVerdict = activeReport ? deriveRescueVerdict(activeReport) : null;

  return (
    <div className="space-y-6">
      <div className="border-b border-white/[0.08] pb-5 space-y-2">
        <h1 className="font-display text-3xl sm:text-[2.4rem] font-extrabold tracking-[-0.04em] leading-none text-white">
          {t.rescue.title}
        </h1>
        <p className="text-sm text-[#F5F3F7]/65 max-w-[650px] leading-relaxed">
          {t.rescue.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload Panel */}
        <div className="lg:col-span-5 bg-[#16151E] border border-white/[0.08] rounded-[10px] p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-white">
              {t.rescue.uploadTitle}
            </h2>
            <p className="text-xs text-[#F5F3F7]/65">{t.rescue.uploadHint}</p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full aspect-[4/3] rounded-[8px] border border-dashed border-[#FF2E93]/40 bg-[#111018] hover:border-[#FF2E93] transition overflow-hidden flex flex-col items-center justify-center gap-3 p-4 text-center cursor-pointer"
          >
            {imageDataUrl ? (
              <img
                src={imageDataUrl}
                alt={t.rescue.uploadTitle}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover rounded-[4px]"
              />
            ) : (
              <>
                <ImagePlus className="w-9 h-9 text-[#FF2E93]" />
                <span className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-white">
                  {t.rescue.takePhoto}
                </span>
              </>
            )}
          </button>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 min-h-[42px] px-4 rounded-[4px] bg-[#FF2E93]/10 border border-[#FF2E93] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center justify-center gap-2 hover:bg-[#FF2E93]/25 transition whitespace-nowrap cursor-pointer"
            >
              <Camera className="w-4 h-4 shrink-0" />
              <span>{t.rescue.takePhoto}</span>
            </button>
            <button
              type="button"
              onClick={handleUseSample}
              className="flex-1 min-h-[42px] px-4 rounded-[4px] border border-white/[0.12] bg-[#1F1D2B] text-[#F5F3F7] font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center justify-center hover:border-white/30 transition whitespace-nowrap cursor-pointer"
            >
              {t.rescue.useSample}
            </button>
          </div>

          <label className="block space-y-1.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#F5F3F7]/65">
              {t.rescue.noteLabel}
            </span>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.rescue.notePlaceholder}
              className="w-full rounded-[4px] border border-white/[0.08] bg-[#1A1824] p-3 text-sm text-white placeholder:text-[#F5F3F7]/35 focus:border-[#FF2E93] outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#F5F3F7]/65">
              {t.rescue.projectLinkLabel}
            </span>
            <div className="relative flex items-center">
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="appearance-none w-full min-h-[42px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] pl-3 pr-9 text-sm text-white focus:border-[#FF2E93] outline-none cursor-pointer"
              >
                <option value="" className="bg-[#1A1824] text-white">
                  {t.rescue.noProjectOption}
                </option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#1A1824] text-white">
                    {p.title}
                  </option>
                ))}
              </select>
              <svg
                className="pointer-events-none w-3.5 h-3.5 text-[#F5F3F7]/65 absolute right-3"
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

          {errorMsg && (
            <p
              role="alert"
              className="text-sm text-[#FF85A1] bg-[#FF2E93]/10 border border-[#FF2E93]/30 rounded-[4px] p-3"
            >
              {errorMsg}
            </p>
          )}

          <button
            type="button"
            disabled={analyzing}
            onClick={handleAnalyze}
            className="w-full min-h-[46px] rounded-[4px] bg-[#FF2E93] text-white font-mono text-xs font-bold uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 hover:bg-[#E01F7D] disabled:opacity-60 transition shadow-[0_0_20px_rgba(255,46,147,0.2)] cursor-pointer"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.rescue.analyzing}</span>
              </>
            ) : (
              <span>{t.rescue.analyzeCta}</span>
            )}
          </button>
        </div>

        {/* Diagnosis & Creative Twists */}
        <div className="lg:col-span-7 space-y-6">
          {!activeReport ? (
            <div className="bg-[#16151E] border border-white/[0.08] rounded-[10px] p-10 text-center space-y-3">
              <Scissors className="w-10 h-10 text-[#FF2E93] mx-auto" />
              <h2 className="font-display text-lg font-bold text-white">
                {t.rescue.emptyTitle}
              </h2>
              <p className="text-sm text-[#F5F3F7]/65 max-w-md mx-auto leading-relaxed">
                {t.rescue.emptyBody}
              </p>
            </div>
          ) : (
            <div className="bg-[#16151E] border border-white/[0.08] rounded-[10px] p-6 sm:p-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-white/[0.08]">
                <div className="space-y-1.5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#00F5A0]">
                    {activeReport.confidenceLabel}
                  </p>
                  <h2 className="font-display text-xl font-bold text-white">
                    {t.rescue.resultTitle}
                  </h2>
                  <p className="text-sm text-[#F5F3F7]/80 leading-relaxed">
                    {activeReport.summary}
                  </p>
                </div>
                {!isAlreadySaved && (
                  <button
                    type="button"
                    onClick={handleSaveCurrent}
                    className="min-h-[40px] px-4 rounded-[4px] bg-[#FF2E93]/15 border border-[#FF2E93] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-2 hover:bg-[#FF2E93]/25 transition whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Check className="w-4 h-4 text-[#00F5A0]" />
                    <span>{savedNotice ? t.rescue.savedToast : t.rescue.saveToHistory}</span>
                  </button>
                )}
              </div>

              {activeVerdict && (
                <div
                  data-testid="rescue-verdict-card"
                  className={`rounded-[8px] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    activeVerdict.decision === 'frog'
                      ? 'border-[#FF4D6D]/45 bg-[#FF4D6D]/[0.08]'
                      : activeVerdict.decision === 'keep'
                      ? 'border-[#00F5A0]/45 bg-[#00F5A0]/[0.08]'
                      : 'border-[#FFB020]/45 bg-[#FFB020]/[0.08]'
                  }`}
                >
                  <div className="space-y-1">
                    <p
                      className={`font-mono text-[11px] font-bold uppercase tracking-[0.08em] inline-flex items-center gap-1.5 ${
                        activeVerdict.decision === 'frog'
                          ? 'text-[#FF4D6D]'
                          : activeVerdict.decision === 'keep'
                          ? 'text-[#00F5A0]'
                          : 'text-[#FFB020]'
                      }`}
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>
                        {t.rescue.verdictTitle}:{' '}
                        {activeVerdict.decision === 'frog'
                          ? t.rescue.verdictFrog
                          : activeVerdict.decision === 'keep'
                          ? t.rescue.verdictKeep
                          : t.rescue.verdictHybrid}
                      </span>
                    </p>
                    <p className="text-sm text-white font-medium">{activeVerdict.headline}</p>
                    <p className="text-xs text-[#F5F3F7]/75 leading-relaxed">
                      {activeVerdict.reason}
                    </p>
                  </div>
                  <div className="shrink-0 space-y-1 sm:text-right">
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#F5F3F7]/60 block">
                      {t.rescue.effortLabel}
                    </span>
                    <div className="flex sm:justify-end gap-1" aria-label={`${activeVerdict.effortScore}/5`}>
                      {[1, 2, 3, 4, 5].map((dot) => (
                        <span
                          key={dot}
                          className={`w-2.5 h-2.5 rounded-[2px] ${
                            dot <= activeVerdict.effortScore
                              ? activeVerdict.decision === 'frog'
                                ? 'bg-[#FF4D6D]'
                                : activeVerdict.decision === 'keep'
                                ? 'bg-[#00F5A0]'
                                : 'bg-[#FFB020]'
                              : 'bg-white/[0.14]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeReport.imagePreview && (
                <div className="rounded-[8px] overflow-hidden border border-white/[0.08] bg-[#111018] max-h-[260px]">
                  <img
                    src={activeReport.imagePreview}
                    alt={activeReport.summary}
                    referrerPolicy="no-referrer"
                    className="w-full h-full max-h-[260px] object-cover"
                  />
                </div>
              )}

              {/* Detected Issues */}
              <div className="space-y-3">
                <h3 className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#F5F3F7]/75">
                  {t.rescue.errorsTitle}
                </h3>
                <div className="divide-y divide-white/[0.08] border border-white/[0.08] rounded-[8px] overflow-hidden">
                  {activeReport.errors.map((issue, idx) => (
                    <div key={`${issue.type}-${idx}`} className="p-4 space-y-1 bg-[#111018]">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-semibold text-white">{issue.type}</span>
                        <span aria-hidden="true" className="text-white/25">·</span>
                        <span className="font-mono text-xs text-[#F5F3F7]/65">{issue.location}</span>
                        <span aria-hidden="true" className="text-white/25">·</span>
                        <span
                          className={`font-mono text-xs font-bold uppercase ${
                            issue.severity === 'high'
                              ? 'text-[#FF4D6D]'
                              : issue.severity === 'medium'
                              ? 'text-[#FFB020]'
                              : 'text-[#00F5A0]'
                          }`}
                        >
                          {t.rescue.severityLabels[issue.severity] ?? issue.severity}
                        </span>
                      </div>
                      <p className="text-sm text-[#F5F3F7]/70 leading-relaxed">
                        {issue.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Minimal Unravel Plan */}
              <div className="rounded-[8px] bg-gradient-to-br from-[#1A1320] to-[#15111B] border border-[#FF2E93]/30 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-base font-bold text-white inline-flex items-center gap-2">
                    <Scissors className="w-4 h-4 text-[#FF2E93]" />
                    <span>{t.rescue.unravelTitle}</span>
                  </h3>
                  <div className="flex items-center gap-3 font-mono text-xs font-bold text-[#FF2E93] tabular-nums">
                    <span>
                      {activeReport.unravelPlan.rowsToUnravel} {t.rescue.rowsToUndo}
                    </span>
                    <span aria-hidden="true" className="text-white/25">·</span>
                    <span>
                      {activeReport.unravelPlan.stitchesToUnravel} {t.rescue.stitchesToUndo}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-[#F5F3F7]/85">
                  <span className="font-mono text-xs uppercase text-[#00F5A0] mr-1.5">
                    {t.rescue.markerLabel}:
                  </span>
                  {activeReport.unravelPlan.safeStopMarker}
                </p>
                <ol className="space-y-2 text-sm text-[#F5F3F7]/80 list-decimal list-inside leading-relaxed">
                  {activeReport.unravelPlan.steps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>

              {/* Creative Design Twists */}
              <div className="space-y-3">
                <div className="space-y-0.5">
                  <h3 className="font-display text-base font-bold text-white inline-flex items-center gap-2">
                    <Palette className="w-4 h-4 text-[#00F5A0]" />
                    <span>{t.rescue.twistsTitle}</span>
                  </h3>
                  <p className="text-xs text-[#F5F3F7]/65">{t.rescue.twistsSubtitle}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeReport.creativeTwists.map((twist, i) => (
                    <div
                      key={`${twist.title}-${i}`}
                      className="rounded-[8px] border border-white/[0.08] bg-[#111018] p-4 space-y-2"
                    >
                      <div className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#FF2E93]">
                        {t.rescue.difficultyLabels[twist.difficulty] ?? twist.difficulty}
                      </div>
                      <h4 className="font-semibold text-sm text-white">{twist.title}</h4>
                      <p className="text-sm text-[#F5F3F7]/80 leading-relaxed">{twist.technique}</p>
                      <p className="text-xs text-[#F5F3F7]/60 leading-relaxed">{twist.whyItWorks}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Prevention Tip */}
              <div className="pt-4 border-t border-white/[0.08] text-sm text-[#F5F3F7]/70 leading-relaxed">
                <span className="font-mono text-xs uppercase font-bold text-[#00F5A0] mr-1.5">
                  {t.rescue.preventionTitle}:
                </span>
                {activeReport.preventionTip}
              </div>

              {/* Multi-Turn Follow-Up Q&A */}
              <div className="pt-4 border-t border-white/[0.08] space-y-3">
                <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#FF2E93]" />
                  <span>{t.rescue.followupTitle}</span>
                </h3>

                {(activeReport.followUps ?? []).length > 0 && (
                  <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                    {(activeReport.followUps ?? []).map((turn) => (
                      <div
                        key={turn.id}
                        className={`rounded-[6px] p-3 text-sm leading-relaxed border ${
                          turn.role === 'user'
                            ? 'bg-[#1F1D2B] border-white/[0.1] text-white ml-6'
                            : 'bg-[#111018] border-[#00F5A0]/25 text-[#F5F3F7] mr-6'
                        }`}
                      >
                        <span
                          className={`font-mono text-[10px] uppercase font-bold block mb-1 ${
                            turn.role === 'user' ? 'text-[#FF2E93]' : 'text-[#00F5A0]'
                          }`}
                        >
                          {turn.role === 'user' ? t.tracker.chatYou : t.tracker.chatCoach}
                        </span>
                        <p>{turn.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {t.rescue.followupQuick.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={followupBusy}
                      onClick={() => handleFollowup(q)}
                      className="min-h-[32px] px-2.5 py-1 rounded-[4px] bg-[#1F1D2B] border border-white/[0.08] text-xs text-[#F5F3F7]/80 hover:border-[#FF2E93] hover:text-white transition cursor-pointer text-left"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleFollowup(followupInput);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    data-testid="rescue-followup-input"
                    value={followupInput}
                    onChange={(e) => setFollowupInput(e.target.value)}
                    placeholder={t.rescue.followupPlaceholder}
                    className="flex-1 min-w-0 min-h-[40px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3 text-sm text-white placeholder:text-[#F5F3F7]/35 focus:border-[#FF2E93] outline-none"
                  />
                  <button
                    type="submit"
                    data-testid="rescue-followup-send"
                    disabled={followupBusy || !followupInput.trim()}
                    className="min-h-[40px] px-4 rounded-[4px] bg-[#FF2E93] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-1.5 hover:bg-[#E01F7D] disabled:opacity-45 transition shrink-0 cursor-pointer"
                  >
                    {followupBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden sm:inline">
                      {followupBusy ? t.rescue.followupThinking : t.rescue.followupSend}
                    </span>
                  </button>
                </form>

                {followupError && (
                  <p role="alert" className="text-xs text-[#FF85A1]">
                    {followupError}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Saved Rescue Log */}
      <section className="space-y-4 pt-2">
        <h2 className="font-display text-xl font-bold text-white">
          {t.rescue.historyTitle}
        </h2>
        {rescues.length === 0 ? (
          <p className="text-sm text-[#F5F3F7]/65">{t.rescue.historyEmpty}</p>
        ) : (
          <div className="divide-y divide-white/[0.08] bg-[#16151E] border border-white/[0.08] rounded-[10px] overflow-hidden">
            {rescues.map((r) => (
              <div
                key={r.id}
                className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition"
              >
                <button
                  type="button"
                  onClick={() => setActiveReport(r)}
                  className="flex-1 min-w-0 text-left space-y-1 cursor-pointer"
                >
                  <p className="font-semibold text-sm text-white truncate">
                    {r.summary}
                  </p>
                  <p className="font-mono text-[11px] text-[#F5F3F7]/60 truncate tabular-nums">
                    {r.projectTitle || t.rescue.noProjectOption} ·{' '}
                    {new Date(r.createdAt).toLocaleDateString()}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteRescue(r.id);
                    if (activeReport?.id === r.id) setActiveReport(null);
                  }}
                  aria-label={`${t.rescue.deleteBtn} ${r.summary}`}
                  className="w-9 h-9 rounded-[4px] border border-white/[0.08] text-[#F5F3F7]/60 hover:border-[#FF2E93]/50 hover:text-[#FF2E93] grid place-items-center transition shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
