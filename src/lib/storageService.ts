import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  CrochetProject,
  CrochetSession,
  Language,
  ProjectSnapshot,
  RescueReport,
  PatternRow,
  SizePresetKey,
} from '../types/hooksync';

const PROJECTS_KEY = 'hooksync_projects_v1';
const RESCUES_KEY = 'hooksync_rescues_v1';
const SESSIONS_KEY = 'hooksync_sessions_v1';
const SNAPSHOTS_KEY = 'hooksync_snapshots_v1';
const ACTIVE_PROJECT_KEY = 'hooksync_active_project_v1';
const LANG_KEY = 'hooksync_lang_v1';
const PATTERN_MEDIA_DB = 'hooksync_pattern_media_v1';
const PATTERN_MEDIA_STORE = 'source-files';

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const SIZE_KEYS: SizePresetKey[] = ['xs', 's', 'm', 'l', 'xl'];

function readPatternRows(value: unknown, maxRows = 80): PatternRow[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, maxRows).flatMap((item) => {
    if (
      typeof item !== 'object' ||
      item === null ||
      typeof item.rowNumber !== 'number' ||
      typeof item.stitches !== 'number' ||
      typeof item.instruction !== 'string'
    ) {
      return [];
    }
    const row = item as Record<string, unknown>;
    return [{
      rowNumber: Math.max(1, Math.floor(row.rowNumber as number)),
      stitches: Math.max(1, Math.floor(row.stitches as number)),
      instruction: (row.instruction as string).slice(0, 1200),
      recoveryTip: typeof row.recoveryTip === 'string' ? row.recoveryTip.slice(0, 800) : '',
      ...(typeof row.abbreviationHint === 'string'
        ? { abbreviationHint: row.abbreviationHint.slice(0, 240) }
        : {}),
      ...(typeof row.referencePage === 'number' && Number.isInteger(row.referencePage) && row.referencePage > 0
        ? { referencePage: row.referencePage }
        : {}),
      ...(row.referencePhoto === true ? { referencePhoto: true } : {}),
      ...(typeof row.referenceCaption === 'string'
        ? { referenceCaption: row.referenceCaption.slice(0, 200) }
        : {}),
    }];
  });
}

function readSizeOptions(value: unknown): Partial<Record<SizePresetKey, PatternRow[]>> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  const options = value as Record<string, unknown>;
  return Object.fromEntries(
    SIZE_KEYS.flatMap((size) =>
      Array.isArray(options[size]) ? [[size, readPatternRows(options[size], 120)]] : []
    )
  ) as Partial<Record<SizePresetKey, PatternRow[]>>;
}

function safeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
  return cleaned && ID_PATTERN.test(cleaned) ? cleaned : `hs-${Date.now()}`;
}

export function loadLocalLanguage(): Language {
  try {
    const val = localStorage.getItem(LANG_KEY);
    if (val === 'ru' || val === 'uk' || val === 'en') return val;
  } catch {
    // ignore storage failures
  }
  return 'ru';
}

export function saveLocalLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore
  }
}

export function loadLocalProjects(): CrochetProject[] | null {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveLocalProjects(projects: CrochetProject[]): void {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects.slice(0, 50)));
  } catch {
    // ignore quota errors
  }
}

function openPatternMediaDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('This browser does not support local pattern media storage.'));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(PATTERN_MEDIA_DB, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(PATTERN_MEDIA_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open pattern media storage.'));
    request.onblocked = () => reject(new Error('Pattern media storage is blocked by another tab.'));
  });
}

