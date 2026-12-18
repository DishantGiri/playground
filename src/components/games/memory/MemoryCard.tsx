"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CardBack } from "./CardBack";
import { CardFront } from "./CardFront";
import type { CardThemeMode } from "./CardBackPattern";
import { MatchParticles } from "./MatchParticles";

export interface MemoryCardProps {
  index: number;
  iconKey: string;
  image?: string;
  label?: string;
  flipped: boolean;
  matched: boolean;
  matchedBy?: 1 | 2;
  justMatched?: boolean;
  isMismatch?: boolean;
  disabled: boolean;
  theme?: CardThemeMode;
  onSelect: (index: number) => void;
}

/**
 * Interactive 3D playing card with 450ms Y-axis rotation, tactile hover/press
 * lift, synchronized match celebration spring, and mismatch horizontal shake.
 */
export function MemoryCard({
  index,
  iconKey,
  image,
  label,
  flipped,
  matched,
  matchedBy,
  justMatched = false,
  isMismatch = false,
  disabled,
  theme = "dark",
  onSelect,
}: MemoryCardProps) {
  const reduced = useReducedMotion();
  const isFaceUp = flipped || matched;

  const canClick = !disabled && !isFaceUp;

  return (
    <motion.button
      type="button"
      onClick={() => onSelect(index)}
      disabled={!canClick}
      aria-label={isFaceUp ? label || iconKey : `Flip card ${index + 1}`}
      data-matched={matched}
      whileHover={canClick && !reduced ? { y: -4, scale: 1.02 } : undefined}
      whileTap={canClick && !reduced ? { scale: 0.96 } : undefined}
      animate={
        reduced
          ? undefined
          : isMismatch
            ? { x: [0, -6, 6, -4, 4, 0] }
            : justMatched
              ? { scale: [1, 1.08, 1] }
              : { x: 0, scale: 1 }
      }
      transition={
        isMismatch
          ? { duration: 0.36, ease: "easeInOut" }
          : justMatched
            ? { type: "spring", stiffness: 320, damping: 16 }
            : { duration: 0.18, ease: "easeOut" }
      }
      className={`group relative aspect-[3/4] w-full select-none focus-visible:outline-2 focus-visible:outline-[#BEF43E] focus-visible:outline-offset-2 rounded-[14px] ${
        canClick ? "cursor-pointer" : "cursor-default"
      }`}
      style={{ perspective: "1000px" }}
    >
      <MatchParticles active={justMatched} />

      {/* 3D Flip Container (180ms flip, swaps face halfway at 90deg) */}
      <motion.div
        className="w-full h-full relative"
        style={{ transformStyle: "preserve-3d" }}
        initial={false}
        animate={{ rotateY: isFaceUp ? 180 : 0 }}
        transition={
          reduced
            ? { duration: 0.01 }
            : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
        }
      >
        <CardBack interactive={canClick} theme={theme} />
        <CardFront
          iconKey={iconKey}
          image={image}
          label={label}
          matched={matched}
          matchedBy={matchedBy}
          isMismatch={isMismatch}
          theme={theme}
        />
      </motion.div>
    </motion.button>
  );
}
