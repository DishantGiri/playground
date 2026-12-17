"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

interface GameCountdownProps {
  startTimestamp: number | null;
  serverClockOffsetMs?: number;
  compact?: boolean;
}

function getCountdownLabel(startTimestamp: number | null, serverClockOffsetMs: number): string | null {
  if (!startTimestamp) return null;
  const elapsed = Date.now() + serverClockOffsetMs - startTimestamp;
  if (elapsed < 0 || elapsed >= 2100) return null;
  if (elapsed < 600) return "3";
  if (elapsed < 1200) return "2";
  if (elapsed < 1750) return "1";
  return "GO!";
}

export function GameCountdown({
  startTimestamp,
  serverClockOffsetMs = 0,
  compact = false,
}: GameCountdownProps) {
  const reducedMotion = useReducedMotion();
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => {
      const next = getCountdownLabel(startTimestamp, serverClockOffsetMs);
      setLabel(next);
      return Boolean(next);
    };

    const bootId = setTimeout(() => {
      tick();
    }, 0);

    const intervalId = setInterval(() => {
      if (!tick()) clearInterval(intervalId);
    }, 100);

    return () => {
      clearTimeout(bootId);
      clearInterval(intervalId);
    };
  }, [startTimestamp, serverClockOffsetMs]);

  if (!label) return null;

  return (
    <AnimatePresence>
      <motion.div
        key={label}
        initial={reducedMotion ? false : { opacity: 0, scale: 0.75 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.15 }}
        transition={{ duration: 0.16, ease: "easeOut" }}
        aria-hidden="true"
        className={`pointer-events-none select-none z-30 ${
          compact
            ? "inline-flex items-center justify-center px-3 py-1 rounded-full bg-[#BEF43E] text-[#0B0D12] font-mono text-xs font-bold"
            : "fixed top-20 left-1/2 -translate-x-1/2 px-6 py-2 rounded-2xl bg-[#171A22]/95 border border-[#BEF43E]/60 shadow-2xl font-display text-2xl sm:text-3xl font-bold text-[#BEF43E] backdrop-blur-xs"
        }`}
      >
        {label}
      </motion.div>
    </AnimatePresence>
  );
}
