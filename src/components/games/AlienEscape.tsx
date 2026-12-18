"use client";
import {useGameClock} from "@/components/game/Session";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  HelpCircle,
  KeyRound,
  Pause,
  Play,
  RotateCcw,
  Star,
  Timer,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import {
  ALIEN_ESCAPE_ROOMS,
  AlienEscapeState,
  EscapeDirection,
  EscapeMode,
  createAlienEscapeState,
  findShortestPath,
  getAlienRoomDef,
  getTileAt,
  getTotalStars,
  isExitPowered,
  revealRoomHint,
  stepAlienEscape,
  tickAlienEscape,
  undoLastPush,
} from "@/lib/games/alienEscape";
import { sound } from "@/lib/audio";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

const STARS_STORAGE_KEY = "bored_alien_escape_stars_v1";

function loadSavedStars(): Record<number, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STARS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    const out: Record<number, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const idx = Number(k);
      if (Number.isInteger(idx) && typeof v === "number" && v >= 0 && v <= 3) {
        out[idx] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function saveStars(starsByRoom: Record<number, number>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STARS_STORAGE_KEY, JSON.stringify(starsByRoom));
  } catch {
    // ignore storage errors
  }
}

export function AlienEscape({ activitySlug = "alien-escape" }: { activitySlug?: string }) {
  const clock=useGameClock();
  const [savedStars, setSavedStars] = useState<Record<number, number>>(() => loadSavedStars());
  const [mode, setMode] = useState<EscapeMode>("standard");
  const [showPregame, setShowPregame] = useState(true);
  const [selectedRoomIdx, setSelectedRoomIdx] = useState(0);
  const [gameState, setGameState] = useState<AlienEscapeState>(() =>
    createAlienEscapeState(0, "standard", loadSavedStars())
  );
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  const [submitNote, setSubmitNote] = useState("");

  const resultIdRef = useRef<string>(createRunResultId(activitySlug));
  const lastTickRef = useRef<number | null>(null);
  const [autoPathQueue, setAutoPathQueue] = useState<EscapeDirection[]>([]);

  useEffect(() => {
    return sound.subscribe((m) => setMuted(m));
  }, []);

  const submitRoomWin = useCallback(
    async (finalState: AlienEscapeState) => {
      const totalStars = getTotalStars(finalState.starsByRoom);
      const res = await submitGameResultOnce({
        activitySlug,
        score: totalStars * 100 + Math.round(finalState.timeRemainingMs / 100),
        moves: finalState.steps,
        resultId: resultIdRef.current,
        casual: finalState.mode === "relaxed",
      });
      if (res.success) {
        setEarnedXp(res.pointsEarned);
        if (res.casual) {
          setSubmitNote("Relaxed mode keeps stars local — clear in Standard 90s for XP.");
        } else if (res.isGuest) {
          setSubmitNote(res.message || "Sign in to save XP to the global leaderboard.");
        } else {
          setSubmitNote("");
        }
      }
    },
    [activitySlug]
  );

  // Monotonic alarm timer
  useEffect(() => {
    if (showPregame || gameState.phase !== "active" || gameState.mode !== "standard") {
      lastTickRef.current = null;
      return;
    }

    lastTickRef.current = clock.now();
    const interval = clock.repeat(() => {
      const now = clock.now();
      const delta = lastTickRef.current !== null ? Math.min(250, now - lastTickRef.current) : 100;
      lastTickRef.current = now;
      setGameState((prev) => {
        if (prev.phase !== "active" || prev.mode !== "standard") return prev;
        const next = tickAlienEscape(prev, delta);
        if (prev.phase === "active" && next.phase === "timeout") {
          sound.playError();
        }
        return next;
      });
    }, 120);

    return () => clock.cancel(interval);
  }, [gameState.mode, gameState.phase, showPregame]);

  // Pause solo play on blur in standard mode
  useEffect(() => {
    const onBlur = () => {
      setAutoPathQueue([]);
      setGameState((prev) =>
        !showPregame && prev.phase === "active" && prev.mode === "standard"
          ? { ...prev, phase: "paused" }
          : prev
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
  }, [showPregame]);

  const applyStep = useCallback(
    (dir: EscapeDirection) => {
      setGameState((prev) => {
        if (prev.phase !== "active") return prev;
        const res = stepAlienEscape(prev, dir);
        if (!res.moved) {
          sound.playClick();
          return res.state;
        }
        if (res.cleared) {
          sound.playWin();
          setSavedStars(res.state.starsByRoom);
          saveStars(res.state.starsByRoom);
          void submitRoomWin(res.state);
        } else if (res.pushedBlock) {
          sound.playFlip();
        } else {
          sound.playClick();
        }
        return res.state;
      });
    },
    [submitRoomWin]
  );

  // Step through queued tap-to-move path cleanly
  useEffect(() => {
    if (autoPathQueue.length === 0 || gameState.phase !== "active") return;
    const timer = clock.delay(() => {
      const [nextDir, ...rest] = autoPathQueue;
      setAutoPathQueue(rest);
      applyStep(nextDir);
    }, 80);
    return () => clock.cancel(timer);
  }, [applyStep, autoPathQueue, gameState.phase]);

  const startRoom = useCallback(
    (roomIdx: number, chosenMode: EscapeMode) => {
      setAutoPathQueue([]);
      sound.playClick();
      resultIdRef.current = createRunResultId(`${activitySlug}-r${roomIdx + 1}`);
      setEarnedXp(null);
      setSubmitNote("");
      setSelectedRoomIdx(roomIdx);
      setMode(chosenMode);
      setShowPregame(false);
      setGameState(createAlienEscapeState(roomIdx, chosenMode, savedStars));
    },
    [activitySlug, savedStars]
  );

  const handleUndo = useCallback(() => {
    setAutoPathQueue([]);
    sound.playClick();
    setGameState((prev) => undoLastPush(prev));
  }, []);

  const handleResetRoom = useCallback(() => {
    setAutoPathQueue([]);
    sound.playClick();
    resultIdRef.current = createRunResultId(`${activitySlug}-r${gameState.roomIndex + 1}`);
    setEarnedXp(null);
    setSubmitNote("");
    setGameState((prev) => createAlienEscapeState(prev.roomIndex, prev.mode, prev.starsByRoom));
  }, [activitySlug, gameState.roomIndex]);

  const handleHint = useCallback(() => {
    sound.playClick();
    setGameState((prev) => revealRoomHint(prev));
  }, []);

  const handleTileTap = useCallback(
    (x: number, y: number) => {
      if (gameState.phase !== "active") return;
      const path = findShortestPath(gameState, x, y);
      if (!path || path.length === 0) {
        setAutoPathQueue([]);
        return;
      }
      const [first, ...rest] = path;
      setAutoPathQueue(rest);
      applyStep(first);
    },
    [applyStep, gameState]
  );

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showPregame) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        setAutoPathQueue([]);
        applyStep("UP");
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        setAutoPathQueue([]);
        applyStep("DOWN");
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        setAutoPathQueue([]);
        applyStep("LEFT");
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        setAutoPathQueue([]);
        applyStep("RIGHT");
      } else if ((e.key === "z" || e.key === "Z") && !e.repeat) {
        e.preventDefault();
        handleUndo();
      } else if ((e.key === "r" || e.key === "R") && !e.repeat) {
        e.preventDefault();
        handleResetRoom();
      } else if ((e.key === "h" || e.key === "H") && !e.repeat) {
        e.preventDefault();
        handleHint();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [applyStep, handleHint, handleResetRoom, handleUndo, showPregame]);

  const roomDef = getAlienRoomDef(gameState.roomIndex);
  const exitPowered = isExitPowered(gameState);
  const secondsLeft = Math.ceil(gameState.timeRemainingMs / 1000);
  const totalStarsEarned = getTotalStars(savedStars);

  if (showPregame) {
    return (
      <div className="w-full max-w-3xl mx-auto rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 sm:p-6 space-y-5 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#1E0B3B] border border-[#818CF8]/40 flex items-center justify-center shrink-0">
              <div className="w-7 h-7 rounded-full bg-[#BEF43E] border-2 border-[#0B0D12] flex items-center justify-center">
                <div className="flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0B0D12]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0B0D12]" />
                </div>
              </div>
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                Alien Escape
              </h2>
              <p className="text-xs sm:text-sm text-[#B4B6C5]">
                Guide the lime alien through 8 campaign ship decks and unlimited endless sectors.
              </p>
            </div>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-[#0B0D12] border border-[#2B303B] text-xs font-mono font-bold text-[#FBBF24] inline-flex items-center gap-1.5 self-start sm:self-center">
            <Star className="w-4 h-4 fill-[#FBBF24] text-[#FBBF24]" />
            <span className="tabular-nums">{totalStarsEarned} Stars (∞ Endless)</span>
          </div>
        </div>

        {/* Mode Toggle */}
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
            Standard · 90s Alarm
          </button>
          <button
            type="button"
            onClick={() => setMode("relaxed")}
            className={`min-h-[44px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === "relaxed"
                ? "bg-[#818CF8] text-[#0B0D12]"
                : "text-[#B4B6C5] hover:text-white"
            }`}
          >
            Relaxed · Untimed
          </button>
        </div>

        {/* 8-Room Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {ALIEN_ESCAPE_ROOMS.map((room, idx) => {
            const stars = savedStars[idx] ?? 0;
            const selected = selectedRoomIdx === idx;
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSelectedRoomIdx(idx);
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer min-h-[76px] flex flex-col justify-between ${
                  selected
                    ? "bg-[#220B45] border-[#BEF43E] text-white"
                    : "bg-[#0B0D12] border-[#2B303B] text-[#B4B6C5] hover:border-[#818CF8]/60 hover:text-white"
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span>DECK 0{room.id}</span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-3 h-3 ${
                          s <= stars
                            ? "fill-[#FBBF24] text-[#FBBF24]"
                            : "text-[#2B303B]"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <span className="font-display text-xs font-bold text-white line-clamp-1">
                  {room.name}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <p className="text-xs text-[#B4B6C5]">
            Controls: <strong className="text-white">Arrows / WASD</strong>, D-pad, or <strong className="text-white">tap reachable tiles</strong>.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => startRoom(8, mode)}
              className="min-h-[48px] px-4 rounded-xl bg-[#220B45] border border-[#818CF8]/60 hover:border-[#BEF43E] text-[#BEF43E] font-display font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>∞ Endless (Deck 09+)</span>
            </button>
            <button
              type="button"
              onClick={() => startRoom(selectedRoomIdx, mode)}
              className="min-h-[48px] px-6 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Enter Deck {String(selectedRoomIdx + 1).padStart(2, "0")}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto rounded-2xl bg-[#150A28] border border-[#3B2366] p-3 sm:p-5 space-y-3 shadow-2xl select-none">
      {/* Top Compact HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0B0D12]/80 border border-[#2B303B] rounded-xl px-3 py-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              setAutoPathQueue([]);
              setShowPregame(true);
            }}
            className="min-h-[36px] px-2.5 rounded-lg bg-[#171A22] border border-[#2B303B] text-xs font-semibold text-[#B4B6C5] hover:text-white cursor-pointer"
          >
            Decks
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-bold text-[#BEF43E]">
                {roomDef.id <= 8 ? `0${roomDef.id}/08` : `∞ DECK ${roomDef.id}`}
              </span>
              <h2 className="font-display text-xs sm:text-sm font-bold text-white truncate">
                {roomDef.name}
              </h2>
            </div>
          </div>
        </div>

        {/* Inventory + Relay + Timer */}
        <div className="flex items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#171A22] border border-[#2B303B]">
            <KeyRound className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span className="font-mono font-bold tabular-nums text-white">
              {gameState.inventory.cyan}
            </span>
            <KeyRound className="w-3.5 h-3.5 text-[#FBBF24] ml-1" />
            <span className="font-mono font-bold tabular-nums text-white">
              {gameState.inventory.gold}
            </span>
          </div>

          {gameState.relayStepsLeft > 0 && (
            <div className="px-2.5 py-1 rounded-lg bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] font-mono font-bold tabular-nums">
              Gate: {gameState.relayStepsLeft}
            </div>
          )}

          <div
            aria-live="polite"
            className={`px-2.5 py-1 rounded-lg border font-mono font-bold tabular-nums inline-flex items-center gap-1 ${
              gameState.mode === "relaxed"
                ? "bg-[#818CF8]/15 border-[#818CF8]/40 text-[#818CF8]"
                : secondsLeft <= 20
                ? "bg-[#F87171]/15 border-[#F87171]/50 text-[#F87171]"
                : "bg-[#171A22] border-[#2B303B] text-white"
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            <span>{gameState.mode === "relaxed" ? "Relaxed" : `${secondsLeft}s`}</span>
          </div>

          <button
            type="button"
            onClick={() => sound.toggleMute()}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            className="min-w-[36px] min-h-[36px] rounded-lg bg-[#171A22] border border-[#2B303B] text-[#B4B6C5] hover:text-white flex items-center justify-center cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Status + Optional Hint */}
      <div className="flex items-center justify-between gap-2 text-xs px-1">
        <p className="text-[#E2E8F0] truncate">{gameState.statusMessage}</p>
        <span className="font-mono text-[#B4B6C5] shrink-0 tabular-nums">
          Steps: {gameState.steps}
        </span>
      </div>

      {gameState.hintVisible && (
        <div className="rounded-xl bg-[#818CF8]/15 border border-[#818CF8]/40 px-3 py-2 text-xs text-[#E0E7FF]">
          <strong>Ship AI Hint:</strong> {roomDef.hint}
        </div>
      )}

      {/* Top-Down Ship Grid */}
      <div className="relative flex justify-center items-center py-1">
        <div
          className="grid gap-1 p-2 rounded-2xl bg-[#0B0D12] border-2 border-[#3B2366] shadow-inner w-full max-w-[min(100%,calc(var(--play-height,calc(100dvh-100px))-215px),720px)]"
          style={{
            gridTemplateColumns: `repeat(${gameState.width}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: gameState.height }).map((_, y) =>
            Array.from({ length: gameState.width }).map((__, x) => {
              const tile = getTileAt(gameState, x, y);
              const k = `${x},${y}`;
              const isPlayer = gameState.player.x === x && gameState.player.y === y;
              const hasBlock = gameState.blocks.some((b) => b.x === x && b.y === y);
              const isSwitchOn = gameState.activatedSwitches.includes(k);
              const isDoorOpen = gameState.openedDoors.includes(k);
              const isKeyCollected = gameState.collectedKeys.includes(k);
              const isGateOpen = tile === "T" && gameState.relayStepsLeft > 0;

              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleTileTap(x, y)}
                  aria-label={`Tile ${x},${y}`}
                  className={`aspect-square rounded-md sm:rounded-lg relative flex items-center justify-center transition-colors cursor-pointer ${
                    tile === "#"
                      ? "bg-[#241342] border border-[#3B2366]/80"
                      : tile === "E"
                      ? exitPowered
                        ? "bg-[#BEF43E]/25 border-2 border-[#BEF43E]"
                        : "bg-[#171A22] border-2 border-dashed border-[#64748B]"
                      : tile === "P"
                      ? "bg-[#818CF8]/20 border border-[#818CF8]"
                      : "bg-[#141720] hover:bg-[#1C2130] border border-[#222736]"
                  }`}
                >
                  {/* Power Switch */}
                  {tile === "^" && (
                    <span
                      className={`w-3/5 h-3/5 rounded-full flex items-center justify-center border ${
                        isSwitchOn
                          ? "bg-[#BEF43E] border-white text-[#0B0D12]"
                          : "bg-[#220B45] border-[#BEF43E] text-[#BEF43E]"
                      }`}
                    >
                      <Zap className="w-3/5 h-3/5" />
                    </span>
                  )}

                  {/* Pressure Plate */}
                  {tile === "P" && !hasBlock && (
                    <span className="w-1/2 h-1/2 rounded-sm border-2 border-dashed border-[#818CF8]" />
                  )}

                  {/* Escape Pod */}
                  {tile === "E" && !isPlayer && (
                    <span
                      className={`w-3/4 h-3/4 rounded-lg flex items-center justify-center text-[10px] font-mono font-black ${
                        exitPowered
                          ? "bg-[#BEF43E] text-[#0B0D12]"
                          : "bg-[#20232C] text-[#94A3B8]"
                      }`}
                    >
                      POD
                    </span>
                  )}

                  {/* Keycards */}
                  {tile === "k" && !isKeyCollected && (
                    <KeyRound className="w-3/5 h-3/5 text-[#38BDF8]" />
                  )}
                  {tile === "g" && !isKeyCollected && (
                    <KeyRound className="w-3/5 h-3/5 text-[#FBBF24]" />
                  )}

                  {/* Locked Doors */}
                  {tile === "D" && !isDoorOpen && (
                    <div className="w-full h-full rounded-md bg-[#38BDF8]/25 border-2 border-[#38BDF8] flex items-center justify-center">
                      <span className="text-[10px] font-mono font-bold text-[#38BDF8]">C</span>
                    </div>
                  )}
                  {tile === "G" && !isDoorOpen && (
                    <div className="w-full h-full rounded-md bg-[#FBBF24]/25 border-2 border-[#FBBF24] flex items-center justify-center">
                      <span className="text-[10px] font-mono font-bold text-[#FBBF24]">G</span>
                    </div>
                  )}

                  {/* Timing Relay */}
                  {tile === "t" && !isPlayer && (
                    <div className="w-3/4 h-3/4 rounded-full bg-[#22C55E]/20 border-2 border-[#22C55E] flex items-center justify-center">
                      <Timer className="w-3/5 h-3/5 text-[#22C55E]" />
                    </div>
                  )}

                  {/* Timing Gate */}
                  {tile === "T" && (
                    <div
                      className={`w-full h-full rounded-md flex items-center justify-center font-mono text-[10px] font-bold ${
                        isGateOpen
                          ? "bg-[#22C55E]/15 border border-dashed border-[#22C55E]/60 text-[#22C55E]"
                          : "bg-[#F87171]/30 border-2 border-[#F87171] text-[#F87171]"
                      }`}
                    >
                      {isGateOpen ? gameState.relayStepsLeft : "×"}
                    </div>
                  )}

                  {/* Movable Block */}
                  {hasBlock && (
                    <div
                      className={`absolute inset-1 rounded-md border-2 flex items-center justify-center ${
                        tile === "P"
                          ? "bg-[#BEF43E] border-white text-[#0B0D12]"
                          : "bg-[#818CF8] border-[#E0E7FF] text-[#0B0D12]"
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-xs border-2 border-current" />
                    </div>
                  )}

                  {/* Lime Alien Mascot */}
                  {isPlayer && (
                    <div className="absolute inset-0.5 rounded-full bg-[#BEF43E] border-2 border-[#0B0D12] flex flex-col items-center justify-center shadow-md z-10">
                      <div className="flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0B0D12]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0B0D12]" />
                      </div>
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Overlay for Room Cleared / Timeout / Paused */}
        {(gameState.phase === "room_cleared" ||
          gameState.phase === "campaign_complete" ||
          gameState.phase === "timeout" ||
          gameState.phase === "paused") && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#0B0D12]/88 backdrop-blur-xs rounded-2xl">
            <div className="w-full max-w-sm rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 text-center space-y-4 shadow-2xl">
              {gameState.phase === "paused" && (
                <>
                  <Pause className="w-10 h-10 mx-auto text-[#818CF8]" />
                  <h3 className="font-display text-xl font-bold text-white">Paused</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setGameState((prev) => ({ ...prev, phase: "active" }))
                    }
                    className="w-full min-h-[44px] rounded-xl bg-[#BEF43E] text-[#0B0D12] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Resume</span>
                  </button>
                </>
              )}

              {gameState.phase === "timeout" && (
                <>
                  <Timer className="w-10 h-10 mx-auto text-[#F87171]" />
                  <h3 className="font-display text-xl font-bold text-white">Alarm Expired!</h3>
                  <p className="text-xs text-[#B4B6C5]">
                    Only Deck 0{roomDef.id} resets — your saved stars are safe.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetRoom}
                    className="w-full min-h-[44px] rounded-xl bg-[#BEF43E] text-[#0B0D12] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Retry Deck 0{roomDef.id}</span>
                  </button>
                </>
              )}

              {(gameState.phase === "room_cleared" ||
                gameState.phase === "campaign_complete") && (
                <>
                  <Trophy className="w-10 h-10 mx-auto text-[#BEF43E]" />
                  <div className="space-y-1">
                    <h3 className="font-display text-xl font-bold text-white">
                      {gameState.phase === "campaign_complete"
                        ? "All 8 Campaign Decks Escaped!"
                        : `Deck ${String(roomDef.id).padStart(2, "0")} Cleared!`}
                    </h3>
                    <p className="text-xs text-[#B4B6C5]">
                      Cleared in {gameState.steps} steps
                      {gameState.mode === "standard" ? ` with ${secondsLeft}s left` : ""}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-2">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-7 h-7 ${
                          s <= gameState.lastStarsEarned
                            ? "fill-[#FBBF24] text-[#FBBF24]"
                            : "text-[#2B303B]"
                        }`}
                      />
                    ))}
                  </div>

                  {earnedXp !== null && earnedXp > 0 && (
                    <div className="rounded-xl bg-[#BEF43E]/12 border border-[#BEF43E]/30 px-3 py-1.5 text-xs font-semibold text-[#BEF43E]">
                      +{earnedXp} Account XP earned!
                    </div>
                  )}
                  {submitNote && (
                    <p className="text-[11px] text-[#B4B6C5]">{submitNote}</p>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => startRoom(gameState.roomIndex + 1, gameState.mode)}
                      className="min-h-[44px] rounded-xl bg-[#BEF43E] text-[#0B0D12] font-bold text-xs sm:text-sm cursor-pointer"
                    >
                      {gameState.phase === "campaign_complete" ? "Endless Deck 09 →" : "Next Deck →"}
                    </button>

                    <Link
                      href="/explore"
                      className="min-h-[44px] rounded-xl bg-[#20232C] border border-[#2B303B] text-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center"
                    >
                      Back to Games
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Thumb-reach Controls + Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={gameState.undoStack.length === 0 || gameState.phase !== "active"}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#171A22] hover:bg-[#20232C] border border-[#2B303B] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Undo2 className="w-4 h-4" />
            <span>Undo Push</span>
          </button>

          <button
            type="button"
            onClick={handleResetRoom}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#171A22] hover:bg-[#20232C] border border-[#2B303B] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Deck</span>
          </button>

          <button
            type="button"
            onClick={handleHint}
            disabled={gameState.hintVisible || gameState.phase !== "active"}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#171A22] hover:bg-[#20232C] border border-[#2B303B] text-xs font-semibold text-[#818CF8] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Hint</span>
          </button>
        </div>

        {/* Accessible 44px+ D-Pad */}
        <div className="grid grid-cols-3 gap-1.5">
          <div />
          <button
            type="button"
            aria-label="Move Up"
            onClick={() => applyStep("UP")}
            className="w-12 h-11 rounded-xl bg-[#171A22] hover:bg-[#20232C] border border-[#2B303B] text-white flex items-center justify-center cursor-pointer active:scale-95"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Move Left"
            onClick={() => applyStep("LEFT")}
            className="w-12 h-11 rounded-xl bg-[#171A22] hover:bg-[#20232C] border border-[#2B303B] text-white flex items-center justify-center cursor-pointer active:scale-95"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="Move Down"
            onClick={() => applyStep("DOWN")}
            className="w-12 h-11 rounded-xl bg-[#171A22] hover:bg-[#20232C] border border-[#2B303B] text-white flex items-center justify-center cursor-pointer active:scale-95"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="Move Right"
            onClick={() => applyStep("RIGHT")}
            className="w-12 h-11 rounded-xl bg-[#171A22] hover:bg-[#20232C] border border-[#2B303B] text-white flex items-center justify-center cursor-pointer active:scale-95"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
