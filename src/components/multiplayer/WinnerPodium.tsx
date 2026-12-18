"use client";

import Link from "next/link";
import { Crown, Home, Medal, RotateCcw, Sparkles, Trophy, UserPlus, Users } from "lucide-react";
import { motion } from "framer-motion";
import { PlayerAvatar } from "./PlayerAvatar";

export interface PodiumPlayer {
  playerNumber: number;
  name: string;
  avatarId?: string;
  score: number;
  isYou?: boolean;
  isHost?: boolean;
}

export interface WinnerPodiumProps {
  title?: string;
  subtitle?: string;
  standings: PodiumPlayer[];
  scoreUnit?: string;
  onPlayAgain?: () => void;
  onReturnToLobby?: () => void;
  onChangeAvatar?: () => void;
  onInviteFriends?: () => void;
  onLeaveRoom?: () => void;
  isSubmitting?: boolean;
}

/**
 * Animated winner podium and final scoreboard shown at the end of multiplayer games
 * with 80–116px animated SVG avatars for the top three finishers.
 */
export function WinnerPodium({
  title = "Match Complete",
  subtitle,
  standings,
  scoreUnit = "pts",
  onPlayAgain,
  onReturnToLobby,
  onChangeAvatar,
  onInviteFriends,
  onLeaveRoom,
  isSubmitting = false,
}: WinnerPodiumProps) {
  const sorted = [...standings].sort((a, b) => b.score - a.score);
  const first = sorted[0];
  const second = sorted[1];
  const third = sorted[2];

  const podiumSlots = [
    second ? { rank: 2, player: second, heightClass: "min-h-[168px]", avatarSize: 82 } : null,
    first ? { rank: 1, player: first, heightClass: "min-h-[196px]", avatarSize: 108 } : null,
    third ? { rank: 3, player: third, heightClass: "min-h-[152px]", avatarSize: 78 } : null,
  ].filter(Boolean) as Array<{
    rank: 1 | 2 | 3;
    player: PodiumPlayer;
    heightClass: string;
    avatarSize: number;
  }>;

  return (
    <div className="mx-auto w-full max-w-2xl rounded-3xl border border-[#29303D] bg-[#141821] p-5 shadow-2xl sm:p-6">
      <div className="text-center">
        <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#BEF43E]/30 bg-[#BEF43E]/12 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#BEF43E]">
          <Trophy className="h-3.5 w-3.5" />
          Final Results
        </div>
        <h2 className="font-display text-2xl font-extrabold text-[#F5F7FA] sm:text-3xl">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-1 text-sm text-[#A5ADBD]">{subtitle}</p>
        ) : null}
      </div>

      {/* Podium stage: 2nd - 1st - 3rd */}
      {podiumSlots.length > 0 ? (
        <div
          className={[
            "mt-6 grid items-end gap-3",
            podiumSlots.length === 1
              ? "grid-cols-1 max-w-[220px] mx-auto"
              : podiumSlots.length === 2
                ? "grid-cols-2 max-w-[440px] mx-auto"
                : "grid-cols-3",
          ].join(" ")}
        >
          {podiumSlots.map(({ rank, player, heightClass, avatarSize }) => {
            const isFirst = rank === 1;
            const ringColor = isFirst
              ? "border-[#FBBF24]/55 bg-gradient-to-b from-[#FBBF24]/16 to-[#0E1118]"
              : rank === 2
                ? "border-[#CBD5E1]/35 bg-gradient-to-b from-[#CBD5E1]/10 to-[#0E1118]"
                : "border-[#D97706]/35 bg-gradient-to-b from-[#D97706]/10 to-[#0E1118]";

            return (
              <motion.div
                key={player.playerNumber}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: isFirst ? 0.05 : 0.12 }}
                className={[
                  "flex flex-col items-center justify-end rounded-2xl border p-3 text-center",
                  heightClass,
                  ringColor,
                ].join(" ")}
              >
                <div className="mb-1.5 flex items-center gap-1 text-xs font-bold">
                  {isFirst ? (
                    <Crown className="h-4 w-4 text-[#FBBF24]" />
                  ) : (
                    <Medal
                      className={[
                        "h-4 w-4",
                        rank === 2 ? "text-[#CBD5E1]" : "text-[#D97706]",
                      ].join(" ")}
                    />
                  )}
                  <span className="font-mono text-[#F5F7FA]">#{rank}</span>
                </div>

                <PlayerAvatar
                  avatarId={player.avatarId}
                  name={player.name}
                  size={avatarSize}
                  isHost={player.isHost}
                  isCurrentTurn={isFirst}
                  isYou={player.isYou}
                  statusAnimation={isFirst ? "jump" : "idle"}
                />

                <span className="mt-2 w-full truncate text-xs font-bold text-[#F5F7FA] sm:text-sm">
                  {player.name}
                  {player.isYou ? (
                    <span className="ml-1 text-[10px] text-[#BEF43E]">(You)</span>
                  ) : null}
                </span>

                <span className="mt-0.5 font-mono text-xs font-bold text-[#BEF43E] tabular-nums">
                  {player.score.toLocaleString()} {scoreUnit}
                </span>
              </motion.div>
            );
          })}
        </div>
      ) : null}

      {/* Remaining standings when >3 players */}
      {sorted.length > 3 ? (
        <div className="mt-4 space-y-1.5">
          {sorted.slice(3).map((player, index) => (
            <div
              key={player.playerNumber}
              className="flex items-center justify-between rounded-xl border border-[#29303D] bg-[#0E1118] px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="w-6 font-mono font-bold text-[#8993A5]">#{index + 4}</span>
                <PlayerAvatar
                  avatarId={player.avatarId}
                  name={player.name}
                  size={32}
                  isYou={player.isYou}
                />
                <span className="truncate font-semibold text-[#F5F7FA]">
                  {player.name}
                  {player.isYou ? " (You)" : ""}
                </span>
              </div>
              <span className="font-mono font-bold text-[#A5ADBD]">
                {player.score.toLocaleString()} {scoreUnit}
              </span>
            </div>
          ))}
        </div>
      ) : null}

      {/* Actions */}
      <div className="mt-6 space-y-2.5">
        {onPlayAgain ? (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onPlayAgain}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#BEF43E] px-5 py-2.5 text-sm font-bold text-[#090B10] transition-colors hover:bg-[#CCFF55] disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            {isSubmitting ? "Starting..." : "Play Again"}
          </button>
        ) : null}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {onReturnToLobby ? (
            <button
              type="button"
              onClick={onReturnToLobby}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#29303D] bg-[#1B202C] px-3 py-2 text-xs font-semibold text-[#F5F7FA] transition-colors hover:border-[#BEF43E]/50"
            >
              <Users className="h-3.5 w-3.5 text-[#BEF43E]" />
              Return to Lobby
            </button>
          ) : null}

          {onChangeAvatar ? (
            <button
              type="button"
              onClick={onChangeAvatar}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#29303D] bg-[#1B202C] px-3 py-2 text-xs font-semibold text-[#F5F7FA] transition-colors hover:border-[#BEF43E]/50"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#BEF43E]" />
              Change Avatar
            </button>
          ) : null}

          {onInviteFriends ? (
            <button
              type="button"
              onClick={onInviteFriends}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#29303D] bg-[#1B202C] px-3 py-2 text-xs font-semibold text-[#F5F7FA] transition-colors hover:border-[#BEF43E]/50"
            >
              <UserPlus className="h-3.5 w-3.5 text-[#BEF43E]" />
              Invite Friends
            </button>
          ) : null}

          {onLeaveRoom ? (
            <button
              type="button"
              onClick={onLeaveRoom}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#29303D] bg-[#0E1118] px-3 py-2 text-xs font-semibold text-[#A5ADBD] transition-colors hover:text-[#F5F7FA]"
            >
              <Home className="h-3.5 w-3.5" />
              Leave Room
            </button>
          ) : (
            <Link
              href="/multiplayer"
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#29303D] bg-[#0E1118] px-3 py-2 text-xs font-semibold text-[#A5ADBD] transition-colors hover:text-[#F5F7FA]"
            >
              <Home className="h-3.5 w-3.5" />
              Arena
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
