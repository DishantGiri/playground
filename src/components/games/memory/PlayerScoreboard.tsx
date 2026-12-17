"use client";

import React from "react";
import { motion } from "framer-motion";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";
import type { CardThemeMode } from "./CardBackPattern";

export interface ScoreboardPlayer {
  seat: 1 | 2;
  name: string;
  avatar?: string;
  score: number;
  connected?: boolean;
  isYou?: boolean;
}

interface PlayerScoreboardProps {
  players: [ScoreboardPlayer, ScoreboardPlayer];
  activeTurn: 1 | 2;
  isPlaying: boolean;
  totalPairs: number;
  matchedPairs: number;
  theme?: CardThemeMode;
}

/**
 * Competitive 2-player HUD showing avatars, names, turn pulse indicator,
 * live pair counts, and match completion bar.
 */
export function PlayerScoreboard({
  players,
  activeTurn,
  isPlaying,
  totalPairs,
  matchedPairs,
  theme = "dark",
}: PlayerScoreboardProps) {
  const isLight = theme === "light";
  const remaining = Math.max(0, totalPairs - matchedPairs);
  const progressPct = totalPairs > 0 ? Math.round((matchedPairs / totalPairs) * 100) : 0;

  return (
    <div className="w-full space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {players.map((p) => {
          const isTurn = isPlaying && activeTurn === p.seat;
          const accent = p.seat === 1 ? "#BEF43E" : "#818CF8";

          return (
            <div
              key={p.seat}
              className={`relative rounded-2xl border p-2.5 sm:p-3 transition-all duration-200 flex items-center justify-between gap-2 ${
                isLight
                  ? isTurn
                    ? "bg-[#FFFFFF] border-[#6366F1] shadow-sm"
                    : "bg-[#F8FAFC] border-[#E2E8F0] opacity-85"
                  : isTurn
                    ? "bg-[#192033] border-[#BEF43E]/70 shadow-[0_0_18px_rgba(190,244,62,0.12)]"
                    : "bg-[#111522] border-[#262E45] opacity-80"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <PlayerAvatar
                  avatarId={p.avatar || (p.seat === 1 ? "fox" : "dragon")}
                  name={p.name}
                  size="sm"
                  connected={p.connected}
                  activeTurn={isTurn}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`font-display text-xs sm:text-sm font-bold truncate ${
                        isLight ? "text-[#0F172A]" : "text-white"
                      }`}
                    >
                      {p.name}
                    </span>
                    {p.isYou && (
                      <span className="rounded px-1 py-0.5 text-[9px] font-mono font-bold bg-[#BEF43E] text-[#090B10]">
                        YOU
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 mt-0.5">
                    {isTurn ? (
                      <>
                        <motion.span
                          animate={{ opacity: [1, 0.3, 1] }}
                          transition={{ duration: 1.1, repeat: Infinity }}
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: accent }}
                        />
                        <span
                          className="text-[10px] font-mono font-bold uppercase tracking-wider"
                          style={{ color: isLight ? "#4F46E5" : accent }}
                        >
                          Active Turn
                        </span>
                      </>
                    ) : (
                      <span
                        className={`text-[10px] font-mono ${
                          isLight ? "text-[#64748B]" : "text-[#94A3B8]"
                        }`}
                      >
                        {p.connected === false ? "Reconnecting..." : "Standby"}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div
                  className={`font-mono text-xl sm:text-2xl font-black leading-none ${
                    isLight ? "text-[#0F172A]" : "text-white"
                  }`}
                >
                  {p.score}
                </div>
                <span
                  className={`text-[9px] font-mono uppercase tracking-wider ${
                    isLight ? "text-[#64748B]" : "text-[#94A3B8]"
                  }`}
                >
                  Pairs
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Match Progress Meter */}
      <div className="flex items-center gap-3">
        <div
          className={`flex-1 h-1.5 rounded-full overflow-hidden ${
            isLight ? "bg-[#E2E8F0]" : "bg-[#0B0E18]"
          }`}
        >
          <div
            className="h-full bg-gradient-to-r from-[#818CF8] to-[#BEF43E] transition-[width] duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span
          className={`font-mono text-[10px] font-bold whitespace-nowrap ${
            isLight ? "text-[#475569]" : "text-[#94A3B8]"
          }`}
        >
          {matchedPairs}/{totalPairs} Matched · {remaining} Left
        </span>
      </div>
    </div>
  );
}
