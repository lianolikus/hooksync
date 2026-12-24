export type Language = 'ru' | 'uk' | 'en';

export type AppView = 'tracker' | 'rescue' | 'patterns' | 'progress';

export interface LocalizedText {
  ru: string;
  uk: string;
  en: string;
}

export interface PatternRow {
  rowNumber: number;
  stitches: number;
  instruction: string;
  recoveryTip: string;
  abbreviationHint?: string;
  referencePage?: number;
  referencePhoto?: boolean;
  referenceCaption?: string;
}

export interface PatternGlossaryItem {
  abbr: string;
  name: string;
  description: string;
}

export interface CrochetProject {
  id: string;
  title: string;
  subtitle: string;
  skillLevel: 'beginner' | 'intermediate' | 'advanced';
  hookSize: string;
  yarnWeight: string;
  imageUrl?: string;
  sourceMediaKey?: string;
  sourceMediaMimeType?: string;
  sourceImageIsFinishedProduct?: boolean;
  finishedProductPage?: number;
  sizeOptions?: Partial<Record<SizePresetKey, PatternRow[]>>;
  sourceType: 'starter' | 'ai-idea' | 'photo' | 'pdf' | 'youtube' | 'text' | 'custom';
  sourceUrl?: string;
  materials: string[];
  glossary: PatternGlossaryItem[];
  rows: PatternRow[];
  currentRow: number;
  currentStitch: number;
  completedRows: number[];
  totalStitchesLogged: number;
  rescuesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RescueIssue {
  type: string;
  location: string;
  severity: 'low' | 'medium' | 'high';
  explanation: string;
}

export interface UnravelPlan {
  rowsToUnravel: number;
  stitchesToUnravel: number;
  safeStopMarker: string;
  steps: string[];
}

export interface CreativeTwist {
  title: string;
  technique: string;
  whyItWorks: string;
  difficulty: 'easy' | 'medium' | 'bold';
}

export type RescueDecision = 'frog' | 'keep' | 'hybrid';

export interface RescueVerdict {
  decision: RescueDecision;
  headline: string;
  reason: string;
  effortScore: number;
}

export interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

export interface RescueReport {
  id: string;
  projectId?: string;
  projectTitle?: string;
  summary: string;
  confidenceLabel: string;
  verdict?: RescueVerdict;
  errors: RescueIssue[];
  unravelPlan: UnravelPlan;
  creativeTwists: CreativeTwist[];
  preventionTip: string;
  followUps?: ChatTurn[];
  imagePreview?: string;
  userNote?: string;
  language: Language;
  createdAt: string;
}

export interface CrochetSession {
  id: string;
  projectId: string;
  projectTitle: string;
  durationSec: number;
  stitchesLogged: number;
  avgSpm: number;
  endedAt: string;
}

export type SizePresetKey = 'xs' | 's' | 'm' | 'l' | 'xl';

export interface PatternScaleOptions {
  baseStitchesPer10cm: number;
  baseRowsPer10cm: number;
  newStitchesPer10cm: number;
  newRowsPer10cm: number;
  sizePreset: SizePresetKey;
  scaleRowCount: boolean;
}

export type VoiceCommandAction =
  | { type: 'START_ROW'; row: number }
  | { type: 'NEXT_ROW' }
  | { type: 'PREV_ROW' }
  | { type: 'STITCHES_LEFT' }
  | { type: 'READ_INSTRUCTION' }
  | { type: 'INCREMENT_STITCH'; amount: number }
  | { type: 'DECREMENT_STITCH'; amount: number }
  | { type: 'UNDO' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'FASTER' }
  | { type: 'SLOWER' }
  | { type: 'OPEN_RESCUE' }
  | { type: 'UNKNOWN'; raw: string };

export interface HookAcousticProfile {
  calibrated: boolean;
  baselineEnergy: number;
  swishThreshold: number;
  centroidMinHz: number;
  centroidMaxHz: number;
  samplesCollected: number;
  avgEnergy: number;
}

export interface HistoryEntry {
  row: number;
  stitch: number;
  totalStitchesLogged: number;
}

export type DimensionUnit = 'cm' | 'in';

export type StitchTypeKey = 'sc' | 'hdc' | 'dc' | 'tr' | 'shell';

export type YarnWeightKey = 'lace' | 'sport' | 'dk' | 'worsted' | 'bulky';

export interface YarnEstimateInput {
  unit: DimensionUnit;
  width: number;
  length: number;
  pieces: number;
  swatchWidth: number;
  swatchHeight: number;
  swatchStitches: number;
  swatchRows: number;
  stitchType: StitchTypeKey;
  yarnWeight: YarnWeightKey;
  metersPerBall: number;
  gramsPerBall: number;
  bufferPercent: number;
  measuredSwatchMeters?: number;
}

export interface YarnEstimateResult {
  areaCm2: number;
  widthCm: number;
  lengthCm: number;
  stitchesPerRow: number;
  totalRows: number;
  totalStitches: number;
  baseMeters: number;
  bufferMeters: number;
  totalMeters: number;
  totalYards: number;
  estimatedGrams: number;
  ballsNeeded: number;
  metersPerSwatch10cm: number;
  usedMeasuredSwatch: boolean;
}

export type PatternAuditStatus = 'ready' | 'check' | 'fix';

export type PatternAuditSeverity = 'low' | 'medium' | 'high';

export interface PatternAuditIssue {
  rowNumber: number | null;
  category: 'count-mismatch' | 'shaping-jump' | 'sequence' | 'missing-info' | 'author-error';
  severity: PatternAuditSeverity;
  title: string;
  detail: string;
  suggestion: string;
}

export interface PatternAuditReport {
  status: PatternAuditStatus;
  score: number;
  summary: string;
  issues: PatternAuditIssue[];
  correctedRows?: Array<Pick<PatternRow, 'rowNumber' | 'stitches' | 'instruction'>>;
  checkedByAi: boolean;
  checkedAt: string;
}

export interface RowExplanation {
  plainSummary: string;
  steps: string[];
  countExample: string;
  stitchTotalExpected: number | null;
  watchOut: string;
}

export type ProjectSnapshotEvent =
  | 'created'
  | 'edited'
  | 'scaled'
  | 'rescued'
  | 'milestone'
  | 'manual'
  | 'restored';

export interface ProjectSnapshot {
  id: string;
  projectId: string;
  event: ProjectSnapshotEvent;
  label: string;
  note?: string;
  gauge?: string;
  photoPreview?: string;
  currentRow: number;
  currentStitch: number;
  completedRows: number[];
  hookSize: string;
  yarnWeight: string;
  title: string;
  subtitle: string;
  rows: PatternRow[];
  sizeOptions?: Partial<Record<SizePresetKey, PatternRow[]>>;
  createdAt: string;
}

export interface SizeWarning {
  code: 'large-scale' | 'shaping-risk' | 'aspect-drift' | 'symmetry-shift';
  severity: 'info' | 'warn';
  params?: Record<string, string | number>;
}

export interface MeasurementScaleOptions {
  baseStitchesPer10cm: number;
  baseRowsPer10cm: number;
  newStitchesPer10cm: number;
  newRowsPer10cm: number;
  sizePreset: SizePresetKey;
  useCustomMeasurements: boolean;
  baseWidthCm: number;
  targetWidthCm: number;
  baseLengthCm: number;
  targetLengthCm: number;
  scaleRowCount: boolean;
}

export interface MeasurementScaleResult {
  rows: PatternRow[];
  originalTotalStitches: number;
  scaledTotalStitches: number;
  originalRowCount: number;
  scaledRowCount: number;
  widthFactor: number;
  lengthFactor: number;
  stitchFactor: number;
  rowFactor: number;
  shapingRowsAdjusted: number;
  warnings: SizeWarning[];
}

export type MaterialItemKey =
  | 'hook'
  | 'markers'
  | 'tapestryNeedle'
  | 'scissors'
  | 'tapeMeasure'
  | 'blockingMats'
  | 'bagLining'
  | 'buttons'
  | 'pomPom';

export interface RecommendedMaterial {
  key: MaterialItemKey;
  qty: string;
}
