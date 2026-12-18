"use client";

import React from "react";
import {
  Crown,
  Download,
  LogOut,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { motion } from "framer-motion";
import type {
  DrawGuessState,
  DrawGuessTurnSummary,
} from "@/lib/games/drawGuessEngine";
import { downloadCanvasAsPng } from "@/lib/games/drawGuessRenderer";
import type { Player } from "@/lib/multiplayerStore";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";
import { sound } from "@/lib/audio";

interface TurnResultOverlayProps {
  summary: DrawGuessTurnSummary;
  players: Player[];
  secondsLeft: number;
  operations: DrawGuessState["operations"];
}

export function TurnResultOverlay({
  summary,
  players,
  secondsLeft,
  operations,
}: TurnResultOverlayProps) {
  const nameOf = (seat: number) =>
    players.find((p) => p.playerNumber === seat)?.name || "Player";

  const guessers = Object.entries(summary.deltas)
    .map(([s, pts]) => ({ seat: Number(s), pts }))
    .filter((x) => x.seat !== summary.drawerSeat && x.pts > 0)
    .sort((a, b) => b.pts - a.pts);

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#090B10]/82 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="w-full max-w-md rounded-[18px] bg-[#141821] border border-[#29303D] p-5 shadow-2xl space-y-4 text-center"
      >
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#A5ADBD]">
            {summary.reason === "all_guessed"
              ? "Everyone Guessed It!"
              : summary.reason === "drawer_left"
                ? "Turn Ended Early"
                : "Time's Up!"}
          </span>
          <h3 className="font-display text-2xl font-black text-[#B8F13B] tracking-tight">
            {summary.revealedWord}
          </h3>
          <p className="text-xs text-[#A5ADBD]">
            Drawn by <strong className="text-white">{nameOf(summary.drawerSeat)}</strong> (+
            {summary.drawerPoints} pts)
          </p>
        </div>

        {summary.fastestGuesserSeat !== null && summary.fastestMs !== null && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FBBF24]/15 border border-[#FBBF24]/35 text-[#FBBF24] text-xs font-bold">
            <Zap className="w-3.5 h-3.5" />
            <span>
              Fastest: {nameOf(summary.fastestGuesserSeat)} (
              {(summary.fastestMs / 1000).toFixed(1)}s)
            </span>
          </div>
        )}

        <div className="max-h-32 overflow-y-auto space-y-1.5 text-left">
          {guessers.length === 0 ? (
            <p className="text-xs text-[#A5ADBD] text-center py-2">
              Nobody guessed the word this turn.
            </p>
          ) : (
            guessers.map((g) => (
              <div
                key={g.seat}
                className="px-3 py-1.5 rounded-xl bg-[#1B202C] border border-[#29303D] flex items-center justify-between text-xs"
              >
                <span className="font-bold text-[#F5F7FA]">{nameOf(g.seat)}</span>
                <span className="font-mono font-extrabold text-[#34D399]">+{g.pts}</span>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#29303D] text-xs">
          <button
            type="button"
            onClick={() =>
              downloadCanvasAsPng(
                operations,
                `bored-${summary.revealedWord.toLowerCase().replace(/\s+/g, "-")}.png`
              )
            }
            className="h-9 px-3 rounded-xl bg-[#1B202C] hover:bg-[#232A38] border border-[#29303D] text-[#F5F7FA] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#B8F13B]" />
            <span>Save PNG</span>
          </button>

          <span className="font-mono text-[#A5ADBD]">
            {summary.nextDrawerSeat
              ? `Next: ${nameOf(summary.nextDrawerSeat)} (${Math.max(1, Math.ceil(secondsLeft))}s)`
              : `Final results in ${Math.max(1, Math.ceil(secondsLeft))}s`}
          </span>
        </div>
      </motion.div>
    </div>
  );
}

interface WinnerPodiumModalProps {
  state: DrawGuessState;
  players: Player[];
  isHost: boolean;
  busy: boolean;
  roomCode: string;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
  onLeave: () => void;
}

export function WinnerPodiumModal({
  state,
  players,
  isHost,
  busy,
  roomCode,
  onPlayAgain,
  onReturnToLobby,
  onLeave,
}: WinnerPodiumModalProps) {
  const ranked = [...players]
    .filter((p) => !p.spectator)
    .sort((a, b) => (state.scores[b.playerNumber] ?? 0) - (state.scores[a.playerNumber] ?? 0));

  const first = ranked[0];
  const second = ranked[1];
  const third = ranked[2];

  const handleCopyInvite = async () => {
    try {
      const url = `${window.location.origin}/room/${roomCode}`;
      await navigator.clipboard.writeText(url);
      sound.playSuccess();
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#090B10]/88 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-xl rounded-[22px] bg-[#141821] border border-[#29303D] p-5 sm:p-7 shadow-2xl space-y-5"
      >
        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#B8F13B]/15 border border-[#B8F13B]/40 text-[#B8F13B] text-xs font-extrabold uppercase tracking-wider">
            <Trophy className="w-3.5 h-3.5" />
            <span>Final Standings</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-black text-[#F5F7FA]">
            {first ? `${first.name} Wins!` : "Match Complete!"}
          </h2>
          {state.bestTurnInfo && (
            <p className="text-xs text-[#A5ADBD] inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#FBBF24]" />
              Best Drawing: &ldquo;{state.bestTurnInfo.word}&rdquo; by{" "}
              {players.find((p) => p.playerNumber === state.bestTurnInfo?.drawerSeat)?.name ||
                "Player"}{" "}
              ({state.bestTurnInfo.reactions} reactions)
            </p>
          )}
        </div>

        {/* Top 3 Podium */}
        <div className="grid grid-cols-3 items-end gap-2.5 pt-2">
          {/* 2nd */}
          <div className="rounded-2xl bg-[#1B202C] border border-[#CBD5E1]/35 p-3 text-center space-y-1.5">
            {second ? (
              <>
                <div className="mx-auto flex justify-center">
                  <PlayerAvatar avatarId={second.avatar || "fox"} size="sm" />
                </div>
                <div className="text-xs font-bold text-white truncate">{second.name}</div>
                <div className="font-mono text-xs font-black text-[#CBD5E1]">
                  {state.scores[second.playerNumber] ?? 0} pts
                </div>
                <div className="text-[10px] font-mono text-[#CBD5E1]">#2</div>
              </>
            ) : (
              <span className="text-xs text-[#A5ADBD]">—</span>
            )}
          </div>

          {/* 1st */}
          <div className="rounded-2xl bg-[#FBBF24]/12 border border-[#FBBF24]/50 p-4 text-center space-y-2 shadow-lg">
            {first && (
              <>
                <Crown className="w-5 h-5 text-[#FBBF24] mx-auto" />
                <div className="mx-auto flex justify-center">
                  <PlayerAvatar avatarId={first.avatar || "fox"} size="md" isHost />
                </div>
                <div className="text-sm font-black text-white truncate">{first.name}</div>
                <div className="font-mono text-sm font-black text-[#B8F13B]">
                  {state.scores[first.playerNumber] ?? 0} pts
                </div>
                <div className="text-[11px] font-mono font-bold text-[#FBBF24]">#1</div>
              </>
            )}
          </div>

          {/* 3rd */}
          <div className="rounded-2xl bg-[#1B202C] border border-[#D97706]/35 p-3 text-center space-y-1.5">
            {third ? (
              <>
                <div className="mx-auto flex justify-center">
                  <PlayerAvatar avatarId={third.avatar || "fox"} size="sm" />
                </div>
                <div className="text-xs font-bold text-white truncate">{third.name}</div>
                <div className="font-mono text-xs font-black text-[#D97706]">
                  {state.scores[third.playerNumber] ?? 0} pts
                </div>
                <div className="text-[10px] font-mono text-[#D97706]">#3</div>
              </>
            ) : (
              <span className="text-xs text-[#A5ADBD]">—</span>
            )}
          </div>
        </div>

        {/* Full Standings List */}
        {ranked.length > 3 && (
          <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
            {ranked.slice(3).map((p, i) => (
              <div
                key={p.id || p.playerNumber}
                className="px-3 py-2 rounded-xl bg-[#1B202C] border border-[#29303D] flex items-center justify-between text-xs"
              >
                <span className="font-semibold text-[#F5F7FA]">
                  #{i + 4} {p.name}
                </span>
                <span className="font-mono font-bold text-[#A5ADBD]">
                  {state.scores[p.playerNumber] ?? 0} pts ·{" "}
                  {state.correctGuessesCount[p.playerNumber] ?? 0} guessed
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
          <button
            type="button"
            disabled={busy || !isHost}
            onClick={() => {
              sound.playClick();
              onPlayAgain();
            }}
            className="min-h-[44px] px-3 rounded-xl bg-[#B8F13B] hover:bg-[#CCFF55] text-[#090B10] font-display text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isHost ? "Play Again" : "Host Restart"}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              sound.playClick();
              onReturnToLobby();
            }}
            className="min-h-[44px] px-3 rounded-xl bg-[#1B202C] hover:bg-[#232A38] border border-[#29303D] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-[#B8F13B]" />
            <span>Lobby</span>
          </button>

          <button
            type="button"
            onClick={handleCopyInvite}
            className="min-h-[44px] px-3 rounded-xl bg-[#1B202C] hover:bg-[#232A38] border border-[#29303D] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#38BDF8] hidden" />
            <Users className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Invite Link</span>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadCanvasAsPng(state.operations, `bored-final-${roomCode}.png`)
            }
            className="min-h-[44px] px-3 rounded-xl bg-[#1B202C] hover:bg-[#232A38] border border-[#29303D] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#34D399]" />
            <span>Download</span>
          </button>
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={onLeave}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F87171] hover:underline cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave Room</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
