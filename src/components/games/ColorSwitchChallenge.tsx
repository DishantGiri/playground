"use client";
import {useRunPause} from "@/components/game/Session";
import { getCanvasDprCap, getTargetFps, reportFrameDelta } from "@/lib/performanceMode";
import "./padLandscape.css";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Compass,
  Eye,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  COLOR_SWITCH_MAX_MISSES,
  ColorSwitchState,
  GATE_CX,
  GATE_CY,
  GATE_RADIUS,
  GATE_RING_THICKNESS,
  GATE_SEGMENTS,
  GateSegmentId,
  ORB_RADIUS,
  createColorSwitchState,
  launchColorOrb,
  pauseColorSwitch,
  resumeColorSwitch,
  startColorSwitch,
  stepColorSwitch,
} from "@/lib/games/colorSwitchChallenge";
import { sound } from "@/lib/audio";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

const BEST_KEY = "bored_color_switch_best_v1";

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

const LOGICAL_W = 480;
const LOGICAL_H = 380;

function drawSymbol(
  ctx: CanvasRenderingContext2D,
  segId: GateSegmentId,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;

  if (segId === 0) {
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();
  } else if (segId === 1) {
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.95, size * 0.85);
    ctx.lineTo(-size * 0.95, size * 0.85);
    ctx.closePath();
    ctx.fill();
  } else if (segId === 2) {
    ctx.fillRect(-size * 0.85, -size * 0.85, size * 1.7, size * 1.7);
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.1);
    ctx.lineTo(size * 1.0, 0);
    ctx.lineTo(0, size * 1.1);
    ctx.lineTo(-size * 1.0, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function ColorSwitchChallenge({
  activitySlug = "color-switch-challenge",
}: {
  activitySlug?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<ColorSwitchState>(createColorSwitchState(false, 314));
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const spaceHeldRef = useRef(false);
  const resultIdRef = useRef<string>(createRunResultId(activitySlug));

  const [shapeFirst, setShapeFirst] = useState(false);
  const [phase, setPhase] = useState<ColorSwitchState["phase"]>("ready");
  const [hud, setHud] = useState({
    score: 0,
    livesLeft: COLOR_SWITCH_MAX_MISSES,
    speedDeg: 95,
    targetSeg: 0 as GateSegmentId,
    nextSeg: 1 as GateSegmentId,
    reversalNotice: null as string | null,
    lastOutcome: null as ColorSwitchState["lastOutcome"],
  });
  const [best, setBest] = useState(() => loadBest());
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  const [submitNote, setSubmitNote] = useState("");

  useEffect(() => {
    return sound.subscribe((m) => setMuted(m));
  }, []);

  const syncUi = useCallback((st: ColorSwitchState) => {
    setPhase(st.phase);
    setHud({
      score: st.score,
      livesLeft: st.livesLeft,
      speedDeg: Math.round(st.angularSpeedDeg),
      targetSeg: st.targetSegment,
      nextSeg: st.nextTargetSegment,
      reversalNotice: st.reversalNotice,
      lastOutcome: st.lastOutcome,
    });
  }, []);

  const finishRun = useCallback(
    async (finalState: ColorSwitchState) => {
      sound.playError();
      setBest(saveBest(finalState.score));
      const resultId = resultIdRef.current;
      const res = await submitGameResultOnce({
        activitySlug,
        score: finalState.score,
        moves: finalState.crossings,
        resultId,
      });
      if (resultId !== resultIdRef.current) return;
      if (!res.success) setSubmitNote(res.error || "Unable to save this result.");
      if (res.success) {
        setEarnedXp(res.pointsEarned);
        if (res.isGuest) {
          setSubmitNote(res.message || "Sign in to save XP to the global leaderboard.");
        }
      }
    },
    [activitySlug]
  );

  const startNewRun = useCallback(
    (useShapeFirst = shapeFirst) => {
      sound.playClick();
      resultIdRef.current = createRunResultId(activitySlug);
      setEarnedXp(null);
      setSubmitNote("");
      const started = startColorSwitch(useShapeFirst, Math.floor(Date.now() % 1000000) + 1);
      stateRef.current = started;
      lastFrameRef.current = performance.now();
      syncUi(started);
    },
    [activitySlug, shapeFirst, syncUi]
  );

  const handleLaunch = useCallback(() => {
    const cur = stateRef.current;
    if (cur.phase !== "active") return;
    const res = launchColorOrb(cur);
    if (res.launched) {
      stateRef.current = res.state;
      sound.playFlip();
    }
  }, []);

  const togglePause = useCallback(() => {
    const cur = stateRef.current;
    if (cur.phase === "active") {
      stateRef.current = pauseColorSwitch(cur);
      syncUi(stateRef.current);
    } else if (cur.phase === "paused") {
      lastFrameRef.current = performance.now();
      stateRef.current = resumeColorSwitch(cur);
      syncUi(stateRef.current);
    }
  }, [syncUi]);

  useEffect(() => {
    const onBlur = () => {
      spaceHeldRef.current = false;
      if (stateRef.current.phase === "active") {
        stateRef.current = pauseColorSwitch(stateRef.current);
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
      if (stateRef.current.phase === "active") handleLaunch();
      else if (stateRef.current.phase === "ready") startNewRun();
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
  }, [handleLaunch, startNewRun]);

  useEffect(() => {
    let disposed = false;

    const draw = (st: ColorSwitchState) => {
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

      ctx.fillStyle = "#0B0D12";
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Rotating 4-segment gate
      ctx.save();
      ctx.translate(GATE_CX, GATE_CY);
      ctx.rotate((st.gateAngleDeg * Math.PI) / 180);

      for (const seg of GATE_SEGMENTS) {
        const startRad = (seg.id * 90 * Math.PI) / 180;
        const endRad = ((seg.id + 1) * 90 * Math.PI) / 180;
        const strokeColor = st.shapeFirst
          ? ["#E2E8F0", "#94A3B8", "#CBD5E1", "#64748B"][seg.id]
          : seg.color;

        ctx.beginPath();
        ctx.arc(0, 0, GATE_RADIUS, startRad + 0.03, endRad - 0.03);
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = GATE_RING_THICKNESS;
        ctx.stroke();

        // Distinct geometric symbol in middle of segment
        const midRad = ((seg.id * 90 + 45) * Math.PI) / 180;
        const sx = Math.cos(midRad) * GATE_RADIUS;
        const sy = Math.sin(midRad) * GATE_RADIUS;
        drawSymbol(ctx, seg.id, sx, sy, 7, "#0B0D12");
      }
      ctx.restore();

      // Center ring readout
      ctx.beginPath();
      ctx.arc(GATE_CX, GATE_CY, 34, 0, Math.PI * 2);
      ctx.fillStyle = "#171A22";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#2B303B";
      ctx.stroke();

      const targetMeta = GATE_SEGMENTS[st.targetSegment];
      const orbColor = st.shapeFirst ? "#F8FAFC" : targetMeta.color;
      drawSymbol(ctx, st.targetSegment, GATE_CX, GATE_CY, 11, orbColor);

      // Player orb
      ctx.beginPath();
      ctx.arc(GATE_CX, st.orbY, ORB_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = orbColor;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#FFFFFF";
      ctx.stroke();
      drawSymbol(ctx, st.targetSegment, GATE_CX, st.orbY, 7, "#0B0D12");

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
        const res = stepColorSwitch(prev, dt);
        stateRef.current = res.state;
        if (res.event === "hit" || res.event === "center") {
          sound.playSuccess();
          syncUi(res.state);
        } else if (res.event === "miss") {
          sound.playError();
          syncUi(res.state);
        } else if (res.event === "gameover") {
          syncUi(res.state);
          void finishRun(res.state);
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

  const targetMeta = GATE_SEGMENTS[hud.targetSeg];
  const nextMeta = GATE_SEGMENTS[hud.nextSeg];

  useRunPause(phase==="active"||String(phase)==="countdown",phase==="paused",togglePause);
  return (
    <div data-gate={phase} className="w-full max-w-2xl mx-auto flex flex-col gap-3">
      <div className="relative w-full rounded-2xl overflow-hidden bg-[#0B0D12] border border-[#2B303B] shadow-2xl select-none">
        {/* Top HUD */}
        <div className="px-3 sm:px-4 py-2.5 bg-[#12151D] border-b border-[#2B303B] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-1.5">
              <span className="text-[#B4B6C5]">Score</span>
              <span className="font-mono font-bold tabular-nums text-[#BEF43E]">
                {hud.score}
              </span>
            </div>
            <div className="h-4 w-px bg-[#2B303B]" />
            <div className="flex items-center gap-1" aria-label={`Lives remaining ${hud.livesLeft}`}>
              {Array.from({ length: COLOR_SWITCH_MAX_MISSES }).map((_, i) => (
                <span
                  key={i}
                  className={`w-3 h-3 rounded-full border ${
                    i < hud.livesLeft
                      ? "bg-[#BEF43E] border-[#BEF43E]"
                      : "bg-[#171A22] border-[#F87171]/60"
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1 text-xs font-mono text-[#B4B6C5] tabular-nums">
              <span>{hud.speedDeg}°/s</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const nextSF = !shapeFirst;
                setShapeFirst(nextSF);
                stateRef.current = { ...stateRef.current, shapeFirst: nextSF };
              }}
              className={`min-h-[44px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                shapeFirst
                  ? "bg-[#FFFFFF] text-[#0B0D12] border-white"
                  : "bg-[#171A22] text-[#B4B6C5] border-[#2B303B] hover:text-white"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Shape-First</span>
            </button>

            {(phase === "active" || phase === "paused") && (
              <button
                type="button"
                onClick={togglePause}
                aria-label={phase === "paused" ? "Resume game" : "Pause game"}
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[#171A22] border border-[#2B303B] text-white flex items-center justify-center cursor-pointer"
              >
                {phase === "paused" ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => sound.toggleMute()}
              aria-label={muted ? "Unmute sound" : "Mute sound"}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#171A22] border border-[#2B303B] text-[#B4B6C5] hover:text-white flex items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Target / Next / Reversal strip */}
        <div className="px-3 sm:px-4 py-1.5 bg-[#0B0D12] border-b border-[#2B303B]/60 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>
            Match: <strong className="text-white">{targetMeta.symbolName}</strong>
            {!shapeFirst && (
              <span className="text-[#B4B6C5]"> ({targetMeta.name})</span>
            )}
          </span>
          {hud.reversalNotice && (
            <span className="px-2 py-0.5 rounded-md bg-[#FBBF24]/20 border border-[#FBBF24]/50 text-[#FBBF24] font-mono text-[11px] font-bold">
              {hud.reversalNotice}
            </span>
          )}
          <span className="text-[#B4B6C5]">
            Next: <strong className="text-white">{nextMeta.symbolName}</strong>
          </span>
        </div>

        {/* Canvas Arena */}
        <div className="relative w-full h-[calc(var(--play-height,calc(100dvh-100px))-175px)] min-h-[320px] mx-auto flex items-center justify-center">
          <canvas
            ref={canvasRef}
            aria-label="Color Switch Challenge arena"
            style={{ touchAction: "none" }}
            onPointerDown={(e) => {
              if (phase === "active") {
                e.preventDefault();
                handleLaunch();
              }
            }}
            className="h-full max-w-full aspect-[480/380] object-contain block cursor-pointer"
          />

          {hud.lastOutcome && !hud.lastOutcome.hit && phase === "active" && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#F87171]/20 border border-[#F87171] text-[#F87171] text-[11px] font-semibold pointer-events-none">
              Missed! Needed {GATE_SEGMENTS[hud.lastOutcome.expectedSeg].symbolName}, hit{" "}
              {GATE_SEGMENTS[hud.lastOutcome.actualSeg].symbolName}
            </div>
          )}

          {phase === "ready" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#0B0D12]/84 backdrop-blur-xs">
              <div className="w-full max-w-sm rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 text-center space-y-3 shadow-2xl">
                <div className="w-11 h-11 rounded-2xl bg-[#BEF43E]/15 border border-[#BEF43E]/35 text-[#BEF43E] flex items-center justify-center mx-auto">
                  <Compass className="w-5 h-5" />
                </div>
                <h2 className="font-display text-xl font-bold text-white">
                  Color Switch Challenge
                </h2>
                <p className="text-xs text-[#B4B6C5]">
                  Tap or press Space to launch your orb through the matching gate segment (+10 pts, +5 center bonus). Three misses allowed.
                </p>
                <button
                  type="button"
                  onClick={() => startNewRun(shapeFirst)}
                  className="w-full min-h-[46px] rounded-xl bg-[#BEF43E] text-[#0B0D12] font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start Challenge</span>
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
                <Trophy className="w-9 h-9 mx-auto text-[#BEF43E]" />
                <h3 className="font-display text-3xl font-extrabold tabular-nums text-white">
                  {hud.score} <span className="text-sm text-[#BEF43E]">pts</span>
                </h3>
                {hud.lastOutcome && (
                  <p className="text-xs text-[#B4B6C5]">
                    Final miss: orb was <strong className="text-white">{GATE_SEGMENTS[hud.lastOutcome.expectedSeg].symbolName}</strong>, gate was <strong className="text-[#F87171]">{GATE_SEGMENTS[hud.lastOutcome.actualSeg].symbolName}</strong>.
                  </p>
                )}
                <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] px-3 py-2 flex items-center justify-between text-xs">
                  <span className="text-[#B4B6C5]">Personal Best</span>
                  <strong className="font-mono text-white tabular-nums">{best} pts</strong>
                </div>
                {earnedXp !== null && earnedXp > 0 && (
                  <p className="text-xs font-semibold text-[#BEF43E]">+{earnedXp} Account XP earned!</p>
                )}
                {submitNote && <p className="text-[11px] text-[#B4B6C5]">{submitNote}</p>}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => startNewRun(shapeFirst)}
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
