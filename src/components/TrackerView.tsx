import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Send,
  Volume2,
  Waves,
} from 'lucide-react';
import { SPEECH_LOCALES, type Translations } from '../lib/i18n';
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
  CrochetProject,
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

  // Voice command coach state
  const [voiceListening, setVoiceListening] = useState(false);
  const [commandInput, setCommandInput] = useState('');
  const [lastHeard, setLastHeard] = useState<string | null>(null);
  const [voiceReply, setVoiceReply] = useState<string | null>(null);
  const [voiceBusy, setVoiceBusy] = useState(false);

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
    ctx.fillStyle = '#FFF0F6';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#F3C6DA';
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
            cctx.fillStyle = '#FFF0F6';
            cctx.fillRect(0, 0, w, h);
            const bars = 40;
            const step = Math.floor(freqData.length / bars);
            const barW = w / bars;
            for (let i = 0; i < bars; i++) {
              const mag = freqData[i * step] / 255;
              const bh = Math.max(4, mag * (h - 16));
              cctx.fillStyle = mag > 0.45 ? '#E6006B' : '#FF7EB6';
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

  const runVoiceCommand = useCallback(
    async (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;
      setLastHeard(cleaned);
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
                language: lang,
              }),
            });
            const data = await resp.json();
            if (!resp.ok) {
              setVoiceReply(data.error || t.common.errorGeneric);
            } else {
              setVoiceReply(data.reply);
              speak(data.reply);
            }
          } catch {
            setVoiceReply(t.common.errorGeneric);
          } finally {
            setVoiceBusy(false);
          }
          return;
        }
      }

      if (reply) {
        setVoiceReply(reply);
        speak(reply);
      }
    },
    [
      lang,
      onDecrementStitch,
      onJumpToRow,
      onOpenRescue,
      onUndo,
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
      setVoiceReply(t.tracker.micUnsupported);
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
    <div className="space-y-8">
      {/* Bold Split Studio Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-[#E6006B] text-white rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <h1 className="font-display text-2xl sm:text-3xl lg:text-[38px] font-extrabold leading-[1.12] tracking-tight">
              {t.hero.title}
            </h1>
            <p className="text-sm sm:text-base text-[#FFE4F0] max-w-xl leading-relaxed">
              {t.hero.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => liveSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-white text-[#B80055] font-semibold text-sm hover:bg-[#FFF0F6] active:scale-[0.98] transition whitespace-nowrap shrink-0"
            >
              <Waves className="w-4 h-4 shrink-0" />
              <span>{t.hero.primaryCta}</span>
            </button>
            <button
              type="button"
              onClick={onOpenRescue}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#B80055] text-white font-semibold text-sm hover:bg-[#960045] active:scale-[0.98] transition whitespace-nowrap shrink-0"
            >
              <span>{t.hero.secondaryCta}</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl overflow-hidden bg-[#FFE8F1] min-h-[210px] lg:max-h-[290px]">
          {!heroError ? (
            <img
              src={HERO_IMAGE}
              alt="HookSync pink yarn skeins and rose-gold crochet hook"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="w-full h-full object-cover lg:h-full"
            />
          ) : (
            <div className="w-full h-full min-h-[210px] flex items-center justify-center bg-gradient-to-br from-[#FFE8F1] to-[#FF9BC8] text-[#B80055] font-display font-bold text-xl">
              HookSync
            </div>
          )}
        </div>
      </section>

      {/* Main Live Tracker Workspace */}
      <section ref={liveSectionRef} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Counter & Step-by-Step Row */}
        <div className="lg:col-span-7 bg-white border border-[#F3C6DA] rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#FBE3EE]">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#644052]">{t.tracker.activeProject}</p>
              <h2 className="font-display text-xl font-bold text-[#1F0F17] truncate">
                {activeProject.title}
              </h2>
            </div>
            <label className="relative shrink-0 inline-flex items-center">
              <span className="sr-only">{t.tracker.changeProject}</span>
              <select
                value={activeProject.id}
                onChange={(e) => onSelectProject(e.target.value)}
                className="appearance-none min-h-[44px] max-w-[260px] rounded-xl border border-[#F3C6DA] bg-[#FFF7FA] pl-3.5 pr-9 py-2 text-sm font-medium text-[#1F0F17] focus:border-[#E6006B]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
              <svg
                className="pointer-events-none w-4 h-4 text-[#644052] absolute right-3"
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
                  stroke="#FFE8F1"
                  strokeWidth="14"
                />
                <circle
                  cx="88"
                  cy="88"
                  r={ringRadius}
                  fill="none"
                  stroke="#E6006B"
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  className="transition-[stroke-dashoffset] duration-200"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span
                  data-testid="stitch-count"
                  className="font-mono text-4xl font-semibold text-[#1F0F17] tabular-nums"
                >
                  {activeProject.currentStitch}
                </span>
                <span className="text-xs text-[#644052] tabular-nums">
                  {t.tracker.of} {rowTarget} {t.tracker.stitches}
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div
                  data-testid="row-indicator"
                  className="font-display text-2xl font-bold text-[#1F0F17] tabular-nums"
                >
                  {t.tracker.row} {activeProject.currentRow}{' '}
                  <span className="text-base font-normal text-[#644052]">
                    {t.tracker.of} {activeProject.rows.length}
                  </span>
                </div>
                <span className="text-sm font-semibold text-[#E6006B] tabular-nums">
                  {remaining} {t.tracker.left}
                </span>
              </div>

              <div className="text-xs text-[#644052] flex flex-wrap items-center gap-2 tabular-nums">
                <span>{t.common.hook}: {activeProject.hookSize}</span>
                <span aria-hidden="true">·</span>
                <span>{activeProject.yarnWeight}</span>
                <span aria-hidden="true">·</span>
                <span>{progress.percent}%</span>
              </div>

              {/* Primary Tactile Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => recordStitchEvent(1)}
                  className="col-span-2 min-h-[52px] rounded-2xl bg-[#E6006B] text-white font-semibold text-base flex items-center justify-center gap-2 hover:bg-[#B80055] active:scale-[0.98] transition"
                >
                  <Plus className="w-5 h-5" />
                  <span>{t.tracker.plusStitch}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDecrementStitch(1)}
                  aria-label={t.tracker.minusStitch}
                  className="min-h-[52px] rounded-2xl bg-[#FFE8F1] text-[#1F0F17] font-semibold text-sm flex items-center justify-center gap-1 hover:bg-[#FFD6E6] active:scale-[0.98] transition"
                >
                  <Minus className="w-4 h-4" />
                  <span>{t.tracker.minusStitch}</span>
                </button>
                <button
                  type="button"
                  onClick={onUndo}
                  aria-label={t.tracker.undo}
                  className="min-h-[52px] rounded-2xl bg-[#FFE8F1] text-[#1F0F17] font-semibold text-sm flex items-center justify-center gap-1 hover:bg-[#FFD6E6] active:scale-[0.98] transition"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onJumpToRow(activeProject.currentRow - 1)}
                  disabled={activeProject.currentRow <= 1}
                  className="inline-flex items-center gap-1 min-h-[44px] px-4 rounded-xl border border-[#F3C6DA] text-sm font-medium text-[#1F0F17] disabled:opacity-40 hover:bg-[#FFF0F6] transition whitespace-nowrap"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{t.tracker.prevRow}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToRow(activeProject.currentRow + 1)}
                  disabled={activeProject.currentRow >= activeProject.rows.length}
                  className="inline-flex items-center gap-1 min-h-[44px] px-4 rounded-xl border border-[#F3C6DA] text-sm font-medium text-[#1F0F17] disabled:opacity-40 hover:bg-[#FFF0F6] transition whitespace-nowrap"
                >
                  <span>{t.tracker.nextRow}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleSimulateHookClick}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-[#FFF0F6] text-[#B80055] text-sm font-semibold hover:bg-[#FFE0EE] transition whitespace-nowrap"
                >
                  <Waves className="w-4 h-4" />
                  <span>{t.tracker.simulateClick}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Current Row Instruction + Rescue Tip */}
          {currentRowObj && (
            <div className="rounded-2xl bg-[#FFF7FA] border border-[#F3C6DA] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#1F0F17]">
                  {t.tracker.currentStepTitle} · {t.tracker.row} {currentRowObj.rowNumber}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    speak(t.tracker.spokenRowStart(currentRowObj.rowNumber, currentRowObj.instruction))
                  }
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-white border border-[#F3C6DA] text-xs font-semibold text-[#B80055] hover:bg-[#FFE8F1] transition whitespace-nowrap"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>{t.tracker.voiceReadRow}</span>
                </button>
              </div>
              <p className="text-[15px] text-[#1F0F17] leading-relaxed">
                {currentRowObj.instruction}
              </p>
              <div className="pt-2 border-t border-[#F3C6DA] text-sm text-[#644052] leading-relaxed">
                <span className="font-semibold text-[#B80055]">
                  {t.tracker.recoveryTipLabel}:{' '}
                </span>
                {currentRowObj.recoveryTip}
              </div>
            </div>
          )}
        </div>

        {/* Right: Acoustic Hook Signature & Voice Coach */}
        <div className="lg:col-span-5 space-y-6">
          {/* Acoustic Sound Engine */}
          <div className="bg-white border border-[#F3C6DA] rounded-3xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-[#1F0F17]">
                  {t.tracker.audioTitle}
                </h2>
                <p className="text-xs text-[#644052] leading-relaxed">
                  {t.tracker.audioSubtitle}
                </p>
              </div>
              <span className="text-xs font-semibold text-[#644052] whitespace-nowrap shrink-0 tabular-nums">
                {spm} {t.tracker.spmUnit}
              </span>
            </div>

            <div className="rounded-2xl overflow-hidden border border-[#F3C6DA]">
              <canvas
                ref={canvasRef}
                data-testid="acoustic-canvas"
                width={480}
                height={96}
                className="w-full h-[96px] block"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#644052]">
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
                className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition whitespace-nowrap ${
                  micActive
                    ? 'bg-[#1F0F17] text-white hover:bg-[#3A1E2C]'
                    : 'bg-[#E6006B] text-white hover:bg-[#B80055]'
                }`}
              >
                {micActive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{micActive ? t.tracker.micStop : t.tracker.micStart}</span>
              </button>
              <button
                type="button"
                onClick={handleStartCalibration}
                className="min-h-[44px] px-4 rounded-xl bg-[#FFE8F1] text-[#B80055] text-sm font-semibold hover:bg-[#FFD6E6] transition whitespace-nowrap"
              >
                {t.tracker.calibrateStart}
              </button>
            </div>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-[#644052]">
                <span>{t.tracker.sensitivity}</span>
                <span className="tabular-nums">{sensitivity}%</span>
              </div>
              <input
                type="range"
                min={15}
                max={95}
                value={sensitivity}
                onChange={(e) => setSensitivity(Number(e.target.value))}
                className="w-full accent-[#E6006B]"
              />
            </label>

            {micError && (
              <p role="alert" className="text-xs text-[#C62828] bg-[#FFEBEE] rounded-xl p-3">
                {micError}
              </p>
            )}
          </div>

          {/* Voice Command Coach */}
          <div className="bg-white border border-[#F3C6DA] rounded-3xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-[#1F0F17]">
                  {t.tracker.voiceTitle}
                </h2>
                <p className="text-xs text-[#644052] leading-relaxed">
                  {t.tracker.voiceSubtitle}
                </p>
              </div>
              <span className="text-xs font-mono text-[#B80055] font-semibold tabular-nums whitespace-nowrap shrink-0">
                {adaptiveRate.toFixed(2)}×
              </span>
            </div>

            <button
              type="button"
              onClick={toggleVoiceListen}
              className={`w-full min-h-[46px] rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition ${
                voiceListening
                  ? 'bg-[#1F0F17] text-white'
                  : 'bg-[#FFE8F1] text-[#B80055] hover:bg-[#FFD6E6]'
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
                className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-[#F3C6DA] bg-[#FFF7FA] px-3.5 text-sm text-[#1F0F17] placeholder:text-[#9A6F83]"
              />
              <button
                type="submit"
                disabled={voiceBusy || !commandInput.trim()}
                aria-label={t.tracker.voiceSend}
                className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-[#E6006B] text-white font-semibold text-sm flex items-center justify-center hover:bg-[#B80055] disabled:opacity-40 transition shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#644052]">{t.tracker.quickCommandsLabel}</p>
              <div className="flex flex-wrap gap-1.5">
                {t.tracker.quickCommands.map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => runVoiceCommand(cmd)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#FFF0F6] text-xs font-medium text-[#644052] hover:bg-[#FFE0EE] hover:text-[#B80055] transition text-left"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
            </div>

            {(lastHeard || voiceReply || voiceBusy) && (
              <div className="rounded-2xl bg-[#FFF7FA] border border-[#F3C6DA] p-4 space-y-1.5 text-sm">
                {lastHeard && (
                  <p className="text-xs text-[#644052]">
                    {t.tracker.voiceLastHeard}: «{lastHeard}»
                  </p>
                )}
                <p className="text-[#1F0F17] font-medium leading-relaxed" data-testid="voice-reply">
                  {voiceBusy ? t.tracker.voiceThinking : voiceReply}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
