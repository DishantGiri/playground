"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

interface MissionProgressBarProps {
  progress: number;
  target: number;
  accentHex?: string;
}

export function MissionProgressBar({
  progress,
  target,
  accentHex = "#BEF43E",
}: MissionProgressBarProps) {
  const reducedMotion = useReducedMotion();
  const safeTarget = Math.max(1, target);
  const clamped = Math.min(100, Math.round((progress / safeTarget) * 100));

  return (
    <div className="w-full h-3 rounded-full bg-[#0B0D12] border border-[#2B303B] overflow-hidden">
      <motion.div
        initial={reducedMotion ? { width: `${clamped}%` } : { width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: reducedMotion ? 0 : 0.6, ease: "easeOut" }}
        style={{ backgroundColor: accentHex }}
        className="h-full rounded-full"
      />
    </div>
  );
}
