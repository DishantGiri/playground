"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Lock, RotateCcw, ShieldCheck, Swords } from "lucide-react";
import type { Move, Result } from "@/lib/games/rps";
import { RPS_CHOOSE_MS, RPS_REVEAL_MS } from "@/lib/games/rps";
import { sound } from "@/lib/audio";
import { PlayerAvatar } from "@/components/multiplayer/PlayerAvatar";
import { AnimatedHand, type HandOutcome, type HandStagePhase } from "./AnimatedHand";
import { BattleEffects, getMatchupKind } from "./BattleEffects";
import { RpsSelectionCards } from "./RpsSelectionCards";

const CALLOUT_WORDS = ["ROCK", "PAPER", "SCISSORS", "SHOOT!"] as const;

export interface RpsArenaStageProps {
  matchId: string;
  round: number;
  phase: "choose" | "reveal" | "done";
  remainingSeconds: number;
  leftName: string;
  rightName: string;
  leftAvatarId?: string;
  rightAvatarId?: string;
  leftScore: number;
  rightScore: number;
  leftLocked: boolean;
  rightLocked: boolean;
  /** Which side (0 = left, 1 = right) is the local player */
  localSeatIndex: 0 | 1;
  /** Local player's selected move for current round (never includes opponent secret before reveal) */
  localSelectedMove: Move | null;
  /** Authoritative history entries revealed by server or local bot round */
  history: Result[];
  canSelect: boolean;
  onSelectMove: (move: Move) => void;
  winTarget?: number;
  modeLabel?: string;
  onPlayAgain?: () => void;
}

/**
 * Shared synchronized Rock Paper Scissors Arena stage supporting both
 * single-player Bot duels and server-authoritative 1v1 multiplayer matches.
 * Contains zero emojis across all labels, animations, and victory effects.
 */
