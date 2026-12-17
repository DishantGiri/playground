"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { Move } from "@/lib/games/rps";

export type BattleMatchupKind =
  | "rock-scissors"
  | "scissors-paper"
  | "paper-rock"
  | "draw"
  | null;

export function getMatchupKind(
  leftMove: Move | null,
  rightMove: Move | null,
  winner: 0 | 1 | 2
): BattleMatchupKind {
  if (!leftMove || !rightMove) return null;
  if (winner === 0 || leftMove === rightMove) return "draw";
  const winningMove = winner === 1 ? leftMove : rightMove;
  if (winningMove === "Rock") return "rock-scissors";
  if (winningMove === "Scissors") return "scissors-paper";
  return "paper-rock";
}

interface BattleEffectsProps {
  kind: BattleMatchupKind;
  winnerSide: "left" | "right" | "draw" | null;
  active: boolean;
}

const PAPER_SHARDS = [
  { x: 285, y: 86, dx: -32, dy: -42, rot: -38 },
  { x: 312, y: 102, dx: 36, dy: -34, rot: 46 },
  { x: 294, y: 128, dx: -26, dy: 44, rot: 28 },
  { x: 320, y: 136, dx: 30, dy: 40, rot: -42 },
];

const ROCK_SPARKS = [
  { angle: -65, len: 54 },
  { angle: -25, len: 68 },
  { angle: 15, len: 62 },
  { angle: 55, len: 50 },
  { angle: 125, len: 54 },
  { angle: 165, len: 66 },
  { angle: -155, len: 60 },
  { angle: -115, len: 52 },
];

/**
 * Center-stage SVG matchup battle effects: shockwaves for Rock > Scissors,
 * slice lines & paper fragments for Scissors > Paper, enveloping wrap layers
 * for Paper > Rock, and a neutral collision ring for Draw.
 */
