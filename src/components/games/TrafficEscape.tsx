"use client";
import {useRunPause} from "@/components/game/Session";
import { getCanvasDprCap, getTargetFps, reportFrameDelta } from "@/lib/performanceMode";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Car,
  Fuel,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  TRAFFIC_LANE_COUNT,
  TRAFFIC_LANE_W,
  TRAFFIC_PLAYER_H,
  TRAFFIC_PLAYER_W,
  TRAFFIC_PLAYER_Y,
  TRAFFIC_PX_PER_METER,
  TRAFFIC_ROAD_H,
  TRAFFIC_ROAD_W,
  TRAFFIC_SHOULDER_W,
  TrafficEscapeState,
  createTrafficEscapeState,
  getLaneCenterX,
  pauseTrafficEscape,
  requestLaneChange,
  resumeTrafficEscape,
  startTrafficEscape,
  stepTrafficEscape,
} from "@/lib/games/trafficEscape";
import { sound } from "@/lib/audio";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

const BEST_KEY = "bored_traffic_escape_best_v1";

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

export function TrafficEscape({ activitySlug = "traffic-escape" }: { activitySlug?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<TrafficEscapeState>(createTrafficEscapeState(808));
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const lastHudRef = useRef<number>(0);
  const swipeRef = useRef<{ id: number; startX: number } | null>(null);
  const resultIdRef = useRef<string>(createRunResultId(activitySlug));

  const [phase, setPhase] = useState<TrafficEscapeState["phase"]>("ready");
  const [hud, setHud] = useState({ score: 0, meters: 0, tokens: 0, countdownSec: 2 });
  const [best, setBest] = useState(() => loadBest());
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  const [submitNote, setSubmitNote] = useState("");

  useEffect(() => {
    return sound.subscribe((m) => setMuted(m));
  }, []);

  const syncUi = useCallback((st: TrafficEscapeState) => {
    setPhase(st.phase);
    setHud({
      score: st.score,
      meters: Math.floor(st.distancePx / TRAFFIC_PX_PER_METER),
      tokens: st.tokensCollected,
      countdownSec: Math.max(1, Math.ceil(st.countdownRemainingMs / 1000)),
    });
  }, []);

  const finishRun = useCallback(
    async (finalState: TrafficEscapeState) => {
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
    const started = startTrafficEscape(Math.floor(Date.now() % 1000000));
    stateRef.current = started;
    lastFrameRef.current = performance.now();
    syncUi(started);
  }, [activitySlug, syncUi]);

  const steer = useCallback((delta: -1 | 1) => {
    const res = requestLaneChange(stateRef.current, delta);
    if (res.accepted) {
      stateRef.current = res.state;
      sound.playClick();
    }
  }, []);

  const togglePause = useCallback(() => {
    const cur = stateRef.current;
    if (cur.phase === "active" || cur.phase === "countdown") {
      stateRef.current = pauseTrafficEscape(cur);
      syncUi(stateRef.current);
    } else if (cur.phase === "paused") {
      lastFrameRef.current = performance.now();
      stateRef.current = resumeTrafficEscape(cur);
      syncUi(stateRef.current);
    }
  }, [syncUi]);

  useEffect(() => {
    const onBlur = () => {
      swipeRef.current = null;
      if (
        stateRef.current.phase === "active" ||
        stateRef.current.phase === "countdown"
      ) {
        stateRef.current = pauseTrafficEscape(stateRef.current);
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
      if (e.repeat) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        steer(-1);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        steer(1);
      } else if (e.key === " " && stateRef.current.phase === "ready") {
        e.preventDefault();
        startNewRun();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [startNewRun, steer]);

  useEffect(() => {
    let disposed = false;

    const draw = (st: TrafficEscapeState) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, getCanvasDprCap());
      const targetW = Math.floor(TRAFFIC_ROAD_W * dpr);
      const targetH = Math.floor(TRAFFIC_ROAD_H * dpr);
      if (
        canvas.width !== targetW ||
        canvas.height !== targetH
      ) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Shoulders
      ctx.fillStyle = "#0B0D12";
      ctx.fillRect(0, 0, TRAFFIC_ROAD_W, TRAFFIC_ROAD_H);

      // Asphalt highway
      ctx.fillStyle = "#171A22";
      ctx.fillRect(
        TRAFFIC_SHOULDER_W,
        0,
        TRAFFIC_LANE_COUNT * TRAFFIC_LANE_W,
        TRAFFIC_ROAD_H
      );

      // Road edge strips
      ctx.fillStyle = "#2B303B";
      ctx.fillRect(TRAFFIC_SHOULDER_W - 4, 0, 4, TRAFFIC_ROAD_H);
      ctx.fillRect(TRAFFIC_ROAD_W - TRAFFIC_SHOULDER_W, 0, 4, TRAFFIC_ROAD_H);

      // Scrolling dashed lane lines
      const dashOffset = st.distancePx % 48;
      ctx.strokeStyle = "rgba(180, 182, 197, 0.35)";
      ctx.lineWidth = 3;
      ctx.setLineDash([24, 24]);
      ctx.lineDashOffset = -dashOffset;
      for (let i = 1; i < TRAFFIC_LANE_COUNT; i++) {
        const lx = TRAFFIC_SHOULDER_W + i * TRAFFIC_LANE_W;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, TRAFFIC_ROAD_H);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Fuel tokens
      for (const t of st.tokens) {
        if (t.collected) continue;
        const tx = getLaneCenterX(t.lane);
        ctx.beginPath();
        ctx.arc(tx, t.y, t.radius + 4, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(251, 191, 36, 0.22)";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(tx, t.y, t.radius, 0, Math.PI * 2);
        ctx.fillStyle = "#FBBF24";
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "#FFFFFF";
        ctx.stroke();
      }

      // Traffic vehicles
      for (const v of st.vehicles) {
        const vx = getLaneCenterX(v.lane) - v.width / 2;
        ctx.fillStyle = v.color;
        ctx.beginPath();
        ctx.roundRect(vx, v.y, v.width, v.height, 10);
        ctx.fill();

        // Rear windshield
        ctx.fillStyle = "#0B0D12";
        ctx.beginPath();
        ctx.roundRect(vx + 7, v.y + v.height - 22, v.width - 14, 12, 3);
        ctx.fill();

        // Taillights
        ctx.fillStyle = "#F87171";
        ctx.fillRect(vx + 5, v.y + v.height - 5, 8, 3);
        ctx.fillRect(vx + v.width - 13, v.y + v.height - 5, 8, 3);
      }

      // Player compact lime car
      const px = st.playerX - TRAFFIC_PLAYER_W / 2;
      const py = TRAFFIC_PLAYER_Y - TRAFFIC_PLAYER_H / 2;
      ctx.save();
      if (st.phase === "countdown") {
        ctx.globalAlpha = 0.78;
      }
      ctx.fillStyle = "#BEF43E";
      ctx.beginPath();
      ctx.roundRect(px, py, TRAFFIC_PLAYER_W, TRAFFIC_PLAYER_H, 11);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#FFFFFF";
      ctx.stroke();

      // Windshield
      ctx.fillStyle = "#0B0D12";
      ctx.beginPath();
      ctx.roundRect(px + 6, py + 14, TRAFFIC_PLAYER_W - 12, 16, 4);
      ctx.fill();

      // Headlights
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(px + 5, py + 2, 8, 4);
      ctx.fillRect(px + TRAFFIC_PLAYER_W - 13, py + 2, 8, 4);
      ctx.restore();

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
      if (prev.phase === "active" || prev.phase === "countdown") {
        const next = stepTrafficEscape(prev, dt);
        stateRef.current = next;
        if (next.tokensCollected > prev.tokensCollected) {
          sound.playSuccess();
        }
        if (next.phase === "finished") {
          syncUi(next);
          void finishRun(next);
        } else if (prev.phase !== next.phase || now - lastHudRef.current > 80) {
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
  }, [finishRun, syncUi]);

  useRunPause(phase==="active"||String(phase)==="countdown",phase==="paused",togglePause);
  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-3">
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
                {hud.meters}m
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Fuel className="w-3.5 h-3.5 text-[#FBBF24]" />
              <span className="font-mono font-bold tabular-nums text-[#FBBF24]">
                {hud.tokens}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-block text-xs font-mono text-[#B4B6C5]">
              Best <strong className="text-white tabular-nums">{best}</strong>
            </span>
            {(phase === "active" || phase === "countdown" || phase === "paused") && (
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

        {/* Highway Viewport */}
        <div className="relative w-full h-[calc(var(--play-height,calc(100dvh-100px))-135px)] min-h-[340px] flex items-center justify-center bg-[#0B0D12]">
          <canvas
            ref={canvasRef}
            aria-label="Traffic Escape city highway"
            style={{ touchAction: "none" }}
            onPointerDown={(e) => {
              if (phase !== "active" && phase !== "countdown") return;
              swipeRef.current = { id: e.pointerId, startX: e.clientX };
            }}
            onPointerMove={(e) => {
              if (!swipeRef.current || swipeRef.current.id !== e.pointerId) return;
              const dx = e.clientX - swipeRef.current.startX;
              if (Math.abs(dx) >= 24) {
                steer(dx > 0 ? 1 : -1);
                swipeRef.current = null;
              }
            }}
            onPointerUp={(e) => {
              if (!swipeRef.current || swipeRef.current.id !== e.pointerId) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = e.clientX - rect.left;
              steer(relX < rect.width / 2 ? -1 : 1);
              swipeRef.current = null;
            }}
            onPointerCancel={() => {
              swipeRef.current = null;
            }}
            className="h-full max-w-full aspect-[400/520] block cursor-pointer"
          />

          {phase === "countdown" && (
            <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
              <div className="px-4 py-2 rounded-2xl bg-[#171A22]/90 border border-[#BEF43E] font-display text-lg font-bold text-[#BEF43E]">
                Safe Start · {hud.countdownSec}
              </div>
            </div>
          )}

          {phase === "ready" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#0B0D12]/84 backdrop-blur-xs">
              <div className="w-full max-w-sm rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 text-center space-y-3 shadow-2xl">
                <div className="w-11 h-11 rounded-2xl bg-[#BEF43E]/15 border border-[#BEF43E]/35 text-[#BEF43E] flex items-center justify-center mx-auto">
                  <Car className="w-5 h-5" />
                </div>
                <h2 className="font-display text-xl font-bold text-white">Traffic Escape</h2>
                <p className="text-xs text-[#B4B6C5]">
                  Swipe or use Left / Right arrows to change lanes. Grab fuel tokens (+5) and dodge oncoming city traffic!
                </p>
                <button
                  type="button"
                  onClick={startNewRun}
                  className="w-full min-h-[46px] rounded-xl bg-[#BEF43E] text-[#0B0D12] font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Hit the Highway</span>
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

          {phase === "finished" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#0B0D12]/88 backdrop-blur-xs">
              <div className="w-full max-w-sm rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 text-center space-y-3 shadow-2xl">
                <div className="flex items-center justify-center gap-2 text-[#F87171]">
                  <Trophy className="w-5 h-5 text-[#BEF43E]" />
                  <span className="font-mono text-xs uppercase tracking-wider text-[#B4B6C5]">
                    Highway Crash
                  </span>
                </div>
                <h3 className="font-display text-3xl font-extrabold tabular-nums text-white">
                  {hud.score} <span className="text-sm text-[#BEF43E]">pts</span>
                </h3>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2">
                    <span className="text-[#B4B6C5] block">Distance</span>
                    <strong className="font-mono text-white tabular-nums">{hud.meters}m</strong>
                  </div>
                  <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2">
                    <span className="text-[#B4B6C5] block">Fuel</span>
                    <strong className="font-mono text-[#FBBF24] tabular-nums">{hud.tokens}</strong>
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

        {/* Thumb-reach Steering Controls */}
        <div className="px-4 py-2.5 bg-[#12151D] border-t border-[#2B303B] grid grid-cols-2 gap-3">
          <button
            type="button"
            aria-label="Steer Left"
            onPointerDown={(e) => {
              if (phase === "active" || phase === "countdown") {
                e.preventDefault();
                steer(-1);
              }
            }}
            disabled={phase !== "active" && phase !== "countdown"}
            className="min-h-[48px] rounded-xl bg-[#171A22] hover:bg-[#20232C] border border-[#2B303B] text-white font-display font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Lane Left</span>
          </button>
          <button
            type="button"
            aria-label="Steer Right"
            onPointerDown={(e) => {
              if (phase === "active" || phase === "countdown") {
                e.preventDefault();
                steer(1);
              }
            }}
            disabled={phase !== "active" && phase !== "countdown"}
            className="min-h-[48px] rounded-xl bg-[#171A22] hover:bg-[#20232C] border border-[#2B303B] text-white font-display font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
          >
            <span>Lane Right</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
