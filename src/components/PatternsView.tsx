import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calculator,
  Check,
  FileDown,
  FileUp,
  HelpCircle,
  History,
  Loader2,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Scaling,
  ShieldCheck,
  Trash2,
  Volume2,
  Youtube,
} from 'lucide-react';
import { SPEECH_LOCALES, type Translations } from '../lib/i18n';
import { renumberPatternRows } from '../lib/patternTools';
import { inferYarnWeightFromText } from '../lib/yarnEstimator';
import { savePatternSourceMedia } from '../lib/storageService';
import type {
  CrochetProject,
  Language,
  PatternRow,
  ProjectSnapshot,
  ProjectSnapshotEvent,
  RowExplanation,
  SizePresetKey,
  YarnWeightKey,
} from '../types/hooksync';
import { YarnEstimatorView } from './YarnEstimatorView';
import { PatternExportModal } from './PatternExportModal';
import { PatternScalerPanel } from './PatternScalerPanel';
import { PatternAuditPanel } from './PatternAuditPanel';
import { ProjectJournalPanel } from './ProjectJournalPanel';
import { CustomLineExplainer, RowExplanationCard } from './RowExplainerPanel';
import { PatternReferenceMedia } from './PatternReferenceMedia';

interface PatternsViewProps {
  t: Translations;
  lang: Language;
  projects: CrochetProject[];
  snapshots: ProjectSnapshot[];
  onAddProject: (project: CrochetProject) => void;
  onUpdateProject: (project: CrochetProject, event?: ProjectSnapshotEvent) => void;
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
  onSaveSnapshot: (
    projectId: string,
    opts: { label?: string; note?: string; gauge?: string; photoPreview?: string }
  ) => void;
  onRestoreSnapshot: (snapshot: ProjectSnapshot) => void;
  onDeleteSnapshot: (snapshotId: string) => void;
}

type StudioTab = 'library' | 'idea' | 'media' | 'youtube' | 'estimator';
const SIZE_PRESETS: SizePresetKey[] = ['xs', 's', 'm', 'l', 'xl'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeGeneratedRows(rawRows: unknown): PatternRow[] {
  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    throw new Error('The imported pattern did not include any rows.');
  }
  const seenRowNumbers = new Set<number>();
  return rawRows.map((rawRow, index) => {
    if (!isRecord(rawRow)) throw new Error('The imported pattern contains an invalid row.');
    const rowNumber = rawRow.rowNumber;
    const stitches = rawRow.stitches;
    if (
      typeof rowNumber !== 'number' ||
      !Number.isInteger(rowNumber) ||
      Number(rowNumber) < 1 ||
      typeof stitches !== 'number' ||
      !Number.isInteger(stitches) ||
      Number(stitches) < 1 ||
      typeof rawRow.instruction !== 'string' ||
      !rawRow.instruction.trim() ||
      seenRowNumbers.has(Number(rowNumber))
    ) {
      throw new Error(`The imported pattern contains invalid data in row ${index + 1}.`);
    }
    seenRowNumbers.add(Number(rowNumber));
    return {
      rowNumber: Number(rowNumber),
      stitches: Number(stitches),
      instruction: rawRow.instruction,
      recoveryTip: typeof rawRow.recoveryTip === 'string' ? rawRow.recoveryTip : '',
      ...(typeof rawRow.abbreviationHint === 'string'
        ? { abbreviationHint: rawRow.abbreviationHint }
        : {}),
      ...(typeof rawRow.referencePage === 'number' &&
      Number.isInteger(rawRow.referencePage) &&
      rawRow.referencePage > 0
        ? { referencePage: Number(rawRow.referencePage) }
        : {}),
      ...(rawRow.referencePhoto === true ? { referencePhoto: true } : {}),
      ...(typeof rawRow.referenceCaption === 'string' && rawRow.referenceCaption.trim()
        ? { referenceCaption: rawRow.referenceCaption.slice(0, 200) }
        : {}),
    };
  });
}

