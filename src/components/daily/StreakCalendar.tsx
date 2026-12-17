"use client";

import React from "react";
import { Check, Zap, Lock, X } from "lucide-react";
import { CalendarDayEntry } from "@/lib/daily";

interface StreakCalendarProps {
  weekProgress: CalendarDayEntry[];
}

export function StreakCalendar({ weekProgress }: StreakCalendarProps) {
  return (
    <section
      aria-label="Weekly streak calendar"
      className="rounded-[24px] bg-[#171A22] border border-[#2B303B] p-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm sm:text-base font-bold text-white">
          This Week (UTC)
        </h2>
        <span className="text-[11px] font-mono text-[#A1A1AA]">
          {weekProgress.filter((d) => d.isDone).length}/7 active
        </span>
      </div>

      <div className="relative">
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {weekProgress.map((day, idx) => {
            const nextDone = weekProgress[idx + 1]?.isDone;
            const showConnector = day.isDone && nextDone && idx < 6;

            return (
              <div key={day.dateStr} className="relative flex flex-col items-center gap-1.5">
                {/* Connecting progress segment between consecutive completed days */}
                {showConnector && (
                  <span
                    aria-hidden="true"
                    className="hidden sm:block absolute top-[38px] left-1/2 right-[-50%] h-0.5 bg-[#BEF43E]/60 z-0"
                  />
                )}

                <span
                  className={`text-[10px] font-mono font-bold uppercase tracking-wider ${
                    day.isToday ? "text-[#BEF43E]" : "text-[#A1A1AA]"
                  }`}
                >
                  {day.day}
                </span>

                <div
                  title={`${day.day} ${day.dateNum} (${day.state})`}
                  className={`relative z-10 w-full aspect-square max-w-[46px] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    day.state === "completed"
                      ? "bg-[#BEF43E] border-[#BEF43E] text-[#0B0D12]"
                      : day.state === "today"
                      ? "bg-[#1D212B] border-2 border-[#BEF43E] text-[#BEF43E]"
                      : day.state === "missed"
                      ? "bg-[#0B0D12] border-[#2B303B] text-[#525866]"
                      : "bg-[#1D212B]/45 border-[#2B303B]/70 text-[#525866]"
                  }`}
                >
                  {day.state === "completed" ? (
                    <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.75]" />
                  ) : day.state === "today" ? (
                    <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
                  ) : day.state === "missed" ? (
                    <X className="w-3 h-3 opacity-60" />
                  ) : (
                    <Lock className="w-3 h-3 opacity-55" />
                  )}
                </div>

                <span
                  className={`text-[10px] font-mono ${
                    day.isToday
                      ? "font-bold text-white"
                      : day.isDone
                      ? "font-semibold text-white/85"
                      : "text-[#A1A1AA]/70"
                  }`}
                >
                  {day.dateNum}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
