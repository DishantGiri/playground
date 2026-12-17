"use client";

import React from "react";
import { Users, Plus } from "lucide-react";
import { sound } from "@/lib/audio";

interface MultiplayerPageHeaderProps {
  onlinePlayers?: number;
  onOpenJoin: () => void;
  onOpenCreate: () => void;
}

export function MultiplayerPageHeader({
  onlinePlayers = 0,
  onOpenJoin,
  onOpenCreate,
}: MultiplayerPageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-1.5 h-7 rounded-full bg-[#BEF43E] shrink-0" aria-hidden="true" />
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Multiplayer Arena
            </h1>
          </div>

          {onlinePlayers > 0 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#171A22] border border-[#2B303B] text-xs font-medium text-[#22C55E]">
              <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
              <span className="font-mono font-semibold">{onlinePlayers}</span>
              <span>online</span>
            </span>
          )}
        </div>

        <p className="text-xs sm:text-sm text-[#A1A1AA] pl-4">
          Challenge a friend or find an opponent.
        </p>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onOpenJoin();
          }}
          className="flex-1 sm:flex-initial min-h-[44px] px-4 sm:px-5 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer btn-tactile"
        >
          <Users className="w-4 h-4" />
          <span>Join Room</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onOpenCreate();
          }}
          className="flex-1 sm:flex-initial min-h-[44px] px-4 sm:px-5 rounded-xl bg-[#171A22] hover:bg-[#242935] text-white border border-[#2B303B] font-display text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer btn-tactile"
        >
          <Plus className="w-4 h-4 text-[#BEF43E]" />
          <span>Create Room</span>
        </button>
      </div>
    </div>
  );
}