export function RpsArenaStage({
  matchId,
  round,
  phase,
  remainingSeconds,
  leftName,
  rightName,
  leftAvatarId,
  rightAvatarId,
  leftScore,
  rightScore,
  leftLocked,
  rightLocked,
  localSeatIndex,
  localSelectedMove,
  history,
  canSelect,
  onSelectMove,
  winTarget = 5,
  modeLabel = "FIRST TO 5",
  onPlayAgain,
}: RpsArenaStageProps) {
  const reduced = useReducedMotion();
  const [revealState, setRevealState] = useState<{
    key: string;
    step: "shaking" | "morphing" | "battle" | "result";
    calloutIdx: number;
    shakeTrigger: number;
  }>({ key: "", step: "shaking", calloutIdx: 0, shakeTrigger: 0 });

  const lastResult = history.at(-1);
  const revealKey =
    phase === "choose" ? "" : `${matchId}:${round}:${phase}:${history.length}`;

  // Detect if user mounted/reconnected already late inside an active reveal window
  const [mountSnap] = useState(() => ({
    key: revealKey,
    late: phase !== "choose" && remainingSeconds < 1.55,
  }));

  // Drive synchronized 9-step round reveal sequence cleanly with full timer cleanup
  useEffect(() => {
    if (!revealKey) return;

    const timers: ReturnType<typeof setTimeout>[] = [];
    const roundWinner = lastResult?.winner ?? 0;

    const playOutcomeAudio = () => {
      if (roundWinner === 0) sound.playFlip();
      else if (roundWinner === localSeatIndex + 1) sound.playSuccess();
      else sound.playError();
    };

    // Reconnecting late into reveal or prefers-reduced-motion skips cleanly to result
    if (reduced || (mountSnap.late && revealKey === mountSnap.key)) {
      timers.push(
        setTimeout(() => {
          setRevealState((prev) => ({
            key: revealKey,
            step: "result",
            calloutIdx: 3,
            shakeTrigger: prev.shakeTrigger,
          }));
        }, 0)
      );
      return () => timers.forEach(clearTimeout);
    }

    timers.push(
      setTimeout(() => {
        setRevealState((prev) => ({
          key: revealKey,
          step: "shaking",
          calloutIdx: 0,
          shakeTrigger: prev.shakeTrigger + 1,
        }));
      }, 0)
    );
    timers.push(
      setTimeout(() => {
        setRevealState((prev) =>
          prev.key === revealKey ? { ...prev, calloutIdx: 1 } : prev
        );
      }, 220)
    );
    timers.push(
      setTimeout(() => {
        setRevealState((prev) =>
          prev.key === revealKey ? { ...prev, calloutIdx: 2 } : prev
        );
      }, 450)
    );
    timers.push(
      setTimeout(() => {
        setRevealState((prev) =>
          prev.key === revealKey ? { ...prev, calloutIdx: 3 } : prev
        );
      }, 700)
    );
    timers.push(
      setTimeout(() => {
        setRevealState((prev) =>
          prev.key === revealKey ? { ...prev, step: "morphing" } : prev
        );
      }, 880)
    );
    timers.push(
      setTimeout(() => {
        setRevealState((prev) =>
          prev.key === revealKey ? { ...prev, step: "battle" } : prev
        );
      }, 1240)
    );
    timers.push(
      setTimeout(() => {
        playOutcomeAudio();
        setRevealState((prev) =>
          prev.key === revealKey ? { ...prev, step: "result" } : prev
        );
      }, 2250)
    );

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [revealKey, reduced, lastResult?.winner, localSeatIndex, mountSnap.late, mountSnap.key]);

  const sequenceStep =
    phase === "choose"
      ? "ready"
      : revealState.key === revealKey
        ? revealState.step
        : "shaking";

  const calloutIdx = revealState.key === revealKey ? revealState.calloutIdx : 0;

  const revealedMoves = useMemo<[Move | null, Move | null]>(() => {
    if (phase === "reveal" || phase === "done") {
      return lastResult?.moves ?? [null, null];
    }
    return [null, null];
  }, [phase, lastResult]);

  const roundWinner = lastResult?.winner ?? 0;

  const getHandPhase = (seatIdx: 0 | 1): HandStagePhase => {
    if (phase === "choose") {
      const isSeatLocked = seatIdx === 0 ? leftLocked : rightLocked;
      return isSeatLocked ? "locked" : "idle";
    }
    if (sequenceStep === "ready") return "idle";
    if (sequenceStep === "shaking") return "shaking";
    const move = revealedMoves[seatIdx];
    if (
      !move &&
      (sequenceStep === "morphing" ||
        sequenceStep === "battle" ||
        sequenceStep === "result")
    ) {
      return "timeout";
    }
    return sequenceStep;
  };

  const getHandOutcome = (seatIdx: 0 | 1): HandOutcome => {
    if (phase === "choose" || (sequenceStep !== "battle" && sequenceStep !== "result")) {
      return null;
    }
    if (roundWinner === 0) return "draw";
    return roundWinner === seatIdx + 1 ? "win" : "lose";
  };

  const matchupKind = useMemo(() => {
    if (phase === "choose") return null;
    return getMatchupKind(revealedMoves[0], revealedMoves[1], roundWinner);
  }, [phase, revealedMoves, roundWinner]);

  const winnerSide: "left" | "right" | "draw" | null =
    phase === "choose"
      ? null
      : roundWinner === 0
        ? "draw"
        : roundWinner === 1
          ? "left"
          : "right";

  const applyArenaShake =
    !reduced && sequenceStep === "battle" && matchupKind === "rock-scissors";

  const myLocked = localSeatIndex === 0 ? leftLocked : rightLocked;
  const maxSeconds = phase === "choose" ? RPS_CHOOSE_MS / 1000 : RPS_REVEAL_MS / 1000;
  const barPercent = Math.min(100, Math.max(0, (remainingSeconds / maxSeconds) * 100));

  let statusHeadline = "";
  let statusTone = "text-slate-200";
  if (phase === "done") {
    if (leftScore === rightScore) {
      statusHeadline = "Match complete — Tied score!";
      statusTone = "text-[#A78BFA]";
    } else {
      const winnerSeat = leftScore > rightScore ? 0 : 1;
      statusHeadline =
        winnerSeat === localSeatIndex
          ? "Victory — You won the match!"
          : "Match complete — Opponent won";
      statusTone = winnerSeat === localSeatIndex ? "text-[#4ADE80]" : "text-[#FB7185]";
    }
  } else if (phase === "choose") {
    statusHeadline = myLocked
      ? "Move locked in. Waiting for opponent reveal..."
      : "Choose Rock, Paper, or Scissors (Keys 1-3)";
    statusTone = myLocked ? "text-[#BEF43E]" : "text-slate-200";
  } else if (sequenceStep === "shaking") {
    statusHeadline = "Get ready...";
    statusTone = "text-[#BEF43E]";
  } else if (sequenceStep === "morphing" || sequenceStep === "battle") {
    statusHeadline =
      matchupKind === "rock-scissors"
        ? "Rock crushes Scissors!"
        : matchupKind === "scissors-paper"
          ? "Scissors cuts Paper!"
          : matchupKind === "paper-rock"
            ? "Paper covers Rock!"
            : matchupKind === "draw"
              ? "Mirror clash — Draw!"
              : "Round clash!";
    statusTone =
      roundWinner === 0
        ? "text-[#A78BFA]"
        : roundWinner === localSeatIndex + 1
          ? "text-[#4ADE80]"
          : "text-[#FB7185]";
  } else {
    if (roundWinner === 0) {
      statusHeadline = "Round Draw — Scores unchanged";
      statusTone = "text-[#A78BFA]";
    } else if (roundWinner === localSeatIndex + 1) {
      statusHeadline = "You win this round!";
      statusTone = "text-[#4ADE80]";
    } else {
      statusHeadline = "Opponent wins this round";
      statusTone = "text-[#FB7185]";
    }
  }

  return (
    <section
      aria-label="Rock Paper Scissors Arena"
      className="mx-auto w-full max-w-2xl rounded-3xl border border-[#2D334A] bg-[#131726] p-3.5 sm:p-5 shadow-2xl"
    >
      {/* Top HUD Bar */}
      <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-bold text-[#CBD5E1]">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E2438] border border-white/10 px-2.5 py-1 text-white font-mono">
            <Swords className="w-3.5 h-3.5 text-[#BEF43E]" aria-hidden="true" />
            ROUND {round}
          </span>
          <span className="text-[#94A3B8] tracking-wider uppercase hidden sm:inline">
            {modeLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#94A3B8]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            SYNC
          </span>
          <span
            className={`font-mono text-xs sm:text-sm font-black px-2 py-0.5 rounded-md ${
              phase === "choose" && remainingSeconds <= 2.5
                ? "bg-rose-500/20 text-rose-300 animate-pulse"
                : "bg-[#1E2438] text-[#BEF43E]"
            }`}
          >
            {remainingSeconds.toFixed(1)}s
          </span>
        </div>
      </div>

      {/* Countdown Progress Bar */}
      <div className="mt-2.5 mb-3.5 h-1.5 w-full rounded-full bg-[#090C14] overflow-hidden border border-white/5">
        <div
          className={`h-full transition-[width] duration-75 ${
            phase === "choose" && remainingSeconds <= 2.5 ? "bg-rose-400" : "bg-[#BEF43E]"
          }`}
          style={{ width: `${barPercent}%` }}
        />
      </div>

      {/* Main Battle Stage with Subtle Arena Shake for Rock > Scissors */}
      <motion.div
        animate={
          applyArenaShake
            ? { x: [0, -7, 7, -5, 5, -2, 0], y: [0, 4, -4, 3, -3, 0] }
            : { x: 0, y: 0 }
        }
        transition={{ duration: 0.42, ease: "easeOut" }}
        className="relative overflow-hidden rounded-2xl border border-[#2D3550] bg-[radial-gradient(ellipse_at_center,#252B48_0%,#0E1220_78%)] px-3 py-5 sm:px-6 sm:py-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 bottom-12 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent"
        />

        {/* Synchronized "ROCK · PAPER · SCISSORS · SHOOT!" Center Callout */}
        {phase !== "choose" && sequenceStep === "shaking" && (
          <div className="pointer-events-none absolute inset-x-0 top-3 z-30 flex justify-center">
            <motion.div
              key={calloutIdx}
              initial={reduced ? false : { scale: 0.72, opacity: 0, y: 6 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="rounded-full border border-[#BEF43E]/60 bg-[#090B10]/90 px-4 py-1 font-display text-xs sm:text-sm font-black uppercase tracking-[0.22em] text-[#BEF43E] shadow-lg"
            >
              {CALLOUT_WORDS[calloutIdx]}
            </motion.div>
          </div>
        )}

        {/* Center Matchup VFX SVG Overlay */}
        <BattleEffects
          kind={matchupKind}
          winnerSide={winnerSide}
          active={sequenceStep === "battle"}
        />

        {/* Duel Hands & Score Pips */}
        <div className="relative z-10 grid grid-cols-2 gap-3 sm:gap-6 items-center">
          {[0, 1].map((idx) => {
            const seatIdx = idx as 0 | 1;
            const isLeft = seatIdx === 0;
            const seatName = isLeft ? leftName : rightName;
            const seatScore = isLeft ? leftScore : rightScore;
            const seatLocked = isLeft ? leftLocked : rightLocked;
            const isLocal = seatIdx === localSeatIndex;
            const revealedMove = revealedMoves[seatIdx];
            const opponentMove = revealedMoves[seatIdx === 0 ? 1 : 0];
            const outcome = getHandOutcome(seatIdx);
            const handPhase = getHandPhase(seatIdx);

            const labelBadge =
              phase === "choose" ? (
                seatLocked ? (
                  <span className="inline-flex items-center gap-1 text-[#BEF43E]">
                    <Lock className="w-3 h-3" aria-hidden="true" />
                    Locked
                  </span>
                ) : (
                  <span className="text-[#94A3B8]">Choosing...</span>
                )
              ) : sequenceStep === "shaking" ? (
                <span className="text-[#BEF43E] font-mono">Ready...</span>
              ) : revealedMove ? (
                <span className="text-white font-bold">{revealedMove}</span>
              ) : (
                <span className="text-rose-400">Timed out</span>
              );

            const seatAvatarId = isLeft ? leftAvatarId : rightAvatarId;

            return (
              <div
                key={seatIdx}
                className={`relative flex flex-col items-center rounded-2xl p-2 sm:p-3 transition-colors ${
                  outcome === "lose" && sequenceStep === "result"
                    ? "ring-1 ring-rose-500/45 bg-rose-500/5"
                    : outcome === "win" && sequenceStep === "result"
                      ? "ring-1 ring-emerald-400/50 bg-emerald-500/5"
                      : outcome === "draw" && sequenceStep === "result"
                        ? "ring-1 ring-violet-400/45 bg-violet-500/5"
                        : "bg-transparent"
                }`}
              >
                <div className="flex items-center gap-2 max-w-full">
                  {seatAvatarId ? (
                    <PlayerAvatar
                      avatarId={seatAvatarId}
                      name={seatName}
                      size={40}
                      isYou={isLocal}
                      isCurrentTurn={phase === "choose" && !seatLocked}
                      hasGuessed={phase === "choose" && seatLocked}
                      statusAnimation={
                        outcome === "win" && sequenceStep === "result"
                          ? "jump"
                          : outcome === "lose" && sequenceStep === "result"
                            ? "shake"
                            : "idle"
                      }
                    />
                  ) : (
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        isLocal ? "bg-[#BEF43E]" : "bg-[#F97316]"
                      }`}
                    />
                  )}
                  <span className="font-display text-xs sm:text-sm font-bold text-white truncate">
                    {seatName}
                  </span>
                </div>

                <div className="my-2 w-full flex items-center justify-center">
                  <AnimatedHand
                    gesture={revealedMove}
                    mirrored={!isLeft}
                    phase={handPhase}
                    outcome={outcome}
                    opponentGesture={opponentMove}
                    shakeTrigger={revealState.shakeTrigger}
                  />
                </div>

                <div className="h-5 text-xs font-semibold flex items-center justify-center">
                  {labelBadge}
                </div>

                <div
                  className="mt-2 flex items-center justify-center gap-1.5"
                  aria-label={`${seatName} score ${seatScore} of ${winTarget}`}
                >
                  {Array.from({ length: winTarget }).map((_, pipIdx) => (
                    <span
                      key={pipIdx}
                      className={`h-2 w-4 sm:w-5 rounded-full transition-all duration-200 ${
                        pipIdx < seatScore
                          ? isLocal
                            ? "bg-[#BEF43E] shadow-[0_0_8px_rgba(190,244,62,0.5)]"
                            : "bg-[#F97316] shadow-[0_0_8px_rgba(249,115,22,0.45)]"
                          : "bg-white/15"
                      }`}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>

      <p
        aria-live="polite"
        className={`my-3.5 text-center font-display text-xs sm:text-sm font-extrabold tracking-wide ${statusTone}`}
      >
        {statusHeadline}
      </p>

      {phase !== "done" ? (
        <RpsSelectionCards
          selectedMove={localSelectedMove}
          locked={myLocked}
          disabled={!canSelect || myLocked || phase !== "choose"}
          onSelect={onSelectMove}
        />
      ) : onPlayAgain ? (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 rounded-xl bg-[#BEF43E] hover:bg-[#D0FC65] px-5 py-2.5 font-display text-xs sm:text-sm font-black text-[#090B10] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Play Again</span>
          </button>
        </div>
      ) : null}

      {history.length > 0 && (
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono text-[#94A3B8]">
          {history
            .slice(-4)
            .reverse()
            .map((entry, idx) => {
              const roundNum = history.length - idx;
              const leftM = entry.moves[0] ?? "Timeout";
              const rightM = entry.moves[1] ?? "Timeout";
              const label =
                entry.winner === 0
                  ? "Draw"
                  : entry.winner === localSeatIndex + 1
                    ? "Win"
                    : "Loss";
              const pillCls =
                entry.winner === 0
                  ? "border-violet-400/30 text-violet-300 bg-violet-500/10"
                  : entry.winner === localSeatIndex + 1
                    ? "border-emerald-400/35 text-emerald-300 bg-emerald-500/10"
                    : "border-rose-400/35 text-rose-300 bg-rose-500/10";
              return (
                <span key={roundNum} className={`rounded-lg border px-2.5 py-1 ${pillCls}`}>
                  R{roundNum}: {leftM} vs {rightM} · {label}
                </span>
              );
            })}
        </div>
      )}
    </section>
  );
}
