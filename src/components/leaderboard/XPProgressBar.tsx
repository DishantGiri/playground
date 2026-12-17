"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

interface XPProgressBarProps {
  percent: number;
  labelLeft?: string;
  labelRight?: string;
}

export function XPProgressBar({
  percent,
  labelLeft,
  labelRight,
}: XPProgressBarProps) {
  const reducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, percent));

  return (
    <div className="space-y-1.5 w-full">
      {(labelLeft || labelRight) && (
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#A1A1AA]">
          <span>{labelLeft}</span>
          <span className="font-mono font-medium text-white/80">{labelRight}</span>
        </div>
      )}
      <div className="h-2.5 w-full rounded-full bg-[#0B0D12] border border-[#2B303B] overflow-hidden">
        <motion.div
          initial={reducedMotion ? { width: `${clamped}%` } : { width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: reducedMotion ? 0 : 0.65, ease: "easeOut" }}
          className="h-full rounded-full bg-[#BEF43E]"
        />
      </div>
    </div>
  );
}
