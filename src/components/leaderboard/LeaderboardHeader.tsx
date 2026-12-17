"use client";

import React from "react";
import { LeaderboardPeriod } from "@/lib/leaderboard";
import { RankingPeriodSelector } from "./RankingPeriodSelector";

interface LeaderboardHeaderProps {
  period: LeaderboardPeriod;
  onPeriodChange: (period: LeaderboardPeriod) => void;
  resetsAt?: string | null;
}

export function LeaderboardHeader({
  period,
  onPeriodChange,
  resetsAt,
}: LeaderboardHeaderProps) {
  return (
    <div className="rounded-[20px] bg-[#171A22] border border-[#2B303B] p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0">
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-[#171A22] border border-[#2B303B] shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/leaderboard-trophy.webp"
            alt="Golden trophy"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="w-1.5 h-6 rounded-full bg-[#BEF43E] shrink-0" aria-hidden="true" />
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white truncate">
              Leaderboard
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#A1A1AA] pl-4">
            Play more. Earn XP. Climb the ranks.
          </p>
        </div>
      </div>

      <RankingPeriodSelector
        period={period}
        onChange={onPeriodChange}
        resetsAt={resetsAt}
      />
    </div>
  );
}
