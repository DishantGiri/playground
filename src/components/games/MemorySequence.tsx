"use client";
import {useRunPause} from "@/components/game/Session";
import "./padLandscape.css";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Circle,
  Diamond,
  Music,
  Pause,
  Play,
  RotateCcw,
  Square,
  Triangle,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  MEMORY_PADS,
  MEMORY_SEQ_WIN_TARGET,
  MemoryPadMeta,
  MemorySeqMode,
  MemorySequenceState,
  completeMemoryPlayback,
  createMemorySequenceState,
  getCadenceMs,
  pauseMemorySequence,
  pressMemoryPad,
  resumeMemorySequence,
  startMemorySequence,
} from "@/lib/games/memorySequence";
import { sound } from "@/lib/audio";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

const BESTS_KEY = "bored_memory_sequence_bests_v1";

function loadBests(): { standard: number; learning: number } {
  if (typeof window === "undefined") return { standard: 0, learning: 0 };
  try {
    const raw = localStorage.getItem(BESTS_KEY);
    if (!raw) return { standard: 0, learning: 0 };
    const p = JSON.parse(raw) as { standard?: number; learning?: number };
    return {
      standard: typeof p.standard === "number" ? p.standard : 0,
      learning: typeof p.learning === "number" ? p.learning : 0,
    };
  } catch {
    return { standard: 0, learning: 0 };
  }
}

function saveBest(mode: MemorySeqMode, completed: number): { standard: number; learning: number } {
  const b = loadBests();
  if (completed > b[mode]) {
    b[mode] = completed;
    try {
      localStorage.setItem(BESTS_KEY, JSON.stringify(b));
    } catch {
      // ignore
    }
  }
  return b;
}

function playPadTone(freqHz: number, durationMs = 240): void {
  if (sound.isMuted() || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freqHz, now);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + durationMs / 1000);
    osc.connect(gain);
    gain.connect(sound.output(ctx));
    osc.start(now);
    osc.stop(now + durationMs / 1000);
    osc.onended = () => { void ctx.close().catch(() => {}); };
  } catch {
    // ignore WebAudio failures when audio is disabled
  }
}

function PadShapeIcon({ shape, active }: { shape: MemoryPadMeta["shape"]; active: boolean }) {
  const cls = `w-10 h-10 sm:w-12 sm:h-12 ${active ? "text-[#0B0D12]" : "text-current"}`;
  if (shape === "circle") return <Circle className={cls} strokeWidth={2.5} />;
  if (shape === "triangle") return <Triangle className={cls} strokeWidth={2.5} />;
  if (shape === "square") return <Square className={cls} strokeWidth={2.5} />;
  return <Diamond className={cls} strokeWidth={2.5} />;
}

