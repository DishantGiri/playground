"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

interface MatchParticlesProps {
  active: boolean;
}

const BURST_STARS = [
  { x: 14, y: 16, dx: -8, dy: -10, delay: 0 },
  { x: 86, y: 18, dx: 9, dy: -9, delay: 0.05 },
  { x: 16, y: 84, dx: -9, dy: 9, delay: 0.1 },
  { x: 84, y: 82, dx: 8, dy: 10, delay: 0.14 },
  { x: 50, y: 8, dx: 0, dy: -10, delay: 0.08 },
];

/** Animated SVG stars and burst ring triggered on freshly matched pairs. */
export function MatchParticles({ active }: MatchParticlesProps) {
  const reduced = useReducedMotion();
  if (!active || reduced) return null;

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)] z-30 overflow-visible"
    >
      <motion.rect
        x="8"
        y="6"
        width="84"
        height="88"
        rx="14"
        stroke="#BEF43E"
        strokeWidth="2.5"
        initial={{ scale: 0.9, opacity: 0.9 }}
        animate={{ scale: 1.18, opacity: 0 }}
        transition={{ duration: 0.65, ease: "easeOut" }}
        style={{ transformOrigin: "50px 50px" }}
      />

      {BURST_STARS.map((s, idx) => (
        <motion.path
          key={idx}
          d={`M${s.x} ${s.y - 5} L${s.x + 1.5} ${s.y - 1.5} L${s.x + 5} ${s.y} L${s.x + 1.5} ${s.y + 1.5} L${s.x} ${s.y + 5} L${s.x - 1.5} ${s.y + 1.5} L${s.x - 5} ${s.y} L${s.x - 1.5} ${s.y - 1.5} Z`}
          fill={idx % 2 === 0 ? "#BEF43E" : "#4ADE80"}
          initial={{ x: 0, y: 0, scale: 0.3, opacity: 1 }}
          animate={{ x: s.dx, y: s.dy, scale: [0.4, 1.25, 0], opacity: [1, 1, 0] }}
          transition={{ duration: 0.72, delay: s.delay, ease: "easeOut" }}
        />
      ))}
    </svg>
  );
}
