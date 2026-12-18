"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, Clock, Gamepad2, Play, Sparkles } from "lucide-react";
import {
  buildPlayJourneySummary,
  type PlayJourneySummary,
} from "@/lib/playHistory";
import { GamingActivityChart } from "./GamingActivityChart";
import { CategoryDonutChart } from "./CategoryDonutChart";
import { DailyStreak } from "./DailyStreak";

export function YourGamingJourney() {
  const [summary, setSummary] = useState<PlayJourneySummary | null>(null);

  useEffect(() => {
    const sync = () => {
      setSummary(buildPlayJourneySummary());
    };
    const t = setTimeout(sync, 0);
    window.addEventListener("storage", sync);
    return () => {
      clearTimeout(t);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // Keep layout stable during SSR hydration, render compact empty state when 0 plays
  if (!summary || summary.totalGamesPlayed === 0) {
    return (
      <section
        aria-labelledby="journey-empty-heading"
        className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="rounded-[24px] border border-[#272D39] bg-[#141821] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <svg viewBox="0 0 96 96" className="w-20 h-20 shrink-0" fill="none" aria-hidden="true">
              <circle cx="48" cy="48" r="42" fill="#1B202C" stroke="#272D39" strokeWidth="2" />
              <path d="M32 32H64V48C64 57 57 64 48 64C39 64 32 57 32 48V32Z" fill="#B8F13B" />
              <path d="M32 37H23C20 37 19 40 20 44C21 48 25 51 32 51" stroke="#22D3EE" strokeWidth="3" strokeLinecap="round" />
              <path d="M64 37H73C76 37 77 40 76 44C75 48 71 51 64 51" stroke="#22D3EE" strokeWidth="3" strokeLinecap="round" />
              <rect x="43" y="64" width="10" height="8" fill="#8B5CF6" />
              <rect x="35" y="72" width="26" height="6" rx="3" fill="#B8F13B" />
            </svg>
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B8F13B]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Your Gaming Journey</span>
              </div>
              <h2 id="journey-empty-heading" className="font-heading text-xl sm:text-2xl font-extrabold text-[#F5F7FA]">
                Start your gaming journey
              </h2>
              <p className="text-sm text-[#A5ADBD] max-w-lg">
                Play any game or quiz to unlock your personal weekly activity graph, category mix,
                and 7-day streak tracker right here.
              </p>
            </div>
          </div>

          <Link
            href="/experiences"
            className="h-11 px-5 rounded-[14px] bg-[#B8F13B] hover:bg-[#CCFF55] text-[#090B10] font-heading text-sm font-extrabold inline-flex items-center gap-2 shrink-0 transition-colors"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Play First Game</span>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="journey-heading"
      className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B8F13B]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Local Play Insights</span>
          </div>
          <h2
            id="journey-heading"
            className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F5F7FA]"
          >
            Your Gaming Journey
          </h2>
        </div>

        {/* Compact Real Personal Stat Strip */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="px-3 py-1.5 rounded-xl bg-[#141821] border border-[#272D39] text-xs font-semibold text-[#A5ADBD] inline-flex items-center gap-1.5">
            <Gamepad2 className="w-3.5 h-3.5 text-[#B8F13B]" aria-hidden="true" />
            <span className="font-mono tabular-nums font-bold text-[#F5F7FA]">
              {summary.totalGamesPlayed}
            </span>
            <span>played</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-[#141821] border border-[#272D39] text-xs font-semibold text-[#A5ADBD] inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" />
            <span className="font-mono tabular-nums font-bold text-[#F5F7FA]">
              {summary.totalMinutes}m
            </span>
            <span>playtime</span>
          </div>
          {summary.favoriteGameTitle && (
            <div className="px-3 py-1.5 rounded-xl bg-[#141821] border border-[#272D39] text-xs font-semibold text-[#A5ADBD] inline-flex items-center gap-1.5 max-w-[220px]">
              <Award className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" aria-hidden="true" />
              <span className="truncate text-[#F5F7FA]">{summary.favoriteGameTitle}</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        <GamingActivityChart data={summary.weeklyActivity} />
        <CategoryDonutChart
          items={summary.categoryDistribution}
          total={summary.totalGamesPlayed}
        />
        <DailyStreak streakDays={summary.streakDays} heatmap={summary.heatmap} />
      </div>
    </section>
  );
}
