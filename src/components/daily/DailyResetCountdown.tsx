"use client";

import React, { useEffect, useState } from "react";
import { Clock } from "lucide-react";

interface DailyResetCountdownProps {
  resetsAt: string;
}

function formatHms(resetsAt: string): string {
  const diffMs = Math.max(0, new Date(resetsAt).getTime() - Date.now());
  const totalSec = Math.floor(diffMs / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
}

export function DailyResetCountdown({ resetsAt }: DailyResetCountdownProps) {
  const [timeLeft, setTimeLeft] = useState("--h --m --s");

  useEffect(() => {
    const update = () => setTimeLeft(formatHms(resetsAt));
    const boot = setTimeout(update, 0);
    const id = setInterval(update, 1000);
    return () => {
      clearTimeout(boot);
      clearInterval(id);
    };
  }, [resetsAt]);

  return (
    <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#171A22] border border-[#2B303B] text-xs font-mono text-white shrink-0">
      <Clock className="w-3.5 h-3.5 text-[#BEF43E] shrink-0" />
      <span className="text-[#A1A1AA]">Resets in</span>
      <span className="font-bold text-[#BEF43E]">{timeLeft}</span>
    </div>
  );
}
