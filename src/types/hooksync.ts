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

export interface RescueReport {
  id: string;
  projectId?: string;
  projectTitle?: string;
  summary: string;
  confidenceLabel: string;
  errors: RescueIssue[];
  unravelPlan: UnravelPlan;
  creativeTwists: CreativeTwist[];
  preventionTip: string;
  imagePreview?: string;
  userNote?: string;
  language: Language;
  createdAt: string;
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

