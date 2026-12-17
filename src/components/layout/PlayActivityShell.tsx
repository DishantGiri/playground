"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Star, Clock, Trophy, HelpCircle, X } from "lucide-react";
import { BackToArenaLink } from "@/components/layout/BackToArenaLink";
import { getActivityIcon } from "@/lib/icons";

interface Props {
  activity: {
    slug: string;
    title: string;
    description?: string;
    category: string;
    difficulty: string;
    rating: number;
    estimatedTime: string;
    points: number;
  };
  children: React.ReactNode;
}

export function PlayActivityShell({ activity, children }: Props) {
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(
          "bored_last_game",
          JSON.stringify({ slug: activity.slug, title: activity.title })
        );
      } catch {}
    }
  }, [activity.slug, activity.title]);

  return (
    <div className="w-full min-w-0 flex flex-col flex-1 px-3 sm:px-6 py-3 min-h-[calc(100dvh-3.5rem)] bg-[#090B10]">
      {/* Compact Dark Top Info Bar */}
      <div className="w-full max-w-6xl mx-auto bg-[#171B24] border border-[#2A3140] rounded-2xl px-3 sm:px-4 py-2 flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <BackToArenaLink compact />

          <div className="h-4 w-px bg-[#2A3140] shrink-0" />

          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[#202632] border border-[#2A3140] flex items-center justify-center shrink-0">
              {getActivityIcon(activity.slug, "w-4 h-4 text-[#A3E635]")}
            </div>
            <h1 className="font-display text-xs sm:text-sm font-bold text-[#F8FAFC] truncate">
              {activity.title}
            </h1>
            <span className="hidden md:inline-block text-[10px] font-semibold uppercase tracking-wider text-[#A3E635] bg-[#A3E635]/12 border border-[#A3E635]/30 px-2 py-0.5 rounded-lg shrink-0">
              {activity.category}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-xs">
          <div className="hidden sm:flex items-center gap-2.5 text-[#94A3B8] bg-[#10131A] px-3 py-1.5 rounded-xl border border-[#2A3140]">
            <span className="flex items-center gap-1 font-mono font-semibold text-[#F8FAFC]">
              <Star className="w-3 h-3 fill-[#FBBF24] text-[#FBBF24]" />
              {activity.rating ? activity.rating.toFixed(1) : "New"}
            </span>
            <span className="text-[#2A3140]">•</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {activity.estimatedTime}
            </span>
            <span className="text-[#2A3140]">•</span>
            <span className="flex items-center gap-1 font-mono font-bold text-[#A3E635]">
              <Trophy className="w-3 h-3" />
              {activity.points ? "+" + activity.points + " XP" : "Casual"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowHelp(!showHelp)}
            className={`min-h-[38px] flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              showHelp
                ? "bg-[#818CF8]/15 text-[#818CF8] border-[#818CF8]/35"
                : "bg-[#10131A] text-[#94A3B8] border-[#2A3140] hover:text-[#F8FAFC]"
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Rules</span>
          </button>
        </div>
      </div>

      {showHelp && (
        <div className="w-full max-w-6xl mx-auto bg-[#171B24] border border-[#818CF8]/40 rounded-2xl p-3.5 mb-3 text-xs flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="font-display font-bold text-[#818CF8]">How to Play</h3>
            <p className="text-[#94A3B8] leading-relaxed">
              {activity.description ||
                "Follow on-screen prompts to complete the challenge and earn XP."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowHelp(false)}
            aria-label="Close instructions"
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#202632] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Interactive Gameplay Surface */}
      <div className="game-arena-surface w-full max-w-6xl mx-auto min-w-0 flex-1 flex flex-col items-center justify-center min-h-0">
        {children}
      </div>
    </div>
  );
}
