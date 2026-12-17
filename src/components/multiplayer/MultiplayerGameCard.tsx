"use client";

import React from "react";
import { Users, Clock, Play, MoreHorizontal } from "lucide-react";
import { MultiplayerGameMeta } from "@/lib/multiplayerGames";
import { GameThumbnail } from "./GameThumbnail";
import { sound } from "@/lib/audio";

interface MultiplayerGameCardProps {
  game: MultiplayerGameMeta;
  liveRoomCount?: number;
  priority?: boolean;
  onSelect: (game: MultiplayerGameMeta) => void;
}

export function MultiplayerGameCard({
  game,
  liveRoomCount = 0,
  priority = false,
  onSelect,
}: MultiplayerGameCardProps) {
  const handleSelect = () => {
    sound.playClick();
    onSelect(game);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleSelect();
        }
      }}
      aria-label={`Play ${game.title} — ${game.playersLabel}, ${game.duration}`}
      className="group h-full flex flex-col justify-between rounded-[18px] overflow-hidden bg-[#171A22] border border-[#2B303B] hover:border-[#BEF43E]/60 hover:-translate-y-1 transition-all duration-[220ms] ease-out select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-[#BEF43E] focus-visible:outline-offset-2"
    >
      {/* 16:9 3D Illustrated Thumbnail */}
      <div className="relative aspect-video w-full overflow-hidden bg-[#1D212B] shrink-0">
        <GameThumbnail
          src={game.thumbnail}
          alt={game.title}
          priority={priority}
          className="group-hover:scale-[1.06] transition-transform duration-[220ms] ease-out"
        />

        {/* Top-left 1v1 badge */}
        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-[#0B0D12]/80 backdrop-blur-xs border border-[#2B303B] text-[11px] font-mono font-semibold text-white">
          {game.badge}
        </span>

        {/* Optional Live Open Room Indicator (strictly real room count > 0) */}
        {liveRoomCount > 0 && (
          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-[#0B0D12]/85 backdrop-blur-xs border border-[#22C55E]/40 text-[11px] font-medium text-[#22C55E] inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
            {liveRoomCount} {liveRoomCount === 1 ? "room" : "rooms"}
          </span>
        )}
      </div>

      {/* Card Body */}
      <div className="p-3.5 sm:p-4 flex flex-col justify-between flex-1 gap-3">
        <div className="space-y-1.5">
          <h3 className="font-display text-sm sm:text-base font-bold text-white leading-snug line-clamp-1 group-hover:text-[#BEF43E] transition-colors duration-200">
            {game.title}
          </h3>
          <p className="text-xs text-[#A1A1AA] leading-relaxed line-clamp-2">
            {game.shortDescription}
          </p>
        </div>

        <div className="space-y-3">
          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#A1A1AA]">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1D212B] border border-[#2B303B] text-white/90 font-medium">
              <Users className="w-3 h-3 text-[#BEF43E]" />
              {game.playersLabel}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1D212B] border border-[#2B303B] font-mono">
              <Clock className="w-3 h-3 text-[#A1A1AA]" />
              {game.duration}
            </span>
          </div>

          {/* Primary Play button + subtle more icon */}
          <div className="flex items-center justify-between gap-2">
            <span className="flex-1 min-h-[38px] px-3.5 rounded-xl bg-[#1D212B] border border-[#2B303B] group-hover:bg-[#BEF43E] group-hover:border-[#BEF43E] text-white group-hover:text-[#0B0D12] text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 transition-all duration-[220ms] ease-out">
              <Play className="w-3.5 h-3.5 fill-current group-hover:translate-x-0.5 transition-transform duration-200" />
              <span>Play</span>
            </span>

            <span
              aria-hidden="true"
              className="w-9 h-[38px] rounded-xl bg-[#1D212B] border border-[#2B303B] text-[#A1A1AA] group-hover:text-white group-hover:bg-[#242935] flex items-center justify-center shrink-0 transition-colors duration-200"
            >
              <MoreHorizontal className="w-4 h-4" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
