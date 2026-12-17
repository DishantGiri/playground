"use client";

import React from "react";
import { ShieldCheck, Flame, Award } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

interface StreakCardProps {
  currentStreak: number;
  longestStreak: number;
  todayCompleted: boolean;
  xpMultiplier: number;
  streak7Unlocked: boolean;
}

export function StreakCard({
  currentStreak,
  longestStreak,
  todayCompleted,
  xpMultiplier,
  streak7Unlocked,
}: StreakCardProps) {
  const reducedMotion = useReducedMotion();

  const statusText = todayCompleted
    ? "Your streak is safe for today!"
    : currentStreak === 0
    ? "Start your streak today!"
    : "Keep the fire going!";

  const nextMilestoneText = streak7Unlocked
    ? "7-Day Week Warrior unlocked!"
    : `${Math.max(0, 7 - currentStreak)} ${7 - currentStreak === 1 ? "day" : "days"} to Week Warrior (+250 XP)`;

  return (
    <section
      aria-label="Current streak status"
      className="rounded-[24px] bg-[#171A22] border border-[#FB923C]/35 bg-gradient-to-br from-[#FB923C]/[0.10] via-[#171A22] to-[#171A22] p-5 space-y-4 overflow-hidden relative"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[#FB923C]">
            <Flame className="w-3.5 h-3.5 fill-current" />
            <span>Streak Status</span>
          </div>

          <div className="flex items-baseline gap-2 pt-1">
            <span className="font-mono text-4xl sm:text-5xl font-bold text-white tracking-tight">
              {currentStreak}
            </span>
            <span className="font-display text-lg font-bold text-[#FB923C]">
              {currentStreak === 1 ? "Day Streak" : "Days Streak"}
            </span>
          </div>

          <p className="text-xs font-medium text-white/90 flex items-center gap-1.5">
            {todayCompleted && <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />}
            <span>{statusText}</span>
          </p>
        </div>

        {/* Original 3D Flame Illustration */}
        <motion.div
          animate={reducedMotion ? undefined : { scale: [1, 1.04, 1], y: [0, -3, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border border-[#2B303B] bg-[#171A22] shrink-0"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/streak-flame.webp"
            alt="Streak flame"
            className="w-full h-full object-cover"
          />
        </motion.div>
      </div>

      {/* Compact Streak Metrics */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <div className="rounded-xl bg-[#0B0D12]/80 border border-[#2B303B] px-3 py-2.5">
          <div className="text-[11px] text-[#A1A1AA]">Longest Streak</div>
          <div className="font-mono text-sm font-bold text-white mt-0.5">
            {Math.max(longestStreak, currentStreak)} days
          </div>
        </div>

        <div className="rounded-xl bg-[#0B0D12]/80 border border-[#2B303B] px-3 py-2.5">
          <div className="text-[11px] text-[#A1A1AA]">Current XP Rate</div>
          <div className="font-mono text-sm font-bold text-[#BEF43E] mt-0.5">
            {xpMultiplier.toFixed(1)}× XP
          </div>
        </div>
      </div>

      {/* Next Milestone Line */}
      <div className="rounded-xl bg-[#0B0D12]/60 border border-[#2B303B] px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#A1A1AA]">
        <Award className="w-4 h-4 text-[#FBBF24] shrink-0" />
        <span className="truncate">{nextMilestoneText}</span>
      </div>
    </section>
  );
}
