"use client";

import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { Move } from "@/lib/games/rps";
import { RockHand } from "./RockHand";
import { PaperHand } from "./PaperHand";
import { ScissorsHand } from "./ScissorsHand";

export type HandStagePhase =
  | "idle"
  | "locked"
  | "shaking"
  | "morphing"
  | "battle"
  | "result"
  | "timeout";

export type HandOutcome = "win" | "lose" | "draw" | null;

export interface AnimatedHandProps {
  gesture: Move | null;
  mirrored?: boolean;
  phase?: HandStagePhase;
  outcome?: HandOutcome;
  opponentGesture?: Move | null;
  shakeTrigger?: number;
  previewActive?: boolean;
  accentColor?: string;
  sizeClassName?: string;
}

const VICTORY_STARS = [
  { x: 18, y: 22, delay: 0 },
  { x: 182, y: 24, delay: 0.08 },
  { x: 26, y: 158, delay: 0.14 },
  { x: 186, y: 152, delay: 0.2 },
];

const CONFETTI_BARS = [
  { x: 42, y: 14, rot: -25, color: "#BEF43E" },
  { x: 164, y: 16, rot: 30, color: "#38BDF8" },
  { x: 14, y: 86, rot: 18, color: "#FBBF24" },
  { x: 194, y: 92, rot: -22, color: "#A78BFA" },
];

/**
 * Shared animation controller for Rock, Paper, and Scissors SVG hands.
 * Orchestrates fist-shake rhythm, gesture morphing, battle lunges/recoils,
 * winner rings/stars, and loser/draw visual states.
 */
