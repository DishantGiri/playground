"use client";
import {useGameClock} from "@/components/game/Session";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Grid3X3,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Timer,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  PuzzleDirection,
  PuzzleSize,
  SlidingBestRecord,
  SlidingPuzzleState,
  areAdjacentIndices,
  createSlidingPuzzleState,
  isBetterSlidingRecord,
  moveSlidingByDirection,
  moveSlidingTile,
  tickSlidingPuzzle,
  undoSlidingMove,
} from "@/lib/games/slidingPuzzle";
import { sound } from "@/lib/audio";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

const BESTS_KEY = "bored_sliding_puzzle_bests_v1";

interface BestBySize {
  3: SlidingBestRecord | null;
  4: SlidingBestRecord | null;
}

function loadBests(): BestBySize {
  if (typeof window === "undefined") return { 3: null, 4: null };
  try {
    const raw = localStorage.getItem(BESTS_KEY);
    if (!raw) return { 3: null, 4: null };
    const parsed = JSON.parse(raw) as Partial<BestBySize>;
    return {
      3: parsed[3] ?? null,
      4: parsed[4] ?? null,
    };
  } catch {
    return { 3: null, 4: null };
  }
}

function saveBest(size: PuzzleSize, record: SlidingBestRecord): BestBySize {
  const current = loadBests();
  if (isBetterSlidingRecord(record, current[size])) {
    current[size] = record;
    try {
      localStorage.setItem(BESTS_KEY, JSON.stringify(current));
    } catch {
      // ignore
    }
  }
  return current;
}