export async function savePatternSourceMedia(
  mediaKey: string,
  dataUrl: string,
  mimeType: string
): Promise<void> {
  const ownerId = auth.currentUser?.uid ?? null;
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(mediaKey)) {
    throw new Error('Invalid pattern media identifier.');
  }
  if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(mimeType)) {
    throw new Error('Unsupported pattern reference file type.');
  }

  const response = await fetch(dataUrl);
  if (!response.ok) {
    throw new Error('Could not read the uploaded pattern reference file.');
  }
  const file = await response.blob();
  if (file.type !== mimeType) {
    throw new Error('The uploaded pattern reference file type changed unexpectedly.');
  }

  const db = await openPatternMediaDb();
  try {
    if ((auth.currentUser?.uid ?? null) !== ownerId) {
      throw new Error('The active account changed before the pattern media was saved.');
    }
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(PATTERN_MEDIA_STORE, 'readwrite');
      transaction.objectStore(PATTERN_MEDIA_STORE).put(
        { ownerId, blob: file },
        mediaKey
      );
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not save pattern media.'));
      transaction.onabort = () => reject(transaction.error ?? new Error('Pattern media save was cancelled.'));
    });
  } finally {
    db.close();
  }
}

export async function getPatternSourceMedia(
  mediaKey: string,
  ownerId: string | null
): Promise<Blob | null> {
  if ((auth.currentUser?.uid ?? null) !== ownerId) return null;
  const db = await openPatternMediaDb();
  try {
    return await new Promise<Blob | null>((resolve, reject) => {
      const transaction = db.transaction(PATTERN_MEDIA_STORE, 'readonly');
      const request = transaction.objectStore(PATTERN_MEDIA_STORE).get(mediaKey);
      request.onsuccess = () => {
        if ((auth.currentUser?.uid ?? null) !== ownerId) {
          resolve(null);
          return;
        }
        const stored = request.result;
        if (stored instanceof Blob) {
          resolve(null);
          return;
        }
        if (
          typeof stored === 'object' &&
          stored !== null &&
          'blob' in stored &&
          stored.blob instanceof Blob &&
          'ownerId' in stored &&
          stored.ownerId === ownerId
        ) {
          resolve(stored.blob);
          return;
        }
        resolve(null);
      };
      request.onerror = () => reject(request.error ?? new Error('Could not load pattern media.'));
    });
  } finally {
    db.close();
  }
}

export async function deletePatternSourceMedia(
  mediaKey: string,
  ownerId: string | null
): Promise<void> {
  if ((auth.currentUser?.uid ?? null) !== ownerId) return;
  const db = await openPatternMediaDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(PATTERN_MEDIA_STORE, 'readwrite');
      const store = transaction.objectStore(PATTERN_MEDIA_STORE);
      const request = store.get(mediaKey);
      request.onsuccess = () => {
        if ((auth.currentUser?.uid ?? null) !== ownerId) return;
        const stored = request.result;
        if (stored instanceof Blob) {
          if (ownerId === null) store.delete(mediaKey);
          return;
        }
        if (
          typeof stored === 'object' &&
          stored !== null &&
          'ownerId' in stored &&
          stored.ownerId === ownerId
        ) {
          store.delete(mediaKey);
        }
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not delete pattern media.'));
      transaction.onabort = () => reject(transaction.error ?? new Error('Pattern media deletion was cancelled.'));
    });
  } finally {
    db.close();
  }
}

export function loadLocalActiveProjectId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PROJECT_KEY);
  } catch {
    return null;
  }
}

export function saveLocalActiveProjectId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_PROJECT_KEY, id);
  } catch {
    // ignore
  }
}

export function loadLocalRescues(): RescueReport[] | null {
  try {
    const raw = localStorage.getItem(RESCUES_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveLocalRescues(rescues: RescueReport[]): void {
  try {
    // Strip large base64 previews beyond the most recent 6 to protect localStorage quota
    const compact = rescues.slice(0, 30).map((r, idx) =>
      idx > 5 && r.imagePreview && r.imagePreview.startsWith('data:')
        ? { ...r, imagePreview: undefined }
        : r
    );
    localStorage.setItem(RESCUES_KEY, JSON.stringify(compact));
  } catch {
    // ignore quota errors
  }
}

export function loadLocalSessions(): CrochetSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalSessions(sessions: CrochetSession[]): void {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions.slice(-100)));
  } catch {
    // ignore quota errors
  }
}

