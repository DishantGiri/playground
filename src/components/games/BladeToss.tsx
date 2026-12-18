"use client";
import {useRunPause} from "@/components/game/Session";
import { getCanvasDprCap, getTargetFps, reportFrameDelta } from "@/lib/performanceMode";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Target,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  BLADE_LAUNCH_Y,
  BLADE_WHEEL_CX,
  BLADE_WHEEL_CY,
  BLADE_WHEEL_RADIUS,
  BladeTossState,
  advanceToNextBladeStage,
  createBladeTossState,
  launchBladePiece,
  pauseBladeToss,
  resumeBladeToss,
  startBladeToss,
  stepBladeToss,
} from "@/lib/games/bladeToss";
import { sound } from "@/lib/audio";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

const BEST_KEY = "bored_blade_toss_best_v1";

function loadBest(): number {
  if (typeof window === "undefined") return 0;
  try {
    return parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score: number): number {
  const next = Math.max(loadBest(), score);
  try {
    localStorage.setItem(BEST_KEY, String(next));
  } catch {
    // ignore
  }
  return next;
}

const LOGICAL_W = 520;
const LOGICAL_H = 440;

export function BladeToss({ activitySlug = "blade-toss" }: { activitySlug?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<BladeTossState>(createBladeTossState(1, 404));
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const spaceHeldRef = useRef(false);
  const resultIdRef = useRef<string>(createRunResultId(activitySlug));

  const [phase, setPhase] = useState<BladeTossState["phase"]>("ready");
  const [hud, setHud] = useState({
    score: 0,
    stage: 1,
    piecesRemaining: 6,
    direction: 1 as 1 | -1,
    telegraph: false,
    fruitsCollected: 0,
    stagesCleared: 0,
  });
  const [best, setBest] = useState(() => loadBest());
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  const [submitNote, setSubmitNote] = useState("");

  useEffect(() => {
    return sound.subscribe((m) => setMuted(m));
  }, []);

  const syncUi = useCallback((st: BladeTossState) => {
    setPhase(st.phase);
    setHud({
      score: st.score,
      stage: st.stage,
      piecesRemaining: st.piecesRemaining,
      direction: st.direction,
      telegraph: st.telegraphTimerSec > 0,
      fruitsCollected: st.fruitsCollected,
      stagesCleared: st.stagesCleared,
    });
  }, []);

  const finishRun = useCallback(
    async (finalState: BladeTossState) => {
      sound.playError();
      setBest(saveBest(finalState.score));
      const res = await submitGameResultOnce({
        activitySlug,
        score: finalState.score,
        moves: finalState.landedTotal,
        resultId: resultIdRef.current,
      });
      if (res.success) {
        setEarnedXp(res.pointsEarned);
        if (res.isGuest) {
          setSubmitNote(res.message || "Sign in to save XP to the global leaderboard.");
        }
      }
    },
    [activitySlug]
  );

  const startNewRun = useCallback(() => {
    sound.playClick();
    resultIdRef.current = createRunResultId(activitySlug);
    setEarnedXp(null);
    setSubmitNote("");
    const started = startBladeToss(Math.floor(Date.now() % 1000000));
    stateRef.current = started;
    lastFrameRef.current = performance.now();
    syncUi(started);
  }, [activitySlug, syncUi]);

  const handleNextStage = useCallback(() => {
    sound.playClick();
    const next = advanceToNextBladeStage(stateRef.current);
    stateRef.current = next;
    lastFrameRef.current = performance.now();
    syncUi(next);
  }, [syncUi]);

  const handleThrow = useCallback(() => {
    const cur = stateRef.current;
    if (cur.phase !== "active") return;
    const res = launchBladePiece(cur);
    if (res.launched) {
      stateRef.current = res.state;
      sound.playFlip();
    }
  }, []);

  const togglePause = useCallback(() => {
    const cur = stateRef.current;
    if (cur.phase === "active") {
      stateRef.current = pauseBladeToss(cur);
      syncUi(stateRef.current);
    } else if (cur.phase === "paused") {
      lastFrameRef.current = performance.now();
      stateRef.current = resumeBladeToss(cur);
      syncUi(stateRef.current);
    }
  }, [syncUi]);

  useEffect(() => {
    const onBlur = () => {
      spaceHeldRef.current = false;
      if (stateRef.current.phase === "active") {
        stateRef.current = pauseBladeToss(stateRef.current);
        syncUi(stateRef.current);
      }
    };
    const onVis = () => {
      if (document.hidden) onBlur();
    };
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [syncUi]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== " ") return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      e.preventDefault();
      if (e.repeat || spaceHeldRef.current) return;
      spaceHeldRef.current = true;

      const cur = stateRef.current;
      if (cur.phase === "active") handleThrow();
      else if (cur.phase === "ready") startNewRun();
      else if (cur.phase === "stage_clear") handleNextStage();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === " ") spaceHeldRef.current = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [handleNextStage, handleThrow, startNewRun]);

  useEffect(() => {
    let disposed = false;

    const draw = (st: BladeTossState) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, getCanvasDprCap());
      if (canvas.width !== Math.floor(LOGICAL_W * dpr) || canvas.height !== Math.floor(LOGICAL_H * dpr)) {
        canvas.width = Math.floor(LOGICAL_W * dpr);
        canvas.height = Math.floor(LOGICAL_H * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Empty clean dark backdrop
      ctx.fillStyle = "#0B0D12";
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Telegraph warning ring around wheel
      if (st.telegraphTimerSec > 0) {
        ctx.beginPath();
        ctx.arc(BLADE_WHEEL_CX, BLADE_WHEEL_CY, BLADE_WHEEL_RADIUS + 18, 0, Math.PI * 2);
        ctx.strokeStyle = "#FBBF24";
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 8]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw attached pieces & bonus fruit segments rotating with wheel
      const wheelRad = (st.wheelAngleDeg * Math.PI) / 180;
      ctx.save();
      ctx.translate(BLADE_WHEEL_CX, BLADE_WHEEL_CY);
      ctx.rotate(wheelRad);

      // Attached toy throwing pieces
      for (const relDeg of st.attachedAngles) {
        const rad = (relDeg * Math.PI) / 180;
        ctx.save();
        ctx.rotate(rad);
        // Toy capsule handle protruding from rim
        ctx.fillStyle = "#38BDF8";
        ctx.beginPath();
        ctx.roundRect(BLADE_WHEEL_RADIUS - 4, -6, 44, 12, 6);
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Carnival Wheel body (abstract geometry)
      ctx.beginPath();
      ctx.arc(0, 0, BLADE_WHEEL_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = "#171A22";
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#818CF8";
      ctx.stroke();

      // Abstract carnival pie segments
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, BLADE_WHEEL_RADIUS - 8, (i * Math.PI) / 3, ((i + 1) * Math.PI) / 3);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? "rgba(129, 140, 248, 0.16)" : "rgba(56, 189, 248, 0.1)";
        ctx.fill();
      }

      // Bonus fruit segments
      for (const f of st.fruits) {
        if (f.collected) continue;
        const frad = (f.relAngle * Math.PI) / 180;
        const fx = Math.cos(frad) * (BLADE_WHEEL_RADIUS + 10);
        const fy = Math.sin(frad) * (BLADE_WHEEL_RADIUS + 10);
        ctx.beginPath();
        ctx.arc(fx, fy, 11, 0, Math.PI * 2);
        ctx.fillStyle = "#FBBF24";
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "#FFFFFF";
        ctx.stroke();
      }

      // Center hub
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fillStyle = "#BEF43E";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#0B0D12";
      ctx.stroke();

      ctx.restore();

      // Flying piece or ready piece at launcher
      const drawToyPiece = (py: number) => {
        ctx.save();
        ctx.translate(BLADE_WHEEL_CX, py);
        ctx.fillStyle = "#BEF43E";
        ctx.beginPath();
        ctx.roundRect(-7, 0, 14, 48, 7);
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      };

      if (st.flying) {
        drawToyPiece(st.flying.y);
      } else if (st.phase === "active" && st.piecesRemaining > 0) {
        drawToyPiece(BLADE_LAUNCH_Y);
      }

      // Remaining piece indicator stack on left
      for (let i = 0; i < st.piecesRemaining; i++) {
        const iy = LOGICAL_H - 28 - i * 16;
        ctx.fillStyle = i === 0 ? "#BEF43E" : "#38BDF8";
        ctx.beginPath();
        ctx.roundRect(22, iy, 28, 9, 4.5);
        ctx.fill();
      }

      ctx.restore();
    };

    const frame = (now: number) => {
      if (disposed) return;
      if (document.hidden) {
        lastFrameRef.current = now;
        rafRef.current = requestAnimationFrame(frame);
        return;
      }
      const rawDt = lastFrameRef.current !== null ? now - lastFrameRef.current : 16;
      if (getTargetFps() <= 30 && rawDt < 28) {
        rafRef.current = requestAnimationFrame(frame);
        return;
      }
      const dt = Math.min(50, rawDt);
      lastFrameRef.current = now;
      reportFrameDelta(rawDt);

      const prev = stateRef.current;
      if (prev.phase === "active") {
        const res = stepBladeToss(prev, dt);
        stateRef.current = res.state;
        if (res.event === "landed") {
          sound.playClick();
          syncUi(res.state);
        } else if (res.event === "fruit" || res.event === "stage_clear") {
          sound.playWin();
          syncUi(res.state);
        } else if (res.event === "collision") {
          syncUi(res.state);
          void finishRun(res.state);
        } else if (
          (prev.telegraphTimerSec > 0) !== (res.state.telegraphTimerSec > 0) ||
          prev.direction !== res.state.direction
        ) {
          syncUi(res.state);
        }
      }

      draw(stateRef.current);
      rafRef.current = requestAnimationFrame(frame);
    };

    rafRef.current = requestAnimationFrame(frame);
    return () => {
      disposed = true;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [finishRun, syncUi]);

  useRunPause(phase==="active"||String(phase)==="countdown",phase==="paused",togglePause);
  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col gap-3">
      <div className="relative w-full rounded-2xl overflow-hidden bg-[#0B0D12] border border-[#2B303B] shadow-2xl select-none">
        {/* Top HUD */}
        <div className="px-3 sm:px-4 py-2.5 bg-[#12151D] border-b border-[#2B303B] flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-1.5">
              <span className="text-[#B4B6C5]">Score</span>
              <span className="font-mono font-bold tabular-nums text-[#BEF43E]">
                {hud.score}
              </span>
            </div>
            <div className="h-4 w-px bg-[#2B303B]" />
            <div className="flex items-center gap-1.5">
              <span className="text-[#B4B6C5]">Stage</span>
              <span className="font-mono font-bold tabular-nums text-white">
                {hud.stage}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[#B4B6C5]">Left</span>
              <span className="font-mono font-bold tabular-nums text-[#38BDF8]">
                {hud.piecesRemaining}
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-bold inline-flex items-center gap-1 ${
                hud.telegraph
                  ? "bg-[#FBBF24]/20 border-[#FBBF24] text-[#FBBF24]"
                  : "bg-[#171A22] border-[#2B303B] text-[#B4B6C5]"
              }`}
            >
              {hud.direction === 1 ? (
                <RotateCw className="w-3 h-3" />
              ) : (
                <RotateCcw className="w-3 h-3" />
              )}
              <span>{hud.telegraph ? "REVERSING" : hud.direction === 1 ? "CW" : "CCW"}</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {(phase === "active" || phase === "paused") && (
              <button
                type="button"
                onClick={togglePause}
                aria-label={phase === "paused" ? "Resume game" : "Pause game"}
                className="min-w-[38px] min-h-[38px] rounded-xl bg-[#171A22] border border-[#2B303B] text-white flex items-center justify-center cursor-pointer"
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
              className="min-w-[38px] min-h-[38px] rounded-xl bg-[#171A22] border border-[#2B303B] text-[#B4B6C5] hover:text-white flex items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Canvas Arena */}
        <div className="relative w-full h-[calc(var(--play-height,calc(100dvh-100px))-135px)] min-h-[340px] mx-auto flex items-center justify-center">
          <canvas
            ref={canvasRef}
            aria-label="Blade Toss carnival wheel"
            style={{ touchAction: "none" }}
            onPointerDown={(e) => {
              if (phase === "active") {
                e.preventDefault();
                handleThrow();
              }
            }}
            className="h-full max-w-full aspect-[13/11] block cursor-pointer"
          />

          {phase === "ready" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#0B0D12]/84 backdrop-blur-xs">
              <div className="w-full max-w-sm rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 text-center space-y-3 shadow-2xl">
                <div className="w-11 h-11 rounded-2xl bg-[#BEF43E]/15 border border-[#BEF43E]/35 text-[#BEF43E] flex items-center justify-center mx-auto">
                  <Target className="w-5 h-5" />
                </div>
                <h2 className="font-display text-xl font-bold text-white">Blade Toss</h2>
                <p className="text-xs text-[#B4B6C5]">
                  Tap or press Space to launch toy blades into open slots on the carnival wheel. Hit golden berries for +20 bonus!
                </p>
                <button
                  type="button"
                  onClick={startNewRun}
                  className="w-full min-h-[46px] rounded-xl bg-[#BEF43E] text-[#0B0D12] font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start Stage 1</span>
                </button>
              </div>
            </div>
          )}

          {phase === "paused" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#0B0D12]/80 backdrop-blur-xs">
              <div className="w-full max-w-xs rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 text-center space-y-3">
                <h3 className="font-display text-lg font-bold text-white">Paused</h3>
                <button
                  type="button"
                  onClick={togglePause}
                  className="w-full min-h-[44px] rounded-xl bg-[#BEF43E] text-[#0B0D12] font-bold text-sm cursor-pointer"
                >
                  Resume
                </button>
              </div>
            </div>
          )}

          {phase === "stage_clear" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#0B0D12]/82 backdrop-blur-xs">
              <div className="w-full max-w-xs rounded-2xl bg-[#171A22] border border-[#BEF43E]/50 p-5 text-center space-y-3 shadow-2xl">
                <p className="text-xs font-mono uppercase tracking-wider text-[#BEF43E]">
                  Stage {hud.stage} Cleared +50!
                </p>
                <h3 className="font-display text-2xl font-extrabold tabular-nums text-white">
                  {hud.score} pts
                </h3>
                <button
                  type="button"
                  onClick={handleNextStage}
                  className="w-full min-h-[46px] rounded-xl bg-[#BEF43E] text-[#0B0D12] font-display font-bold text-sm cursor-pointer"
                >
                  Continue to Stage {hud.stage + 1}
                </button>
              </div>
            </div>
          )}

          {phase === "finished" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#0B0D12]/88 backdrop-blur-xs">
              <div className="w-full max-w-sm rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 text-center space-y-3 shadow-2xl">
                <div className="flex items-center justify-center gap-2 text-[#BEF43E]">
                  <Trophy className="w-5 h-5" />
                  <span className="font-mono text-xs uppercase tracking-wider">Occupied Arc Hit</span>
                </div>
                <h3 className="font-display text-3xl font-extrabold tabular-nums text-white">
                  {hud.score} <span className="text-sm text-[#BEF43E]">pts</span>
                </h3>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2">
                    <span className="text-[#B4B6C5] block">Stages</span>
                    <strong className="font-mono text-white tabular-nums">{hud.stagesCleared}</strong>
                  </div>
                  <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2">
                    <span className="text-[#B4B6C5] block">Fruits</span>
                    <strong className="font-mono text-[#FBBF24] tabular-nums">{hud.fruitsCollected}</strong>
                  </div>
                  <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2">
                    <span className="text-[#B4B6C5] block">Best</span>
                    <strong className="font-mono text-white tabular-nums">{best}</strong>
                  </div>
                </div>
                {earnedXp !== null && earnedXp > 0 && (
                  <p className="text-xs font-semibold text-[#BEF43E]">+{earnedXp} Account XP earned!</p>
                )}
                {submitNote && <p className="text-[11px] text-[#B4B6C5]">{submitNote}</p>}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={startNewRun}
                    className="min-h-[44px] rounded-xl bg-[#BEF43E] text-[#0B0D12] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Play Again</span>
                  </button>
                  <Link
                    href="/explore"
                    className="min-h-[44px] rounded-xl bg-[#20232C] border border-[#2B303B] text-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5"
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
    </div>
  );
}
