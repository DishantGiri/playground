"use client";

import React, { useState } from "react";
import { Flame, ChevronDown, ChevronUp } from "lucide-react";
import { LeaderboardEntry } from "@/lib/leaderboard";
import { formatNumber } from "@/lib/utils";
import { PlayerAvatar } from "./PlayerAvatar";
import { RankChangeIndicator } from "./RankChangeIndicator";
import { sound } from "@/lib/audio";

interface LeaderboardRowProps {
  entry: LeaderboardEntry;
  highlighted?: boolean;
  onSelect: (entry: LeaderboardEntry) => void;
}

export function LeaderboardRow({
  entry,
  highlighted = false,
  onSelect,
}: LeaderboardRowProps) {
  const [expandedMobile, setExpandedMobile] = useState(false);

  const rowHighlight =
    entry.isCurrentUser || highlighted
      ? "bg-[#BEF43E]/[0.07] border-[#BEF43E]/45"
      : "bg-transparent border-[#2B303B]/70 hover:bg-[#1D212B]/75";

  return (
    <div
      data-rank-id={entry.id}
      data-current-user-row={entry.isCurrentUser ? "true" : undefined}
      className={`border-b last:border-b-0 transition-colors duration-150 ${rowHighlight}`}
    >
      {/* Desktop & Tablet Row (>= sm) */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => {
          sound.playClick();
          onSelect(entry);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            sound.playClick();
            onSelect(entry);
          }
        }}
        className="hidden sm:grid sm:grid-cols-[72px_1fr_92px_96px_130px_96px] items-center gap-3 px-5 py-3.5 cursor-pointer group focus-visible:outline-2 focus-visible:outline-[#BEF43E] focus-visible:outline-offset-[-2px]"
      >
        <div className="font-mono text-sm font-bold text-[#A1A1AA]">
          <span
            className={
              entry.rank === 1
                ? "text-[#FBBF24]"
                : entry.rank === 2
                ? "text-[#CBD5E1]"
                : entry.rank === 3
                ? "text-[#D97706]"
                : "text-[#A1A1AA]"
            }
          >
            #{entry.rank}
          </span>
        </div>

        <div className="flex items-center gap-3 min-w-0">
          <div className="group-hover:scale-105 transition-transform duration-150">
            <PlayerAvatar
              name={entry.name}
              image={entry.image}
              size="sm"
              ring={entry.isCurrentUser ? "lime" : "default"}
            />
          </div>
          <span className="font-display text-sm font-semibold text-white truncate group-hover:text-[#BEF43E] transition-colors">
            {entry.name}
          </span>
          {entry.isCurrentUser && (
            <span className="px-1.5 py-0.5 rounded bg-[#BEF43E] text-[#0B0D12] font-mono text-[10px] font-bold shrink-0">
              YOU
            </span>
          )}
        </div>

        <div>
          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#1D212B] border border-[#2B303B] font-mono text-xs font-semibold text-white/90">
            Lv.{entry.level}
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 font-mono text-xs text-[#A1A1AA]">
          <Flame className="w-3.5 h-3.5 text-[#BEF43E] shrink-0" />
          <span>{entry.streak} days</span>
        </div>

        <div className="text-right font-mono text-sm font-bold text-white">
          {formatNumber(entry.points)}{" "}
          <span className="text-xs font-semibold text-[#BEF43E]">XP</span>
        </div>

        <div className="flex justify-end">
          <RankChangeIndicator change={entry.rankChange} />
        </div>
      </div>

      {/* Compact Mobile Row (< sm) */}
      <div className="sm:hidden px-3.5 py-3 space-y-2">
        <div className="flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onSelect(entry);
            }}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
          >
            <span className="font-mono text-xs font-bold text-[#A1A1AA] w-8 shrink-0">
              #{entry.rank}
            </span>
            <PlayerAvatar
              name={entry.name}
              image={entry.image}
              size="sm"
              ring={entry.isCurrentUser ? "lime" : "default"}
            />
            <span className="font-display text-sm font-semibold text-white truncate">
              {entry.name}
            </span>
            {entry.isCurrentUser && (
              <span className="px-1.5 py-0.5 rounded bg-[#BEF43E] text-[#0B0D12] font-mono text-[10px] font-bold shrink-0">
                YOU
              </span>
            )}
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right font-mono text-xs font-bold text-white">
              {formatNumber(entry.points)}{" "}
              <span className="text-[#BEF43E]">XP</span>
            </div>
            <button
              type="button"
              aria-label={expandedMobile ? "Hide player details" : "Show player details"}
              onClick={() => {
                sound.playClick();
                setExpandedMobile((v) => !v);
              }}
              className="w-8 h-8 rounded-lg bg-[#1D212B] border border-[#2B303B] text-[#A1A1AA] flex items-center justify-center cursor-pointer"
            >
              {expandedMobile ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {expandedMobile && (
          <div className="pl-10 flex items-center justify-between gap-3 pt-1 text-xs text-[#A1A1AA]">
            <div className="flex items-center gap-3">
              <span className="px-2 py-0.5 rounded bg-[#1D212B] border border-[#2B303B] font-mono text-white">
                Lv.{entry.level}
              </span>
              <span className="inline-flex items-center gap-1 font-mono">
                <Flame className="w-3.5 h-3.5 text-[#BEF43E]" />
                {entry.streak} days
              </span>
              <RankChangeIndicator change={entry.rankChange} />
            </div>
            <button
              type="button"
              onClick={() => onSelect(entry)}
              className="text-xs font-semibold text-[#BEF43E] cursor-pointer"
            >
              Profile →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