export function loadLocalSnapshots(): ProjectSnapshot[] {
  try {
    const raw = localStorage.getItem(SNAPSHOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalSnapshots(snapshots: ProjectSnapshot[]): void {
  try {
    // Keep up to 60 snapshots; keep inline photo previews only on the latest 8 with photos
    let photosKept = 0;
    const compact = snapshots.slice(0, 60).map((s) => {
      if (s.photoPreview && s.photoPreview.startsWith('data:')) {
        if (photosKept < 8) {
          photosKept++;
          return s;
        }
        return { ...s, photoPreview: undefined };
      }
      return s;
    });
    localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(compact));
  } catch {
    // ignore quota errors
  }
}

export async function syncUserProfile(lang: Language): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        displayName: (user.displayName || 'Crocheter').slice(0, 120),
        preferredLanguage: lang,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: user.uid,
        displayName: (user.displayName || 'Crocheter').slice(0, 120),
        preferredLanguage: lang,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchCloudProjects(uid: string): Promise<CrochetProject[]> {
  const path = `users/${uid}/projects`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        title: String(data.title || 'Project'),
        subtitle: String(data.subtitle || ''),
        skillLevel: (data.skillLevel === 'intermediate' || data.skillLevel === 'advanced'
          ? data.skillLevel
          : 'beginner') as CrochetProject['skillLevel'],
        hookSize: String(data.hookSize || '4.0 mm'),
        yarnWeight: String(data.yarnWeight || 'Cotton DK'),
        imageUrl: typeof data.imageUrl === 'string' && !data.imageUrl.startsWith('data:') ? data.imageUrl : undefined,
        sourceType: (data.sourceType || 'custom') as CrochetProject['sourceType'],
        sourceUrl: typeof data.sourceUrl === 'string' ? data.sourceUrl : undefined,
        materials: Array.isArray(data.materials) ? data.materials : [],
        glossary: Array.isArray(data.glossary) ? data.glossary : [],
        rows: readPatternRows(data.rows),
        sizeOptions: readSizeOptions(data.sizeOptions),
        currentRow: Number(data.currentRow || 1),
        currentStitch: Number(data.currentStitch || 0),
        completedRows: Array.isArray(data.completedRows) ? data.completedRows : [],
        totalStitchesLogged: Number(data.totalStitchesLogged || 0),
        rescuesCount: Number(data.rescuesCount || 0),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCloudProject(project: CrochetProject): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const projectId = safeId(project.id);
  const path = `users/${uid}/projects/${projectId}`;
  try {
    const safeRows = project.rows.slice(0, 80).map((r) => ({
      rowNumber: Math.max(1, Math.floor(r.rowNumber)),
      stitches: Math.max(1, Math.floor(r.stitches)),
      instruction: String(r.instruction || '').slice(0, 600),
      recoveryTip: String(r.recoveryTip || '').slice(0, 400),
      ...(r.abbreviationHint ? { abbreviationHint: String(r.abbreviationHint).slice(0, 120) } : {}),
      ...(typeof r.referencePage === 'number' &&
      Number.isInteger(r.referencePage) &&
      r.referencePage > 0
        ? { referencePage: Math.floor(r.referencePage) }
        : {}),
      ...(r.referencePhoto ? { referencePhoto: true } : {}),
      ...(r.referenceCaption ? { referenceCaption: String(r.referenceCaption).slice(0, 200) } : {}),
    }));
    const safeSizeOptions = Object.fromEntries(
      SIZE_KEYS.flatMap((size) => {
        const rows = project.sizeOptions?.[size];
        if (!rows?.length) return [];
        return [[
          size,
          rows.slice(0, 120).map((r) => ({
            rowNumber: Math.max(1, Math.floor(r.rowNumber)),
            stitches: Math.max(1, Math.floor(r.stitches)),
            instruction: String(r.instruction || '').slice(0, 1200),
            recoveryTip: String(r.recoveryTip || '').slice(0, 800),
            ...(r.abbreviationHint ? { abbreviationHint: String(r.abbreviationHint).slice(0, 240) } : {}),
            ...(typeof r.referencePage === 'number' &&
            Number.isInteger(r.referencePage) &&
            r.referencePage > 0
              ? { referencePage: Math.floor(r.referencePage) }
              : {}),
            ...(r.referencePhoto ? { referencePhoto: true } : {}),
            ...(r.referenceCaption ? { referenceCaption: String(r.referenceCaption).slice(0, 200) } : {}),
          })),
        ]];
      })
    );
    const ref = doc(db, 'users', uid, 'projects', projectId);
    const payload = {
      title: String(project.title || 'Project').slice(0, 160),
      subtitle: String(project.subtitle || '').slice(0, 400),
      skillLevel: project.skillLevel,
      hookSize: String(project.hookSize || '4.0 mm').slice(0, 40),
      yarnWeight: String(project.yarnWeight || 'Cotton DK').slice(0, 100),
      sourceType: project.sourceType,
      materials: project.materials.slice(0, 20).map((m) => String(m).slice(0, 160)),
      glossary: project.glossary.slice(0, 20).map((g) => ({
        abbr: String(g.abbr).slice(0, 24),
        name: String(g.name).slice(0, 80),
        description: String(g.description).slice(0, 240),
      })),
      rows: safeRows,
      sizeOptions: safeSizeOptions,
      currentRow: Math.max(1, Math.floor(project.currentRow)),
      currentStitch: Math.max(0, Math.floor(project.currentStitch)),
      completedRows: project.completedRows.slice(0, 80).map((n) => Math.max(1, Math.floor(n))),
      totalStitchesLogged: Math.max(0, Math.floor(project.totalStitchesLogged)),
      rescuesCount: Math.max(0, Math.floor(project.rescuesCount)),
      ...(project.imageUrl && !project.imageUrl.startsWith('data:')
        ? { imageUrl: project.imageUrl.slice(0, 500) }
        : {}),
      updatedAt: serverTimestamp(),
    };
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        ownerId: uid,
        id: projectId,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCloudProject(projectId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const safe = safeId(projectId);
  const path = `users/${uid}/projects/${safe}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'projects', safe));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchCloudRescues(uid: string): Promise<RescueReport[]> {
  const path = `users/${uid}/rescues`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        projectId: typeof data.projectId === 'string' ? data.projectId : undefined,
        projectTitle: typeof data.projectTitle === 'string' ? data.projectTitle : undefined,
        summary: String(data.summary || ''),
        confidenceLabel: String(data.confidenceLabel || ''),
        errors: Array.isArray(data.errors) ? data.errors : [],
        unravelPlan: data.unravelPlan || {
          rowsToUnravel: 0,
          stitchesToUnravel: 0,
          safeStopMarker: '',
          steps: [],
        },
        creativeTwists: Array.isArray(data.creativeTwists) ? data.creativeTwists : [],
        preventionTip: String(data.preventionTip || ''),
        language: (data.language === 'en' || data.language === 'uk' ? data.language : 'ru') as Language,
        createdAt: new Date().toISOString(),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCloudRescue(rescue: RescueReport): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const rescueId = safeId(rescue.id);
  const path = `users/${uid}/rescues/${rescueId}`;
  try {
    const ref = doc(db, 'users', uid, 'rescues', rescueId);
    const payload = {
      ...(rescue.projectId ? { projectId: safeId(rescue.projectId) } : {}),
      ...(rescue.projectTitle ? { projectTitle: String(rescue.projectTitle).slice(0, 160) } : {}),
      summary: String(rescue.summary || '').slice(0, 1000),
      confidenceLabel: String(rescue.confidenceLabel || '').slice(0, 200),
      errors: rescue.errors.slice(0, 10),
      unravelPlan: rescue.unravelPlan,
      creativeTwists: rescue.creativeTwists.slice(0, 8),
      preventionTip: String(rescue.preventionTip || '').slice(0, 600),
      language: rescue.language,
    };
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        ownerId: uid,
        id: rescueId,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCloudRescue(rescueId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const safe = safeId(rescueId);
  const path = `users/${uid}/rescues/${safe}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'rescues', safe));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
