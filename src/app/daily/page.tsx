"use client";

import React, { useState, useEffect, useCallback } from "react";
import { RotateCcw } from "lucide-react";
import { CalendarDayEntry } from "@/lib/daily";
import { sound } from "@/lib/audio";
import { DailyChallengeHeader } from "@/components/daily/DailyChallengeHeader";
import { FeaturedMissionCard } from "@/components/daily/FeaturedMissionCard";
import { RecommendedGames, RecommendedGameItem } from "@/components/daily/RecommendedGames";
import { StreakCard } from "@/components/daily/StreakCard";
import { StreakCalendar } from "@/components/daily/StreakCalendar";
import { XPBoostCard } from "@/components/daily/XPBoostCard";
import { StreakMilestones } from "@/components/daily/StreakMilestones";
import { RewardCelebrationDialog } from "@/components/daily/RewardCelebrationDialog";
import { DailyChallengeSkeleton } from "@/components/daily/DailyChallengeSkeleton";

interface DailyApiResponse {
  challenge: {
    id: string;
    title: string;
    description: string;
    dateStr: string;
    targetType: string;
    targetCount: number;
    xpReward: number;
  };
  userProgress: number;
  completed: boolean;
  completedAt: string | null;
  userStreak: number;
  longestStreak: number;
  userPoints: number;
  userLevel: number;
  levelDetails: {
    level: number;
    currentLevelXp: number;
    xpUntilNextLevel: number;
    progressPercent: number;
  };
  xpMultiplier: number;
  streak7Unlocked: boolean;
  weekProgress: CalendarDayEntry[];
  resetsAt: string;
  recommendedGames: RecommendedGameItem[];
  isGuest: boolean;
}

export default function DailyPage() {
  const [data, setData] = useState<DailyApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCelebration, setShowCelebration] = useState(false);

  const loadDaily = useCallback(async () => {
    setError("");
    try {
      const res = await fetch("/api/daily", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch daily challenge");
      const json: DailyApiResponse = await res.json();
      setData(json);

      // Celebrate ONCE per daily challenge date after confirmed server completion
      if (json.completed && json.challenge?.dateStr && typeof window !== "undefined") {
        const key = `bored_daily_celebrated_${json.challenge.dateStr}`;
        try {
          if (!localStorage.getItem(key)) {
            localStorage.setItem(key, "1");
            sound.playSuccess();
            setShowCelebration(true);
          }
        } catch {}
      }
    } catch {
      setError("Unable to load your daily challenges right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const boot = setTimeout(() => void loadDaily(), 0);
    const onFocus = () => void loadDaily();
    const onVisibility = () => {
      if (document.visibilityState === "visible") void loadDaily();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(boot);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [loadDaily]);

  const firstGame = data?.recommendedGames?.[0];
  const nextGameHref = firstGame
    ? firstGame.category === "QUIZ" || firstGame.type === "TRIVIA"
      ? `/quiz/${firstGame.slug}?from=daily`
      : `/play/${firstGame.slug}?from=daily`
    : "/explore?from=daily";

  return (
    <div className="min-h-[calc(100dvh-4rem)] w-full bg-[#0B0D12]">
      <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {loading ? (
          <DailyChallengeSkeleton />
        ) : error || !data ? (
          <div className="rounded-[24px] bg-[#171A22] border border-[#F87171]/35 p-8 text-center space-y-3">
            <h1 className="font-display text-xl font-bold text-white">Daily Challenges</h1>
            <p className="text-xs sm:text-sm text-[#A1A1AA]">{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadDaily();
              }}
              className="min-h-[42px] px-4 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : (
          <>
            {/* 1. Header with Real Server UTC Reset Countdown */}
            <DailyChallengeHeader resetsAt={data.resetsAt} />

            {/* 2. Responsive Two-Column Layout (Left ~65% / Right ~35%) */}
            <div className="grid grid-cols-1 lg:grid-cols-[1.85fr_1fr] gap-5 sm:gap-6 items-start">
              {/* Left Column: Main Challenge + Eligible Recommended Games */}
              <div className="space-y-6 min-w-0">
                <FeaturedMissionCard
                  title={data.challenge?.title || "Boredom Destroyer"}
                  description={
                    data.challenge?.description ||
                    "Complete 3 games or quizzes today to earn your daily reward."
                  }
                  xpReward={data.challenge?.xpReward || 150}
                  progress={data.userProgress}
                  targetCount={data.challenge?.targetCount || 3}
                  completed={data.completed}
                  isGuest={data.isGuest}
                  nextGameHref={nextGameHref}
                />

                <RecommendedGames games={data.recommendedGames} />
              </div>

              {/* Right Column: Streak Card, Weekly Calendar, XP Rate & Milestones */}
              <div className="space-y-5 min-w-0">
                <StreakCard
                  currentStreak={data.userStreak}
                  longestStreak={data.longestStreak}
                  todayCompleted={data.completed}
                  xpMultiplier={data.xpMultiplier}
                  streak7Unlocked={data.streak7Unlocked}
                />

                <StreakCalendar weekProgress={data.weekProgress} />

                <XPBoostCard
                  xpMultiplier={data.xpMultiplier}
                  currentStreak={data.userStreak}
                  streak7Unlocked={data.streak7Unlocked}
                />

                <StreakMilestones
                  currentStreak={data.userStreak}
                  dailyCompleted={data.completed}
                  dailyRewardXp={data.challenge?.xpReward || 150}
                  streak7Unlocked={data.streak7Unlocked}
                />
              </div>
            </div>

            <RewardCelebrationDialog
              isOpen={showCelebration}
              onClose={() => setShowCelebration(false)}
              xpEarned={data.challenge?.xpReward || 150}
              streak={data.userStreak}
              level={data.userLevel}
              currentLevelXp={data.levelDetails.currentLevelXp}
              xpUntilNextLevel={data.levelDetails.xpUntilNextLevel}
              streak7Unlocked={data.streak7Unlocked}
            />
          </>
        )}
      </div>
    </div>
  );
}
