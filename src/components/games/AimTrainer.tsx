"use client";
import {useRunPause} from "@/components/game/Session";
import { getCanvasDprCap, getTargetFps, reportFrameDelta } from "@/lib/performanceMode";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Crosshair,
  Play,
  Pause,
  RotateCcw,
  Trophy,
  ArrowLeft,
  Volume2,
  VolumeX,
  MousePointer,
  Smartphone,
  Target,
} from "lucide-react";
import {
  AIM_TARGET_LIFETIME_MS,
  AimInputType,
  AimTrainerMode,
  AimTrainerState,
  clientToArenaPoint,
  computeAimSummary,
  createAimTrainerState,
  endPracticeRun,
  handleAimTap,
  pauseAimTrainer,
  resizeAimBounds,
  resumeAimTrainer,
  startAimTrainerRun,
  tickAimTrainer,
} from "@/lib/games/aimTrainer";
import { sound } from "@/lib/audio";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

interface BestRecords {
  mouse: number;
  touch: number;
  pen: number;
}

const BEST_STORAGE_KEY = "bored_aim_trainer_bests_v1";

function loadBestRecords(): BestRecords {
  if (typeof window === "undefined") return { mouse: 0, touch: 0, pen: 0 };
  try {
    const raw = localStorage.getItem(BEST_STORAGE_KEY);
    if (!raw) return { mouse: 0, touch: 0, pen: 0 };
    const parsed = JSON.parse(raw) as Partial<BestRecords>;
    return {
      mouse: typeof parsed.mouse === "number" ? parsed.mouse : 0,
      touch: typeof parsed.touch === "number" ? parsed.touch : 0,
      pen: typeof parsed.pen === "number" ? parsed.pen : 0,
    };
  } catch {
    return { mouse: 0, touch: 0, pen: 0 };
  }
}

function saveBestRecord(inputType: AimInputType, score: number): BestRecords {
  const current = loadBestRecords();
  if (score > current[inputType]) {
    current[inputType] = score;
    try {
      localStorage.setItem(BEST_STORAGE_KEY, JSON.stringify(current));
    } catch {
      // ignore storage quota failure
    }
  }
  return current;
}

