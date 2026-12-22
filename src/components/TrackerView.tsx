import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Mic,
  MicOff,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  Volume2,
  Waves,
} from 'lucide-react';
import { SPEECH_LOCALES, type Translations } from '../lib/i18n';
import { formatDuration } from '../lib/patternTools';
import {
  DEFAULT_ACOUSTIC_PROFILE,
  calibrateHookProfile,
  computeAdaptiveSpeechRate,
  computeProjectProgress,
  computeRemainingStitches,
  computeSpectralFeatures,
  computeStitchesPerMinute,
  detectHookPeak,
  getRowTargetStitches,
  type SpectralSample,
} from '../lib/stitchEngine';
import { parseVoiceCommand } from '../lib/voiceCommands';
import { HERO_IMAGE } from '../lib/seedData';
import type {
  ChatTurn,
  CrochetProject,
  CrochetSession,
  HookAcousticProfile,
  Language,
} from '../types/hooksync';

interface TrackerViewProps {
  t: Translations;
  lang: Language;
  projects: CrochetProject[];
  activeProject: CrochetProject;
  onSelectProject: (id: string) => void;
  onIncrementStitch: (amount?: number) => { rowCompleted: boolean; newRow: number; prevRow: number };
  onDecrementStitch: (amount?: number) => void;
  onJumpToRow: (row: number) => void;
  onUndo: () => void;
  onOpenRescue: () => void;
  onSaveSession?: (session: CrochetSession) => void;
  focusCounterKey?: number;
}

