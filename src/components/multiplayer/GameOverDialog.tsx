"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import { Trophy, RotateCcw, Users, Home, X, Equal } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { GAME_TITLES } from "@/lib/multiplayerShared";
import type { MultiplayerRoom } from "@/lib/multiplayerStore";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";
import { GameButton } from "@/components/ui/GameButton";
import { sound } from "@/lib/audio";

interface GameOverDialogProps {
  room: MultiplayerRoom;
  playerNumber: 1 | 2;
  onRematch: () => Promise<void>;
  onReturnToLobby?: () => Promise<void>;
  onLeave: () => void;
  isSubmitting?: boolean;
}

export function GameOverDialog({
  room,
  playerNumber,
  onRematch,
  onReturnToLobby,
  onLeave,
  isSubmitting = false,
}: GameOverDialogProps) {
  const [dismissedRound, setDismissedRound] = useState<number | null>(null);

  const isFinished = room.status === "finished";
  const currentRound = room.round ?? 1;
  const isWinner = room.winner === playerNumber;
  const isDraw = room.winner === "draw";

  const p1 = room.players.find((p) => p.playerNumber === 1);
  const p2 = room.players.find((p) => p.playerNumber === 2);
  const hasOpponent = room.players.length >= 2;

  // Restrained victory confetti respecting prefers-reduced-motion
  useEffect(() => {
    if (!isFinished) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (isWinner) {
      sound.playWin();
      if (!reduced) {
        confetti({
          particleCount: 55,
          spread: 70,
          origin: { y: 0.6 },
          colors: ["#A3E635", "#818CF8", "#F8FAFC", "#FBBF24"],
        });
      }
    } else if (!isDraw) {
      sound.playIncorrect();
    }
  }, [isFinished, isWinner, isDraw]);

  if (!isFinished || dismissedRound === currentRound) return null;

  const p1MatchScore =
    room.dotsAndBoxes?.p1Score ??
    room.memoryDuel?.p1Score ??
    room.scores.p1;
  const p2MatchScore =
    room.dotsAndBoxes?.p2Score ??
    room.memoryDuel?.p2Score ??
    room.scores.p2;

  const rankings = [
    {
      playerNumber: 1 as const,
      name: p1?.name || "Player 1",
      avatar: p1?.avatar || "fox",
      score: p1MatchScore,
      seriesWins: room.scores.p1,
      won: room.winner === 1,
    },
    {
      playerNumber: 2 as const,
      name: p2?.name || "Player 2",
      avatar: p2?.avatar || "bolt",
      score: p2MatchScore,
      seriesWins: room.scores.p2,
      won: room.winner === 2,
    },
  ].sort((a, b) => (a.won ? -1 : b.won ? 1 : b.score - a.score));

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gameover-title"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 12 }}
          transition={{ duration: 0.24, ease: "easeOut" }}
          className="w-full max-w-md rounded-[20px] bg-[#171B24] border border-[#2A3140] p-6 space-y-5 shadow-2xl relative"
        >
          <button
            type="button"
            onClick={() => setDismissedRound(currentRound)}
            aria-label="Inspect final board"
            title="View final board"
            className="absolute top-3.5 right-3.5 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#202632] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Winner Announcement */}
          <div className="text-center space-y-2.5 pt-1">
            <div
              className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center border ${
                isWinner
                  ? "bg-[#A3E635]/15 border-[#A3E635]/40 text-[#A3E635]"
                  : isDraw
                  ? "bg-[#818CF8]/15 border-[#818CF8]/40 text-[#818CF8]"
                  : "bg-[#202632] border-[#2A3140] text-[#94A3B8]"
              }`}
            >
              {isDraw ? <Equal className="w-7 h-7" /> : <Trophy className="w-7 h-7" />}
            </div>

            <span className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] block">
              {GAME_TITLES[room.gameType]} • Match #{room.round || 1}
            </span>

            <h2 id="gameover-title" className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC]">
              {isWinner ? "Victory!" : isDraw ? "Draw Game" : "Match Complete"}
            </h2>

            {room.winReason && (
              <p className="text-sm text-[#94A3B8]">{room.winReason}</p>
            )}
          </div>

          {/* Rankings & Match Statistics */}
          <div className="space-y-2">
            {rankings.map((r, idx) => (
              <div
                key={r.playerNumber}
                className={`flex items-center justify-between p-3 rounded-xl border ${
                  r.won
                    ? "bg-[#202632] border-[#A3E635]/50"
                    : "bg-[#10131A] border-[#2A3140]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs font-bold text-[#94A3B8] w-4">
                    #{idx + 1}
                  </span>
                  <PlayerAvatar
                    avatarId={r.avatar}
                    name={r.name}
                    size={44}
                    isYou={r.playerNumber === playerNumber}
                    statusAnimation={r.won ? "jump" : "idle"}
                  />
                  <div className="min-w-0">
                    <span className="text-sm font-display font-bold text-[#F8FAFC] block truncate">
                      {r.name} {r.playerNumber === playerNumber ? "(You)" : ""}
                    </span>
                    <span className="text-[11px] text-[#94A3B8] font-mono">
                      Player {r.playerNumber}
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-mono text-lg font-bold text-[#F8FAFC]">
                    {r.score}
                  </span>
                  <span className="block text-[10px] text-[#94A3B8] uppercase">pts</span>
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="space-y-2.5 pt-1">
            {hasOpponent && (
              <GameButton
                variant="primary"
                size="lg"
                fullWidth
                loading={isSubmitting}
                onClick={onRematch}
                icon={<RotateCcw className="w-4 h-4" />}
              >
                Play Again (Rematch)
              </GameButton>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              {onReturnToLobby && (
                <GameButton
                  variant="surface"
                  size="md"
                  fullWidth
                  onClick={onReturnToLobby}
                  icon={<Users className="w-4 h-4" />}
                >
                  Lobby
                </GameButton>
              )}
              <Link href="/" className={onReturnToLobby ? "w-full" : "col-span-2 w-full"}>
                <GameButton
                  variant="ghost"
                  size="md"
                  fullWidth
                  onClick={onLeave}
                  icon={<Home className="w-4 h-4" />}
                >
                  Main Menu
                </GameButton>
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