export function BattleEffects({ kind, winnerSide, active }: BattleEffectsProps) {
  const reduced = useReducedMotion();
  if (!active || !kind || reduced) return null;

  const impactX = winnerSide === "left" ? 360 : winnerSide === "right" ? 240 : 300;
  const flipDir = winnerSide === "right" ? -1 : 1;

  return (
    <svg
      viewBox="0 0 600 220"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-30"
    >
      {/* 1. ROCK > SCISSORS: Radial smash shockwave, impact lines & flying shard sparks */}
      {kind === "rock-scissors" && (
        <g transform={`translate(${impactX} 110)`}>
          <motion.circle
            cx="0"
            cy="0"
            r="26"
            stroke="#F97316"
            strokeWidth="4"
            initial={{ scale: 0.35, opacity: 1 }}
            animate={{ scale: 2.8, opacity: 0 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
          />
          <motion.circle
            cx="0"
            cy="0"
            r="18"
            stroke="#BEF43E"
            strokeWidth="2.5"
            initial={{ scale: 0.25, opacity: 0.95 }}
            animate={{ scale: 2.2, opacity: 0 }}
            transition={{ duration: 0.55, delay: 0.06, ease: "easeOut" }}
          />
          {ROCK_SPARKS.map((spark, i) => {
            const rad = (spark.angle * Math.PI) / 180;
            const x1 = Math.cos(rad) * 16;
            const y1 = Math.sin(rad) * 16;
            const x2 = Math.cos(rad) * spark.len;
            const y2 = Math.sin(rad) * spark.len;
            return (
              <motion.line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={i % 2 === 0 ? "#F97316" : "#FDE047"}
                strokeWidth="3.5"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 1 }}
                animate={{ pathLength: 1, opacity: [1, 1, 0] }}
                transition={{ duration: 0.52, delay: i * 0.02, ease: "easeOut" }}
              />
            );
          })}
        </g>
      )}

      {/* 2. SCISSORS > PAPER: Animated blade slash arc + cut paper fragments */}
      {kind === "scissors-paper" && (
        <g transform={winnerSide === "right" ? "translate(600 0) scale(-1 1)" : undefined}>
          <motion.path
            d="M270 38 Q355 110 422 182"
            stroke="#A78BFA"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="240"
            initial={{ strokeDashoffset: 240, opacity: 0.95 }}
            animate={{ strokeDashoffset: 0, opacity: [0.95, 1, 0] }}
            transition={{ duration: 0.48, ease: "easeOut" }}
          />
          <motion.path
            d="M292 26 Q372 95 438 164"
            stroke="#E9D5FF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="240"
            initial={{ strokeDashoffset: 240, opacity: 0.9 }}
            animate={{ strokeDashoffset: 0, opacity: [0.9, 0.9, 0] }}
            transition={{ duration: 0.45, delay: 0.07, ease: "easeOut" }}
          />
          {PAPER_SHARDS.map((shard, idx) => (
            <motion.polygon
              key={idx}
              points="0,0 18,4 12,20 -4,14"
              fill="#E0F2FE"
              stroke="#38BDF8"
              strokeWidth="1.8"
              initial={{ x: shard.x + 52, y: shard.y, rotate: 0, opacity: 1, scale: 0.6 }}
              animate={{
                x: shard.x + 52 + shard.dx,
                y: shard.y + shard.dy,
                rotate: shard.rot,
                opacity: [1, 1, 0],
                scale: 1,
              }}
              transition={{ duration: 0.8, delay: 0.14 + idx * 0.04, ease: "easeOut" }}
            />
          ))}
        </g>
      )}

      {/* 3. PAPER > ROCK: Layered enveloping wrap shield layers sweeping over the rock */}
      {kind === "paper-rock" && (
        <g transform={`translate(${impactX} 110)`}>
          <motion.path
            d={`M${-45 * flipDir} -54 C${28 * flipDir} -72, ${62 * flipDir} -18, ${48 * flipDir} 46 C${24 * flipDir} 74, ${-28 * flipDir} 62, ${-48 * flipDir} 24`}
            stroke="#38BDF8"
            strokeWidth="5"
            strokeLinecap="round"
            fill="rgba(56, 189, 248, 0.16)"
            initial={{ pathLength: 0, opacity: 0.2, scale: 0.72 }}
            animate={{ pathLength: 1, opacity: [0.9, 0.85, 0], scale: [0.8, 1.08, 1.15] }}
            transition={{ duration: 0.78, ease: "easeOut" }}
          />
          <motion.path
            d={`M${-32 * flipDir} -38 C${18 * flipDir} -52, ${44 * flipDir} -10, ${34 * flipDir} 34`}
            stroke="#BAE6FD"
            strokeWidth="3"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0.85 }}
            animate={{ pathLength: 1, opacity: [0.9, 0] }}
            transition={{ duration: 0.65, delay: 0.08, ease: "easeOut" }}
          />
          <motion.circle
            cx="0"
            cy="0"
            r="42"
            stroke="#38BDF8"
            strokeWidth="2.5"
            strokeDasharray="10 8"
            initial={{ scale: 0.55, opacity: 0.9 }}
            animate={{ scale: 1.55, opacity: 0 }}
            transition={{ duration: 0.75, ease: "easeOut" }}
          />
        </g>
      )}

      {/* 4. DRAW: Neutral center collision shock ring */}
      {kind === "draw" && (
        <g transform="translate(300 110)">
          <motion.circle
            cx="0"
            cy="0"
            r="22"
            stroke="#A78BFA"
            strokeWidth="4"
            initial={{ scale: 0.4, opacity: 1 }}
            animate={{ scale: 2.5, opacity: 0 }}
            transition={{ duration: 0.62, ease: "easeOut" }}
          />
          <motion.circle
            cx="0"
            cy="0"
            r="14"
            stroke="#E2E8F0"
            strokeWidth="2.5"
            initial={{ scale: 0.3, opacity: 0.9 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 0.55, delay: 0.06, ease: "easeOut" }}
          />
          <motion.path
            d="M-36 -28 Q-12 0 -36 28 M36 -28 Q12 0 36 28"
            stroke="#A78BFA"
            strokeWidth="3.5"
            strokeLinecap="round"
            initial={{ opacity: 0.95, scale: 0.7 }}
            animate={{ opacity: 0, scale: 1.35 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </g>
      )}
    </svg>
  );
}