export const TrackerView: React.FC<TrackerViewProps> = ({
  t,
  lang,
  projects,
  activeProject,
  onSelectProject,
  onIncrementStitch,
  onDecrementStitch,
  onJumpToRow,
  onUndo,
  onOpenRescue,
  onSaveSession,
  focusCounterKey = 0,
}) => {
  const [heroError, setHeroError] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [sensitivity, setSensitivity] = useState(62);
  const [signalLevel, setSignalLevel] = useState(0);
  const [profile, setProfile] = useState<HookAcousticProfile>(DEFAULT_ACOUSTIC_PROFILE);
  const [calibrating, setCalibrating] = useState(false);
  const [calibrationLeft, setCalibrationLeft] = useState(0);
  const [clickTimestamps, setClickTimestamps] = useState<number[]>([]);
  const [speedOffset, setSpeedOffset] = useState(0);
  const [pulseFlash, setPulseFlash] = useState(false);

  // Voice command coach state (multi-turn)
  const [voiceListening, setVoiceListening] = useState(false);
  const [commandInput, setCommandInput] = useState('');
  const [chatHistory, setChatHistory] = useState<ChatTurn[]>([]);
  const [voiceBusy, setVoiceBusy] = useState(false);

  // Crochet session timer state
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [sessionStitches, setSessionStitches] = useState(0);
  const [sessionSavedFlash, setSessionSavedFlash] = useState(false);
  const timerRunningRef = useRef(false);
  const chatHistoryRef = useRef<ChatTurn[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastPeakRef = useRef(0);
  const calibrationSamplesRef = useRef<SpectralSample[]>([]);
  const profileRef = useRef(profile);
  const calibratingRef = useRef(calibrating);
  const sensitivityRef = useRef(sensitivity);
  const activeProjectRef = useRef(activeProject);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const liveSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    activeProjectRef.current = activeProject;
  }, [activeProject]);
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);
  useEffect(() => {
    calibratingRef.current = calibrating;
  }, [calibrating]);
  useEffect(() => {
    sensitivityRef.current = sensitivity;
  }, [sensitivity]);
  useEffect(() => {
    timerRunningRef.current = timerRunning;
  }, [timerRunning]);
  useEffect(() => {
    chatHistoryRef.current = chatHistory;
  }, [chatHistory]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (focusCounterKey > 0) {
      window.requestAnimationFrame(() => {
        liveSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, [focusCounterKey]);

  const progress = useMemo(() => computeProjectProgress(activeProject), [activeProject]);
  const remaining = computeRemainingStitches(activeProject);
  const rowTarget = getRowTargetStitches(activeProject, activeProject.currentRow);
  const currentRowObj =
    activeProject.rows.find((r) => r.rowNumber === activeProject.currentRow) ??
    activeProject.rows[0];
  const spm = useMemo(() => computeStitchesPerMinute(clickTimestamps), [clickTimestamps]);
  const adaptiveRate = useMemo(
    () => computeAdaptiveSpeechRate(spm, speedOffset),
    [spm, speedOffset]
  );

  const speak = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = SPEECH_LOCALES[lang];
        utter.rate = adaptiveRate;
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore TTS unsupported environments
      }
    },
    [lang, adaptiveRate]
  );

  const recordStitchEvent = useCallback(
    (amount = 1) => {
      const now = Date.now();
      setClickTimestamps((prev) => [...prev.slice(-24), now]);
      if (timerRunningRef.current) {
        setSessionStitches((s) => s + amount);
      }
      setPulseFlash(true);
      window.setTimeout(() => setPulseFlash(false), 180);
      const cur = activeProjectRef.current;
      const target = getRowTargetStitches(cur, cur.currentRow);
      if (cur.currentStitch + amount >= target) {
        const hasNext = cur.currentRow < cur.rows.length;
        activeProjectRef.current = {
          ...cur,
          currentRow: hasNext ? cur.currentRow + 1 : cur.currentRow,
          currentStitch: hasNext ? 0 : target,
        };
      } else {
        activeProjectRef.current = {
          ...cur,
          currentStitch: cur.currentStitch + amount,
        };
      }
      const outcome = onIncrementStitch(amount);
      if (outcome.rowCompleted) {
        speak(t.tracker.spokenRowComplete(outcome.prevRow));
      }
    },
    [onIncrementStitch, speak, t.tracker]
  );

  const handleSaveSession = () => {
    if (timerSeconds < 1 && sessionStitches < 1) return;
    const dur = Math.max(1, timerSeconds);
    const avgSpm = Math.round((sessionStitches / (dur / 60)) * 10) / 10;
    const sess: CrochetSession = {
      id: `sess-${Date.now()}`,
      projectId: activeProject.id,
      projectTitle: activeProject.title,
      durationSec: dur,
      stitchesLogged: sessionStitches,
      avgSpm,
      endedAt: new Date().toISOString(),
    };
    onSaveSession?.(sess);
    setTimerRunning(false);
    setTimerSeconds(0);
    setSessionStitches(0);
    setSessionSavedFlash(true);
    window.setTimeout(() => setSessionSavedFlash(false), 2400);
  };

  const stopMicrophone = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicActive(false);
    setCalibrating(false);
    setSignalLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      stopMicrophone();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, [stopMicrophone]);

  const drawIdleWave = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0B0A10';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255, 46, 147, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x < w; x += 6) {
      const y = h / 2 + Math.sin(x * 0.045) * 8 + Math.sin(x * 0.015) * 4;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }, []);

  useEffect(() => {
    if (!micActive) drawIdleWave();
  }, [micActive, drawIdleWave]);

  const startMicrophone = async () => {
    setMicError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError(t.tracker.micUnsupported);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.55;
      source.connect(analyser);

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      setMicActive(true);

      const loop = () => {
        if (!audioCtxRef.current) return;
        analyser.getByteFrequencyData(freqData);
        const sample = computeSpectralFeatures(freqData, ctx.sampleRate);
        const pct = Math.min(100, Math.round(sample.rmsEnergy * 260));
        setSignalLevel(pct);

        const canvas = canvasRef.current;
        if (canvas) {
          const cctx = canvas.getContext('2d');
          if (cctx) {
            const w = canvas.width;
            const h = canvas.height;
            cctx.clearRect(0, 0, w, h);
            cctx.fillStyle = '#0B0A10';
            cctx.fillRect(0, 0, w, h);
            const bars = 40;
            const step = Math.floor(freqData.length / bars);
            const barW = w / bars;
            for (let i = 0; i < bars; i++) {
              const mag = freqData[i * step] / 255;
              const bh = Math.max(4, mag * (h - 16));
              cctx.fillStyle = mag > 0.45 ? '#00F5A0' : '#FF2E93';
              cctx.fillRect(i * barW + 2, (h - bh) / 2, Math.max(3, barW - 4), bh);
            }
          }
        }

        const nowMs = Date.now();
        if (calibratingRef.current) {
          if (sample.rmsEnergy > 0.08 && nowMs - lastPeakRef.current > 460) {
            lastPeakRef.current = nowMs;
            calibrationSamplesRef.current.push(sample);
            const left = Math.max(0, 5 - calibrationSamplesRef.current.length);
            setCalibrationLeft(left);
            if (calibrationSamplesRef.current.length >= 5) {
              const tuned = calibrateHookProfile(calibrationSamplesRef.current, 0.03);
              setProfile(tuned);
              setCalibrating(false);
              calibrationSamplesRef.current = [];
            }
          }
        } else if (
          detectHookPeak(sample, profileRef.current, sensitivityRef.current, lastPeakRef.current, nowMs)
        ) {
          lastPeakRef.current = nowMs;
          recordStitchEvent(1);
        }

        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch {
      setMicError(t.tracker.micError);
      stopMicrophone();
    }
  };

  const handleStartCalibration = async () => {
    calibrationSamplesRef.current = [];
    setCalibrationLeft(5);
    setCalibrating(true);
    if (!micActive) {
      await startMicrophone();
    }
  };

  const handleSimulateHookClick = () => {
    const now = Date.now();
    if (calibrating) {
      calibrationSamplesRef.current.push({ rmsEnergy: 0.21, centroidHz: 2450 });
      const left = Math.max(0, 5 - calibrationSamplesRef.current.length);
      setCalibrationLeft(left);
      setSignalLevel(72);
      window.setTimeout(() => setSignalLevel(0), 200);
      if (calibrationSamplesRef.current.length >= 5) {
        setProfile(calibrateHookProfile(calibrationSamplesRef.current, 0.03));
        setCalibrating(false);
        calibrationSamplesRef.current = [];
      }
      return;
    }
    lastPeakRef.current = now;
    setSignalLevel(78);
    window.setTimeout(() => setSignalLevel(0), 180);
    recordStitchEvent(1);
  };

  const pushChatTurn = useCallback((role: 'user' | 'assistant', text: string) => {
    const turn: ChatTurn = {
      id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role,
      text,
      createdAt: new Date().toISOString(),
    };
    setChatHistory((prev) => [...prev.slice(-19), turn]);
  }, []);

  const runVoiceCommand = useCallback(
    async (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;
      const priorHistory = chatHistoryRef.current.slice(-8).map((c) => ({
        role: c.role,
        text: c.text,
      }));
      pushChatTurn('user', cleaned);
      const liveProj = activeProjectRef.current;
      const liveRemaining = computeRemainingStitches(liveProj);
      const liveRowObj =
        liveProj.rows.find((r) => r.rowNumber === liveProj.currentRow) ?? liveProj.rows[0];
      const action = parseVoiceCommand(cleaned);
      let reply = '';

      switch (action.type) {
        case 'START_ROW': {
          onJumpToRow(action.row);
          const safeRow = Math.max(1, Math.min(liveProj.rows.length, action.row));
          const targetRow = liveProj.rows.find((r) => r.rowNumber === safeRow);
          activeProjectRef.current = { ...liveProj, currentRow: safeRow, currentStitch: 0 };
          reply = t.tracker.spokenRowStart(safeRow, targetRow?.instruction ?? '');
          break;
        }
        case 'NEXT_ROW': {
          const nextR = Math.min(liveProj.rows.length, liveProj.currentRow + 1);
          onJumpToRow(nextR);
          activeProjectRef.current = { ...liveProj, currentRow: nextR, currentStitch: 0 };
          reply = t.tracker.spokenNextRow(nextR);
          break;
        }
        case 'PREV_ROW': {
          const prevR = Math.max(1, liveProj.currentRow - 1);
          onJumpToRow(prevR);
          activeProjectRef.current = { ...liveProj, currentRow: prevR, currentStitch: 0 };
          reply = t.tracker.spokenNextRow(prevR);
          break;
        }
        case 'STITCHES_LEFT': {
          reply = t.tracker.spokenRemaining(liveRemaining, liveProj.currentRow);
          break;
        }
        case 'READ_INSTRUCTION': {
          reply = t.tracker.spokenRowStart(
            liveProj.currentRow,
            liveRowObj?.instruction ?? ''
          );
          break;
        }
        case 'INCREMENT_STITCH': {
          recordStitchEvent(action.amount);
          reply = `+${action.amount} ${t.tracker.stitches}`;
          break;
        }
        case 'DECREMENT_STITCH': {
          onDecrementStitch(action.amount);
          activeProjectRef.current = {
            ...liveProj,
            currentStitch: Math.max(0, liveProj.currentStitch - action.amount),
          };
          reply = `-${action.amount} ${t.tracker.stitches}`;
          break;
        }
        case 'UNDO': {
          onUndo();
          reply = t.tracker.spokenUndo;
          break;
        }
        case 'PAUSE': {
          stopMicrophone();
          reply = t.tracker.spokenPaused;
          break;
        }
        case 'RESUME': {
          reply = t.tracker.spokenResumed;
          break;
        }
        case 'FASTER': {
          setSpeedOffset((o) => Math.min(0.4, Number((o + 0.1).toFixed(2))));
          reply = t.tracker.spokenFaster;
          break;
        }
        case 'SLOWER': {
          setSpeedOffset((o) => Math.max(-0.3, Number((o - 0.1).toFixed(2))));
          reply = t.tracker.spokenSlower;
          break;
        }
        case 'OPEN_RESCUE': {
          onOpenRescue();
          return;
        }
        case 'UNKNOWN': {
          setVoiceBusy(true);
          try {
            const resp = await fetch('/api/voice/ask', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                question: cleaned,
                projectTitle: liveProj.title,
                currentRow: liveProj.currentRow,
                currentStitch: liveProj.currentStitch,
                rowInstruction: liveRowObj?.instruction,
                history: priorHistory,
                language: lang,
              }),
            });
            const data = await resp.json();
            if (!resp.ok) {
              pushChatTurn('assistant', data.error || t.common.errorGeneric);
            } else {
              pushChatTurn('assistant', data.reply);
              speak(data.reply);
            }
          } catch {
            pushChatTurn('assistant', t.common.errorGeneric);
          } finally {
            setVoiceBusy(false);
          }
          return;
        }
      }

      if (reply) {
        pushChatTurn('assistant', reply);
        speak(reply);
      }
    },
    [
      lang,
      onDecrementStitch,
      onJumpToRow,
      onOpenRescue,
      onUndo,
      pushChatTurn,
      recordStitchEvent,
      speak,
      stopMicrophone,
      t,
    ]
  );

  const toggleVoiceListen = () => {
    if (voiceListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setVoiceListening(false);
      return;
    }
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;

    if (!SpeechRec) {
      pushChatTurn('assistant', t.tracker.micUnsupported);
      return;
    }
    const rec = new SpeechRec();
    rec.lang = SPEECH_LOCALES[lang];
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        runVoiceCommand(transcript);
      }
    };
    rec.onerror = () => setVoiceListening(false);
    rec.onend = () => setVoiceListening(false);
    recognitionRef.current = rec;
    setVoiceListening(true);
    rec.start();
  };

  // SVG progress ring math
  const ringRadius = 74;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - progress.rowPercent / 100);

  return (
    <div className="space-y-6">
      {/* Bold Obsidian Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch border-b border-white/[0.08] pb-6">
        <div className="lg:col-span-7 bg-gradient-to-br from-[#1E1022] via-[#19111E] to-[#16151E] border border-[#FF2E93]/35 text-white rounded-[10px] p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <h1 className="font-display text-2xl sm:text-3xl lg:text-[38px] font-extrabold leading-[1.08] tracking-[-0.04em] text-white">
              {t.hero.title}
            </h1>
            <p className="text-sm sm:text-[15px] text-[#F5F3F7]/70 max-w-xl leading-relaxed">
              {t.hero.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => liveSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[4px] bg-[#FF2E93] text-white font-mono text-xs font-bold uppercase tracking-[0.06em] hover:bg-[#E01F7D] active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Waves className="w-4 h-4 shrink-0" />
              <span>{t.hero.primaryCta}</span>
            </button>
            <button
              type="button"
              onClick={onOpenRescue}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[4px] bg-[#FF2E93]/10 border border-[#FF2E93] text-white font-mono text-xs font-bold uppercase tracking-[0.06em] hover:bg-[#FF2E93]/25 active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{t.hero.secondaryCta}</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-[10px] overflow-hidden border border-white/[0.08] bg-[#16151E] min-h-[210px] lg:max-h-[290px]">
          {!heroError ? (
            <img
              src={HERO_IMAGE}
              alt="HookSync pink yarn skeins and rose-gold crochet hook"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="w-full h-full object-cover lg:h-full brightness-90 contrast-105"
            />
          ) : (
            <div className="w-full h-full min-h-[210px] flex items-center justify-center bg-gradient-to-br from-[#1A1320] to-[#2B1228] text-[#FF2E93] font-display font-bold text-xl">
              HookSync
            </div>
          )}
        </div>
      </section>

      {/* Main Live Tracker Workspace */}
      <section ref={liveSectionRef} className="scroll-mt-20 md:scroll-mt-24 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Counter & Step-by-Step Row */}
        <div className="lg:col-span-7 bg-[#16151E] border border-white/[0.08] rounded-[10px] p-6 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#F5F3F7]/60">
                {t.tracker.activeProject}
              </p>
              <h2 className="font-display text-xl font-bold text-white truncate mt-0.5">
                {activeProject.title}
              </h2>
            </div>
            <label className="relative shrink-0 inline-flex items-center">
              <span className="sr-only">{t.tracker.changeProject}</span>
              <select
                value={activeProject.id}
                onChange={(e) => onSelectProject(e.target.value)}
                className="appearance-none min-h-[40px] max-w-[260px] rounded-[6px] border border-white/[0.08] bg-[#1F1D2B] pl-3.5 pr-9 py-2 text-sm font-medium text-white focus:border-[#FF2E93] outline-none cursor-pointer"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#1F1D2B] text-white">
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
            </label>
          </div>

          {/* Ring & Big Counter */}
          <div className="flex flex-col sm:flex-row items-center gap-8 py-2">
            <div className="relative w-[176px] h-[176px] shrink-0 flex items-center justify-center">
              <svg
                className={`w-full h-full -rotate-90 transition-transform duration-150 ${
                  pulseFlash ? 'scale-105' : 'scale-100'
                }`}
                viewBox="0 0 176 176"
                aria-hidden="true"
              >
                <circle
                  cx="88"
                  cy="88"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="12"
                />
                <circle
                  cx="88"
                  cy="88"
                  r={ringRadius}
                  fill="none"
                  stroke="#FF2E93"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  className="transition-[stroke-dashoffset] duration-200 drop-shadow-[0_0_10px_rgba(255,46,147,0.55)]"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span
                  data-testid="stitch-count"
                  className="font-mono text-4xl font-bold text-white tabular-nums [text-shadow:0_0_16px_rgba(255,46,147,0.35)]"
                >
                  {activeProject.currentStitch}
                </span>
                <span className="font-mono text-[11px] text-[#F5F3F7]/65 tabular-nums mt-0.5">
                  {t.tracker.of} {rowTarget} {t.tracker.stitches}
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div
                  data-testid="row-indicator"
                  className="font-display text-2xl font-bold text-white tabular-nums"
                >
                  {t.tracker.row} {activeProject.currentRow}{' '}
                  <span className="text-base font-normal text-[#F5F3F7]/60">
                    {t.tracker.of} {activeProject.rows.length}
                  </span>
                </div>
                <span className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-[#FF2E93] tabular-nums">
                  {remaining} {t.tracker.left}
                </span>
              </div>

              <div className="font-mono text-[11px] text-[#F5F3F7]/65 flex flex-wrap items-center gap-2 tabular-nums">
                <span>{t.common.hook}: {activeProject.hookSize}</span>
                <span aria-hidden="true">·</span>
                <span>{activeProject.yarnWeight}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#00F5A0]">{progress.percent}%</span>
              </div>

              {/* Primary Tactile Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => recordStitchEvent(1)}
                  className="col-span-2 min-h-[50px] rounded-[6px] bg-[#FF2E93] text-white font-mono text-xs font-bold uppercase tracking-[0.06em] flex items-center justify-center gap-2 hover:bg-[#E01F7D] active:scale-[0.98] transition shadow-[0_0_20px_rgba(255,46,147,0.22)] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.tracker.plusStitch}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDecrementStitch(1)}
                  aria-label={t.tracker.minusStitch}
                  className="min-h-[50px] rounded-[6px] bg-[#1F1D2B] border border-white/[0.08] text-white font-mono text-xs font-bold flex items-center justify-center gap-1 hover:border-white/25 active:scale-[0.98] transition cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                  <span>{t.tracker.minusStitch}</span>
                </button>
                <button
                  type="button"
                  onClick={onUndo}
                  aria-label={t.tracker.undo}
                  className="min-h-[50px] rounded-[6px] bg-[#1F1D2B] border border-white/[0.08] text-[#F5F3F7]/80 font-mono text-xs font-bold flex items-center justify-center gap-1 hover:border-[#FF2E93]/50 hover:text-[#FF2E93] active:scale-[0.98] transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onJumpToRow(activeProject.currentRow - 1)}
                  disabled={activeProject.currentRow <= 1}
                  className="inline-flex items-center gap-1 min-h-[40px] px-3.5 rounded-[4px] border border-white/[0.08] bg-[#111018] font-mono text-[11px] font-bold uppercase tracking-[0.04em] text-[#F5F3F7]/85 disabled:opacity-35 hover:border-white/25 transition whitespace-nowrap cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>{t.tracker.prevRow}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToRow(activeProject.currentRow + 1)}
                  disabled={activeProject.currentRow >= activeProject.rows.length}
                  className="inline-flex items-center gap-1 min-h-[40px] px-3.5 rounded-[4px] border border-white/[0.08] bg-[#111018] font-mono text-[11px] font-bold uppercase tracking-[0.04em] text-[#F5F3F7]/85 disabled:opacity-35 hover:border-white/25 transition whitespace-nowrap cursor-pointer"
                >
                  <span>{t.tracker.nextRow}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleSimulateHookClick}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-[4px] bg-[#FF2E93]/10 border border-[#FF2E93] text-white font-mono text-[11px] font-bold uppercase tracking-[0.04em] hover:bg-[#FF2E93]/25 transition whitespace-nowrap cursor-pointer"
                >
                  <Waves className="w-3.5 h-3.5 text-[#FF2E93]" />
                  <span>{t.tracker.simulateClick}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Crochet Session Timer Strip */}
          <div
            data-testid="session-timer-strip"
            className="rounded-[8px] bg-[#111018] border border-white/[0.08] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Clock className={`w-4 h-4 shrink-0 ${timerRunning ? 'text-[#00F5A0]' : 'text-[#FF2E93]'}`} />
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 font-mono tabular-nums">
                <span className="text-[11px] uppercase tracking-[0.08em] text-[#F5F3F7]/60">
                  {t.tracker.timerTitle}
                </span>
                <span
                  data-testid="session-timer-readout"
                  className="text-lg font-bold text-white"
                >
                  {formatDuration(timerSeconds)}
                </span>
                <span className="text-[11px] text-[#00F5A0]">
                  {sessionStitches} {t.tracker.timerStitchesLabel}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="session-timer-toggle"
                onClick={() => setTimerRunning((r) => !r)}
                className={`min-h-[36px] px-3.5 rounded-[4px] font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-1.5 transition cursor-pointer ${
                  timerRunning
                    ? 'bg-white text-[#0F0E13]'
                    : 'bg-[#00F5A0]/15 border border-[#00F5A0] text-[#00F5A0] hover:bg-[#00F5A0]/25'
                }`}
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{timerRunning ? t.tracker.timerPause : t.tracker.timerStart}</span>
              </button>
              <button
                type="button"
                data-testid="session-timer-save"
                disabled={timerSeconds < 1 && sessionStitches < 1}
                onClick={handleSaveSession}
                className="min-h-[36px] px-3.5 rounded-[4px] bg-[#FF2E93] text-white font-mono text-[11px] font-bold uppercase tracking-[0.05em] inline-flex items-center gap-1.5 hover:bg-[#E01F7D] disabled:opacity-40 transition cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{sessionSavedFlash ? t.tracker.timerSaved : t.tracker.timerSave}</span>
              </button>
              {(timerSeconds > 0 || sessionStitches > 0) && (
                <button
                  type="button"
                  aria-label={t.tracker.timerReset}
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSeconds(0);
                    setSessionStitches(0);
                  }}
                  className="w-9 h-9 rounded-[4px] border border-white/[0.1] text-[#F5F3F7]/65 hover:text-white grid place-items-center cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Current Row Instruction + Rescue Tip */}
          {currentRowObj && (
            <div className="rounded-[8px] bg-[#111018] border border-white/[0.08] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-white">
                  {t.tracker.currentStepTitle} · {t.tracker.row} {currentRowObj.rowNumber}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    speak(t.tracker.spokenRowStart(currentRowObj.rowNumber, currentRowObj.instruction))
                  }
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-[4px] bg-[#1F1D2B] border border-white/[0.08] font-mono text-[11px] font-bold uppercase tracking-[0.04em] text-[#F5F3F7] hover:border-[#FF2E93] hover:text-[#FF2E93] transition whitespace-nowrap cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{t.tracker.voiceReadRow}</span>
                </button>
              </div>
              <p className="text-[15px] text-[#F5F3F7] leading-relaxed">
                {currentRowObj.instruction}
              </p>
              <div className="pt-2.5 border-t border-white/[0.08] text-sm text-[#F5F3F7]/70 leading-relaxed">
                <span className="font-mono text-xs font-bold uppercase tracking-[0.05em] text-[#FF2E93]">
                  {t.tracker.recoveryTipLabel}:{' '}
                </span>
                {currentRowObj.recoveryTip}
              </div>
            </div>
          )}
        </div>

        {/* Right: Acoustic Hook Signature & Voice Coach */}
        <div className="lg:col-span-5 space-y-5">
          {/* Acoustic Sound Engine */}
          <div className="bg-[#16151E] border border-white/[0.08] rounded-[10px] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-white">
                  {t.tracker.audioTitle}
                </h2>
                <p className="text-xs text-[#F5F3F7]/65 leading-relaxed">
                  {t.tracker.audioSubtitle}
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-[#00F5A0] whitespace-nowrap shrink-0 tabular-nums">
                {spm} {t.tracker.spmUnit}
              </span>
            </div>

            <div className="rounded-[6px] overflow-hidden border border-white/[0.08] bg-[#0B0A10]">
              <canvas
                ref={canvasRef}
                data-testid="acoustic-canvas"
                width={480}
                height={96}
                className="w-full h-[96px] block"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#F5F3F7]/65">
              <span>
                {profile.calibrated ? t.tracker.calibrated : t.tracker.notCalibrated}
                {calibrating ? ` · ${t.tracker.calibrateProgress} ${calibrationLeft}` : ''}
              </span>
              <span className="tabular-nums">
                {t.tracker.energyLabel}: {signalLevel}%
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={micActive ? stopMicrophone : startMicrophone}
                className={`min-h-[42px] px-4 rounded-[4px] font-mono text-xs font-bold uppercase tracking-[0.05em] flex items-center justify-center gap-2 transition whitespace-nowrap cursor-pointer ${
                  micActive
                    ? 'bg-white text-[#0F0E13] hover:bg-[#F5F3F7]/90'
                    : 'bg-[#FF2E93] text-white hover:bg-[#E01F7D]'
                }`}
              >
                {micActive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{micActive ? t.tracker.micStop : t.tracker.micStart}</span>
              </button>
              <button
                type="button"
                onClick={handleStartCalibration}
                className="min-h-[42px] px-4 rounded-[4px] bg-[#FF2E93]/10 border border-[#FF2E93] text-white font-mono text-xs font-bold uppercase tracking-[0.05em] hover:bg-[#FF2E93]/25 transition whitespace-nowrap cursor-pointer"
              >
                {t.tracker.calibrateStart}
              </button>
            </div>

            <label className="block space-y-1.5">
              <div className="flex justify-between font-mono text-[11px] uppercase tracking-[0.06em] text-[#F5F3F7]/65">
                <span>{t.tracker.sensitivity}</span>
                <span className="tabular-nums text-white">{sensitivity}%</span>
              </div>
              <input
                type="range"
                min={15}
                max={95}
                value={sensitivity}
                onChange={(e) => setSensitivity(Number(e.target.value))}
                className="w-full accent-[#FF2E93] cursor-pointer"
              />
            </label>

            {micError && (
              <p
                role="alert"
                className="text-xs text-[#FF85A1] bg-[#FF2E93]/10 border border-[#FF2E93]/30 rounded-[4px] p-3"
              >
                {micError}
              </p>
            )}
          </div>

          {/* Voice Command Coach */}
          <div className="bg-[#16151E] border border-white/[0.08] rounded-[10px] p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-white">
                  {t.tracker.voiceTitle}
                </h2>
                <p className="text-xs text-[#F5F3F7]/65 leading-relaxed">
                  {t.tracker.voiceSubtitle}
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-[#00F5A0] tabular-nums whitespace-nowrap shrink-0">
                {adaptiveRate.toFixed(2)}×
              </span>
            </div>

            <button
              type="button"
              onClick={toggleVoiceListen}
              className={`w-full min-h-[44px] rounded-[4px] font-mono text-xs font-bold uppercase tracking-[0.05em] flex items-center justify-center gap-2 transition cursor-pointer ${
                voiceListening
                  ? 'bg-white text-[#0F0E13]'
                  : 'bg-[#FF2E93]/15 border border-[#FF2E93] text-white hover:bg-[#FF2E93]/25'
              }`}
            >
              {voiceListening ? <MicOff className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{voiceListening ? t.tracker.voiceStop : t.tracker.voiceListen}</span>
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!commandInput.trim()) return;
                runVoiceCommand(commandInput);
                setCommandInput('');
              }}
              className="flex gap-2"
            >
              <label className="sr-only" htmlFor="voice-cmd-input">
                {t.tracker.voicePlaceholder}
              </label>
              <input
                id="voice-cmd-input"
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder={t.tracker.voicePlaceholder}
                className="flex-1 min-w-0 min-h-[40px] rounded-[4px] border border-white/[0.08] bg-[#1A1824] px-3 text-sm text-white placeholder:text-[#F5F3F7]/35 focus:border-[#FF2E93] outline-none"
              />
              <button
                type="submit"
                disabled={voiceBusy || !commandInput.trim()}
                aria-label={t.tracker.voiceSend}
                className="min-h-[40px] min-w-[40px] px-3.5 rounded-[4px] bg-[#FF2E93] text-white font-mono text-xs font-bold flex items-center justify-center hover:bg-[#E01F7D] disabled:opacity-40 transition shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#F5F3F7]/60">
                {t.tracker.quickCommandsLabel}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {t.tracker.quickCommands.map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => runVoiceCommand(cmd)}
                    className="min-h-[34px] px-2.5 py-1 rounded-[4px] bg-[#1F1D2B] border border-white/[0.08] text-xs text-[#F5F3F7]/80 hover:border-[#FF2E93] hover:text-white transition text-left cursor-pointer"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
            </div>

            {(chatHistory.length > 0 || voiceBusy) && (
              <div
                data-testid="voice-chat-thread"
                className="rounded-[6px] bg-[#111018] border border-white/[0.08] p-3.5 space-y-2.5 text-sm"
              >
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/[0.06]">
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#F5F3F7]/55">
                    {t.tracker.voiceTitle} · {chatHistory.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setChatHistory([])}
                    className="font-mono text-[10px] uppercase text-[#F5F3F7]/55 hover:text-[#FF2E93] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{t.tracker.clearChat}</span>
                  </button>
                </div>
                <div className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
                  {chatHistory.map((turn) => (
                    <div
                      key={turn.id}
                      className={`rounded-[5px] px-3 py-2 border text-xs leading-relaxed ${
                        turn.role === 'user'
                          ? 'bg-[#1F1D2B] border-white/[0.1] text-white ml-5'
                          : 'bg-[#16151E] border-[#00F5A0]/25 text-[#F5F3F7] mr-5'
                      }`}
                    >
                      <span
                        className={`font-mono text-[10px] font-bold uppercase block mb-0.5 ${
                          turn.role === 'user' ? 'text-[#FF2E93]' : 'text-[#00F5A0]'
                        }`}
                      >
                        {turn.role === 'user' ? t.tracker.chatYou : t.tracker.chatCoach}
                      </span>
                      <p data-testid={turn.role === 'assistant' ? 'voice-reply' : undefined}>
                        {turn.text}
                      </p>
                    </div>
                  ))}
                  {voiceBusy && (
                    <p className="font-mono text-xs text-[#00F5A0]">{t.tracker.voiceThinking}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
