"use client";

import React from "react";
import { DailyResetCountdown } from "./DailyResetCountdown";

interface DailyChallengeHeaderProps {
  resetsAt: string;
}

export function DailyChallengeHeader({ resetsAt }: DailyChallengeHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <span className="w-1.5 h-7 rounded-full bg-[#BEF43E] shrink-0" aria-hidden="true" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Daily Challenges
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-[#A1A1AA] pl-4">
          Complete missions, earn XP and keep your streak alive.
        </p>
      </div>

      <DailyResetCountdown resetsAt={resetsAt} />
    </div>
  );
}