export function AimTrainer({ activitySlug = "aim-trainer" }: { activitySlug?: string }) {
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<AimTrainerState>(
    createAimTrainerState("standard", { width: 800, height: 460 }, 1337)
  );
  const rafRef = useRef<number | null>(null);
  const resultIdRef = useRef<string>(createRunResultId(activitySlug));
  const inputTypeRef = useRef<AimInputType>("mouse");
  const lastHudSyncRef = useRef<number>(0);

  const [mode, setMode] = useState<AimTrainerMode>("standard");
  const [phase, setPhase] = useState<AimTrainerState["phase"]>("ready");
  const [hud, setHud] = useState({
    score: 0,
    hits: 0,
    totalTaps: 0,
    accuracyLabel: "—",
    countdownSec: 3,
    remainingSec: 30,
  });
  const [summary, setSummary] = useState(() =>
    computeAimSummary(createAimTrainerState("standard", { width: 800, height: 460 }, 1337))
  );
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [bests, setBests] = useState<BestRecords>(() => loadBestRecords());
  const [activeInputType, setActiveInputType] = useState<AimInputType>("mouse");
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  const [submitNote, setSubmitNote] = useState<string>("");
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  useEffect(() => {
    const unsub = sound.subscribe((m) => setMuted(m));
    if (typeof window !== "undefined") {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener("change", onChange);
      return () => {
        unsub();
        mq.removeEventListener("change", onChange);
      };
    }
    return unsub;
  }, []);

  const syncHud = useCallback((st: AimTrainerState, nowMs: number) => {
    const nextSummary = computeAimSummary(st);
    const countdownMs = Math.max(0, st.countdownEndsAtMs - nowMs);
    const remainingMs =
      st.mode === "standard" && st.runEndsAtMs !== null
        ? Math.max(0, st.runEndsAtMs - nowMs)
        : 0;

    setHud({
      score: st.score,
      hits: st.hits,
      totalTaps: st.totalTaps,
      accuracyLabel: nextSummary.accuracyLabel,
      countdownSec: Math.ceil(countdownMs / 1000),
      remainingSec: Math.ceil(remainingMs / 1000),
    });
    setSummary(nextSummary);
    setPhase(st.phase);
  }, []);

  const finishAndSubmit = useCallback(
    async (finalState: AimTrainerState) => {
      const summary = computeAimSummary(finalState);
      const usedInput = inputTypeRef.current;
      setActiveInputType(usedInput);

      if (finalState.mode === "standard") {
        const updatedBests = saveBestRecord(usedInput, summary.score);
        setBests(updatedBests);
      }

      const res = await submitGameResultOnce({
        activitySlug,
        score: summary.score,
        accuracy: summary.accuracyPercent ?? undefined,
        timeMs: summary.medianReactionMs ?? undefined,
        resultId: resultIdRef.current,
        casual: finalState.mode === "practice",
      });

      if (res.success) {
        setEarnedXp(res.pointsEarned);
        if (res.casual) {
          setSubmitNote("Practice mode keeps stats local — switch to Standard 30s to earn XP.");
        } else if (res.isGuest) {
          setSubmitNote(res.message || "Sign in to save XP to the global leaderboard.");
        } else {
          setSubmitNote("");
        }
      } else if (res.error) {
        setSubmitNote(res.error);
      }
    },
    [activitySlug]
  );

  // Measure and resize canvas cleanly with devicePixelRatio
  const updateCanvasBounds = useCallback(() => {
    const arena = arenaRef.current;
    const canvas = canvasRef.current;
    if (!arena || !canvas) return;

    const rect = arena.getBoundingClientRect();
    const width = Math.max(280, Math.floor(rect.width));
    const height = Math.max(300, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, getCanvasDprCap());

    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }

    stateRef.current = resizeAimBounds(stateRef.current, {
      width,
      height,
      hudTopPx: 74,
    });
  }, []);

  useEffect(() => {
    updateCanvasBounds();
    const onResize = () => updateCanvasBounds();
    const observer=new ResizeObserver(onResize);
    if(arenaRef.current)observer.observe(arenaRef.current);
    window.addEventListener("resize", onResize);
    return () => {observer.disconnect();window.removeEventListener("resize", onResize)};
  }, [updateCanvasBounds]);

  // Pause automatically on window blur or tab hidden during active/countdown play
  useEffect(() => {
    const handleBlurOrHide = () => {
      const st = stateRef.current;
      if (st.phase === "active" || st.phase === "countdown") {
        const paused = pauseAimTrainer(st, performance.now());
        stateRef.current = paused;
        setPhase(paused.phase);
      }
    };
    const onVis = () => {
      if (document.hidden) handleBlurOrHide();
    };
    window.addEventListener("blur", handleBlurOrHide);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("blur", handleBlurOrHide);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const drawFrame = useCallback(
    (st: AimTrainerState, nowMs: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, getCanvasDprCap());
      const { width, height } = st.bounds;
      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }
      ctx.save();
      ctx.scale(dpr, dpr);

      // Quiet dark arena background
      ctx.fillStyle = "#0B0D12";
      ctx.fillRect(0, 0, width, height);

      // Subtle dark grid
      ctx.strokeStyle = "rgba(43, 48, 59, 0.35)";
      ctx.lineWidth = 1;
      const gridStep = 48;
      ctx.beginPath();
      for (let gx = gridStep; gx < width; gx += gridStep) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
      }
      for (let gy = gridStep; gy < height; gy += gridStep) {
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
      }
      ctx.stroke();

      // Click pulse ripples (subtle, never obscuring target)
      for (const pulse of st.pulses) {
        const age = Math.max(0, nowMs - pulse.createdAtMs);
        const progress = Math.min(1, age / 380);
        const alpha = (1 - progress) * 0.75;
        const r = reducedMotion ? 14 : 10 + progress * 24;

        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = pulse.hit
          ? pulse.bonus
            ? `rgba(190, 244, 62, ${alpha})`
            : `rgba(56, 189, 248, ${alpha})`
          : `rgba(248, 113, 113, ${alpha})`;
        ctx.lineWidth = pulse.hit ? 3 : 2;
        ctx.stroke();
      }

      // Active concentric target
      if (st.phase === "active" && st.currentTarget) {
        const t = st.currentTarget;
        const lifeElapsed = Math.max(0, nowMs - t.spawnedAtMs);
        const lifeRatio = Math.max(0, 1 - lifeElapsed / AIM_TARGET_LIFETIME_MS);

        // Outer soft halo
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius + 5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(190, 244, 62, 0.10)";
        ctx.fill();

        // Outer ring
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
        ctx.fillStyle = "#171A22";
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = "#BEF43E";
        ctx.stroke();

        // Middle high-contrast white ring
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius * 0.65, 0, Math.PI * 2);
        ctx.fillStyle = "#0B0D12";
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#FFFFFF";
        ctx.stroke();

        // Inner bullseye core
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = "#BEF43E";
        ctx.fill();

        // Remaining lifetime arc around rim
        ctx.beginPath();
        ctx.arc(
          t.x,
          t.y,
          t.radius + 4,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * lifeRatio
        );
        ctx.strokeStyle = lifeRatio < 0.3 ? "#FBBF24" : "#818CF8";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      ctx.restore();
    },
    [reducedMotion]
  );

  // Main animation loop
  useEffect(() => {
    let disposed = false;

    let prevNow = performance.now();
    const frame = () => {
      if (disposed) return;
      const now = performance.now();
      if (document.hidden) {
        prevNow = now;
        rafRef.current = requestAnimationFrame(frame);
        return;
      }
      const rawDt = now - prevNow;
      if (getTargetFps() <= 30 && rawDt < 28) {
        rafRef.current = requestAnimationFrame(frame);
        return;
      }
      prevNow = now;
      reportFrameDelta(rawDt);

      const prev = stateRef.current;
      const next = tickAimTrainer(prev, now);
      stateRef.current = next;

      if (prev.phase !== "finished" && next.phase === "finished") {
        sound.playWin();
        syncHud(next, now);
        void finishAndSubmit(next);
      } else if (now - lastHudSyncRef.current > 80 || prev.phase !== next.phase) {
        lastHudSyncRef.current = now;
        syncHud(next, now);
      }

      drawFrame(next, now);
      rafRef.current = requestAnimationFrame(frame);
    };

    rafRef.current = requestAnimationFrame(frame);
    return () => {
      disposed = true;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [drawFrame, finishAndSubmit, syncHud]);

  const startRun = useCallback(
    (selectedMode: AimTrainerMode) => {
      sound.playClick();
      updateCanvasBounds();
      resultIdRef.current = createRunResultId(activitySlug);
      setEarnedXp(null);
      setSubmitNote("");
      const now = performance.now();
      const fresh = createAimTrainerState(
        selectedMode,
        stateRef.current.bounds,
        Math.floor(Date.now() % 1000000)
      );
      const started = startAimTrainerRun(fresh, now);
      stateRef.current = started;
      syncHud(started, now);
    },
    [activitySlug, syncHud, updateCanvasBounds]
  );

  const handleTogglePause = useCallback(() => {
    sound.playClick();
    const now = performance.now();
    const st = stateRef.current;
    if (st.phase === "active" || st.phase === "countdown") {
      const paused = pauseAimTrainer(st, now);
      stateRef.current = paused;
      syncHud(paused, now);
    } else if (st.phase === "paused") {
      const resumed = resumeAimTrainer(st, now);
      stateRef.current = resumed;
      syncHud(resumed, now);
    }
  }, [syncHud]);

  const handleFinishPractice = useCallback(() => {
    sound.playClick();
    const finished = endPracticeRun(stateRef.current);
    stateRef.current = finished;
    syncHud(finished, performance.now());
    void finishAndSubmit(finished);
  }, [finishAndSubmit, syncHud]);

  const handleArenaPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (st.phase !== "active") return;
    e.preventDefault();

    const pType: AimInputType =
      e.pointerType === "touch" ? "touch" : e.pointerType === "pen" ? "pen" : "mouse";
    inputTypeRef.current = pType;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const pt = clientToArenaPoint(
      e.clientX,
      e.clientY,
      rect,
      st.bounds.width,
      st.bounds.height
    );

    const now = performance.now();
    const result = handleAimTap(st, pt.x, pt.y, now);
    stateRef.current = result.state;

    if (result.hit) {
      sound.playSuccess();
    } else {
      sound.playClick();
    }
    syncHud(result.state, now);
  };

  // Keyboard support for ready/paused states
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === "Escape" || e.key === "p" || e.key === "P") {
        const st = stateRef.current;
        if (st.phase === "active" || st.phase === "countdown" || st.phase === "paused") {
          e.preventDefault();
          handleTogglePause();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleTogglePause]);

  useRunPause(phase==="active"||String(phase)==="countdown",phase==="paused",handleTogglePause);
  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-3">
      {/* Arena Container */}
      <div
        ref={arenaRef}
        className="relative w-full h-[calc(var(--play-height,calc(100dvh-100px))-68px)] min-h-[380px] rounded-2xl overflow-hidden bg-[#0B0D12] border border-[#2B303B] shadow-2xl select-none"
      >
        {/* Top In-Game HUD */}
        <div className="absolute inset-x-0 top-0 z-20 px-3 sm:px-4 py-2.5 bg-[#12151D]/90 backdrop-blur-xs border-b border-[#2B303B] flex items-center justify-between gap-2 pointer-events-auto">
          <div className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm">
            <div className="flex items-center gap-1.5">
              <span className="text-[#B4B6C5] font-medium">Score</span>
              <span className="font-mono font-bold tabular-nums text-[#BEF43E]">
                {hud.score}
              </span>
            </div>
            <div className="h-4 w-px bg-[#2B303B]" />
            <div className="flex items-center gap-1.5">
              <span className="text-[#B4B6C5] font-medium">Hits</span>
              <span className="font-mono font-bold tabular-nums text-white">
                {hud.hits}
              </span>
            </div>
            <div className="hidden xs:flex items-center gap-1.5">
              <span className="text-[#B4B6C5] font-medium">Acc</span>
              <span className="font-mono font-bold tabular-nums text-white">
                {hud.accuracyLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {mode === "standard" ? (
              <div
                aria-live="polite"
                className={`px-3 py-1 rounded-xl border font-mono font-bold tabular-nums text-xs sm:text-sm ${
                  phase === "active" && hud.remainingSec <= 5
                    ? "bg-[#F87171]/15 border-[#F87171]/50 text-[#F87171]"
                    : "bg-[#171A22] border-[#2B303B] text-white"
                }`}
              >
                {phase === "countdown" ? `Ready ${hud.countdownSec}s` : `${hud.remainingSec}s`}
              </div>
            ) : (
              <button
                type="button"
                onClick={handleFinishPractice}
                disabled={phase !== "active" && phase !== "paused"}
                className="min-h-[36px] px-3 rounded-xl bg-[#20232C] hover:bg-[#2B303B] border border-[#2B303B] text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
              >
                End Practice
              </button>
            )}

            {(phase === "active" || phase === "countdown" || phase === "paused") && (
              <button
                type="button"
                onClick={handleTogglePause}
                aria-label={phase === "paused" ? "Resume game" : "Pause game"}
                className="min-w-[40px] min-h-[36px] rounded-xl bg-[#171A22] hover:bg-[#20232C] border border-[#2B303B] text-white flex items-center justify-center cursor-pointer"
              >
                {phase === "paused" ? (
                  <Play className="w-4 h-4 fill-current" />
                ) : (
                  <Pause className="w-4 h-4" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => sound.toggleMute()}
              aria-label={muted ? "Unmute sound" : "Mute sound"}
              className="min-w-[40px] min-h-[36px] rounded-xl bg-[#171A22] hover:bg-[#20232C] border border-[#2B303B] text-[#B4B6C5] hover:text-white flex items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Interactive Canvas */}
        <canvas
          ref={canvasRef}
          onPointerDown={handleArenaPointerDown}
          aria-label="Aim Trainer target arena"
          style={{ touchAction: "none" }}
          className={`w-full h-full block ${
            phase === "active" ? "cursor-crosshair" : "cursor-default"
          }`}
        />

        {/* Ready Pregame Overlay */}
        {phase === "ready" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#0B0D12]/88 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 sm:p-6 space-y-4 text-center shadow-2xl">
              <div className="w-12 h-12 rounded-2xl bg-[#BEF43E]/15 border border-[#BEF43E]/35 text-[#BEF43E] flex items-center justify-center mx-auto">
                <Crosshair className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                  Aim Trainer
                </h2>
                <p className="text-xs sm:text-sm text-[#B4B6C5]">
                  Hit each target before 1.25s expires. Score 100 pts per hit plus +25 speed bonus under 450 ms.
                </p>
              </div>

              {/* Mode Selector */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0B0D12] border border-[#2B303B]">
                <button
                  type="button"
                  onClick={() => setMode("standard")}
                  className={`min-h-[44px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    mode === "standard"
                      ? "bg-[#BEF43E] text-[#0B0D12]"
                      : "text-[#B4B6C5] hover:text-white"
                  }`}
                >
                  Standard · 30s
                </button>
                <button
                  type="button"
                  onClick={() => setMode("practice")}
                  className={`min-h-[44px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    mode === "practice"
                      ? "bg-[#818CF8] text-[#0B0D12]"
                      : "text-[#B4B6C5] hover:text-white"
                  }`}
                >
                  Practice · Untimed
                </button>
              </div>

              {/* Separate Bests by Input Type */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] px-3 py-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#B4B6C5]">
                    <MousePointer className="w-3.5 h-3.5" /> Mouse Best
                  </span>
                  <span className="font-mono font-bold tabular-nums text-white">
                    {bests.mouse > 0 ? bests.mouse : "—"}
                  </span>
                </div>
                <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] px-3 py-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#B4B6C5]">
                    <Smartphone className="w-3.5 h-3.5" /> Touch Best
                  </span>
                  <span className="font-mono font-bold tabular-nums text-white">
                    {bests.touch > 0 ? bests.touch : "—"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => startRun(mode)}
                className="w-full min-h-[48px] rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start {mode === "standard" ? "30s Run" : "Practice"}</span>
              </button>
            </div>
          </div>
        )}

        {/* 3-Second Countdown Overlay */}
        {phase === "countdown" && (
          <div
            aria-live="assertive"
            className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none"
          >
            <div className="w-24 h-24 rounded-full bg-[#171A22]/95 border-2 border-[#BEF43E] flex items-center justify-center shadow-2xl">
              <span className="font-display text-4xl font-black tabular-nums text-[#BEF43E]">
                {Math.max(1, hud.countdownSec)}
              </span>
            </div>
            <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-[#B4B6C5]">
              Get Ready
            </p>
          </div>
        )}

        {/* Pause Overlay */}
        {phase === "paused" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#0B0D12]/80 backdrop-blur-xs">
            <div className="w-full max-w-xs rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 text-center space-y-4">
              <h3 className="font-display text-xl font-bold text-white">Paused</h3>
              <p className="text-xs text-[#B4B6C5]">
                Timer frozen while paused or unfocused.
              </p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleTogglePause}
                  className="w-full min-h-[44px] rounded-xl bg-[#BEF43E] text-[#0B0D12] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Resume</span>
                </button>
                <button
                  type="button"
                  onClick={() => startRun(mode)}
                  className="w-full min-h-[44px] rounded-xl bg-[#20232C] border border-[#2B303B] text-white font-semibold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Results Overlay */}
        {phase === "finished" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#0B0D12]/90 backdrop-blur-xs overflow-y-auto">
            <div className="w-full max-w-md rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 space-y-4 shadow-2xl">
              <div className="text-center space-y-1">
                <div className="w-11 h-11 rounded-2xl bg-[#BEF43E]/15 border border-[#BEF43E]/35 text-[#BEF43E] flex items-center justify-center mx-auto">
                  <Trophy className="w-5 h-5" />
                </div>
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#B4B6C5]">
                  {mode === "practice" ? "Practice Summary" : "30s Run Complete"}
                </p>
                <h3 className="font-display text-3xl font-extrabold tabular-nums text-white">
                  {summary.score} <span className="text-sm font-semibold text-[#BEF43E]">pts</span>
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2.5">
                  <span className="text-[#B4B6C5] block">Accuracy</span>
                  <strong className="font-mono text-base tabular-nums text-white">
                    {summary.accuracyLabel}
                  </strong>
                </div>
                <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2.5">
                  <span className="text-[#B4B6C5] block">Median Speed</span>
                  <strong className="font-mono text-base tabular-nums text-white">
                    {summary.medianReactionLabel}
                  </strong>
                </div>
                <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2.5">
                  <span className="text-[#B4B6C5] block">Hits / Taps</span>
                  <strong className="font-mono text-base tabular-nums text-white">
                    {summary.hits} / {summary.totalTaps}
                  </strong>
                </div>
                <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2.5">
                  <span className="text-[#B4B6C5] block">Fast (&le;450ms)</span>
                  <strong className="font-mono text-base tabular-nums text-[#BEF43E]">
                    {summary.fastHits}
                  </strong>
                </div>
                <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2.5">
                  <span className="text-[#B4B6C5] block">Missed Taps</span>
                  <strong className="font-mono text-base tabular-nums text-[#F87171]">
                    {summary.misses}
                  </strong>
                </div>
                <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2.5">
                  <span className="text-[#B4B6C5] block">Expired</span>
                  <strong className="font-mono text-base tabular-nums text-[#FBBF24]">
                    {summary.expiredTargets}
                  </strong>
                </div>
              </div>

              <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] px-3 py-2 flex items-center justify-between text-xs">
                <span className="text-[#B4B6C5] inline-flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-[#BEF43E]" />
                  Best ({activeInputType})
                </span>
                <span className="font-mono font-bold tabular-nums text-white">
                  {bests[activeInputType] > 0 ? `${bests[activeInputType]} pts` : "—"}
                </span>
              </div>

              {earnedXp !== null && earnedXp > 0 && (
                <div className="rounded-xl bg-[#BEF43E]/12 border border-[#BEF43E]/30 px-3 py-2 text-center text-xs font-semibold text-[#BEF43E]">
                  +{earnedXp} Account XP earned!
                </div>
              )}

              {submitNote && (
                <p className="text-[11px] text-center text-[#B4B6C5]">{submitNote}</p>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => startRun(mode)}
                  className="min-h-[44px] rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>
                <Link
                  href="/explore"
                  className="min-h-[44px] rounded-xl bg-[#20232C] hover:bg-[#2B303B] border border-[#2B303B] text-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Games</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
