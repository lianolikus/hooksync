import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  HeartPulse,
  TrendingUp,
  Waves,
  WifiOff,
} from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider, testConnection } from './firebase';
import {
  LANGUAGE_CODES,
  LANGUAGE_LABELS,
  TRANSLATIONS,
} from './lib/i18n';
import {
  createSampleRescueReport,
  createStarterProjects,
} from './lib/seedData';
import {
  decrementStitch,
  incrementStitch,
  jumpToRow,
} from './lib/stitchEngine';
import {
  createProjectSnapshot,
  restoreProjectFromSnapshot,
} from './lib/patternIntelligence';
import {
  deleteCloudProject,
  deleteCloudRescue,
  deletePatternSourceMedia,
  fetchCloudProjects,
  fetchCloudRescues,
  loadLocalActiveProjectId,
  loadLocalLanguage,
  loadLocalProjects,
  loadLocalRescues,
  loadLocalSessions,
  loadLocalSnapshots,
  saveCloudProject,
  saveCloudRescue,
  saveLocalActiveProjectId,
  saveLocalLanguage,
  saveLocalProjects,
  saveLocalRescues,
  saveLocalSessions,
  saveLocalSnapshots,
  syncUserProfile,
} from './lib/storageService';
import type {
  AppView,
  CrochetProject,
  CrochetSession,
  HistoryEntry,
  Language,
  ProjectSnapshot,
  ProjectSnapshotEvent,
  RescueReport,
} from './types/hooksync';
import { TrackerView } from './components/TrackerView';
import { RescueView } from './components/RescueView';
import { PatternsView } from './components/PatternsView';
import { ProgressView } from './components/ProgressView';
import { useOnlineStatus } from './hooks/useOnlineStatus';

