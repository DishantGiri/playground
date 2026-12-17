"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Sparkles, Coins } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { formatRemainingActivitiesText } from "@/lib/daily";
import { MissionProgressBar } from "./MissionProgressBar";

interface FeaturedMissionCardProps {
  title: string;
  description: string;
  xpReward: number;
  progress: number;
  targetCount: number;
  completed: boolean;
  isGuest?: boolean;
  nextGameHref?: string;
}

export function FeaturedMissionCard({
  title,
  description,
  xpReward,
  progress,
  targetCount,
  completed,
  isGuest = false,
  nextGameHref = "/explore?from=daily",
}: FeaturedMissionCardProps) {
  const reducedMotion = useReducedMotion();
  const cappedProgress = Math.min(progress, targetCount);
  const remaining = Math.max(0, targetCount - cappedProgress);
  const isDone = completed || cappedProgress >= targetCount;

  const ctaLabel = isDone
    ? "Challenge Completed"
    : cappedProgress === 0
    ? "Start Challenge"
    : "Continue Challenge";

  return (
    <section
      aria-labelledby="featured-mission-title"
      className="rounded-[24px] bg-[#171A22] border border-[#BEF43E]/35 bg-gradient-to-br from-[#BEF43E]/[0.07] via-[#171A22] to-[#171A22] p-5 sm:p-7 overflow-hidden relative"
    >
      <div className="grid grid-cols-1 md:grid-cols-[1fr_240px] lg:grid-cols-[1fr_280px] items-center gap-6">
        {/* Left: Mission Details, Progress & Action */}
        <div className="space-y-4 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#BEF43E]/15 border border-[#BEF43E]/35 text-[11px] font-mono font-bold uppercase tracking-wider text-[#BEF43E]">
              <Sparkles className="w-3 h-3" />
              Today&apos;s Mission
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FBBF24]/15 border border-[#FBBF24]/35 font-mono text-xs font-bold text-[#FBBF24]">
              <Coins className="w-3.5 h-3.5" />
              +{xpReward} XP
            </span>
          </div>

          <div className="space-y-1.5">
            <h2
              id="featured-mission-title"
              className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight"
            >
              {title}
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed max-w-xl">
              {description}
            </p>
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#A1A1AA]">
                {formatRemainingActivitiesText(remaining)}
              </span>
              <span className="font-mono font-bold text-white shrink-0">
                <span className={isDone ? "text-[#22C55E]" : "text-[#BEF43E]"}>
                  {cappedProgress}
                </span>{" "}
                of {targetCount} completed
              </span>
            </div>

            <MissionProgressBar
              progress={cappedProgress}
              target={targetCount}
              accentHex={isDone ? "#22C55E" : "#BEF43E"}
            />
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-3">
            {isDone ? (
              <div className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] font-display text-sm font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>{ctaLabel}</span>
              </div>
            ) : (
              <Link
                href={nextGameHref}
                className="min-h-[46px] px-5 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors duration-150 btn-tactile"
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}

            {isGuest && (
              <Link
                href="/login"
                className="min-h-[44px] px-4 rounded-xl bg-[#1D212B] hover:bg-[#242935] border border-[#2B303B] text-xs font-semibold text-[#A1A1AA] hover:text-white inline-flex items-center transition-colors"
              >
                Sign in to save XP &amp; streak
              </Link>
            )}
          </div>
        </div>

        {/* Right: Original 3D Golden Chest & Controller Illustration */}
        <div className="flex items-center justify-center">
          <motion.div
            animate={reducedMotion ? undefined : { y: [0, -5, 0] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
            className="w-52 sm:w-60 md:w-full max-w-[280px] rounded-2xl overflow-hidden border border-[#2B303B]/70 bg-[#171A22]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/daily-chest.webp"
              alt="Daily reward chest with coins and controller"
              className="w-full h-auto object-cover"
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
