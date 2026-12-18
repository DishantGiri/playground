"use client";
import {useRunPause} from "@/components/game/Session";
import { getCanvasDprCap, getTargetFps, reportFrameDelta } from "@/lib/performanceMode";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  STACK_SLAB_HEIGHT,
  StackTowerState,
  createStackTowerState,
  dropStackSlab,
  pauseStackTower,
  resumeStackTower,
  startStackTower,
  stepStackTower,
} from "@/lib/games/stackTower";
import { sound } from "@/lib/audio";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

const BEST_KEY = "bored_stack_tower_best_v1";

function loadBest(): number {
  if (typeof window === "undefined") return 0;
  try {
    return parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score: number): number {
  const prev = loadBest();
  const next = Math.max(prev, score);
  try {
    localStorage.setItem(BEST_KEY, String(next));
  } catch {
    // ignore
  }
  return next;
}

function projectIso(
  wx: number,
  wy: number,
  wz: number,
  cx: number,
  baseY: number,
  cameraY: number,
  scale: number
): { sx: number; sy: number } {
  const sx = cx + (wx - wz) * 0.866 * scale;
  const sy = baseY + (wx + wz) * 0.433 * scale - (wy - cameraY) * scale;
  return { sx, sy };
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  hue: number,
  alpha: number,
  cx: number,
  baseY: number,
  cameraY: number,
  scale: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;

  const hw = w / 2;
  const hd = d / 2;

  const t0 = projectIso(x - hw, y + h, z - hd, cx, baseY, cameraY, scale);
  const t1 = projectIso(x + hw, y + h, z - hd, cx, baseY, cameraY, scale);
  const t2 = projectIso(x + hw, y + h, z + hd, cx, baseY, cameraY, scale);
  const t3 = projectIso(x - hw, y + h, z + hd, cx, baseY, cameraY, scale);

  const b1 = projectIso(x + hw, y, z - hd, cx, baseY, cameraY, scale);
  const b2 = projectIso(x + hw, y, z + hd, cx, baseY, cameraY, scale);
  const b3 = projectIso(x - hw, y, z + hd, cx, baseY, cameraY, scale);

  // Left-front face (x - hw -> x + hw at z + hd)
  ctx.beginPath();
  ctx.moveTo(t3.sx, t3.sy);
  ctx.lineTo(t2.sx, t2.sy);
  ctx.lineTo(b2.sx, b2.sy);
  ctx.lineTo(b3.sx, b3.sy);
  ctx.closePath();
  ctx.fillStyle = `hsl(${hue}, 82%, 52%)`;
  ctx.fill();

  // Right-front face (z - hd -> z + hd at x + hw)
  ctx.beginPath();
  ctx.moveTo(t2.sx, t2.sy);
  ctx.lineTo(t1.sx, t1.sy);
  ctx.lineTo(b1.sx, b1.sy);
  ctx.lineTo(b2.sx, b2.sy);
  ctx.closePath();
  ctx.fillStyle = `hsl(${hue}, 82%, 38%)`;
  ctx.fill();

  // Top face
  ctx.beginPath();
  ctx.moveTo(t0.sx, t0.sy);
  ctx.lineTo(t1.sx, t1.sy);
  ctx.lineTo(t2.sx, t2.sy);
  ctx.lineTo(t3.sx, t3.sy);
  ctx.closePath();
  ctx.fillStyle = `hsl(${hue}, 90%, 66%)`;
  ctx.fill();

  ctx.restore();
}

export function StackTower({ activitySlug = "stack-tower" }: { activitySlug?: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<StackTowerState>(createStackTowerState());
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const resultIdRef = useRef<string>(createRunResultId(activitySlug));
  const spaceHeldRef = useRef(false);
  const perfectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (perfectTimerRef.current) clearTimeout(perfectTimerRef.current);
    };
  }, []);

  const [phase, setPhase] = useState<StackTowerState["phase"]>("ready");
  const [hud, setHud] = useState({
    score: 0,
    layers: 0,
    perfectStreak: 0,
    maxPerfectStreak: 0,
  });
  const [bestScore, setBestScore] = useState(() => loadBest());
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  const [submitNote, setSubmitNote] = useState("");
  const [perfectFlash, setPerfectFlash] = useState(false);

  useEffect(() => {
    return sound.subscribe((m) => setMuted(m));
  }, []);

  const syncUi = useCallback((st: StackTowerState) => {
    setPhase(st.phase);
    setHud({
      score: st.score,
      layers: st.layers,
      perfectStreak: st.perfectStreak,
      maxPerfectStreak: st.maxPerfectStreak,
    });
  }, []);

  const finishRun = useCallback(
    async (finalState: StackTowerState) => {
      const nextBest = saveBest(finalState.score);
      setBestScore(nextBest);
      sound.playError();

      const res = await submitGameResultOnce({
        activitySlug,
        score: finalState.score,
        moves: finalState.layers,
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

  const startNewGame = useCallback(() => {
    sound.playClick();
    resultIdRef.current = createRunResultId(activitySlug);
    setEarnedXp(null);
    setSubmitNote("");
    const started = startStackTower();
    stateRef.current = started;
    lastFrameRef.current = performance.now();
    syncUi(started);
  }, [activitySlug, syncUi]);

  const handleDrop = useCallback(() => {
    const cur = stateRef.current;
    if (cur.phase !== "active") return;
    const res = dropStackSlab(cur);
    stateRef.current = res.state;
    syncUi(res.state);

    if (res.state.phase === "finished") {
      void finishRun(res.state);
    } else if (res.perfect) {
      sound.playSuccess();
      setPerfectFlash(true);
      if (perfectTimerRef.current) clearTimeout(perfectTimerRef.current);
      perfectTimerRef.current = setTimeout(() => setPerfectFlash(false), 450);
    } else if (res.placed) {
      sound.playClick();
    }
  }, [finishRun, syncUi]);

  const togglePause = useCallback(() => {
    const cur = stateRef.current;
    if (cur.phase === "active") {
      stateRef.current = pauseStackTower(cur);
      syncUi(stateRef.current);
    } else if (cur.phase === "paused") {
      lastFrameRef.current = performance.now();
      stateRef.current = resumeStackTower(cur);
      syncUi(stateRef.current);
    }
  }, [syncUi]);

  // Blur auto-pause
  useEffect(() => {
    const onBlur = () => {
      spaceHeldRef.current = false;
      if (stateRef.current.phase === "active") {
        stateRef.current = pauseStackTower(stateRef.current);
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

  // Keyboard Space to drop (ignore repeat & held key)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== " ") return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      e.preventDefault();
      if (e.repeat || spaceHeldRef.current) return;
      spaceHeldRef.current = true;
      if (stateRef.current.phase === "active") {
        handleDrop();
      } else if (stateRef.current.phase === "ready") {
        startNewGame();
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
  }, [handleDrop, startNewGame]);

  // Canvas resize + render loop
  useEffect(() => {
    let disposed = false;

    const resize = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, getCanvasDprCap());
      const w = Math.max(280, Math.floor(rect.width));
      const h = Math.max(320, Math.floor(rect.height));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
    };

    resize();
    const observer=new ResizeObserver(resize);
    if(containerRef.current)observer.observe(containerRef.current);
    window.addEventListener("resize", resize);

    const loop = (now: number) => {
      if (disposed) return;
      if (document.hidden) {
        lastFrameRef.current = now;
        rafRef.current = requestAnimationFrame(loop);
        return;
      }
      const rawDt = lastFrameRef.current !== null ? now - lastFrameRef.current : 16;
      if (getTargetFps() <= 30 && rawDt < 28) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }
      const dt = Math.min(50, rawDt);
      lastFrameRef.current = now;
      reportFrameDelta(rawDt);

      if (stateRef.current.phase === "active") {
        stateRef.current = stepStackTower(stateRef.current, dt);
      }

      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (canvas && container) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, getCanvasDprCap());
          const cw = canvas.width / dpr;
          const ch = canvas.height / dpr;
          const st = stateRef.current;
          const scale = Math.min(cw / 340, ch / 380, 1.35);
          const cx = cw / 2;
          const baseY = ch * 0.72;

          ctx.save();
          ctx.scale(dpr, dpr);

          // Rising skyline gradient
          const grad = ctx.createLinearGradient(0, 0, 0, ch);
          const altitudeShift = Math.min(40, st.layers * 1.5);
          grad.addColorStop(0, `hsl(${245 - altitudeShift}, 45%, 10%)`);
          grad.addColorStop(1, "#0B0D12");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, cw, ch);

          // Subtle skyline silhouettes scrolling downward with cameraY
          const parallax = st.cameraY * 0.35 * scale;
          ctx.fillStyle = "rgba(35, 39, 58, 0.45)";
          const buildings = [
            { x: 0.08, w: 0.1, h: 120 },
            { x: 0.2, w: 0.08, h: 170 },
            { x: 0.72, w: 0.09, h: 155 },
            { x: 0.84, w: 0.11, h: 110 },
          ];
          for (const b of buildings) {
            const by = ch - b.h + parallax;
            if (by < ch + 40) {
              ctx.fillRect(cw * b.x, by, cw * b.w, b.h + 40);
            }
          }

          // Visible tower blocks (cull far below camera)
          for (const block of st.blocks) {
            const screenOffset = (block.y - st.cameraY) * scale;
            if (baseY - screenOffset > ch + 140) continue;
            drawIsoBox(
              ctx,
              block.x,
              block.y,
              block.z,
              block.w,
              STACK_SLAB_HEIGHT,
              block.d,
              block.hue,
              1,
              cx,
              baseY,
              st.cameraY,
              scale
            );
          }

          // Soft shadow on top slab under moving slab
          if (st.moving && st.blocks.length > 0) {
            const top = st.blocks[st.blocks.length - 1];
            const m = st.moving;
            const left = Math.max(top.x - top.w / 2, m.x - m.w / 2);
            const right = Math.min(top.x + top.w / 2, m.x + m.w / 2);
            const back = Math.max(top.z - top.d / 2, m.z - m.d / 2);
            const front = Math.min(top.z + top.d / 2, m.z + m.d / 2);
            if (right > left && front > back) {
              const sy = top.y + STACK_SLAB_HEIGHT + 0.5;
              const p0 = projectIso(left, sy, back, cx, baseY, st.cameraY, scale);
              const p1 = projectIso(right, sy, back, cx, baseY, st.cameraY, scale);
              const p2 = projectIso(right, sy, front, cx, baseY, st.cameraY, scale);
              const p3 = projectIso(left, sy, front, cx, baseY, st.cameraY, scale);
              ctx.beginPath();
              ctx.moveTo(p0.sx, p0.sy);
              ctx.lineTo(p1.sx, p1.sy);
              ctx.lineTo(p2.sx, p2.sy);
              ctx.lineTo(p3.sx, p3.sy);
              ctx.closePath();
              ctx.fillStyle = "rgba(11, 13, 18, 0.28)";
              ctx.fill();
            }

            drawIsoBox(
              ctx,
              m.x,
              m.y,
              m.z,
              m.w,
              STACK_SLAB_HEIGHT,
              m.d,
              m.hue,
              1,
              cx,
              baseY,
              st.cameraY,
              scale
            );
          }

          // Falling overhang pieces
          for (const oh of st.overhangs) {
            drawIsoBox(
              ctx,
              oh.x,
              oh.y,
              oh.z,
              oh.w,
              STACK_SLAB_HEIGHT,
              oh.d,
              oh.hue,
              oh.alpha,
              cx,
              baseY,
              st.cameraY,
              scale
            );
          }

          ctx.restore();
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener("resize", resize);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useRunPause(phase==="active"||String(phase)==="countdown",phase==="paused",togglePause);
  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-3">
      <div
        ref={containerRef}
        className="relative w-full h-[calc(var(--play-height,calc(100dvh-100px))-58px)] min-h-[380px] rounded-2xl overflow-hidden bg-[#0B0D12] border border-[#2B303B] shadow-2xl select-none"
      >
        {/* Top HUD */}
        <div className="absolute inset-x-0 top-0 z-20 px-3 sm:px-4 py-2.5 bg-[#12151D]/90 backdrop-blur-xs border-b border-[#2B303B] flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-1.5">
              <span className="text-[#B4B6C5]">Score</span>
              <span className="font-mono font-bold tabular-nums text-[#BEF43E]">
                {hud.score}
              </span>
            </div>
            <div className="h-4 w-px bg-[#2B303B]" />
            <div className="flex items-center gap-1.5">
              <span className="text-[#B4B6C5]">Layers</span>
              <span className="font-mono font-bold tabular-nums text-white">
                {hud.layers}
              </span>
            </div>
            {hud.perfectStreak > 0 && (
              <span className="px-2 py-0.5 rounded-lg bg-[#BEF43E]/15 border border-[#BEF43E]/35 text-[#BEF43E] font-mono text-[11px] font-bold inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                {hud.perfectStreak}x
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-block text-xs font-mono text-[#B4B6C5]">
              Best <strong className="text-white tabular-nums">{bestScore}</strong>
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

        {/* Perfect toast */}
        {perfectFlash && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-full bg-[#BEF43E] text-[#0B0D12] font-display text-xs font-black uppercase tracking-wider pointer-events-none">
            Perfect +2
          </div>
        )}

        {/* Canvas */}
        <canvas
          ref={canvasRef}
          aria-label="Stack Tower isometric arena"
          style={{ touchAction: "none" }}
          onPointerDown={(e) => {
            if (phase === "active") {
              e.preventDefault();
              handleDrop();
            }
          }}
          className="w-full h-full block cursor-pointer"
        />

        {/* Ready Pregame */}
        {phase === "ready" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#0B0D12]/82 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl bg-[#171A22] border border-[#2B303B] p-6 text-center space-y-4 shadow-2xl">
              <div className="w-12 h-12 rounded-2xl bg-[#BEF43E]/15 border border-[#BEF43E]/35 text-[#BEF43E] flex items-center justify-center mx-auto">
                <Layers className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-2xl font-bold text-white">Stack Tower</h2>
                <p className="text-xs sm:text-sm text-[#B4B6C5]">
                  Tap anywhere or press Space to drop sliding slabs. Align within 3% for a Perfect +1 bonus!
                </p>
              </div>
              <button
                type="button"
                onClick={startNewGame}
                className="w-full min-h-[48px] rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Stacking</span>
              </button>
            </div>
          </div>
        )}

        {/* Pause */}
        {phase === "paused" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#0B0D12]/82 backdrop-blur-xs">
            <div className="w-full max-w-xs rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 text-center space-y-4">
              <h3 className="font-display text-xl font-bold text-white">Paused</h3>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={togglePause}
                  className="w-full min-h-[44px] rounded-xl bg-[#BEF43E] text-[#0B0D12] font-bold text-sm cursor-pointer"
                >
                  Resume
                </button>
                <button
                  type="button"
                  onClick={startNewGame}
                  className="w-full min-h-[44px] rounded-xl bg-[#20232C] border border-[#2B303B] text-white font-semibold text-xs cursor-pointer"
                >
                  Restart
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {phase === "finished" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#0B0D12]/88 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 text-center space-y-4 shadow-2xl">
              <div className="w-11 h-11 rounded-2xl bg-[#BEF43E]/15 border border-[#BEF43E]/35 text-[#BEF43E] flex items-center justify-center mx-auto">
                <Trophy className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[#B4B6C5]">
                  Tower Collapsed
                </p>
                <h3 className="font-display text-3xl font-extrabold tabular-nums text-white">
                  {hud.score} <span className="text-sm text-[#BEF43E]">pts</span>
                </h3>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2.5">
                  <span className="text-[#B4B6C5] block">Layers</span>
                  <strong className="font-mono text-base tabular-nums text-white">
                    {hud.layers}
                  </strong>
                </div>
                <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2.5">
                  <span className="text-[#B4B6C5] block">Best Streak</span>
                  <strong className="font-mono text-base tabular-nums text-[#BEF43E]">
                    {hud.maxPerfectStreak}
                  </strong>
                </div>
                <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-2.5">
                  <span className="text-[#B4B6C5] block">Best</span>
                  <strong className="font-mono text-base tabular-nums text-white">
                    {bestScore}
                  </strong>
                </div>
              </div>

              {earnedXp !== null && earnedXp > 0 && (
                <div className="rounded-xl bg-[#BEF43E]/12 border border-[#BEF43E]/30 px-3 py-1.5 text-xs font-semibold text-[#BEF43E]">
                  +{earnedXp} Account XP earned!
                </div>
              )}
              {submitNote && (
                <p className="text-[11px] text-[#B4B6C5]">{submitNote}</p>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={startNewGame}
                  className="min-h-[44px] rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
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
  );
}
