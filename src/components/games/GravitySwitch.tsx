"use client";
import {useRunPause} from "@/components/game/Session";
import { getCanvasDprCap, getTargetFps, reportFrameDelta } from "@/lib/performanceMode";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpDown,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  CEILING_Y,
  FLOOR_Y,
  GravitySwitchState,
  RUNNER_RADIUS,
  RUNNER_X,
  TUNNEL_HEIGHT,
  TUNNEL_WIDTH,
  createGravitySwitchState,
  pauseGravitySwitch,
  resumeGravitySwitch,
  startGravitySwitch,
  stepGravitySwitch,
  triggerGravityFlip,
} from "@/lib/games/gravitySwitch";
import { sound } from "@/lib/audio";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

const BEST_KEY = "bored_gravity_switch_best_v1";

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

export function GravitySwitch({ activitySlug = "gravity-switch" }: { activitySlug?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GravitySwitchState>(createGravitySwitchState(2026));
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const lastHudRef = useRef<number>(0);
  const spaceHeldRef = useRef(false);
  const resultIdRef = useRef<string>(createRunResultId(activitySlug));

  const [phase, setPhase] = useState<GravitySwitchState["phase"]>("ready");
  const [hud, setHud] = useState({ score: 0, distanceM: 0, shards: 0 });
  const [best, setBest] = useState(() => loadBest());
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  const [submitNote, setSubmitNote] = useState("");
  const [reducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  useEffect(() => {
    return sound.subscribe((m) => setMuted(m));
  }, []);

  const syncUi = useCallback((st: GravitySwitchState) => {
    setPhase(st.phase);
    setHud({
      score: st.score,
      distanceM: Math.floor(st.distancePx / 25),
      shards: st.shardsCollected,
    });
  }, []);

  const finishRun = useCallback(
    async (finalState: GravitySwitchState) => {
      sound.playError();
      setBest(saveBest(finalState.score));
      const res = await submitGameResultOnce({
        activitySlug,
        score: finalState.score,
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
    const started = startGravitySwitch(Math.floor(Date.now() % 1000000));
    stateRef.current = started;
    lastFrameRef.current = performance.now();
    syncUi(started);
  }, [activitySlug, syncUi]);

  const handleFlip = useCallback(() => {
    const cur = stateRef.current;
    if (cur.phase !== "active") return;
    const res = triggerGravityFlip(cur);
    if (res.flipped) {
      stateRef.current = res.state;
      sound.playFlip();
    }
  }, []);

  const togglePause = useCallback(() => {
    const cur = stateRef.current;
    if (cur.phase === "active") {
      stateRef.current = pauseGravitySwitch(cur);
      syncUi(stateRef.current);
    } else if (cur.phase === "paused") {
      lastFrameRef.current = performance.now();
      stateRef.current = resumeGravitySwitch(cur);
      syncUi(stateRef.current);
    }
  }, [syncUi]);

  useEffect(() => {
    const onBlur = () => {
      spaceHeldRef.current = false;
      if (stateRef.current.phase === "active") {
        stateRef.current = pauseGravitySwitch(stateRef.current);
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
      if (stateRef.current.phase === "active") {
        handleFlip();
      } else if (stateRef.current.phase === "ready") {
        startNewRun();
      }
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
  }, [handleFlip, startNewRun]);

  useEffect(() => {
    let disposed = false;

    const draw = (st: GravitySwitchState) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, getCanvasDprCap());
      const targetW = Math.floor(TUNNEL_WIDTH * dpr);
      const targetH = Math.floor(TUNNEL_HEIGHT * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Neon tunnel background
      const bg = ctx.createLinearGradient(0, 0, 0, TUNNEL_HEIGHT);
      bg.addColorStop(0, "#170E33");
      bg.addColorStop(0.5, "#0B0D12");
      bg.addColorStop(1, "#0E1E2B");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, TUNNEL_WIDTH, TUNNEL_HEIGHT);

      // Scrolling neon tunnel ribs
      const ribStep = 80;
      const offset = st.distancePx % ribStep;
      ctx.strokeStyle = "rgba(129, 140, 248, 0.14)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let rx = -offset; rx < TUNNEL_WIDTH; rx += ribStep) {
        ctx.moveTo(rx, CEILING_Y);
        ctx.lineTo(rx, FLOOR_Y);
      }
      ctx.stroke();

      // Ceiling & Floor rails
      ctx.fillStyle = "#818CF8";
      ctx.fillRect(0, CEILING_Y - 6, TUNNEL_WIDTH, 6);
      ctx.fillStyle = "#38BDF8";
      ctx.fillRect(0, FLOOR_Y, TUNNEL_WIDTH, 6);

      // Hazards
      for (const h of st.hazards) {
        if (h.x > TUNNEL_WIDTH + 40 || h.x + h.width < -40) continue;
        ctx.beginPath();
        if (h.surface === "floor") {
          ctx.moveTo(h.x, FLOOR_Y);
          ctx.lineTo(h.x + h.width / 2, FLOOR_Y - h.height);
          ctx.lineTo(h.x + h.width, FLOOR_Y);
        } else {
          ctx.moveTo(h.x, CEILING_Y);
          ctx.lineTo(h.x + h.width / 2, CEILING_Y + h.height);
          ctx.lineTo(h.x + h.width, CEILING_Y);
        }
        ctx.closePath();
        ctx.fillStyle = "#F87171";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = h.surface === "floor" ? "#FCA5A5" : "#FBBF24";
        ctx.stroke();
      }

      // Shards
      for (const s of st.shards) {
        if (s.collected || s.x > TUNNEL_WIDTH + 20 || s.x < -20) continue;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = "#FBBF24";
        ctx.fillRect(-7, -7, 14, 14);
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-7, -7, 14, 14);
        ctx.restore();
      }

      // Subtle landing shadow on target surface
      const shadowY = st.surface === "floor" ? FLOOR_Y - 2 : CEILING_Y + 2;
      const distToSurface = Math.abs(
        (st.surface === "floor" ? FLOOR_Y - RUNNER_RADIUS : CEILING_Y + RUNNER_RADIUS) -
          st.runnerY
      );
      const shadowScale = Math.max(0.45, 1 - distToSurface / 220);
      ctx.beginPath();
      ctx.ellipse(RUNNER_X, shadowY, 16 * shadowScale, 3.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(190, 244, 62, 0.35)";
      ctx.fill();

      // Runner trail
      if (!reducedMotion) {
        ctx.beginPath();
        ctx.moveTo(RUNNER_X - 42, st.runnerY);
        ctx.lineTo(RUNNER_X, st.runnerY);
        ctx.strokeStyle = "rgba(190, 244, 62, 0.35)";
        ctx.lineWidth = 10;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      // Luminous runner
      ctx.beginPath();
      ctx.arc(RUNNER_X, st.runnerY, RUNNER_RADIUS + 4, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(190, 244, 62, 0.18)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(RUNNER_X, st.runnerY, RUNNER_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = "#BEF43E";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#FFFFFF";
      ctx.stroke();

      // Direction eye
      ctx.beginPath();
      ctx.arc(
        RUNNER_X + 5,
        st.runnerY + (st.surface === "floor" ? -3 : 3),
        3,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = "#0B0D12";
      ctx.fill();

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
        const next = stepGravitySwitch(prev, dt);
        stateRef.current = next;
        if (next.shardsCollected > prev.shardsCollected) {
          sound.playSuccess();
        }
        if (next.phase === "finished") {
          syncUi(next);
          void finishRun(next);
        } else if (now - lastHudRef.current > 80) {
          lastHudRef.current = now;
          syncUi(next);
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
  }, [finishRun, reducedMotion, syncUi]);

  useRunPause(phase==="active"||String(phase)==="countdown",phase==="paused",togglePause);
  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-3">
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
              <span className="text-[#B4B6C5]">Dist</span>
              <span className="font-mono font-bold tabular-nums text-white">
                {hud.distanceM}m
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#FBBF24]" />
              <span className="font-mono font-bold tabular-nums text-[#FBBF24]">
                {hud.shards}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-block text-xs font-mono text-[#B4B6C5]">
              Best <strong className="text-white tabular-nums">{best}</strong>
            </span>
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

        {/* Canvas Viewport */}
        <div className="relative w-auto max-w-full max-h-[calc(var(--play-height,calc(100dvh-100px))-135px)] aspect-[8/3] min-h-[240px] mx-auto">
          <canvas
            ref={canvasRef}
            aria-label="Gravity Switch neon tunnel"
            style={{ touchAction: "none" }}
            onPointerDown={(e) => {
              if (phase === "active") {
                e.preventDefault();
                handleFlip();
              }
            }}
            className="w-full h-full block cursor-pointer"
          />

          {/* Ready */}
          {phase === "ready" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#0B0D12]/82 backdrop-blur-xs">
              <div className="w-full max-w-sm rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 text-center space-y-3 shadow-2xl">
                <div className="w-11 h-11 rounded-2xl bg-[#BEF43E]/15 border border-[#BEF43E]/35 text-[#BEF43E] flex items-center justify-center mx-auto">
                  <ArrowUpDown className="w-5 h-5" />
                </div>
                <h2 className="font-display text-xl font-bold text-white">Gravity Switch</h2>
                <p className="text-xs text-[#B4B6C5]">
                  Tap, click, or press Space while grounded to flip between floor and ceiling. Grab +10 shards!
                </p>
                <button
                  type="button"
                  onClick={startNewRun}
                  className="w-full min-h-[46px] rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Launch Runner</span>
                </button>
              </div>
            </div>
          )}

          {/* Paused */}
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

          {/* Finished */}
          {phase === "finished" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#0B0D12]/88 backdrop-blur-xs">
              <div className="w-full max-w-sm rounded-2xl bg-[#171A22] border border-[#2B303B] p-4 sm:p-5 text-center space-y-3 shadow-2xl">
                <div className="flex items-center justify-center gap-2 text-[#BEF43E]">
                  <Trophy className="w-5 h-5" />
                  <span className="font-mono text-xs uppercase tracking-wider">Run Complete</span>
                </div>
                <h3 className="font-display text-2xl font-extrabold tabular-nums text-white">
                  {hud.score} <span className="text-sm text-[#BEF43E]">pts</span>
                </h3>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2">
                    <span className="text-[#B4B6C5] block">Distance</span>
                    <strong className="font-mono text-white tabular-nums">{hud.distanceM}m</strong>
                  </div>
                  <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2">
                    <span className="text-[#B4B6C5] block">Shards</span>
                    <strong className="font-mono text-[#FBBF24] tabular-nums">{hud.shards}</strong>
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

        {/* Thumb-reach Flip Control Bar */}
        <div className="px-4 py-3 bg-[#12151D] border-t border-[#2B303B] flex items-center justify-between gap-3">
          <span className="text-xs text-[#B4B6C5]">
            Tap arena or press <strong className="text-white">Space</strong> to flip
          </span>
          <button
            type="button"
            onPointerDown={(e) => {
              if (phase === "active") {
                e.preventDefault();
                handleFlip();
              }
            }}
            disabled={phase !== "active"}
            className="min-h-[44px] px-5 rounded-xl bg-[#BEF43E] text-[#0B0D12] font-display font-bold text-xs inline-flex items-center gap-2 cursor-pointer disabled:opacity-40"
          >
            <ArrowUpDown className="w-4 h-4" />
            <span>Switch Gravity</span>
          </button>
        </div>
      </div>
    </div>
  );
}
