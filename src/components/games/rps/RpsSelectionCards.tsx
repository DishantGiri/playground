"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Lock } from "lucide-react";
import { moves, type Move } from "@/lib/games/rps";
import { AnimatedHand } from "./AnimatedHand";

interface RpsSelectionCardsProps {
  selectedMove: Move | null;
  locked: boolean;
  disabled: boolean;
  onSelect: (move: Move) => void;
}

const CARD_THEMES: Record<
  Move,
  {
    accent: string;
    borderSelected: string;
    bgSelected: string;
    badgeBg: string;
    ringColor: string;
    hoverBorder: string;
    beats: string;
  }
> = {
  Rock: {
    accent: "#F97316",
    borderSelected: "border-[#F97316]",
    bgSelected: "bg-[#F97316]/15",
    badgeBg: "bg-[#F97316] text-[#090B10]",
    ringColor: "rgba(249, 115, 22, 0.35)",
    hoverBorder: "hover:border-[#F97316]/75",
    beats: "Crushes Scissors",
  },
  Paper: {
    accent: "#38BDF8",
    borderSelected: "border-[#38BDF8]",
    bgSelected: "bg-[#38BDF8]/15",
    badgeBg: "bg-[#38BDF8] text-[#090B10]",
    ringColor: "rgba(56, 189, 248, 0.35)",
    hoverBorder: "hover:border-[#38BDF8]/75",
    beats: "Covers Rock",
  },
  Scissors: {
    accent: "#A78BFA",
    borderSelected: "border-[#A78BFA]",
    bgSelected: "bg-[#A78BFA]/15",
    badgeBg: "bg-[#A78BFA] text-[#090B10]",
    ringColor: "rgba(167, 139, 250, 0.35)",
    hoverBorder: "hover:border-[#A78BFA]/75",
    beats: "Cuts Paper",
  },
};

/**
 * Three interactive gesture cards with live SVG hand hover previews,
 * accent borders, keyboard shortcut badges (1-3), and submission locks.
 */
export function RpsSelectionCards({
  selectedMove,
  locked,
  disabled,
  onSelect,
}: RpsSelectionCardsProps) {
  const reduced = useReducedMotion();
  const [hoveredMove, setHoveredMove] = useState<Move | null>(null);

  return (
    <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5" role="group" aria-label="Choose your gesture">
      {moves.map((move, idx) => {
        const theme = CARD_THEMES[move];
        const isSelected = selectedMove === move;
        const isPreview = hoveredMove === move && !disabled;

        return (
          <motion.button
            key={move}
            type="button"
            disabled={disabled}
            aria-pressed={isSelected}
            onClick={() => onSelect(move)}
            onMouseEnter={() => setHoveredMove(move)}
            onMouseLeave={() => setHoveredMove((curr) => (curr === move ? null : curr))}
            onFocus={() => setHoveredMove(move)}
            onBlur={() => setHoveredMove((curr) => (curr === move ? null : curr))}
            whileHover={disabled || reduced ? undefined : { y: -4, scale: 1.02 }}
            whileTap={disabled || reduced ? undefined : { scale: 0.96 }}
            transition={{ type: "spring", stiffness: 320, damping: 22 }}
            style={
              isSelected
                ? { boxShadow: `0 0 0 2px ${theme.ringColor}, 0 12px 26px rgba(0,0,0,0.38)` }
                : undefined
            }
            className={`relative flex flex-col items-center justify-between rounded-2xl border-2 p-2.5 sm:p-3.5 text-center transition-colors cursor-pointer disabled:cursor-not-allowed ${
              isSelected
                ? `${theme.borderSelected} ${theme.bgSelected}`
                : `border-[#2B3146] bg-[#1A1F31]/90 ${!disabled ? theme.hoverBorder : "opacity-55"}`
            }`}
          >
            {/* Top Row: Keyboard Shortcut + Lock Indicator */}
            <div className="w-full flex items-center justify-between gap-1">
              <span
                className={`inline-flex items-center justify-center w-6 h-6 rounded-lg font-mono text-[11px] font-black transition-colors ${
                  isSelected
                    ? theme.badgeBg
                    : "bg-[#262D44] text-[#CBD5E1] border border-white/10"
                }`}
              >
                {idx + 1}
              </span>

              {isSelected && locked ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#BEF43E]/15 border border-[#BEF43E]/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#BEF43E]">
                  <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Locked</span>
                </span>
              ) : (
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] hidden sm:inline">
                  Key {idx + 1}
                </span>
              )}
            </div>

            {/* Embedded Animated SVG Hand Preview */}
            <div className="my-1.5 sm:my-2 w-full flex items-center justify-center">
              <AnimatedHand
                gesture={move}
                phase="result"
                previewActive={isPreview}
                accentColor={theme.accent}
                sizeClassName="w-16 h-16 sm:w-22 sm:h-22"
              />
            </div>

            {/* Label & Matchup Hint */}
            <div className="w-full">
              <div className="font-display text-xs sm:text-sm font-extrabold tracking-wide text-white">
                {move}
              </div>
              <div className="mt-0.5 text-[10px] font-medium text-[#94A3B8] hidden sm:block">
                {theme.beats}
              </div>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
