"use client";

import React from "react";
import Link from "next/link";
import { Flame, ArrowRight, Trophy, Sparkles } from "lucide-react";
import { LeaderboardEntry, UnrankedPlayerInfo } from "@/lib/leaderboard";
import { formatNumber } from "@/lib/utils";
import { PlayerAvatar } from "./PlayerAvatar";
import { XPProgressBar } from "./XPProgressBar";

interface PersonalRankCardProps {
  currentUserRank: LeaderboardEntry | null;
  unrankedUser: UnrankedPlayerInfo | null;
  onSelectPlayer?: (playerId: string) => void;
}

export function PersonalRankCard({
  currentUserRank,
  unrankedUser,
  onSelectPlayer,
}: PersonalRankCardProps) {
  // Signed-in ranked player
  if (currentUserRank) {
    return (
      <div className="rounded-[20px] bg-[#BEF43E]/[0.06] border border-[#BEF43E]/40 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          <div className="px-3 py-2 rounded-xl bg-[#BEF43E] text-[#0B0D12] font-mono text-base sm:text-lg font-bold shrink-0">
            #{currentUserRank.rank}
          </div>

          <button
            type="button"
            onClick={() => onSelectPlayer?.(currentUserRank.id)}
            className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
          >
            <PlayerAvatar
              name={currentUserRank.name}
              image={currentUserRank.image}
              size="md"
              ring="lime"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#BEF43E]">
                  Your Ranking
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5">
                <span className="font-display text-sm sm:text-base font-bold text-white truncate group-hover:text-[#BEF43E] transition-colors">
                  {currentUserRank.name}
                </span>
                <span className="text-xs font-mono font-semibold text-[#A1A1AA]">
                  Level {currentUserRank.level}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-mono text-white/90">
                  <Flame className="w-3.5 h-3.5 text-[#BEF43E]" />
                  {currentUserRank.streak}d
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-[#BEF43E]">
                  {formatNumber(currentUserRank.points)} XP
                </span>
              </div>
            </div>
          </button>
        </div>

        {/* Middle: Level progress + XP to next rank */}
        <div className="flex-1 lg:max-w-sm space-y-1.5">
          <XPProgressBar
            percent={currentUserRank.progressPercent}
            labelLeft={
              currentUserRank.rank > 1 &&
              currentUserRank.xpToNextRank !== null &&
              currentUserRank.nextRankNumber !== null
                ? `${formatNumber(currentUserRank.xpToNextRank)} XP needed to reach #${currentUserRank.nextRankNumber}`
                : "Leading the current leaderboard!"
            }
            labelRight={`${currentUserRank.xpUntilNextLevel} XP to Lv.${currentUserRank.level + 1}`}
          />
        </div>

        <Link
          href="/explore"
          className="min-h-[42px] px-4 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors btn-tactile"
        >
          <span>Play &amp; Earn XP</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  // Signed-in user with 0 XP in current period/filter OR guest visitor
  return (
    <div className="rounded-[20px] bg-[#171A22] border border-[#BEF43E]/30 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3.5 min-w-0">
        {unrankedUser ? (
          <PlayerAvatar
            name={unrankedUser.name}
            image={unrankedUser.image}
            size="md"
            ring="lime"
          />
        ) : (
          <div className="w-11 h-11 rounded-full bg-[#1D212B] border border-[#2B303B] flex items-center justify-center text-[#BEF43E] shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
        )}

        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs font-display font-bold text-white">
            <Sparkles className="w-3.5 h-3.5 text-[#BEF43E] shrink-0" />
            <span>
              {unrankedUser ? `${unrankedUser.name} — Unranked here yet` : "Claim your spot on the leaderboard"}
            </span>
          </div>
          <p className="text-xs text-[#A1A1AA]">
            {unrankedUser
              ? `Level ${unrankedUser.level} • Complete a game or quiz to enter this ranking board.`
              : "Complete any game or quiz to earn XP and climb past your rivals."}
          </p>
        </div>
      </div>

      <Link
        href="/explore"
        className="min-h-[42px] px-4 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors btn-tactile"
      >
        <span>Play &amp; Earn XP</span>
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}
