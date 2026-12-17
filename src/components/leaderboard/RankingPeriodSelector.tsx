"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Clock } from "lucide-react";
import { LeaderboardPeriod } from "@/lib/leaderboard";
import { sound } from "@/lib/audio";

interface RankingPeriodSelectorProps {
  period: LeaderboardPeriod;
  onChange: (period: LeaderboardPeriod) => void;
  resetsAt?: string | null;
}

const PERIOD_OPTIONS: { id: LeaderboardPeriod; label: string }[] = [
  { id: "global", label: "All Time" },
  { id: "weekly", label: "This Week" },
  { id: "monthly", label: "This Month" },
];

function formatCountdown(resetsAt: string | null | undefined): string {
  if (!resetsAt) return "";
  const ms = new Date(resetsAt).getTime() - Date.now();
  if (ms <= 0) return "Resetting soon";
  const totalMins = Math.floor(ms / 60000);
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;
  if (days > 0) return `Resets in ${days}d ${hours}h`;
  return `Resets in ${hours}h ${mins}m`;
}

export function RankingPeriodSelector({
  period,
  onChange,
  resetsAt,
}: RankingPeriodSelectorProps) {
  const [countdownText, setCountdownText] = useState("");

  useEffect(() => {
    const update = () => {
      setCountdownText(formatCountdown(resetsAt));
    };
    const t = setTimeout(update, 0);
    if (!resetsAt) return () => clearTimeout(t);
    const interval = setInterval(update, 60000);
    return () => {
      clearTimeout(t);
      clearInterval(interval);
    };
  }, [resetsAt]);

  return (
    <div className="flex flex-col sm:items-end gap-2">
      <div
        role="tablist"
        aria-label="Leaderboard ranking time period"
        className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#171A22] border border-[#2B303B] w-full sm:w-auto"
      >
        {PERIOD_OPTIONS.map((opt) => {
          const active = period === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                sound.playClick();
                onChange(opt.id);
              }}
              className={`relative flex-1 sm:flex-initial min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-display font-semibold transition-colors cursor-pointer ${
                active ? "text-[#0B0D12]" : "text-[#A1A1AA] hover:text-white"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="leaderboard-period-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-[#BEF43E]"
                />
              )}
              <span className="relative z-10 whitespace-nowrap">{opt.label}</span>
            </button>
          );
        })}
      </div>

      {period !== "global" && countdownText && (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#A1A1AA] px-1">
          <Clock className="w-3 h-3 text-[#BEF43E]" />
          {countdownText}
        </span>
      )}
    </div>
  );
}