export const PatternsView: React.FC<PatternsViewProps> = ({
  t,
  lang,
  projects,
  snapshots,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  onStartProject,
  onCreateFromEstimate,
  onToggleRowDone,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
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
  const [showScaler, setShowScaler] = useState(false);
  const [showAudit, setShowAudit] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [rowExplanations, setRowExplanations] = useState<Record<string, RowExplanation>>({});
  const [explainingRowKey, setExplainingRowKey] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftHook, setDraftHook] = useState('');
  const [draftYarn, setDraftYarn] = useState('');
  const [draftRows, setDraftRows] = useState<PatternRow[]>([]);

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
      const data: unknown = await resp.json();
      if (!resp.ok) {
        setErrorMsg(isRecord(data) && typeof data.error === 'string' ? data.error : t.common.errorGeneric);
        return;
      }
      if (!isRecord(data) || !isRecord(data.pattern)) {
        throw new Error('The pattern service returned an invalid response.');
      }
      const pattern = data.pattern;
      const rows = normalizeGeneratedRows(pattern.rows);
      const sizeOptions: Partial<Record<SizePresetKey, PatternRow[]>> = {};
      if (Array.isArray(pattern.sizeOptions)) {
        for (const option of pattern.sizeOptions) {
          if (!isRecord(option) || typeof option.size !== 'string') {
            throw new Error('The imported pattern contains an invalid size option.');
          }
          const size = SIZE_PRESETS.find((candidate) => candidate === option.size);
          if (!size) throw new Error('The imported pattern contains an unsupported size option.');
          if (sizeOptions[size]) throw new Error(`The imported pattern contains duplicate ${size.toUpperCase()} sizes.`);
          sizeOptions[size] = normalizeGeneratedRows(option.rows);
        }
      }

      const now = new Date().toISOString();
      const projectId = `pat-${Date.now()}`;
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
        id: projectId,
        title: String(pattern.title || 'Imported pattern'),
        subtitle: String(pattern.subtitle || ''),
        skillLevel: pattern.skillLevel === 'intermediate' || pattern.skillLevel === 'advanced'
          ? pattern.skillLevel
          : skillLevel,
        hookSize: typeof pattern.hookSize === 'string' ? pattern.hookSize : hookSize,
        yarnWeight: typeof pattern.yarnWeight === 'string' ? pattern.yarnWeight : yarnWeight,
        ...(mode === 'media'
          ? { sourceMediaKey: projectId, sourceMediaMimeType: mediaMimeType }
          : {}),
        ...(pattern.sourceImageIsFinishedProduct === true
          ? { sourceImageIsFinishedProduct: true }
          : {}),
        ...(typeof pattern.finishedProductPage === 'number' &&
        Number.isInteger(pattern.finishedProductPage) &&
        pattern.finishedProductPage > 0
          ? { finishedProductPage: pattern.finishedProductPage }
          : {}),
        ...(Object.keys(sizeOptions).length > 0 ? { sizeOptions } : {}),
        sourceType,
        sourceUrl: mode === 'youtube' && youtubeUrl.trim() ? youtubeUrl.trim() : undefined,
        materials: Array.isArray(pattern.materials)
          ? pattern.materials.filter((item): item is string => typeof item === 'string')
          : [],
        glossary: Array.isArray(pattern.glossary)
          ? pattern.glossary.filter(isRecord).flatMap((item) =>
              typeof item.abbr === 'string' &&
              typeof item.name === 'string' &&
              typeof item.description === 'string'
                ? [{ abbr: item.abbr, name: item.name, description: item.description }]
                : []
            )
          : [],
        rows,
        currentRow: 1,
        currentStitch: 0,
        completedRows: [],
        totalStitchesLogged: 0,
        rescuesCount: 0,
        createdAt: now,
        updatedAt: now,
      };

      if (mode === 'media') {
        if (!newProject.sourceMediaKey) throw new Error('The imported source file is missing its local reference.');
        await savePatternSourceMedia(newProject.sourceMediaKey, mediaBase64, mediaMimeType);
      }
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
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : t.common.errorGeneric);
    } finally {
      setGenerating(false);
    }
  };

  const beginEdit = (proj: CrochetProject) => {
    setDraftTitle(proj.title);
    setDraftHook(proj.hookSize);
    setDraftYarn(proj.yarnWeight);
    setDraftRows(proj.rows.map((r) => ({ ...r })));
    setEditing(true);
    setShowScaler(false);
    setShowAudit(false);
    setShowJournal(false);
  };

  const commitEdit = (proj: CrochetProject) => {
    const cleanedRows = renumberPatternRows(draftRows.length > 0 ? draftRows : proj.rows);
    const updated: CrochetProject = {
      ...proj,
      title: draftTitle.trim() || proj.title,
      hookSize: draftHook.trim() || proj.hookSize,
      yarnWeight: draftYarn.trim() || proj.yarnWeight,
      rows: cleanedRows,
      currentRow: Math.min(proj.currentRow, cleanedRows.length),
      completedRows: proj.completedRows.filter((n) => n <= cleanedRows.length),
      updatedAt: new Date().toISOString(),
    };
    onUpdateProject(updated, 'edited');
    setEditing(false);
  };

  const handleExplainRow = async (proj: CrochetProject, row: PatternRow, prevRow?: PatternRow) => {
    const key = `${proj.id}:${row.rowNumber}`;
    if (rowExplanations[key]) {
      setRowExplanations((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      return;
    }
    setExplainingRowKey(key);
    try {
      const glossaryText = proj.glossary
        .map((g) => `${g.abbr}: ${g.name} — ${g.description}`)
        .join('\n');
      const resp = await fetch('/api/patterns/explain-row', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          line: row.instruction,
          rowNumber: row.rowNumber,
          expectedStitches: row.stitches,
          prevRowStitches: prevRow?.stitches,
          projectTitle: proj.title,
          glossaryText: glossaryText || undefined,
          language: lang,
        }),
      });
      const data = await resp.json();
      if (resp.ok && data.explanation) {
        setRowExplanations((prev) => ({ ...prev, [key]: data.explanation }));
      }
    } catch {
      // silent inline error fallback
    } finally {
      setExplainingRowKey((cur) => (cur === key ? null : cur));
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
            setEditing(false);
            setShowScaler(false);
            setShowAudit(false);
            setShowJournal(false);
          }}
          className="no-print inline-flex items-center gap-2 min-h-[40px] px-4 rounded-[4px] bg-[#1F1D2B] border border-white/[0.08] text-white font-mono text-xs font-bold uppercase tracking-[0.05em] hover:border-[#FF2E93] hover:text-[#FF2E93] transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.patterns.tutorialBack}</span>
        </button>

        {isJustCreated && (
          <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[8px] border border-[#00F5A0]/35 bg-[#00F5A0]/[0.08] px-5 py-3.5">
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

        <div className="no-print bg-[#16151E] border border-white/[0.08] rounded-[10px] p-6 sm:p-8 space-y-6">
          <div className="space-y-4 pb-5 border-b border-white/[0.08]">
            <div className="space-y-1.5 min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#F5F3F7]/65">
                {t.patterns.sourceLabels[tutorialProject.sourceType]} ·{' '}
                {t.patterns.skillLabels[tutorialProject.skillLevel]} ·{' '}
                {t.common.hook}: {tutorialProject.hookSize} ·{' '}
                {tutorialProject.rows.length} {t.patterns.rowsCount}
              </p>
              {editing ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    data-testid="edit-pattern-title"
                    className="sm:col-span-3 min-h-[40px] rounded-[4px] border border-[#FF2E93]/50 bg-[#1A1824] px-3 font-display text-lg font-bold text-white outline-none"
                  />
                  <input
                    type="text"
                    value={draftHook}
                    onChange={(e) => setDraftHook(e.target.value)}
                    placeholder={t.patterns.hookLabel}
                    className="min-h-[36px] rounded-[4px] border border-white/[0.12] bg-[#1A1824] px-2.5 font-mono text-xs text-white outline-none"
                  />
                  <input
                    type="text"
                    value={draftYarn}
                    onChange={(e) => setDraftYarn(e.target.value)}
                    placeholder={t.patterns.yarnLabel}
                    className="sm:col-span-2 min-h-[36px] rounded-[4px] border border-white/[0.12] bg-[#1A1824] px-2.5 text-xs text-white outline-none"
                  />
                </div>
              ) : (
                <>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-white">
                    {tutorialProject.title}
                  </h1>
                  <p className="text-sm text-[#F5F3F7]/70 leading-relaxed">
                    {tutorialProject.subtitle}
                  </p>
                </>
              )}
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {!editing && (
                <button
                  type="button"
                  data-testid="tutorial-start-btn"
                  onClick={() => onStartProject(tutorialProject.id, false)}
                  className="min-h-[42px] px-4 rounded-[4px] bg-[#FF2E93] text-white font-mono text-[11px] font-bold uppercase tracking-[0.06em] inline-flex items-center gap-2 hover:bg-[#E01F7D] transition whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{hasProgress ? t.patterns.continueTracking : t.patterns.startTracking}</span>
                </button>
              )}
              {editing ? (
                <>
                  <button
                    type="button"
                    data-testid="tutorial-save-edit-btn"
                    onClick={() => commitEdit(tutorialProject)}
                    className="min-h-[42px] px-4 rounded-[4px] bg-[#00F5A0] text-[#0F0E13] font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-1.5 hover:bg-[#00DC8F] transition whitespace-nowrap cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>{t.patterns.saveChangesBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="min-h-[42px] px-4 rounded-[4px] bg-[#1F1D2B] border border-white/[0.12] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] hover:border-white/30 transition whitespace-nowrap cursor-pointer"
                  >
                    {t.common.cancel}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    data-testid="tutorial-edit-btn"
                    onClick={() => beginEdit(tutorialProject)}
                    className="min-h-[42px] px-3.5 rounded-[4px] bg-[#1F1D2B] border border-white/[0.1] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-1.5 hover:border-[#FF2E93] hover:text-[#FF2E93] transition whitespace-nowrap cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{t.patterns.editBtn}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="tutorial-audit-btn"
                    onClick={() => {
                      setShowAudit((v) => !v);
                      setShowScaler(false);
                      setShowJournal(false);
                    }}
                    className={`min-h-[42px] px-3.5 rounded-[4px] border font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                      showAudit
                        ? 'bg-[#FF2E93]/15 border-[#FF2E93] text-[#FF2E93]'
                        : 'bg-[#1F1D2B] border-white/[0.1] text-white hover:border-[#FF2E93] hover:text-[#FF2E93]'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{t.patterns.auditBtn}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="tutorial-scale-btn"
                    onClick={() => {
                      setShowScaler((v) => !v);
                      setShowAudit(false);
                      setShowJournal(false);
                    }}
                    className={`min-h-[42px] px-3.5 rounded-[4px] border font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                      showScaler
                        ? 'bg-[#00F5A0]/15 border-[#00F5A0] text-[#00F5A0]'
                        : 'bg-[#1F1D2B] border-white/[0.1] text-white hover:border-[#00F5A0] hover:text-[#00F5A0]'
                    }`}
                  >
                    <Scaling className="w-3.5 h-3.5" />
                    <span>{t.patterns.scaleBtn}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="tutorial-journal-btn"
                    onClick={() => {
                      setShowJournal((v) => !v);
                      setShowScaler(false);
                      setShowAudit(false);
                    }}
                    className={`min-h-[42px] px-3.5 rounded-[4px] border font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                      showJournal
                        ? 'bg-white/15 border-white/40 text-white'
                        : 'bg-[#1F1D2B] border-white/[0.1] text-white hover:border-white/35'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>{t.patterns.journalBtn}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="tutorial-export-btn"
                    onClick={() => setShowExport(true)}
                    className="min-h-[42px] px-3.5 rounded-[4px] bg-[#1F1D2B] border border-white/[0.1] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-1.5 hover:border-white/30 transition whitespace-nowrap cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>{t.patterns.exportBtn}</span>
                  </button>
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
                    className="min-h-[42px] px-3.5 rounded-[4px] bg-[#1F1D2B] border border-[#00F5A0]/35 text-[#00F5A0] font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-1.5 hover:bg-[#00F5A0]/10 transition whitespace-nowrap cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    <span>{t.patterns.estimateFromPattern}</span>
                  </button>
                  {hasProgress && (
                    <button
                      type="button"
                      onClick={() => onStartProject(tutorialProject.id, true)}
                      className="min-h-[42px] px-3.5 rounded-[4px] bg-[#1F1D2B] border border-white/[0.08] text-[#F5F3F7] font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-1.5 hover:border-white/30 transition whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t.patterns.startOver}</span>
                    </button>
                  )}
                  {projects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteProject(tutorialProject.id);
                        setTutorialId(null);
                      }}
                      aria-label={t.patterns.deletePattern}
                      className="min-h-[42px] min-w-[42px] rounded-[4px] border border-white/[0.08] text-[#F5F3F7]/65 hover:border-[#FF2E93]/50 hover:text-[#FF2E93] inline-flex items-center justify-center transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {showAudit && !editing && (
            <PatternAuditPanel
              t={t}
              lang={lang}
              project={tutorialProject}
              onClose={() => setShowAudit(false)}
              onSaveCorrectedCopy={(correctedRows) => {
                const now = new Date().toISOString();
                const copy: CrochetProject = {
                  ...tutorialProject,
                  id: `pat-corrected-${Date.now()}`,
                  title: `${tutorialProject.title} — corrected`,
                  rows: correctedRows,
                  currentRow: 1,
                  currentStitch: 0,
                  completedRows: [],
                  totalStitchesLogged: 0,
                  rescuesCount: 0,
                  createdAt: now,
                  updatedAt: now,
                };
                onAddProject(copy);
                setTutorialId(copy.id);
                setJustCreatedId(copy.id);
                setShowAudit(false);
              }}
            />
          )}

          {showScaler && !editing && (
            <PatternScalerPanel
              t={t}
              project={tutorialProject}
              onClose={() => setShowScaler(false)}
              onApplyRows={(scaledRows, label) => {
                onUpdateProject(
                  {
                    ...tutorialProject,
                    rows: scaledRows,
                    sizeOptions: undefined,
                    subtitle: `${tutorialProject.subtitle.split(' · ')[0]} · ${label}`,
                    currentRow: Math.min(tutorialProject.currentRow, scaledRows.length),
                    completedRows: tutorialProject.completedRows.filter((n) => n <= scaledRows.length),
                    updatedAt: new Date().toISOString(),
                  },
                  'scaled'
                );
                setShowScaler(false);
              }}
              onSaveCopy={(copyTitle, scaledRows) => {
                const now = new Date().toISOString();
                const copy: CrochetProject = {
                  ...tutorialProject,
                  id: `pat-scaled-${Date.now()}`,
                  title: copyTitle,
                  rows: scaledRows,
                  sizeOptions: undefined,
                  currentRow: 1,
                  currentStitch: 0,
                  completedRows: [],
                  totalStitchesLogged: 0,
                  rescuesCount: 0,
                  createdAt: now,
                  updatedAt: now,
                };
                onAddProject(copy);
                setTutorialId(copy.id);
                setJustCreatedId(copy.id);
                setShowScaler(false);
              }}
            />
          )}

          {(tutorialProject.imageUrl ||
            (tutorialProject.sourceMediaKey &&
              ((tutorialProject.sourceMediaMimeType?.startsWith('image/') &&
                tutorialProject.sourceImageIsFinishedProduct) ||
                (tutorialProject.sourceMediaMimeType === 'application/pdf' &&
                  tutorialProject.finishedProductPage)))) && (
            <section aria-label={t.patterns.finishedPhotoLabel} className="max-w-2xl space-y-2">
              <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#F5F3F7]/70">
                {t.patterns.finishedPhotoLabel}
              </h2>
              {tutorialProject.imageUrl ? (
                <img
                  src={tutorialProject.imageUrl}
                  alt={t.patterns.finishedPhotoLabel}
                  width="1200"
                  height="900"
                  fetchPriority="high"
                  className="max-h-[480px] w-full rounded-[6px] border border-white/[0.1] object-contain"
                />
              ) : tutorialProject.sourceMediaKey && tutorialProject.sourceMediaMimeType ? (
                <PatternReferenceMedia
                  mediaKey={tutorialProject.sourceMediaKey}
                  mimeType={tutorialProject.sourceMediaMimeType}
                  page={tutorialProject.finishedProductPage}
                  caption={t.patterns.finishedPhotoLabel}
                  loadingLabel={t.patterns.referenceMediaLoading}
                  loadErrorLabel={t.patterns.referenceMediaError}
                />
              ) : null}
            </section>
          )}

          {showJournal && !editing && (
            <ProjectJournalPanel
              t={t}
              lang={lang}
              project={tutorialProject}
              snapshots={snapshots}
              onSaveSnapshot={(opts) => onSaveSnapshot(tutorialProject.id, opts)}
              onRestoreSnapshot={onRestoreSnapshot}
              onDeleteSnapshot={onDeleteSnapshot}
              onClose={() => setShowJournal(false)}
            />
          )}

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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-white">
                {t.patterns.stepsTitle}
              </h2>
              {editing && (
                <button
                  type="button"
                  data-testid="edit-add-row-btn"
                  onClick={() =>
                    setDraftRows((prev) => [
                      ...prev,
                      {
                        rowNumber: prev.length + 1,
                        stitches: prev[prev.length - 1]?.stitches || 12,
                        instruction: '',
                        recoveryTip: '',
                      },
                    ])
                  }
                  className="min-h-[36px] px-3.5 rounded-[4px] bg-[#FF2E93]/15 border border-[#FF2E93] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-1.5 hover:bg-[#FF2E93]/30 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.patterns.addRowBtn}</span>
                </button>
              )}
            </div>

            {editing ? (
              <div className="space-y-3">
                {draftRows.map((row, idx) => (
                  <div
                    key={idx}
                    className="rounded-[8px] border border-white/[0.1] bg-[#111018] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-bold text-[#FF2E93] uppercase">
                        {t.tracker.row} {idx + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#F5F3F7]/70">
                          <span>{t.tracker.stitches}:</span>
                          <input
                            type="number"
                            min={1}
                            max={1000}
                            value={row.stitches}
                            onChange={(e) => {
                              const val = Math.max(1, Number(e.target.value) || 1);
                              setDraftRows((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, stitches: val } : r))
                              );
                            }}
                            className="w-20 min-h-[34px] rounded-[4px] border border-white/[0.12] bg-[#1A1824] px-2 font-mono text-xs text-white tabular-nums outline-none"
                          />
                        </label>
                        {draftRows.length > 1 && (
                          <button
                            type="button"
                            aria-label={t.patterns.removeRowBtn}
                            onClick={() =>
                              setDraftRows((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="w-8 h-8 rounded-[4px] border border-white/[0.1] text-[#F5F3F7]/65 hover:border-[#FF2E93] hover:text-[#FF2E93] grid place-items-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <label className="block space-y-1">
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#F5F3F7]/55">
                        {t.patterns.rowInstructionLabel}
                      </span>
                      <input
                        type="text"
                        value={row.instruction}
                        placeholder={t.patterns.rowInstructionLabel}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, instruction: val } : r))
                          );
                        }}
                        className="w-full min-h-[38px] rounded-[4px] border border-white/[0.1] bg-[#1A1824] px-3 text-sm text-white placeholder:text-[#F5F3F7]/35 outline-none focus:border-[#FF2E93]/60"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#FF2E93]/80">
                        {t.patterns.rowRecoveryLabel}
                      </span>
                      <input
                        type="text"
                        value={row.recoveryTip}
                        placeholder={t.patterns.rowRecoveryLabel}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDraftRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, recoveryTip: val } : r))
                          );
                        }}
                        className="w-full min-h-[36px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3 text-xs text-[#F5F3F7]/85 placeholder:text-[#F5F3F7]/30 outline-none focus:border-[#FF2E93]/50"
                      />
                    </label>
                  </div>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-white/[0.08] border border-white/[0.08] rounded-[8px] overflow-hidden">
                {tutorialProject.rows.map((row, rIdx) => {
                  const done = tutorialProject.completedRows.includes(row.rowNumber);
                  const rowKey = `${tutorialProject.id}:${row.rowNumber}`;
                  const explained = rowExplanations[rowKey];
                  const isExplaining = explainingRowKey === rowKey;
                  const prevRow = rIdx > 0 ? tutorialProject.rows[rIdx - 1] : undefined;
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
                        {tutorialProject.sourceMediaKey &&
                          tutorialProject.sourceMediaMimeType &&
                          (row.referencePage ||
                            (row.referencePhoto &&
                              tutorialProject.sourceMediaMimeType.startsWith('image/'))) && (
                            <PatternReferenceMedia
                              mediaKey={tutorialProject.sourceMediaKey}
                              mimeType={tutorialProject.sourceMediaMimeType}
                              page={row.referencePage}
                              caption={row.referenceCaption || t.patterns.referencePhotoLabel}
                              loadingLabel={t.patterns.referenceMediaLoading}
                              loadErrorLabel={t.patterns.referenceMediaError}
                            />
                          )}
                        <p className="text-xs text-[#F5F3F7]/65 leading-relaxed">
                          <span className="font-mono font-bold text-[#FF2E93]">
                            {t.tracker.recoveryTipLabel}:{' '}
                          </span>
                          {row.recoveryTip}
                        </p>
                        {explained && (
                          <RowExplanationCard
                            t={t}
                            explanation={explained}
                            onClose={() =>
                              setRowExplanations((prev) => {
                                const next = { ...prev };
                                delete next[rowKey];
                                return next;
                              })
                            }
                          />
                        )}
                      </div>
                      <div className="flex sm:flex-col gap-2 shrink-0 self-start">
                        <button
                          type="button"
                          onClick={() => speakStep(`${t.tracker.row} ${row.rowNumber}. ${row.instruction}`)}
                          className="min-h-[36px] px-3 rounded-[4px] border border-white/[0.08] bg-[#1F1D2B] font-mono text-[10px] font-bold uppercase tracking-[0.04em] text-[#F5F3F7] inline-flex items-center justify-center gap-1.5 hover:border-[#FF2E93] hover:text-[#FF2E93] transition whitespace-nowrap cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{t.patterns.readStep}</span>
                        </button>
                        <button
                          type="button"
                          data-testid={`explain-row-btn-${row.rowNumber}`}
                          disabled={isExplaining}
                          onClick={() => handleExplainRow(tutorialProject, row, prevRow)}
                          className={`min-h-[36px] px-3 rounded-[4px] border font-mono text-[10px] font-bold uppercase tracking-[0.04em] inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                            explained
                              ? 'border-[#00F5A0] bg-[#00F5A0]/15 text-[#00F5A0]'
                              : 'border-white/[0.08] bg-[#1F1D2B] text-[#00F5A0] hover:border-[#00F5A0]'
                          }`}
                        >
                          {isExplaining ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <HelpCircle className="w-3.5 h-3.5" />
                          )}
                          <span>{t.patterns.explainBtn}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!editing && (
              <div className="pt-3">
                <CustomLineExplainer t={t} lang={lang} project={tutorialProject} />
              </div>
            )}
          </div>
        </div>

        {showExport && (
          <PatternExportModal
            t={t}
            project={tutorialProject}
            onClose={() => setShowExport(false)}
          />
        )}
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
                      width="1200"
                      height="900"
                      loading="lazy"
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
                name="patternIdea"
                autoComplete="off"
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
                name="sourceMedia"
                aria-label={t.patterns.mediaLabel}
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
                  name="mediaNote"
                  autoComplete="off"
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
                  name="youtubeUrl"
                  autoComplete="off"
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
                  name="patternText"
                  autoComplete="off"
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
                  name="skillLevel"
                  autoComplete="off"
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
                name="hookSize"
                autoComplete="off"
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
                name="yarnWeight"
                autoComplete="off"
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
