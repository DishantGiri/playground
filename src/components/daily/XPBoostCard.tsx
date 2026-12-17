"use client";

import React from "react";
import { Zap, Info } from "lucide-react";
import { MissionProgressBar } from "./MissionProgressBar";

interface XPBoostCardProps {
  xpMultiplier: number;
  currentStreak: number;
  streak7Unlocked: boolean;
}

export function XPBoostCard({
  xpMultiplier,
  currentStreak,
  streak7Unlocked,
}: XPBoostCardProps) {
  const streakProgress = Math.min(currentStreak, 7);

  return (
    <section
      aria-label="XP boost rate"
      className="rounded-[24px] bg-[#171A22] border border-[#2B303B] p-5 space-y-3.5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[#BEF43E]">
            <Zap className="w-3.5 h-3.5 fill-current" />
            <span>XP Rate</span>
          </span>
          <div className="font-mono text-2xl font-bold text-white">
            {xpMultiplier.toFixed(1)}× XP
          </div>
          <p className="text-xs text-[#A1A1AA]">
            Complete daily challenges (+150 XP) and reach 7 days for +250 XP bonus.
          </p>
        </div>

        <span
          title="Every completed game and quiz earns 1.0× base XP, plus configured challenge and achievement bonuses."
          className="w-8 h-8 rounded-xl bg-[#1D212B] border border-[#2B303B] text-[#A1A1AA] flex items-center justify-center shrink-0"
        >
          <Info className="w-4 h-4" />
        </span>
      </div>

      <div className="space-y-1.5 pt-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[#A1A1AA]">Week Warrior Bonus Progress</span>
          <span className="font-mono font-semibold text-white">
            {streak7Unlocked ? "7/7 days" : `${streakProgress}/7 days`}
          </span>
        </div>
        <MissionProgressBar
          progress={streak7Unlocked ? 7 : streakProgress}
          target={7}
          accentHex="#FB923C"
        />
      </div>
    </section>
  );
}
