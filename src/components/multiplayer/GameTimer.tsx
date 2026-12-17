"use client";

import React, { useState, useEffect } from "react";
import { Clock } from "lucide-react";

interface GameTimerProps {
  turnStartedAt: number | null;
  timerSeconds: number;
  serverClockOffsetMs?: number;
  active: boolean;
}

export function GameTimer({
  turnStartedAt,
  timerSeconds,
  serverClockOffsetMs = 0,
  active,
}: GameTimerProps) {
  const [remaining, setRemaining] = useState<number>(timerSeconds);

  useEffect(() => {
    if (!active || !turnStartedAt || timerSeconds <= 0) {
      setRemaining(timerSeconds);
      return;
    }

    const update = () => {
      const serverNow = Date.now() + serverClockOffsetMs;
      const elapsedSec = (serverNow - turnStartedAt) / 1000;
      const left = Math.max(0, Math.ceil(timerSeconds - elapsedSec));
      setRemaining(left);
    };

    update();
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [turnStartedAt, timerSeconds, serverClockOffsetMs, active]);

  if (timerSeconds <= 0) return null;

  const isUrgent = active && remaining <= 5;

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-mono text-xs font-bold transition-colors ${
        isUrgent
          ? "bg-[#F87171]/15 border-[#F87171]/40 text-[#F87171]"
          : "bg-[#10131A] border-[#2A3140] text-[#F8FAFC]"
      }`}
      aria-label={`Turn timer: ${remaining} seconds remaining`}
    >
      <Clock className="w-3.5 h-3.5" />
      <span>{remaining}s</span>
    </div>
  );
}