export function AnimatedHand({
  gesture,
  mirrored = false,
  phase = "idle",
  outcome = null,
  opponentGesture = null,
  shakeTrigger = 0,
  previewActive = false,
  accentColor,
  sizeClassName = "w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44",
}: AnimatedHandProps) {
  const reduced = useReducedMotion();
  const dir = mirrored ? -1 : 1;

  // During idle / locked / shaking, both sides display closed Rock fists.
  const displayedGesture: Move =
    phase === "idle" || phase === "locked" || phase === "shaking"
      ? "Rock"
      : gesture ?? "Rock";

  const isTimeout = phase === "timeout" || (phase !== "idle" && phase !== "locked" && phase !== "shaking" && !gesture);

  // Outer motion targets for battle lunge, recoil, wrap, draw collision, and outcome scaling
  let outerAnimate: Record<string, number | number[]> = { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 };

  if (phase === "shaking" && !reduced) {
    outerAnimate = {
      x: 0,
      y: [0, -26, 4, -26, 4, -28, 0],
      rotate: [0, dir * -10, dir * 4, dir * -10, dir * 4, dir * -11, 0],
      scale: 1,
      opacity: 1,
    };
  } else if (phase === "battle" && !reduced) {
    if (outcome === "win") {
      // Paper>Rock floats slightly upward and forward to visually wrap over opponent
      const isPaperCover = gesture === "Paper" && opponentGesture === "Rock";
      outerAnimate = {
        x: dir * (isPaperCover ? 48 : 34),
        y: isPaperCover ? -12 : -4,
        rotate: dir * (isPaperCover ? 8 : 10),
        scale: isPaperCover ? 1.15 : 1.1,
        opacity: 1,
      };
    } else if (outcome === "lose") {
      outerAnimate = {
        x: dir * -20,
        y: 6,
        rotate: dir * -12,
        scale: 0.9,
        opacity: 0.72,
      };
    } else if (outcome === "draw") {
      outerAnimate = {
        x: [0, dir * 26, dir * -12, 0],
        y: [0, -4, 4, 0],
        rotate: [0, dir * 7, dir * -5, 0],
        scale: [1, 1.04, 0.97, 1],
        opacity: 1,
      };
    }
  } else if (phase === "result") {
    if (outcome === "win") {
      outerAnimate = {
        x: dir * 10,
        y: -4,
        rotate: 0,
        scale: reduced ? 1 : 1.08,
        opacity: 1,
      };
    } else if (outcome === "lose") {
      outerAnimate = {
        x: dir * -14,
        y: 4,
        rotate: dir * -7,
        scale: 0.92,
        opacity: 0.68,
      };
    } else if (outcome === "draw") {
      outerAnimate = {
        x: 0,
        y: reduced ? 0 : [0, -8, 0],
        rotate: 0,
        scale: 1,
        opacity: 1,
      };
    }
  } else if (phase === "locked" && !reduced) {
    outerAnimate = {
      x: dir * 4,
      y: -3,
      rotate: 0,
      scale: 1.03,
      opacity: 1,
    };
  }

  const resolvedAccent =
    accentColor ??
    (displayedGesture === "Rock"
      ? "#F97316"
      : displayedGesture === "Paper"
        ? "#38BDF8"
        : "#A78BFA");

  const showOutcomeGlow = phase === "result" || phase === "battle";
  const glowFilter =
    showOutcomeGlow && outcome === "win"
      ? "drop-shadow(0 0 18px rgba(34, 197, 94, 0.55))"
      : showOutcomeGlow && outcome === "lose"
        ? "drop-shadow(0 0 12px rgba(244, 63, 94, 0.4))"
        : showOutcomeGlow && outcome === "draw"
          ? "drop-shadow(0 0 16px rgba(167, 139, 250, 0.5))"
          : undefined;

  const isWinningAttacker = (phase === "battle" || phase === "result") && outcome === "win";
  const pose = previewActive
    ? "preview"
    : phase === "morphing" || phase === "battle" || phase === "result"
      ? "active"
      : "ready";

  return (
    <div
      className={`relative mx-auto flex items-center justify-center select-none ${
        isWinningAttacker ? "z-20" : "z-10"
      } ${sizeClassName}`}
    >
      {/* Winner Expanding SVG Rings + Vector Stars / Confetti (Zero Emojis) */}
      {phase === "result" && outcome === "win" && !reduced && (
        <svg
          viewBox="0 0 200 200"
          className="pointer-events-none absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)]"
          fill="none"
          aria-hidden="true"
        >
          <motion.circle
            cx="100"
            cy="100"
            r="68"
            stroke="#22C55E"
            strokeWidth="2.5"
            initial={{ scale: 0.72, opacity: 0.85 }}
            animate={{ scale: 1.24, opacity: 0 }}
            transition={{ duration: 0.95, ease: "easeOut", repeat: Infinity, repeatDelay: 0.2 }}
            style={{ transformOrigin: "100px 100px" }}
          />
          <motion.circle
            cx="100"
            cy="100"
            r="56"
            stroke="#BEF43E"
            strokeWidth="2"
            initial={{ scale: 0.76, opacity: 0.75 }}
            animate={{ scale: 1.18, opacity: 0 }}
            transition={{ duration: 0.95, delay: 0.22, ease: "easeOut", repeat: Infinity, repeatDelay: 0.2 }}
            style={{ transformOrigin: "100px 100px" }}
          />
          {VICTORY_STARS.map((s, idx) => (
            <motion.path
              key={idx}
              d={`M${s.x} ${s.y - 7} L${s.x + 2} ${s.y - 2} L${s.x + 7} ${s.y} L${s.x + 2} ${s.y + 2} L${s.x} ${s.y + 7} L${s.x - 2} ${s.y + 2} L${s.x - 7} ${s.y} L${s.x - 2} ${s.y - 2} Z`}
              fill={idx % 2 === 0 ? "#BEF43E" : "#4ADE80"}
              initial={{ scale: 0, opacity: 0, rotate: -20 }}
              animate={{ scale: [0, 1.15, 0.9], opacity: [0, 1, 0.85], rotate: [0, 18, 0] }}
              transition={{ duration: 0.7, delay: s.delay }}
              style={{ transformOrigin: `${s.x}px ${s.y}px` }}
            />
          ))}
          {CONFETTI_BARS.map((bar, idx) => (
            <motion.rect
              key={idx}
              x={bar.x}
              y={bar.y}
              width="9"
              height="3.5"
              rx="1.5"
              fill={bar.color}
              initial={{ y: bar.y + 14, opacity: 0, rotate: 0 }}
              animate={{ y: bar.y - 8, opacity: [0, 1, 0], rotate: bar.rot }}
              transition={{ duration: 0.9, delay: 0.1 + idx * 0.06 }}
              style={{ transformOrigin: `${bar.x + 4}px ${bar.y + 2}px` }}
            />
          ))}
        </svg>
      )}

      {/* Draw Neutral Purple Ring */}
      {phase === "result" && outcome === "draw" && !reduced && (
        <svg
          viewBox="0 0 200 200"
          className="pointer-events-none absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)]"
          fill="none"
          aria-hidden="true"
        >
          <motion.circle
            cx="100"
            cy="100"
            r="74"
            stroke="#A78BFA"
            strokeWidth="2"
            strokeDasharray="8 6"
            initial={{ opacity: 0.35, rotate: 0 }}
            animate={{ opacity: 0.85, rotate: 45 }}
            transition={{ duration: 0.7 }}
            style={{ transformOrigin: "100px 100px" }}
          />
        </svg>
      )}

      {/* Timeout Ghost Silhouette */}
      {isTimeout ? (
        <div className="w-full h-full flex items-center justify-center opacity-50">
          <svg viewBox="0 0 220 200" className="w-full h-full" fill="none" aria-hidden="true">
            <circle
              cx="110"
              cy="104"
              r="52"
              stroke="#94A3B8"
              strokeWidth="3.5"
              strokeDasharray="8 6"
            />
            <line x1="88" y1="82" x2="132" y2="126" stroke="#F43F5E" strokeWidth="4" strokeLinecap="round" />
            <line x1="132" y1="82" x2="88" y2="126" stroke="#F43F5E" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </div>
      ) : (
        <motion.div
          key={phase === "shaking" ? `shake-${shakeTrigger}` : "stage"}
          animate={outerAnimate}
          transition={
            phase === "shaking"
              ? { duration: 0.9, ease: "easeInOut" }
              : { type: "spring", stiffness: 240, damping: 18 }
          }
          style={{ filter: glowFilter }}
          className="w-full h-full"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={displayedGesture}
              initial={reduced ? false : { scale: 0.82, rotate: dir * -10, opacity: 0.65 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={reduced ? undefined : { scale: 0.84, opacity: 0 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="w-full h-full"
            >
              {displayedGesture === "Rock" && (
                <RockHand
                  mirrored={mirrored}
                  accentColor={resolvedAccent}
                  pose={pose}
                  impact={
                    phase === "battle" &&
                    outcome === "win" &&
                    opponentGesture === "Scissors"
                  }
                />
              )}
              {displayedGesture === "Paper" && (
                <PaperHand
                  mirrored={mirrored}
                  accentColor={resolvedAccent}
                  pose={pose}
                />
              )}
              {displayedGesture === "Scissors" && (
                <ScissorsHand
                  mirrored={mirrored}
                  accentColor={resolvedAccent}
                  pose={pose}
                  snipping={
                    (phase === "battle" &&
                      outcome === "win" &&
                      opponentGesture === "Paper") ||
                    previewActive
                  }
                />
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
