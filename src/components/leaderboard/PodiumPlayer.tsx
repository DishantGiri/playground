"use client";

import React, { useEffect, useState } from "react";
import { Crown, Flame, Medal, Award } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { LeaderboardEntry } from "@/lib/leaderboard";
import { formatNumber } from "@/lib/utils";
import { PlayerAvatar } from "./PlayerAvatar";
import { sound } from "@/lib/audio";

interface PodiumPlayerProps {
  player: LeaderboardEntry;
  place: 1 | 2 | 3;
  onSelect: (player: LeaderboardEntry) => void;
}

function useAnimatedNumber(target: number, durationMs = 700): number {
  const reducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    if (reducedMotion || target <= 0) {
      const t = setTimeout(() => setDisplay(target), 0);
      return () => clearTimeout(t);
    }

    let rafId = 0;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs, reducedMotion]);

  return display;
}

export function PodiumPlayer({ player, place, onSelect }: PodiumPlayerProps) {
  const reducedMotion = useReducedMotion();
  const animatedXp = useAnimatedNumber(player.points);

  const isFirst = place === 1;
  const isSecond = place === 2;

  const ringVariant = isFirst ? "gold" : isSecond ? "silver" : "bronze";
  const accentHex = isFirst ? "#FBBF24" : isSecond ? "#CBD5E1" : "#D97706";

  const platformClasses = isFirst
    ? "min-h-[146px] sm:min-h-[172px] bg-gradient-to-b from-[#FBBF24]/18 via-[#171A22] to-[#171A22] border-[#FBBF24]/45 shadow-[0_18px_40px_-24px_rgba(251,191,36,0.5)]"
    : isSecond
    ? "min-h-[118px] sm:min-h-[138px] bg-gradient-to-b from-[#CBD5E1]/10 via-[#171A22] to-[#171A22] border-[#CBD5E1]/30"
    : "min-h-[104px] sm:min-h-[122px] bg-gradient-to-b from-[#D97706]/14 via-[#171A22] to-[#171A22] border-[#D97706]/35";

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: isFirst ? 20 : 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reducedMotion ? 0 : 0.35,
        delay: reducedMotion ? 0 : isFirst ? 0.05 : isSecond ? 0.12 : 0.18,
        ease: "easeOut",
      }}
      className="flex flex-col items-center w-full min-w-0"
    >
      <button
        type="button"
        onClick={() => {
          sound.playClick();
          onSelect(player);
        }}
        className="group w-full flex flex-col items-center focus-visible:outline-2 focus-visible:outline-[#BEF43E] focus-visible:outline-offset-4 rounded-2xl cursor-pointer"
        aria-label={`View profile for #${player.rank} ${player.name}`}
      >
        {/* Floating Crown for #1 */}
        <div className="h-7 sm:h-8 flex items-center justify-center mb-1 relative">
          {isFirst && (
            <motion.div
              animate={reducedMotion ? undefined : { y: [0, -4, 0] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
              className="text-[#FBBF24]"
            >
              <Crown className="w-6 h-6 sm:w-7 sm:h-7 fill-current drop-shadow-[0_4px_10px_rgba(251,191,36,0.45)]" />
            </motion.div>
          )}
        </div>

        {/* Avatar + Medal Badge */}
        <div className="relative mb-3">
          {isFirst && !reducedMotion && (
            <>
              <motion.span
                aria-hidden="true"
                animate={{ opacity: [0.35, 0.9, 0.35], y: [0, -6, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-1 -left-3 w-1.5 h-1.5 rounded-full bg-[#FBBF24]"
              />
              <motion.span
                aria-hidden="true"
                animate={{ opacity: [0.3, 0.85, 0.3], y: [0, -5, 0] }}
                transition={{ duration: 2.4, delay: 0.7, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-2 -right-3 w-1.5 h-1.5 rounded-full bg-[#FEF08A]"
              />
            </>
          )}

          <div className="group-hover:scale-105 transition-transform duration-200">
            <PlayerAvatar
              name={player.name}
              image={player.image}
              size={isFirst ? "xl" : "lg"}
              ring={ringVariant}
            />
          </div>

          <span
            style={{ backgroundColor: accentHex }}
            className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[#0B0D12] font-mono text-[11px] font-bold inline-flex items-center gap-1 shadow-md whitespace-nowrap"
          >
            {isFirst ? (
              <Crown className="w-3 h-3 fill-current" />
            ) : isSecond ? (
              <Medal className="w-3 h-3" />
            ) : (
              <Award className="w-3 h-3" />
            )}
            <span>#{player.rank}</span>
          </span>
        </div>

        {/* Podium Platform Card */}
        <div
          className={`w-full rounded-2xl border p-3 sm:p-4 flex flex-col items-center justify-between text-center gap-2 transition-colors duration-200 group-hover:border-[#BEF43E]/60 ${platformClasses}`}
        >
          <div className="space-y-1 min-w-0 w-full">
            <div className="font-display text-xs sm:text-base font-bold text-white truncate group-hover:text-[#BEF43E] transition-colors">
              {player.name}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] text-[#A1A1AA]">
              <span className="px-1.5 py-0.5 rounded-md bg-[#0B0D12]/70 border border-[#2B303B] font-mono font-semibold text-white/90">
                Lv.{player.level}
              </span>
              <span className="inline-flex items-center gap-0.5 font-mono text-white/85">
                <Flame className="w-3 h-3 text-[#BEF43E]" />
                {player.streak}d
              </span>
            </div>
          </div>

          <div className="pt-1 border-t border-[#2B303B]/70 w-full">
            <span
              style={{ color: isFirst ? "#FBBF24" : "#BEF43E" }}
              className="font-mono text-sm sm:text-lg font-bold tracking-tight"
            >
              {formatNumber(animatedXp)}
            </span>{" "}
            <span className="font-mono text-[10px] sm:text-xs font-semibold text-[#A1A1AA]">
              XP
            </span>
          </div>
        </div>
      </button>
    </motion.div>
  );
}
