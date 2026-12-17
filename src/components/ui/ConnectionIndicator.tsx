"use client";

import React from "react";
import { Wifi, WifiOff, RefreshCw } from "lucide-react";

export type ConnectionState = "connected" | "reconnecting" | "offline" | "syncing";

interface ConnectionIndicatorProps {
  state: ConnectionState;
  onRetry?: () => void;
}

export function ConnectionIndicator({ state, onRetry }: ConnectionIndicatorProps) {
  if (state === "connected") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/25 text-[#22C55E] text-xs font-semibold">
        <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
        <span className="hidden sm:inline">Live</span>
      </span>
    );
  }

  if (state === "syncing") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#818CF8]/15 border border-[#818CF8]/30 text-[#818CF8] text-xs font-semibold">
        <RefreshCw className="w-3 h-3 animate-spin" />
        <span className="hidden sm:inline">Syncing</span>
      </span>
    );
  }

  if (state === "reconnecting") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#FBBF24]/15 border border-[#FBBF24]/30 text-[#FBBF24] text-xs font-semibold">
        <RefreshCw className="w-3 h-3 animate-spin" />
        <span>Reconnecting…</span>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={onRetry}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#F87171]/15 border border-[#F87171]/35 text-[#F87171] text-xs font-semibold cursor-pointer hover:bg-[#F87171]/25 transition-colors"
      title="Retry connection"
    >
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline • Retry</span>
    </button>
  );
}
