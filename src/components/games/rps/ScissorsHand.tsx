"use client";

import React, { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { HandSvgProps } from "./RockHand";

export interface ScissorsHandProps extends HandSvgProps {
  snipping?: boolean;
}

/**
 * Custom Scissors SVG hand with independently pivoting Index + Middle blades,
 * tucked Ring + Pinky digits, and folded thumb.
 */
export function ScissorsHand({
  mirrored = false,
  accentColor = "#A78BFA",
  pose = "active",
  snipping = false,
  className = "w-full h-full",
}: ScissorsHandProps) {
  const uid = useId().replace(/:/g, "");
  const reduced = useReducedMotion();

  const indexAnim = reduced
    ? { rotate: 0, scaleX: 1 }
    : snipping
      ? { rotate: [0, 12, -2, 12, 0], scaleX: 1 }
      : pose === "preview"
        ? { rotate: [0, 10, 0], scaleX: 1 }
        : { rotate: 0, scaleX: 1 };

  const middleAnim = reduced
    ? { rotate: 0, scaleX: 1 }
    : snipping
      ? { rotate: [0, -11, 2, -11, 0], scaleX: 1 }
      : pose === "preview"
        ? { rotate: [0, -9, 0], scaleX: 1 }
        : { rotate: 0, scaleX: 1 };

  return (
    <svg
      viewBox="0 0 220 200"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={`${uid}-skin`} x1="25" y1="35" x2="195" y2="170" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE4CD" />
          <stop offset="55%" stopColor="#F8BA90" />
          <stop offset="100%" stopColor="#DC8C62" />
        </linearGradient>
        <linearGradient id={`${uid}-shadow`} x1="85" y1="100" x2="165" y2="165" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EA9D72" />
          <stop offset="100%" stopColor="#C46E46" />
        </linearGradient>
        <linearGradient id={`${uid}-cuff`} x1="10" y1="130" x2="72" y2="188" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#262E45" />
          <stop offset="100%" stopColor="#121623" />
        </linearGradient>
      </defs>

      <g transform={mirrored ? "translate(220 0) scale(-1 1)" : undefined}>
        <ellipse cx="116" cy="176" rx="58" ry="10" fill="#000000" opacity="0.22" />

        <motion.g
          style={{ transformOrigin: "84px 128px" }}
          initial={reduced ? false : { scale: 0.92, rotate: -6 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
        >
          {/* Wrist & Cuff */}
          <g data-part="wrist">
            <path
              d="M14 146 L68 122 L84 162 L26 188 Z"
              fill={`url(#${uid}-skin)`}
              stroke="#111827"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path
              d="M8 143 L50 124 C56 122 61 126 63 132 L75 161 C77 167 73 172 67 175 L22 195 Z"
              fill={`url(#${uid}-cuff)`}
              stroke="#111827"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path
              d="M46 131 L60 166"
              stroke={accentColor}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </g>

          {/* Upper Extended Scissor Blade: Index Finger */}
          <motion.g
            data-part="index"
            style={{ transformOrigin: "120px 84px" }}
            initial={reduced ? false : { rotate: 34, scaleX: 0.45 }}
            animate={indexAnim}
            transition={{
              duration: snipping || pose === "preview" ? 0.56 : 0.34,
              ease: "easeInOut",
            }}
          >
            <path
              d="M112 78 L184 42 C194 37 204 46 198 56 C193 64 182 68 171 73 L124 96"
              fill={`url(#${uid}-skin)`}
              stroke="#111827"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M180 47 C187 44 192 48 190 54 C185 57 179 56 179 51 Z" fill="#FFF3E8" opacity="0.7" />
          </motion.g>

          {/* Lower Extended Scissor Blade: Middle Finger */}
          <motion.g
            data-part="middle"
            style={{ transformOrigin: "122px 104px" }}
            initial={reduced ? false : { rotate: 22, scaleX: 0.42 }}
            animate={middleAnim}
            transition={{
              duration: snipping || pose === "preview" ? 0.56 : 0.34,
              ease: "easeInOut",
            }}
          >
            <path
              d="M118 94 L190 99 C201 100 205 113 195 119 C187 123 175 121 163 120 L116 116"
              fill={`url(#${uid}-skin)`}
              stroke="#111827"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M183 103 C190 104 194 108 190 113 C185 115 179 113 180 107 Z" fill="#FFF3E8" opacity="0.7" />
          </motion.g>

          {/* Palm Body */}
          <g data-part="palm">
            <path
              d="M64 120 C61 91 79 72 110 74 C124 75 135 88 134 110 C132 136 117 158 95 159 C77 160 66 144 64 120 Z"
              fill={`url(#${uid}-skin)`}
              stroke="#111827"
              strokeWidth="4"
              strokeLinejoin="round"
            />
          </g>

          {/* Folded Ring + Pinky Group */}
          <g data-part="fingers">
            <rect
              x="108"
              y="115"
              width="48"
              height="22"
              rx="11"
              fill={`url(#${uid}-shadow)`}
              stroke="#111827"
              strokeWidth="4"
            />
            <rect
              x="100"
              y="135"
              width="44"
              height="21"
              rx="10.5"
              fill={`url(#${uid}-shadow)`}
              stroke="#111827"
              strokeWidth="4"
            />
          </g>

          {/* Thumb Folded Over Ring Finger */}
          <g data-part="thumb">
            <path
              d="M78 106 C80 91 95 86 112 94 L134 106 C142 111 142 122 133 127 C124 131 112 125 99 119 C90 118 81 114 78 106 Z"
              fill={`url(#${uid}-skin)`}
              stroke="#111827"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path d="M122 108 C128 110 131 115 127 120 C123 121 118 118 118 113 Z" fill="#FFF3E8" opacity="0.68" />
          </g>
        </motion.g>
      </g>
    </svg>
  );
}
