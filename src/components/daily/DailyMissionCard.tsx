"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, ArrowRight, Gamepad2 } from "lucide-react";
import { MissionProgressBar } from "./MissionProgressBar";

interface DailyMissionCardProps {
  title: string;
  description: string;
  xpReward: number;
  progress: number;
  targetCount: number;
  completed: boolean;
  href?: string;
}

export function DailyMissionCard({
  title,
  description,
  xpReward,
  progress,
  targetCount,
  completed,
  href = "/explore?from=daily",
}: DailyMissionCardProps) {
  const capped = Math.min(progress, targetCount);
  const done = completed || capped >= targetCount;

  return (
    <div className="rounded-2xl bg-[#171A22] border border-[#2B303B] p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#1D212B] border border-[#2B303B] flex items-center justify-center text-[#BEF43E] shrink-0">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-sm font-bold text-white truncate">{title}</h3>
            <p className="text-xs text-[#A1A1AA] line-clamp-1">{description}</p>
          </div>
        </div>

        <span className="font-mono text-xs font-bold text-[#FBBF24] bg-[#FBBF24]/15 border border-[#FBBF24]/30 px-2 py-0.5 rounded-lg shrink-0">
          +{xpReward} XP
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 space-y-1.5">
          <div className="text-[11px] font-mono text-[#A1A1AA]">
            {capped} / {targetCount} completed
          </div>
          <MissionProgressBar
            progress={capped}
            target={targetCount}
            accentHex={done ? "#22C55E" : "#BEF43E"}
          />
        </div>

        {done ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#22C55E] shrink-0">
            <CheckCircle2 className="w-4 h-4" />
            Done
          </span>
        ) : (
          <Link
            href={href}
            className="min-h-[38px] px-3.5 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
          >
            <span>Continue</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}