export function MemorySequence({ activitySlug = "memory-sequence" }: { activitySlug?: string }) {
  const [mode, setMode] = useState<MemorySeqMode>("standard");
  const [gameState, setGameState] = useState<MemorySequenceState>(() =>
    createMemorySequenceState("standard", 707)
  );
  const [litPad, setLitPad] = useState<0 | 1 | 2 | 3 | null>(null);
  const [bests, setBests] = useState(() => loadBests());
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  const [submitNote, setSubmitNote] = useState("");

  const resultIdRef = useRef<string>(createRunResultId(activitySlug));
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const playbackTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    return sound.subscribe((m) => setMuted(m));
  }, []);

  const clearPlaybackTimers = useCallback(() => {
    clearTimeout(feedbackTimer.current);
    for (const t of playbackTimersRef.current) clearTimeout(t);
    playbackTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearPlaybackTimers();
  }, [clearPlaybackTimers]);

  const finishAndSubmit = useCallback(
    async (finalState: MemorySequenceState) => {
      const updatedBests = saveBest(finalState.mode, finalState.completedSequences);
      setBests(updatedBests);
      if (finalState.won) {
        sound.playWin();
      } else {
        sound.playError();
      }

      const resultId = resultIdRef.current;
      const res = await submitGameResultOnce({
        activitySlug,
        score: finalState.completedSequences * 25 + (finalState.won ? 100 : 0),
        moves: finalState.completedSequences,
        resultId,
        casual: finalState.mode === "learning",
      });
      if (resultId !== resultIdRef.current) return;
      if (!res.success) setSubmitNote(res.error || "Unable to save this result.");
      if (res.success) {
        setEarnedXp(res.pointsEarned);
        if (res.casual) {
          setSubmitNote("Learning mode saves progress locally — play Standard for XP.");
        } else if (res.isGuest) {
          setSubmitNote(res.message || "Sign in to save XP to the global leaderboard.");
        }
      }
    },
    [activitySlug]
  );

  // Schedule deterministic playback with dark gaps between repeated flashes
  useEffect(() => {
    clearPlaybackTimers();
    if (gameState.phase !== "playback") {
      return;
    }

    const gen = gameState.playbackGeneration;
    const seq = gameState.sequence;
    const { flashMs, gapMs } = getCadenceMs(gameState.mode);
    const stepMs = flashMs + gapMs;

    // Small initial pause before starting playback
    const leadIn = 260;
    seq.forEach((padId, idx) => {
      const onAt = leadIn + idx * stepMs;
      const offAt = onAt + flashMs;

      playbackTimersRef.current.push(
        setTimeout(() => {
          setLitPad(padId);
          playPadTone(MEMORY_PADS[padId].freqHz, Math.min(260, flashMs - 40));
        }, onAt)
      );

      playbackTimersRef.current.push(
        setTimeout(() => {
          setLitPad((cur) => (cur === padId ? null : cur));
        }, offAt)
      );
    });

    const unlockAt = leadIn + seq.length * stepMs;
    playbackTimersRef.current.push(
      setTimeout(() => {
        setLitPad(null);
        setGameState((prev) => completeMemoryPlayback(prev, gen));
      }, unlockAt)
    );

    return () => clearPlaybackTimers();
  }, [clearPlaybackTimers, gameState.mode, gameState.phase, gameState.playbackGeneration, gameState.sequence]);

  // Pause on blur
  useEffect(() => {
    const onBlur = () => {
      clearPlaybackTimers();
      setLitPad(null);
      setGameState((prev) => pauseMemorySequence(prev));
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
  }, [clearPlaybackTimers]);

  const startNewRun = useCallback(
    (chosenMode: MemorySeqMode) => {
      clearPlaybackTimers();
      setLitPad(null);
      sound.playClick();
      resultIdRef.current = createRunResultId(activitySlug);
      setEarnedXp(null);
      setSubmitNote("");
      setMode(chosenMode);
      setGameState(startMemorySequence(chosenMode, Math.floor(Date.now() % 1000000) + 1));
    },
    [activitySlug, clearPlaybackTimers]
  );

  const handlePadInput = useCallback(
    (padId: 0 | 1 | 2 | 3) => {
      if (gameState.phase !== "input") return;
      setLitPad(padId);
      playPadTone(MEMORY_PADS[padId].freqHz, 170);
      clearTimeout(feedbackTimer.current);
      feedbackTimer.current = setTimeout(() => {
        setLitPad((cur) => (cur === padId ? null : cur));
      }, 180);

      const res = pressMemoryPad(gameState, padId);
      if (!res.accepted) return;
      setGameState(res.state);

      if (res.state.mode === "learning" && !res.correct) {
        sound.playError();
        return;
      }

      if (res.state.phase === "finished") {
        void finishAndSubmit(res.state);
      } else if (res.roundCompleted) {
        const updated = saveBest(res.state.mode, res.state.completedSequences);
        setBests(updated);
        sound.playSuccess();
      }
    },
    [finishAndSubmit, gameState]
  );

  // Keys 1-4 mapped to pads
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "1") handlePadInput(0);
      else if (e.key === "2") handlePadInput(1);
      else if (e.key === "3") handlePadInput(2);
      else if (e.key === "4") handlePadInput(3);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handlePadInput]);

  useRunPause(gameState.phase==="playback"||gameState.phase==="input",gameState.phase==="paused",()=>{setLitPad(null);setGameState(prev=>prev.phase==="paused"?resumeMemorySequence(prev):pauseMemorySequence(prev))});
  return (
    <div data-recall={gameState.phase} className="w-full max-w-2xl mx-auto rounded-2xl bg-[#171A22] border border-[#2B303B] p-3 space-y-2 shadow-2xl select-none">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Music className="w-5 h-5 text-[#BEF43E]" />
          <h2 className="font-display text-base sm:text-lg font-bold text-white">
            Memory Sequence
          </h2>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <div className="px-2.5 py-1.5 rounded-xl bg-[#0B0D12] border border-[#2B303B] font-mono tabular-nums">
            <span className="text-[#B4B6C5] mr-1">Sequences</span>
            <strong className="text-[#BEF43E]">
              {gameState.completedSequences}
              {gameState.mode === "standard" ? `/${MEMORY_SEQ_WIN_TARGET}` : ""}
            </strong>
          </div>
          <div className="px-2.5 py-1.5 rounded-xl bg-[#0B0D12] border border-[#2B303B] font-mono tabular-nums">
            <span className="text-[#B4B6C5] mr-1">Best</span>
            <strong className="text-white">{bests[mode]}</strong>
          </div>

          {(gameState.phase === "playback" ||
            gameState.phase === "input" ||
            gameState.phase === "paused") && (
            <button
              type="button"
              onClick={() => {
                if (gameState.phase === "paused") {
                  setGameState((prev) => resumeMemorySequence(prev));
                } else {
                  clearPlaybackTimers();
                  setLitPad(null);
                  setGameState((prev) => pauseMemorySequence(prev));
                }
              }}
              aria-label={gameState.phase === "paused" ? "Resume game" : "Pause game"}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#0B0D12] border border-[#2B303B] text-white flex items-center justify-center cursor-pointer"
            >
              {gameState.phase === "paused" ? (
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
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#0B0D12] border border-[#2B303B] text-[#B4B6C5] hover:text-white flex items-center justify-center cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0B0D12] border border-[#2B303B]">
        <button
          type="button"
          onClick={() => startNewRun("standard")}
          className={`min-h-[44px] rounded-lg text-xs font-bold cursor-pointer ${
            mode === "standard"
              ? "bg-[#BEF43E] text-[#0B0D12]"
              : "text-[#B4B6C5] hover:text-white"
          }`}
        >
          Standard · 15 to Win
        </button>
        <button
          type="button"
          onClick={() => startNewRun("learning")}
          className={`min-h-[44px] rounded-lg text-xs font-bold cursor-pointer ${
            mode === "learning"
              ? "bg-[#818CF8] text-[#0B0D12]"
              : "text-[#B4B6C5] hover:text-white"
          }`}
        >
          Learning · Untimed Slow
        </button>
      </div>

      {/* Status Banner */}
      <div
        aria-live="polite"
        className="rounded-xl bg-[#0B0D12] border border-[#2B303B] px-3.5 py-2 flex items-center justify-between text-xs"
      >
        <span className="text-[#E2E8F0] font-medium">{gameState.feedbackText}</span>
        <span className="font-mono text-[#B4B6C5] shrink-0 ml-2 tabular-nums">
          {gameState.phase === "input"
            ? `${gameState.inputIndex}/${gameState.sequence.length}`
            : `Len ${gameState.sequence.length}`}
        </span>
      </div>

      {/* 4-Pad Musical Console */}
      <div className="relative">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 max-w-[clamp(270px,calc(var(--play-height,calc(100dvh-100px))-250px),560px)] mx-auto">
          {MEMORY_PADS.map((pad) => {
            const isLit = litPad === pad.id;
            const disabled = gameState.phase !== "input";
            return (
              <button
                key={pad.id}
                type="button"
                disabled={disabled}
                aria-label={`${pad.name} (Key ${pad.keyLabel})`}
                onClick={(e) => { if (e.detail === 0) handlePadInput(pad.id); }}
                onPointerDown={(e) => {
                  if (!disabled) {
                    e.preventDefault();
                    handlePadInput(pad.id);
                  }
                }}
                style={{
                  backgroundColor: isLit ? pad.activeBg : pad.baseBg,
                  borderColor: isLit ? "#FFFFFF" : pad.accent,
                  color: isLit ? "#0B0D12" : pad.accent,
                }}
                className={`aspect-square rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-colors duration-75 relative ${
                  disabled ? "cursor-default opacity-90" : "cursor-pointer active:scale-95"
                }`}
              >
                <span className="absolute top-2.5 left-3 font-mono text-xs font-bold opacity-80">
                  {pad.keyLabel}
                </span>
                <PadShapeIcon shape={pad.shape} active={isLit} />
                <span className="text-xs font-display font-bold">
                  {pad.name.split(" ")[1]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Ready Overlay */}
        {gameState.phase === "ready" && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#0B0D12]/84 backdrop-blur-xs rounded-2xl">
            <div className="w-full max-w-xs rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 text-center space-y-3 shadow-2xl">
              <h3 className="font-display text-xl font-bold text-white">Ready to Recall?</h3>
              <p className="text-xs text-[#B4B6C5]">
                Watch the pads illuminate, then tap or press keys 1–4 in exact order.
              </p>
              <button
                type="button"
                onClick={() => startNewRun(mode)}
                className="w-full min-h-[46px] rounded-xl bg-[#BEF43E] text-[#0B0D12] font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Console</span>
              </button>
            </div>
          </div>
        )}

        {/* Paused Overlay */}
        {gameState.phase === "paused" && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#0B0D12]/84 backdrop-blur-xs rounded-2xl">
            <div className="w-full max-w-xs rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 text-center space-y-3">
              <h3 className="font-display text-lg font-bold text-white">Paused</h3>
              <p className="text-xs text-[#B4B6C5]">
                Resuming will replay the current pattern safely.
              </p>
              <button
                type="button"
                onClick={() => setGameState((prev) => resumeMemorySequence(prev))}
                className="w-full min-h-[44px] rounded-xl bg-[#BEF43E] text-[#0B0D12] font-bold text-sm cursor-pointer"
              >
                Resume & Replay
              </button>
            </div>
          </div>
        )}

        {/* Finished Overlay */}
        {gameState.phase === "finished" && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#0B0D12]/90 backdrop-blur-xs rounded-2xl">
            <div className="w-full max-w-sm rounded-2xl bg-[#171A22] border border-[#2B303B] p-5 text-center space-y-3 shadow-2xl">
              <Trophy className="w-9 h-9 mx-auto text-[#BEF43E]" />
              <h3 className="font-display text-2xl font-bold text-white">
                {gameState.won ? "Perfect 15!" : "Sequence Broken"}
              </h3>
              <p className="text-xs text-[#B4B6C5]">
                Completed <strong className="text-white font-mono">{gameState.completedSequences}</strong> sequences
              </p>

              {!gameState.won &&
                gameState.expectedPadOnFail !== null &&
                gameState.chosenPadOnFail !== null && (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-[#0B0D12] border border-[#22C55E]/40 p-2">
                      <span className="text-[#B4B6C5] block">Expected</span>
                      <strong className="text-[#22C55E]">
                        {MEMORY_PADS[gameState.expectedPadOnFail].name}
                      </strong>
                    </div>
                    <div className="rounded-xl bg-[#0B0D12] border border-[#F87171]/40 p-2">
                      <span className="text-[#B4B6C5] block">Chosen</span>
                      <strong className="text-[#F87171]">
                        {MEMORY_PADS[gameState.chosenPadOnFail].name}
                      </strong>
                    </div>
                  </div>
                )}

              {earnedXp !== null && earnedXp > 0 && (
                <p className="text-xs font-semibold text-[#BEF43E]">+{earnedXp} Account XP earned!</p>
              )}
              {submitNote && <p className="text-[11px] text-[#B4B6C5]">{submitNote}</p>}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => startNewRun(mode)}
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
  );
}
