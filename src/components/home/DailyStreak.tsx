import React from "react";
import { Check, Flame } from "lucide-react";
import type { PlayJourneySummary } from "@/lib/playHistory";

interface DailyStreakProps {
  streakDays: number;
  heatmap: PlayJourneySummary["heatmap"];
}

export function DailyStreak({ streakDays, heatmap }: DailyStreakProps) {
  const completedCount = heatmap.filter((d) => d.completed).length;

  return (
    <div className="rounded-[18px] border border-[#272D39] bg-[#141821] p-4 flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-[#FBBF24]/15 border border-[#FBBF24]/30 flex items-center justify-center text-[#FBBF24]">
            <Flame className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-heading text-sm font-bold text-[#F5F7FA]">Daily Streak</h3>
            <p className="text-xs text-[#8993A5]">
              {completedCount}/7 active days this week
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="font-mono tabular-nums text-2xl font-black text-[#B8F13B]">
            {streakDays}d
          </span>
        </div>
      </div>

      {/* 7-Day Heatmap */}
      <div className="grid grid-cols-7 gap-1.5">
        {heatmap.map((day) => (
          <div
            key={day.dateKey}
            title={`${day.dayLabel}: ${day.sessions} ${day.sessions === 1 ? "session" : "sessions"}`}
            className={`rounded-xl border py-2 px-1 flex flex-col items-center justify-center gap-1 text-center ${
              day.completed
                ? "bg-[#B8F13B]/15 border-[#B8F13B]/45 text-[#B8F13B]"
                : "bg-[#0E1118] border-[#272D39] text-[#8993A5]"
            }`}
          >
            <span className="text-[10px] font-bold uppercase">{day.dayLabel}</span>
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold ${
                day.completed ? "bg-[#B8F13B] text-[#090B10]" : "bg-[#1B202C] text-[#8993A5]"
              }`}
            >
              {day.completed ? <Check className="w-3 h-3" aria-hidden="true" /> : "·"}
            </span>
          </div>
        ))}
      </div>

      <div className="h-1.5 w-full rounded-full bg-[#0E1118] overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#B8F13B] to-[#22D3EE] transition-[width] duration-300"
          style={{ width: `${Math.round((completedCount / 7) * 100)}%` }}
        />
      </div>
    </div>
  );
}