export default function App() {
  const [lang, setLang] = useState<Language>(() => loadLocalLanguage());
  const [view, setView] = useState<AppView>('tracker');
  const [projects, setProjects] = useState<CrochetProject[]>(() => {
    const saved = loadLocalProjects();
    return saved && saved.length > 0 ? saved : createStarterProjects(loadLocalLanguage());
  });
  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    const savedId = loadLocalActiveProjectId();
    const savedList = loadLocalProjects();
    if (savedId && savedList?.some((p) => p.id === savedId)) return savedId;
    return savedList?.[0]?.id ?? 'starter-beanie';
  });
  const [rescues, setRescues] = useState<RescueReport[]>(() => {
    const saved = loadLocalRescues();
    return saved ?? [createSampleRescueReport(loadLocalLanguage())];
  });
  const [sessions, setSessions] = useState<CrochetSession[]>(() => loadLocalSessions());
  const [snapshots, setSnapshots] = useState<ProjectSnapshot[]>(() => loadLocalSnapshots());
  const [undoStack, setUndoStack] = useState<Record<string, HistoryEntry[]>>({});

  // Firebase Auth & Sync state
  const [user, setUser] = useState<User | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const [focusCounterKey, setFocusCounterKey] = useState(0);

  const isOnline = useOnlineStatus();
  const t = TRANSLATIONS[lang];

  // Update document lang & title
  useEffect(() => {
    document.documentElement.lang = lang;
    const titles: Record<Language, string> = {
      ru: 'HookSync — AI-помощник по спасению вязания и голосовой счётчик петель',
      uk: 'HookSync — AI-помічник з порятунку в’язання та голосовий лічильник петель',
      en: 'HookSync — AI Crochet Rescue & Hands-Free Stitch Counter',
    };
    document.title = titles[lang];
    saveLocalLanguage(lang);
  }, [lang]);

  // Persist local state
  useEffect(() => {
    saveLocalProjects(projects);
  }, [projects]);

  useEffect(() => {
    saveLocalActiveProjectId(activeProjectId);
  }, [activeProjectId]);

  useEffect(() => {
    saveLocalRescues(rescues);
  }, [rescues]);

  useEffect(() => {
    saveLocalSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveLocalSnapshots(snapshots);
  }, [snapshots]);

  // Startup Firestore connectivity check & Auth state listener
  useEffect(() => {
    testConnection();
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) return;
      setSyncing(true);
      setSyncError(null);
      try {
        await syncUserProfile(lang);
        const [cloudProjects, cloudRescues] = await Promise.all([
          fetchCloudProjects(nextUser.uid),
          fetchCloudRescues(nextUser.uid),
        ]);
        if (cloudProjects.length > 0) {
          setProjects((prev) => {
            const merged = new Map<string, CrochetProject>();
            for (const p of prev) merged.set(p.id, p);
            for (const cp of cloudProjects) {
              const local = merged.get(cp.id);
              merged.set(cp.id, {
                ...local,
                ...cp,
                imageUrl: cp.imageUrl ?? local?.imageUrl,
                sourceMediaKey: local?.sourceMediaKey,
                sourceMediaMimeType: local?.sourceMediaMimeType,
                sourceImageIsFinishedProduct: local?.sourceImageIsFinishedProduct,
                finishedProductPage: local?.finishedProductPage ?? cp.finishedProductPage,
              });
            }
            return Array.from(merged.values());
          });
        }
        if (cloudRescues.length > 0) {
          setRescues((prev) => {
            const merged = new Map<string, RescueReport>();
            for (const r of prev) merged.set(r.id, r);
            for (const cr of cloudRescues) merged.set(cr.id, cr);
            return Array.from(merged.values());
          });
        }
      } catch (err) {
        console.error('Cloud sync failed:', err);
        setSyncError(t.common.errorGeneric);
      } finally {
        setSyncing(false);
      }
    });
    return unsubscribe;
    // Intentionally run once on mount; language sync handled separately
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scheduleCloudProjectSave = useCallback(
    (project: CrochetProject) => {
      if (!auth.currentUser) return;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        saveCloudProject(project).catch((err) => {
          console.error('Project save error:', err);
        });
      }, 1200);
    },
    []
  );

  const activeProject =
    projects.find((p) => p.id === activeProjectId) ?? projects[0];

  const handleLanguageChange = (nextLang: Language) => {
    setLang(nextLang);
    // Keep starter card copy localized while preserving stitch/row progress
    const freshStarters = new Map(createStarterProjects(nextLang).map((p) => [p.id, p]));
    setProjects((prev) =>
      prev.map((p) => {
        const localized = freshStarters.get(p.id);
        if (!localized) return p;
        return {
          ...localized,
          currentRow: p.currentRow,
          currentStitch: p.currentStitch,
          completedRows: p.completedRows,
          totalStitchesLogged: p.totalStitchesLogged,
          rescuesCount: p.rescuesCount,
        };
      })
    );
    setRescues((prev) =>
      prev.map((r) =>
        r.id === 'sample-rescue-1'
          ? { ...createSampleRescueReport(nextLang), createdAt: r.createdAt }
          : r
      )
    );
    if (auth.currentUser) {
      syncUserProfile(nextLang).catch(() => {});
    }
  };

  const pushUndo = useCallback((project: CrochetProject) => {
    setUndoStack((prev) => ({
      ...prev,
      [project.id]: [
        ...(prev[project.id] ?? []).slice(-19),
        {
          row: project.currentRow,
          stitch: project.currentStitch,
          totalStitchesLogged: project.totalStitchesLogged,
        },
      ],
    }));
  }, []);

  const handleIncrementStitch = useCallback(
    (amount = 1) => {
      let rowCompleted = false;
      let prevRow = activeProject.currentRow;
      let newRow = activeProject.currentRow;

      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== activeProject.id) return p;
          pushUndo(p);
          const outcome = incrementStitch(p, amount);
          rowCompleted = outcome.rowCompleted;
          prevRow = p.currentRow;
          newRow = outcome.project.currentRow;
          scheduleCloudProjectSave(outcome.project);
          return outcome.project;
        })
      );
      return { rowCompleted, prevRow, newRow };
    },
    [activeProject, pushUndo, scheduleCloudProjectSave]
  );

  const handleDecrementStitch = useCallback(
    (amount = 1) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== activeProject.id) return p;
          pushUndo(p);
          const next = decrementStitch(p, amount);
          scheduleCloudProjectSave(next);
          return next;
        })
      );
    },
    [activeProject, pushUndo, scheduleCloudProjectSave]
  );

  const handleJumpToRow = useCallback(
    (rowNumber: number) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== activeProject.id) return p;
          pushUndo(p);
          const next = jumpToRow(p, rowNumber);
          scheduleCloudProjectSave(next);
          return next;
        })
      );
    },
    [activeProject, pushUndo, scheduleCloudProjectSave]
  );

  const handleUndo = useCallback(() => {
    const stack = undoStack[activeProject.id] ?? [];
    if (stack.length === 0) return;
    const last = stack[stack.length - 1];
    setUndoStack((prev) => ({
      ...prev,
      [activeProject.id]: stack.slice(0, -1),
    }));
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== activeProject.id) return p;
        const next = {
          ...p,
          currentRow: last.row,
          currentStitch: last.stitch,
          totalStitchesLogged: last.totalStitchesLogged,
          updatedAt: new Date().toISOString(),
        };
        scheduleCloudProjectSave(next);
        return next;
      })
    );
  }, [activeProject.id, undoStack, scheduleCloudProjectSave]);

  const recordSnapshot = useCallback(
    (
      project: CrochetProject,
      event: ProjectSnapshotEvent,
      options?: { label?: string; note?: string; gauge?: string; photoPreview?: string }
    ) => {
      const snap = createProjectSnapshot(project, event, options);
      setSnapshots((prev) => [snap, ...prev.slice(0, 59)]);
    },
    []
  );

  const handleAddProject = (project: CrochetProject) => {
    setProjects((prev) => [project, ...prev]);
    setActiveProjectId(project.id);
    recordSnapshot(project, 'created', { label: project.title });
    if (auth.currentUser) {
      saveCloudProject(project).catch((err) => console.error(err));
    }
  };

  const handleUpdateProject = useCallback(
    (updated: CrochetProject, event: ProjectSnapshotEvent = 'edited') => {
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      recordSnapshot(updated, event, { label: updated.subtitle });
      scheduleCloudProjectSave(updated);
    },
    [recordSnapshot, scheduleCloudProjectSave]
  );

  const handleSaveManualSnapshot = useCallback(
    (
      projectId: string,
      opts: { label?: string; note?: string; gauge?: string; photoPreview?: string }
    ) => {
      const proj = projects.find((p) => p.id === projectId);
      if (!proj) return;
      recordSnapshot(proj, 'manual', opts);
    },
    [projects, recordSnapshot]
  );

  const handleRestoreSnapshot = useCallback(
    (snapshot: ProjectSnapshot) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== snapshot.projectId) return p;
          // Auto-backup current state before rollback so nothing is lost
          const backup = createProjectSnapshot(p, 'restored', { label: `${p.title} (auto-backup)` });
          setSnapshots((oldSnaps) => [backup, ...oldSnaps.slice(0, 59)]);
          const next = restoreProjectFromSnapshot(p, snapshot);
          scheduleCloudProjectSave(next);
          return next;
        })
      );
    },
    [scheduleCloudProjectSave]
  );

  const handleDeleteSnapshot = useCallback((snapshotId: string) => {
    setSnapshots((prev) => prev.filter((s) => s.id !== snapshotId));
  }, []);

  const handleDeleteProject = (id: string) => {
    const projectToDelete = projects.find((project) => project.id === id);
    if (
      projects.length > 1 &&
      projectToDelete?.sourceMediaKey &&
      !projects.some((project) => project.id !== id && project.sourceMediaKey === projectToDelete.sourceMediaKey)
    ) {
      deletePatternSourceMedia(projectToDelete.sourceMediaKey, user?.uid ?? null).catch((err) => console.error(err));
    }
    setProjects((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((p) => p.id !== id);
      if (activeProjectId === id && next[0]) {
        setActiveProjectId(next[0].id);
      }
      return next;
    });
    if (auth.currentUser) {
      deleteCloudProject(id).catch((err) => console.error(err));
    }
  };

  const handleToggleRowDone = (projectId: string, rowNumber: number) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        const has = p.completedRows.includes(rowNumber);
        const completedRows = has
          ? p.completedRows.filter((r) => r !== rowNumber)
          : [...p.completedRows, rowNumber].sort((a, b) => a - b);
        const next = { ...p, completedRows, updatedAt: new Date().toISOString() };
        scheduleCloudProjectSave(next);
        return next;
      })
    );
  };

  const handleSaveRescue = (report: RescueReport) => {
    setRescues((prev) => {
      if (prev.some((r) => r.id === report.id)) return prev;
      return [report, ...prev];
    });
    if (report.projectId) {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== report.projectId) return p;
          const next = { ...p, rescuesCount: p.rescuesCount + 1, updatedAt: new Date().toISOString() };
          recordSnapshot(next, 'rescued', { label: report.summary.slice(0, 60), note: report.summary });
          scheduleCloudProjectSave(next);
          return next;
        })
      );
    }
    if (auth.currentUser) {
      saveCloudRescue(report).catch((err) => console.error(err));
    }
  };

  const handleUpdateRescue = (updated: RescueReport) => {
    setRescues((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const handleSaveSession = useCallback((session: CrochetSession) => {
    setSessions((prev) => [...prev.slice(-99), session]);
  }, []);

  const handleDeleteRescue = (id: string) => {
    setRescues((prev) => prev.filter((r) => r.id !== id));
    if (auth.currentUser) {
      deleteCloudRescue(id).catch((err) => console.error(err));
    }
  };

  const handleCreateBlankProject = (
    title: string,
    rowsCount: number,
    stitchesPerRow: number,
    hookSize = '4.0 mm',
    yarnWeight = 'Cotton DK'
  ) => {
    const now = new Date().toISOString();
    const safeRows = Math.max(1, Math.min(400, Math.round(rowsCount)));
    const safeStitches = Math.max(1, Math.min(500, Math.round(stitchesPerRow)));
    const rows = Array.from({ length: safeRows }, (_, idx) => ({
      rowNumber: idx + 1,
      stitches: safeStitches,
      instruction: `${t.tracker.row} ${idx + 1}: ${safeStitches} ${t.tracker.stitches}`,
      recoveryTip: t.rescue.subtitle,
    }));
    const project: CrochetProject = {
      id: `custom-${Date.now()}`,
      title,
      subtitle: `${rows.length} ${t.patterns.rowsCount} · ${safeStitches} ${t.tracker.stitches}`,
      skillLevel: 'beginner',
      hookSize,
      yarnWeight,
      sourceType: 'custom',
      materials: [],
      glossary: [],
      rows,
      currentRow: 1,
      currentStitch: 0,
      completedRows: [],
      totalStitchesLogged: 0,
      rescuesCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    handleAddProject(project);
    setFocusCounterKey(Date.now());
    setView('tracker');
  };

  const handleStartProject = useCallback(
    (id: string, resetProgress = false) => {
      if (resetProgress) {
        setProjects((prev) =>
          prev.map((p) => {
            if (p.id !== id) return p;
            const next: CrochetProject = {
              ...p,
              currentRow: 1,
              currentStitch: 0,
              completedRows: [],
              updatedAt: new Date().toISOString(),
            };
            scheduleCloudProjectSave(next);
            return next;
          })
        );
      }
      setActiveProjectId(id);
      setFocusCounterKey(Date.now());
      setView('tracker');
    },
    [scheduleCloudProjectSave]
  );

  const handleSignIn = async () => {
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setSyncError(t.progress.syncError);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const navItems: Array<{ key: AppView; label: string; icon: typeof Waves }> = [
    { key: 'tracker', label: t.nav.tracker, icon: Waves },
    { key: 'rescue', label: t.nav.rescue, icon: HeartPulse },
    { key: 'patterns', label: t.nav.patterns, icon: BookOpen },
    { key: 'progress', label: t.nav.progress, icon: TrendingUp },
  ];

  return (
    <div className="min-h-screen bg-[#0F0E13] text-[#F5F3F7] flex flex-col">
      {/* Header matching Variation 1 */}
      <header className="sticky top-0 z-30 h-[56px] md:h-[70px] bg-[#0F0E13]/92 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-[1600px] mx-auto h-full px-3 sm:px-6 lg:px-10 flex items-center justify-between gap-3 sm:gap-6">
          {/* Zone 1: Brand Badge + Wordmark */}
          <button
            type="button"
            onClick={() => setView('tracker')}
            className="flex items-center gap-2 sm:gap-3 whitespace-nowrap shrink-0 group cursor-pointer"
          >
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-[4px] bg-[#FF2E93] text-white grid place-items-center font-mono font-bold text-xs sm:text-sm shrink-0">
              H
            </span>
            <span className="font-display text-base sm:text-xl font-extrabold tracking-[-0.03em] text-white">
              HookSync
            </span>
          </button>

          {/* Zone 2: Desktop uppercase mono nav */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-8"
          >
            {navItems.map((item) => {
              const active = view === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setView(item.key)}
                  className={`relative py-2 font-mono text-xs uppercase tracking-[0.1em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#FF2E93] font-bold'
                      : 'text-[#F5F3F7]/65 hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#FF2E93] shadow-[0_0_12px_#FF2E93]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Language selector */}
          <div className="flex items-center shrink-0 min-w-0">
            <label className="relative shrink-0 inline-flex items-center">
              <span className="sr-only">{t.common.language}</span>
              <select
                data-testid="language-select"
                aria-label={t.common.language}
                value={lang}
                onChange={(e) => handleLanguageChange(e.target.value as Language)}
                className="appearance-none min-h-[36px] max-w-[148px] sm:max-w-none pl-2.5 pr-7 sm:pl-3.5 sm:pr-8 rounded-[6px] bg-[#1F1D2B] border border-white/[0.08] text-[#F5F3F7] font-mono text-[11px] sm:text-xs font-bold tracking-wide cursor-pointer hover:border-white/20 transition outline-none truncate"
              >
                {(['ru', 'uk', 'en'] as Language[]).map((code) => (
                  <option key={code} value={code} className="bg-[#1F1D2B] text-[#F5F3F7]">
                    {LANGUAGE_CODES[code]} · {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
              <svg
                className="pointer-events-none w-3 h-3 text-[#F5F3F7]/65 absolute right-2 sm:right-2.5"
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
            </label>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-8 pb-24 md:pb-12">
        {view === 'tracker' && activeProject && (
          <TrackerView
            t={t}
            lang={lang}
            projects={projects}
            activeProject={activeProject}
            onSelectProject={setActiveProjectId}
            onIncrementStitch={handleIncrementStitch}
            onDecrementStitch={handleDecrementStitch}
            onJumpToRow={handleJumpToRow}
            onUndo={handleUndo}
            onOpenRescue={() => setView('rescue')}
            onSaveSession={handleSaveSession}
            focusCounterKey={focusCounterKey}
          />
        )}

        {view === 'rescue' && (
          <RescueView
            t={t}
            lang={lang}
            projects={projects}
            rescues={rescues}
            onSaveRescue={handleSaveRescue}
            onUpdateRescue={handleUpdateRescue}
            onDeleteRescue={handleDeleteRescue}
          />
        )}

        {view === 'patterns' && (
          <PatternsView
            t={t}
            lang={lang}
            mediaOwnerId={user?.uid ?? null}
            projects={projects}
            snapshots={snapshots}
            onAddProject={handleAddProject}
            onUpdateProject={handleUpdateProject}
            onDeleteProject={handleDeleteProject}
            onStartProject={handleStartProject}
            onCreateFromEstimate={handleCreateBlankProject}
            onToggleRowDone={handleToggleRowDone}
            onSaveSnapshot={handleSaveManualSnapshot}
            onRestoreSnapshot={handleRestoreSnapshot}
            onDeleteSnapshot={handleDeleteSnapshot}
          />
        )}

        {view === 'progress' && (
          <ProgressView
            t={t}
            lang={lang}
            projects={projects}
            rescues={rescues}
            sessions={sessions}
            user={user}
            syncing={syncing}
            syncError={syncError}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onOpenProject={(id) => {
              setActiveProjectId(id);
              setView('tracker');
            }}
            onDeleteProject={handleDeleteProject}
            onCreateBlankProject={handleCreateBlankProject}
          />
        )}
      </main>

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-[6px] bg-[#1F1D2B] border border-white/[0.12] text-[#F5F3F7] px-4 py-2 font-mono text-xs shadow-lg"
        >
          <WifiOff className="w-4 h-4 text-[#00F5A0]" />
          <span>{t.progress.offlineBanner}</span>
        </div>
      )}

      {/* Mobile Thumb-Zone Bottom Tab Bar (56px header + 64px nav = 120px <= 14.2% of 844px) */}
      <nav
        aria-label="Mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[64px] bg-[#0F0E13]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-4 items-center pb-safe"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = view === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setView(item.key)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-[#FF2E93]' : 'text-[#F5F3F7]/60'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="font-mono text-[10px] uppercase tracking-[0.04em] font-bold leading-none truncate max-w-[78px]">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
