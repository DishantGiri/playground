"use client";

import React from "react";
import { Check, Lock, Trophy, Gift } from "lucide-react";

interface StreakMilestonesProps {
  currentStreak: number;
  dailyCompleted: boolean;
  dailyRewardXp: number;
  streak7Unlocked: boolean;
}

export function StreakMilestones({
  currentStreak,
  dailyCompleted,
  dailyRewardXp,
  streak7Unlocked,
}: StreakMilestonesProps) {
  const day7Done = streak7Unlocked || currentStreak >= 7;

  const milestones = [
    {
      id: "daily-chest",
      dayLabel: "Today",
      title: "Daily Mission Chest",
      reward: `+${dailyRewardXp} XP`,
      status: dailyCompleted ? ("claimed" as const) : ("next" as const),
      icon: Gift,
      progressLabel: dailyCompleted ? "Awarded automatically" : "Play 3 games today",
    },
    {
      id: "day-7-warrior",
      dayLabel: "Day 7",
      title: "Week Warrior Achievement",
      reward: "+250 XP",
      status: day7Done ? ("claimed" as const) : dailyCompleted ? ("next" as const) : ("locked" as const),
      icon: Trophy,
      progressLabel: day7Done ? "Unlocked!" : `${Math.min(currentStreak, 7)} / 7 streak days`,
    },
  ];

  return (
    <section
      aria-label="Streak milestones"
      className="rounded-[24px] bg-[#171A22] border border-[#2B303B] p-5 space-y-3.5"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm sm:text-base font-bold text-white">
          Reward Milestones
        </h2>
        <span className="text-[11px] font-mono text-[#A1A1AA]">
          Configured rewards
        </span>
      </div>

      <div className="space-y-2.5">
        {milestones.map((m) => {
          const Icon = m.icon;
          const isClaimed = m.status === "claimed";
          const isNext = m.status === "next";

          return (
            <div
              key={m.id}
              className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 transition-colors ${
                isClaimed
                  ? "bg-[#22C55E]/[0.07] border-[#22C55E]/35"
                  : isNext
                  ? "bg-[#FBBF24]/[0.07] border-[#FBBF24]/40"
                  : "bg-[#0B0D12] border-[#2B303B]"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isClaimed
                      ? "bg-[#22C55E]/20 text-[#22C55E]"
                      : isNext
                      ? "bg-[#FBBF24]/20 text-[#FBBF24]"
                      : "bg-[#1D212B] text-[#A1A1AA]"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#FBBF24]">
                      {m.dayLabel}
                    </span>
                    <span className="font-display text-xs sm:text-sm font-bold text-white truncate">
                      {m.title}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#A1A1AA] truncate">
                    {m.progressLabel}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-xs font-bold text-[#BEF43E]">
                  {m.reward}
                </span>
                {isClaimed ? (
                  <span className="w-6 h-6 rounded-full bg-[#22C55E] text-[#0B0D12] flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                  </span>
                ) : isNext ? (
                  <span className="text-[10px] font-mono font-semibold text-[#FBBF24] px-2 py-0.5 rounded bg-[#FBBF24]/15">
                    Active
                  </span>
                ) : (
                  <Lock className="w-3.5 h-3.5 text-[#525866]" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
