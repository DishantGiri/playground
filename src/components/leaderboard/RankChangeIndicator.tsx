"use client";

import React from "react";
import { ArrowUp, ArrowDown, Minus } from "lucide-react";

interface RankChangeIndicatorProps {
  change: number | null;
}

export function RankChangeIndicator({ change }: RankChangeIndicatorProps) {
  if (change === null || change === undefined) {
    return (
      <span
        className="inline-flex items-center justify-center text-[#A1A1AA]/60 font-mono text-xs"
        title="No prior snapshot"
      >
        <Minus className="w-3.5 h-3.5" />
      </span>
    );
  }

  if (change > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-mono font-bold text-[#22C55E]">
        <ArrowUp className="w-3.5 h-3.5" />
        <span>{change}</span>
      </span>
    );
  }

  if (change < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-mono font-bold text-[#F87171]">
        <ArrowDown className="w-3.5 h-3.5" />
        <span>{Math.abs(change)}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center justify-center text-[#A1A1AA] font-mono text-xs">
      <Minus className="w-3.5 h-3.5" />
    </span>
  );
}