function formatMs(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function AlienLandscapeArtwork({
  viewBox = "0 0 360 360",
  className = "w-full h-full",
}: {
  viewBox?: string;
  className?: string;
}) {
  return (
    <svg viewBox={viewBox} className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="spSky" x1="0" y1="0" x2="0" y2="360" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#190B36" />
          <stop offset="60%" stopColor="#2D1554" />
          <stop offset="100%" stopColor="#0B0D12" />
        </linearGradient>
      </defs>
      <rect width="360" height="360" fill="url(#spSky)" />
      <circle cx="70" cy="54" r="3" fill="#FFFFFF" opacity="0.85" />
      <circle cx="145" cy="36" r="2.5" fill="#BEF43E" opacity="0.9" />
      <circle cx="212" cy="70" r="3" fill="#38BDF8" opacity="0.85" />
      <circle cx="322" cy="48" r="2.5" fill="#FFFFFF" opacity="0.75" />
      {/* Ringed planet */}
      <circle cx="272" cy="96" r="38" fill="#818CF8" />
      <ellipse
        cx="272"
        cy="96"
        rx="68"
        ry="15"
        transform="rotate(-18 272 96)"
        stroke="#BEF43E"
        strokeWidth="6"
        fill="none"
      />
      {/* Violet mountains & crystals */}
      <polygon points="0,275 82,162 164,275" fill="#231247" />
      <polygon points="105,275 190,136 276,275" fill="#321B63" />
      <polygon points="228,275 310,168 360,275" fill="#231247" />
      <polygon points="56,275 72,196 88,275" fill="#38BDF8" opacity="0.88" />
      <polygon points="282,275 298,206 314,275" fill="#BEF43E" opacity="0.8" />
      {/* Surface */}
      <rect x="0" y="275" width="360" height="85" fill="#171A22" />
      <rect x="0" y="275" width="360" height="4" fill="#818CF8" />
      {/* Lime alien explorer */}
      <rect
        x="150"
        y="214"
        width="60"
        height="64"
        rx="30"
        fill="#BEF43E"
        stroke="#0B0D12"
        strokeWidth="4"
      />
      <line x1="180" y1="214" x2="180" y2="196" stroke="#BEF43E" strokeWidth="5" strokeLinecap="round" />
      <circle cx="180" cy="193" r="7" fill="#BEF43E" />
      <circle cx="169" cy="238" r="5.5" fill="#0B0D12" />
      <circle cx="191" cy="238" r="5.5" fill="#0B0D12" />
      <path d="M170 256 Q180 264 190 256" stroke="#0B0D12" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export function SlidingPuzzle({ activitySlug = "sliding-puzzle" }: { activitySlug?: string }) {
  const clock=useGameClock();
  const [size, setSize] = useState<PuzzleSize>(3);
  const [gameState, setGameState] = useState<SlidingPuzzleState>(() =>
    createSlidingPuzzleState(3, 101)
  );
  const [bests, setBests] = useState<BestBySize>(() => loadBests());
  const [showPreview, setShowPreview] = useState(false);
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  const [submitNote, setSubmitNote] = useState("");

  const resultIdRef = useRef<string>(createRunResultId(activitySlug));
  const lastTickRef = useRef<number | null>(null);
  const swipeRef = useRef<{ index: number; x: number; y: number } | null>(null);

  useEffect(() => {
    return sound.subscribe((m) => setMuted(m));
  }, []);

  const submitWin = useCallback(
    async (finalState: SlidingPuzzleState) => {
      sound.playWin();
      const updated = saveBest(finalState.size, {
        actions: finalState.actions,
        timeMs: Math.round(finalState.elapsedMs),
      });
      setBests(updated);

      const score = Math.max(
        50,
        finalState.size * 300 - finalState.actions * 4 - Math.floor(finalState.elapsedMs / 1000) * 2
      );
      const res = await submitGameResultOnce({
        activitySlug,
        score,
        moves: finalState.actions,
        timeMs: Math.max(1, Math.round(finalState.elapsedMs)),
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

  // Monotonic timer starting on first move
  useEffect(() => {
    if (gameState.phase !== "active" || !gameState.timingStarted) {
      lastTickRef.current = null;
      return;
    }
    lastTickRef.current = clock.now();
    const interval = clock.repeat(() => {
      const now = clock.now();
      const delta = lastTickRef.current !== null ? Math.min(250, now - lastTickRef.current) : 100;
      lastTickRef.current = now;
      setGameState((prev) => tickSlidingPuzzle(prev, delta));
    }, 100);
    return () => clock.cancel(interval);
  }, [gameState.phase, gameState.timingStarted]);

  // Pause on blur
  useEffect(() => {
    const onBlur = () => {
      setGameState((prev) =>
        prev.phase === "active" && prev.timingStarted ? { ...prev, phase: "paused" } : prev
      );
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
  }, []);

  const startFreshPuzzle = useCallback(
    (nextSize: PuzzleSize) => {
      sound.playClick();
      resultIdRef.current = createRunResultId(activitySlug);
      setEarnedXp(null);
      setSubmitNote("");
      setSize(nextSize);
      setGameState(createSlidingPuzzleState(nextSize, Math.floor(Date.now() % 1000000) + 1));
    },
    [activitySlug]
  );

  const handleTileMove = useCallback(
    (index: number) => {
      setGameState((prev) => {
        const res = moveSlidingTile(prev, index);
        if (!res.moved) return prev;
        if (res.solved) {
          void submitWin(res.state);
        } else {
          sound.playClick();
        }
        return res.state;
      });
    },
    [submitWin]
  );

  const handleDirMove = useCallback(
    (dir: PuzzleDirection) => {
      setGameState((prev) => {
        const res = moveSlidingByDirection(prev, dir);
        if (!res.moved) return prev;
        if (res.solved) {
          void submitWin(res.state);
        } else {
          sound.playClick();
        }
        return res.state;
      });
    },
    [submitWin]
  );

  const handleUndo = useCallback(() => {
    setGameState((prev) => {
      const res = undoSlidingMove(prev);
      if (res.undone) sound.playFlip();
      return res.state;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        handleDirMove("UP");
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        handleDirMove("DOWN");
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        handleDirMove("LEFT");
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        handleDirMove("RIGHT");
      } else if ((e.key === "z" || e.key === "Z") && !e.repeat) {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDirMove, handleUndo]);

  const tileSpan = 360 / size;
  const blankIndex = gameState.board.indexOf(0);
  const currentBest = bests[size];

  return (
    <div className="w-full max-w-3xl mx-auto rounded-2xl bg-[#171A22] border border-[#2B303B] p-4 sm:p-5 space-y-4 shadow-2xl select-none">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Grid3X3 className="w-5 h-5 text-[#BEF43E]" />
          <h2 className="font-display text-base sm:text-lg font-bold text-white">
            Sliding Puzzle
          </h2>
          <div className="flex p-0.5 rounded-xl bg-[#0B0D12] border border-[#2B303B]">
            {([3, 4] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => startFreshPuzzle(sz)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-mono font-bold cursor-pointer ${
                  size === sz
                    ? "bg-[#BEF43E] text-[#0B0D12]"
                    : "text-[#B4B6C5] hover:text-white"
                }`}
              >
                {sz}×{sz}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <div className="px-2.5 py-1.5 rounded-xl bg-[#0B0D12] border border-[#2B303B] font-mono tabular-nums">
            <span className="text-[#B4B6C5] mr-1">Moves</span>
            <strong className="text-white">{gameState.actions}</strong>
          </div>
          <div className="px-2.5 py-1.5 rounded-xl bg-[#0B0D12] border border-[#2B303B] font-mono tabular-nums inline-flex items-center gap-1">
            <Timer className="w-3.5 h-3.5 text-[#38BDF8]" />
            <strong className="text-white">{formatMs(gameState.elapsedMs)}</strong>
          </div>
          <button
            type="button"
            onClick={() => sound.toggleMute()}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            className="min-w-[38px] min-h-[38px] rounded-xl bg-[#0B0D12] border border-[#2B303B] text-[#B4B6C5] hover:text-white flex items-center justify-center cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Board + Optional Preview */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-center justify-items-center">
        <div className="relative w-full max-w-[min(100%,calc(var(--play-height,calc(100dvh-100px))-225px),540px)] aspect-square rounded-2xl bg-[#0B0D12] border-2 border-[#2B303B] p-2">
          {gameState.phase === "finished" ? (
            <div className="relative w-full h-full rounded-xl overflow-hidden border-2 border-[#BEF43E]">
              <AlienLandscapeArtwork />
              <div className="absolute inset-0 bg-[#0B0D12]/72 backdrop-blur-[1px] flex flex-col items-center justify-center p-4 text-center space-y-3">
                <Trophy className="w-9 h-9 text-[#BEF43E]" />
                <div>
                  <h3 className="font-display text-xl font-bold text-white">
                    Illustration Restored!
                  </h3>
                  <p className="text-xs font-mono text-[#B4B6C5] tabular-nums">
                    {gameState.actions} moves · {formatMs(gameState.elapsedMs)}
                  </p>
                </div>
                {earnedXp !== null && earnedXp > 0 && (
                  <span className="px-3 py-1 rounded-full bg-[#BEF43E]/15 border border-[#BEF43E]/40 text-xs font-bold text-[#BEF43E]">
                    +{earnedXp} Account XP!
                  </span>
                )}
                {submitNote && <p className="text-[11px] text-[#B4B6C5]">{submitNote}</p>}
                <div className="flex gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => startFreshPuzzle(size)}
                    className="flex-1 min-h-[44px] rounded-xl bg-[#BEF43E] text-[#0B0D12] font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Play Again</span>
                  </button>
                  <Link
                    href="/explore"
                    className="flex-1 min-h-[44px] rounded-xl bg-[#20232C] border border-[#2B303B] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div
              className="w-full h-full grid gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
                touchAction: "none",
              }}
            >
              {gameState.board.map((tileVal, idx) => {
                if (tileVal === 0) {
                  return (
                    <div
                      key="blank"
                      aria-label="Empty slot"
                      className="rounded-xl bg-[#10131A] border border-dashed border-[#2B303B]"
                    />
                  );
                }

                const solvedPos = tileVal - 1;
                const origRow = Math.floor(solvedPos / size);
                const origCol = solvedPos % size;
                const canMove = areAdjacentIndices(idx, blankIndex, size);
                const isCorrectSpot = idx === solvedPos;

                return (
                  <button
                    key={tileVal}
                    type="button"
                    aria-label={`Tile ${tileVal}`}
                    onPointerDown={(e) => {
                      swipeRef.current = { index: idx, x: e.clientX, y: e.clientY };
                    }}
                    onPointerUp={() => {
                      if (!swipeRef.current || swipeRef.current.index !== idx) return;
                      swipeRef.current = null;
                      if (canMove) handleTileMove(idx);
                    }}
                    onPointerMove={(e) => {
                      if (!swipeRef.current || swipeRef.current.index !== idx) return;
                      const dx = e.clientX - swipeRef.current.x;
                      const dy = e.clientY - swipeRef.current.y;
                      if (Math.hypot(dx, dy) > 14 && canMove) {
                        swipeRef.current = null;
                        handleTileMove(idx);
                      }
                    }}
                    onClick={() => {
                      if (canMove) handleTileMove(idx);
                    }}
                    className={`relative rounded-xl overflow-hidden border transition-transform ${
                      canMove
                        ? "border-[#BEF43E]/65 hover:scale-[1.02] cursor-pointer"
                        : "border-[#2B303B] cursor-default"
                    }`}
                  >
                    <AlienLandscapeArtwork
                      viewBox={`${origCol * tileSpan} ${origRow * tileSpan} ${tileSpan} ${tileSpan}`}
                    />
                    <span
                      className={`absolute top-1 left-1 px-1.5 py-0.5 rounded-md text-[11px] font-mono font-bold tabular-nums ${
                        isCorrectSpot
                          ? "bg-[#BEF43E] text-[#0B0D12]"
                          : "bg-[#0B0D12]/80 text-white"
                      }`}
                    >
                      {tileVal}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {gameState.phase === "paused" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0B0D12]/85 rounded-2xl">
              <button
                type="button"
                onClick={() => setGameState((prev) => ({ ...prev, phase: "active" }))}
                className="min-h-[44px] px-5 rounded-xl bg-[#BEF43E] text-[#0B0D12] font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume Timer</span>
              </button>
            </div>
          )}
        </div>

        {/* Side Controls & Full Illustration Preview */}
        <div className="w-full md:w-56 flex flex-col gap-3">
          {showPreview && (
            <div className="rounded-xl overflow-hidden border border-[#818CF8]/50 bg-[#0B0D12] p-2 space-y-1.5">
              <span className="text-[11px] font-mono text-[#818CF8] block text-center">
                Goal Illustration
              </span>
              <div className="aspect-square w-full rounded-lg overflow-hidden">
                <AlienLandscapeArtwork />
              </div>
            </div>
          )}

          <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-3 text-xs space-y-1">
            <span className="text-[#B4B6C5] block">Best ({size}×{size})</span>
            <strong className="font-mono text-white tabular-nums">
              {currentBest
                ? `${currentBest.actions} moves · ${formatMs(currentBest.timeMs)}`
                : "—"}
            </strong>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => startFreshPuzzle(size)}
              className="min-h-[44px] px-3 rounded-xl bg-[#0B0D12] hover:bg-[#20232C] border border-[#2B303B] text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Shuffle className="w-4 h-4 text-[#BEF43E]" />
              <span>Shuffle</span>
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={gameState.history.length === 0 || gameState.phase !== "active"}
              className="min-h-[44px] px-3 rounded-xl bg-[#0B0D12] hover:bg-[#20232C] border border-[#2B303B] text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Undo2 className="w-4 h-4" />
              <span>Undo</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="min-h-[44px] px-3 rounded-xl bg-[#0B0D12] hover:bg-[#20232C] border border-[#2B303B] text-xs font-semibold text-[#818CF8] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>{showPreview ? "Hide Art" : "Preview"}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setGameState((prev) =>
                  prev.phase === "active"
                    ? { ...prev, phase: "paused" }
                    : prev.phase === "paused"
                    ? { ...prev, phase: "active" }
                    : prev
                )
              }
              disabled={gameState.phase === "finished"}
              className="min-h-[44px] px-3 rounded-xl bg-[#0B0D12] hover:bg-[#20232C] border border-[#2B303B] text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              {gameState.phase === "paused" ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              <span>{gameState.phase === "paused" ? "Resume" : "Pause"}</span>
            </button>
          </div>

          <p className="text-[11px] text-[#B4B6C5] leading-relaxed">
            Tap or swipe a tile next to the gap, or use Arrow keys / WASD to slide a tile into the blank.
          </p>
        </div>
      </div>
    </div>
  );
}
