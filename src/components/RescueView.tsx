import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  ImagePlus,
  Loader2,
  Palette,
  Scissors,
  Trash2,
} from 'lucide-react';
import type { Translations } from '../lib/i18n';
import { RESCUE_DEMO_IMAGE } from '../lib/seedData';
import type { CrochetProject, Language, RescueReport } from '../types/hooksync';

interface RescueViewProps {
  t: Translations;
  lang: Language;
  projects: CrochetProject[];
  rescues: RescueReport[];
  onSaveRescue: (report: RescueReport) => void;
  onDeleteRescue: (id: string) => void;
}

export const RescueView: React.FC<RescueViewProps> = ({
  t,
  lang,
  projects,
  rescues,
  onSaveRescue,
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

  const isAlreadySaved = activeReport
    ? rescues.some((r) => r.id === activeReport.id)
    : false;

  return (
    <div className="space-y-8">
      <div className="max-w-2xl space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1F0F17]">
          {t.rescue.title}
        </h1>
        <p className="text-sm sm:text-base text-[#644052] leading-relaxed">
          {t.rescue.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload Panel */}
        <div className="lg:col-span-5 bg-white border border-[#F3C6DA] rounded-3xl p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-[#1F0F17]">
              {t.rescue.uploadTitle}
            </h2>
            <p className="text-xs text-[#644052]">{t.rescue.uploadHint}</p>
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
            className="w-full aspect-[4/3] rounded-2xl border-2 border-dashed border-[#F3C6DA] bg-[#FFF7FA] hover:bg-[#FFF0F6] transition overflow-hidden flex flex-col items-center justify-center gap-3 p-4 text-center"
          >
            {imageDataUrl ? (
              <img
                src={imageDataUrl}
                alt={t.rescue.uploadTitle}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover rounded-xl"
              />
            ) : (
              <>
                <ImagePlus className="w-10 h-10 text-[#E6006B]" />
                <span className="text-sm font-semibold text-[#B80055]">
                  {t.rescue.takePhoto}
                </span>
              </>
            )}
          </button>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#FFE8F1] text-[#B80055] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#FFD6E6] transition whitespace-nowrap"
            >
              <Camera className="w-4 h-4 shrink-0" />
              <span>{t.rescue.takePhoto}</span>
            </button>
            <button
              type="button"
              onClick={handleUseSample}
              className="flex-1 min-h-[44px] px-4 rounded-xl border border-[#F3C6DA] text-[#1F0F17] text-sm font-semibold inline-flex items-center justify-center hover:bg-[#FFF0F6] transition whitespace-nowrap"
            >
              {t.rescue.useSample}
            </button>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#1F0F17]">{t.rescue.noteLabel}</span>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.rescue.notePlaceholder}
              className="w-full rounded-xl border border-[#F3C6DA] bg-[#FFF7FA] p-3 text-sm text-[#1F0F17] placeholder:text-[#9A6F83]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#1F0F17]">
              {t.rescue.projectLinkLabel}
            </span>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#F3C6DA] bg-[#FFF7FA] px-3 text-sm text-[#1F0F17]"
            >
              <option value="">{t.rescue.noProjectOption}</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>

          {errorMsg && (
            <p role="alert" className="text-sm text-[#C62828] bg-[#FFEBEE] rounded-xl p-3">
              {errorMsg}
            </p>
          )}

          <button
            type="button"
            disabled={analyzing}
            onClick={handleAnalyze}
            className="w-full min-h-[50px] rounded-2xl bg-[#E6006B] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#B80055] disabled:opacity-60 transition"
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
            <div className="bg-white border border-[#F3C6DA] rounded-3xl p-10 text-center space-y-3">
              <Scissors className="w-10 h-10 text-[#E6006B] mx-auto" />
              <h2 className="font-display text-lg font-bold text-[#1F0F17]">
                {t.rescue.emptyTitle}
              </h2>
              <p className="text-sm text-[#644052] max-w-md mx-auto leading-relaxed">
                {t.rescue.emptyBody}
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#F3C6DA] rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#FBE3EE]">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#644052]">
                    {activeReport.confidenceLabel}
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#1F0F17]">
                    {t.rescue.resultTitle}
                  </h2>
                  <p className="text-sm text-[#1F0F17] leading-relaxed">
                    {activeReport.summary}
                  </p>
                </div>
                {!isAlreadySaved && (
                  <button
                    type="button"
                    onClick={handleSaveCurrent}
                    className="min-h-[44px] px-4 rounded-xl bg-[#FFE8F1] text-[#B80055] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#FFD6E6] transition whitespace-nowrap shrink-0"
                  >
                    <Check className="w-4 h-4" />
                    <span>{savedNotice ? t.rescue.savedToast : t.rescue.saveToHistory}</span>
                  </button>
                )}
              </div>

              {activeReport.imagePreview && (
                <div className="rounded-2xl overflow-hidden bg-[#FFF0F6] max-h-[260px]">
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
                <h3 className="text-sm font-bold text-[#1F0F17]">{t.rescue.errorsTitle}</h3>
                <div className="divide-y divide-[#FBE3EE] border border-[#F3C6DA] rounded-2xl overflow-hidden">
                  {activeReport.errors.map((issue, idx) => (
                    <div key={`${issue.type}-${idx}`} className="p-4 space-y-1 bg-[#FFF7FA]">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-bold text-[#1F0F17]">{issue.type}</span>
                        <span aria-hidden="true" className="text-[#C79AB0]">·</span>
                        <span className="text-xs font-medium text-[#644052]">{issue.location}</span>
                        <span aria-hidden="true" className="text-[#C79AB0]">·</span>
                        <span
                          className={`text-xs font-semibold ${
                            issue.severity === 'high'
                              ? 'text-[#C62828]'
                              : issue.severity === 'medium'
                              ? 'text-[#D97706]'
                              : 'text-[#00A884]'
                          }`}
                        >
                          {t.rescue.severityLabels[issue.severity] ?? issue.severity}
                        </span>
                      </div>
                      <p className="text-sm text-[#644052] leading-relaxed">
                        {issue.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Minimal Unravel Plan */}
              <div className="rounded-2xl bg-[#FFF0F6] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-base font-bold text-[#B80055] inline-flex items-center gap-2">
                    <Scissors className="w-4 h-4" />
                    <span>{t.rescue.unravelTitle}</span>
                  </h3>
                  <div className="flex items-center gap-4 text-sm font-semibold text-[#1F0F17] tabular-nums">
                    <span>
                      {activeReport.unravelPlan.rowsToUnravel} {t.rescue.rowsToUndo}
                    </span>
                    <span aria-hidden="true" className="text-[#C79AB0]">·</span>
                    <span>
                      {activeReport.unravelPlan.stitchesToUnravel} {t.rescue.stitchesToUndo}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-[#1F0F17]">
                  <span className="font-semibold">{t.rescue.markerLabel}: </span>
                  {activeReport.unravelPlan.safeStopMarker}
                </p>
                <ol className="space-y-2 text-sm text-[#1F0F17] list-decimal list-inside leading-relaxed">
                  {activeReport.unravelPlan.steps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>

              {/* Creative Design Twists */}
              <div className="space-y-3">
                <div className="space-y-0.5">
                  <h3 className="font-display text-base font-bold text-[#1F0F17] inline-flex items-center gap-2">
                    <Palette className="w-4 h-4 text-[#E6006B]" />
                    <span>{t.rescue.twistsTitle}</span>
                  </h3>
                  <p className="text-xs text-[#644052]">{t.rescue.twistsSubtitle}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeReport.creativeTwists.map((twist, i) => (
                    <div
                      key={`${twist.title}-${i}`}
                      className="rounded-2xl border border-[#F3C6DA] bg-[#FFF7FA] p-4 space-y-2"
                    >
                      <div className="text-xs font-semibold text-[#B80055]">
                        {t.rescue.difficultyLabels[twist.difficulty] ?? twist.difficulty}
                      </div>
                      <h4 className="font-bold text-sm text-[#1F0F17]">{twist.title}</h4>
                      <p className="text-sm text-[#1F0F17] leading-relaxed">{twist.technique}</p>
                      <p className="text-xs text-[#644052] leading-relaxed">{twist.whyItWorks}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Prevention Tip */}
              <div className="pt-4 border-t border-[#FBE3EE] text-sm text-[#644052] leading-relaxed">
                <span className="font-semibold text-[#1F0F17]">{t.rescue.preventionTitle}: </span>
                {activeReport.preventionTip}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Saved Rescue Log */}
      <section className="space-y-4 pt-2">
        <h2 className="font-display text-xl font-bold text-[#1F0F17]">
          {t.rescue.historyTitle}
        </h2>
        {rescues.length === 0 ? (
          <p className="text-sm text-[#644052]">{t.rescue.historyEmpty}</p>
        ) : (
          <div className="divide-y divide-[#FBE3EE] bg-white border border-[#F3C6DA] rounded-3xl overflow-hidden">
            {rescues.map((r) => (
              <div
                key={r.id}
                className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-[#FFF7FA] transition"
              >
                <button
                  type="button"
                  onClick={() => setActiveReport(r)}
                  className="flex-1 min-w-0 text-left space-y-1"
                >
                  <p className="font-semibold text-sm text-[#1F0F17] truncate">
                    {r.summary}
                  </p>
                  <p className="text-xs text-[#644052] truncate">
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
                  className="min-h-[44px] min-w-[44px] rounded-xl text-[#644052] hover:bg-[#FFE8F1] hover:text-[#B80055] flex items-center justify-center transition shrink-0"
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
