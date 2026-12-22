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
  deleteCloudProject,
  deleteCloudRescue,
  fetchCloudProjects,
  fetchCloudRescues,
  loadLocalActiveProjectId,
  loadLocalLanguage,
  loadLocalProjects,
  loadLocalRescues,
  saveCloudProject,
  saveCloudRescue,
  saveLocalActiveProjectId,
  saveLocalLanguage,
  saveLocalProjects,
  saveLocalRescues,
  syncUserProfile,
} from './lib/storageService';
import type {
  AppView,
  CrochetProject,
  HistoryEntry,
  Language,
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
  const [undoStack, setUndoStack] = useState<Record<string, HistoryEntry[]>>({});

  // Firebase Auth & Sync state
  const [user, setUser] = useState<User | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);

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
            for (const cp of cloudProjects) merged.set(cp.id, cp);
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

  const handleAddProject = (project: CrochetProject) => {
    setProjects((prev) => [project, ...prev]);
    setActiveProjectId(project.id);
    if (auth.currentUser) {
      saveCloudProject(project).catch((err) => console.error(err));
    }
  };

  const handleDeleteProject = (id: string) => {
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
          scheduleCloudProjectSave(next);
          return next;
        })
      );
    }
    if (auth.currentUser) {
      saveCloudRescue(report).catch((err) => console.error(err));
    }
  };

  const handleDeleteRescue = (id: string) => {
    setRescues((prev) => prev.filter((r) => r.id !== id));
    if (auth.currentUser) {
      deleteCloudRescue(id).catch((err) => console.error(err));
    }
  };

  const handleCreateBlankProject = (
    title: string,
    rowsCount: number,
    stitchesPerRow: number
  ) => {
    const now = new Date().toISOString();
    const rows = Array.from({ length: Math.min(80, rowsCount) }, (_, idx) => ({
      rowNumber: idx + 1,
      stitches: stitchesPerRow,
      instruction: `${t.tracker.row} ${idx + 1}: ${stitchesPerRow} ${t.tracker.stitches}`,
      recoveryTip: t.rescue.subtitle,
    }));
    const project: CrochetProject = {
      id: `custom-${Date.now()}`,
      title,
      subtitle: `${rows.length} ${t.patterns.rowsCount} · ${stitchesPerRow} ${t.tracker.stitches}`,
      skillLevel: 'beginner',
      hookSize: '4.0 mm',
      yarnWeight: 'Cotton DK',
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
    setView('tracker');
  };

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
    <div className="min-h-screen bg-[#FFF7FA] text-[#1F0F17] flex flex-col">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-[56px] bg-white/95 backdrop-blur-md border-b border-[#F3C6DA]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line wordmark */}
          <button
            type="button"
            onClick={() => setView('tracker')}
            className="font-display text-lg font-extrabold tracking-tight text-[#E6006B] whitespace-nowrap shrink-0"
          >
            HookSync
          </button>

          {/* Zone 2: 4 single-line text nav links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#644052]"
          >
            {navItems.map((item) => {
              const active = view === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setView(item.key)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-[#E6006B] border-[#E6006B]'
                      : 'border-transparent hover:text-[#1F0F17]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary language selector */}
          <div className="flex items-center shrink-0">
            <label className="relative shrink-0 inline-flex items-center">
              <span className="sr-only">{t.common.language}</span>
              <select
                data-testid="language-select"
                aria-label={t.common.language}
                value={lang}
                onChange={(e) => handleLanguageChange(e.target.value as Language)}
                className="appearance-none min-h-[38px] pl-3.5 pr-8 rounded-xl bg-[#FFE8F1] text-[#B80055] text-xs font-bold tracking-wide cursor-pointer hover:bg-[#FFD6E6] transition"
              >
                {(['ru', 'uk', 'en'] as Language[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_CODES[code]} · {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
              <svg
                className="pointer-events-none w-3.5 h-3.5 text-[#B80055] absolute right-2.5"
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
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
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
          />
        )}

        {view === 'rescue' && (
          <RescueView
            t={t}
            lang={lang}
            projects={projects}
            rescues={rescues}
            onSaveRescue={handleSaveRescue}
            onDeleteRescue={handleDeleteRescue}
          />
        )}

        {view === 'patterns' && (
          <PatternsView
            t={t}
            lang={lang}
            projects={projects}
            onAddProject={handleAddProject}
            onDeleteProject={handleDeleteProject}
            onOpenInTracker={(id) => {
              setActiveProjectId(id);
              setView('tracker');
            }}
            onToggleRowDone={handleToggleRowDone}
          />
        )}

        {view === 'progress' && (
          <ProgressView
            t={t}
            projects={projects}
            rescues={rescues}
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
          className="fixed bottom-20 md:bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-xl bg-[#1F0F17] text-white px-4 py-2 text-xs font-medium shadow-lg"
        >
          <WifiOff className="w-4 h-4 text-[#FFD166]" />
          <span>{t.progress.offlineBanner}</span>
        </div>
      )}

      {/* Mobile Thumb-Zone Bottom Tab Bar (56px header + 64px nav = 120px <= 14.2% of 844px!) */}
      <nav
        aria-label="Mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[64px] bg-white/95 backdrop-blur-md border-t border-[#F3C6DA] grid grid-cols-4 items-center pb-safe"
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
                active ? 'text-[#E6006B]' : 'text-[#644052]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-semibold leading-none truncate max-w-[78px]">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
