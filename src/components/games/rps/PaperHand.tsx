"use client";

import React, { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { HandSvgProps } from "./RockHand";

/** Custom open-palm SVG with 5 independently articulated fingers and forward palm spring. */
export function PaperHand({
  mirrored = false,
  accentColor = "#38BDF8",
  pose = "active",
  className = "w-full h-full",
}: HandSvgProps) {
  const uid = useId().replace(/:/g, "");
  const reduced = useReducedMotion();

  const animateSpread = pose === "active" || pose === "preview";

  return (
    <svg
      viewBox="0 0 220 200"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={`${uid}-skin`} x1="25" y1="30" x2="200" y2="175" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE5CE" />
          <stop offset="55%" stopColor="#F8BC92" />
          <stop offset="100%" stopColor="#DF8F66" />
        </linearGradient>
        <linearGradient id={`${uid}-inner`} x1="80" y1="75" x2="145" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFD2AF" />
          <stop offset="100%" stopColor="#E99A72" />
        </linearGradient>
        <linearGradient id={`${uid}-cuff`} x1="10" y1="130" x2="72" y2="188" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#262E45" />
          <stop offset="100%" stopColor="#121623" />
        </linearGradient>
      </defs>

      <g transform={mirrored ? "translate(220 0) scale(-1 1)" : undefined}>
        <ellipse cx="120" cy="178" rx="64" ry="10" fill="#000000" opacity="0.22" />

        {/* Whole hand subtle forward open rotation */}
        <motion.g
          style={{ transformOrigin: "82px 128px" }}
          initial={reduced ? false : { scale: 0.9, rotate: -8 }}
          animate={
            reduced
              ? { scale: 1, rotate: 0 }
              : animateSpread
                ? { scale: 1, rotate: pose === "preview" ? [0, -4, 0] : 0 }
                : { scale: 0.96, rotate: -3 }
          }
          transition={{ type: "spring", stiffness: 250, damping: 18 }}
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

          {/* Thumb (Top-Left Extension) */}
          <motion.g
            data-part="thumb"
            style={{ transformOrigin: "84px 96px" }}
            initial={reduced ? false : { rotate: 46, scaleY: 0.65 }}
            animate={
              reduced
                ? { rotate: 0, scaleY: 1 }
                : pose === "preview"
                  ? { rotate: [10, -4, 0], scaleY: 1 }
                  : { rotate: 0, scaleY: 1 }
            }
            transition={{ type: "spring", stiffness: 270, damping: 18, delay: 0.02 }}
          >
            <path
              d="M72 104 C69 80 78 52 94 34 C100 27 112 31 113 40 C114 55 104 74 102 96"
              fill={`url(#${uid}-skin)`}
              stroke="#111827"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M95 40 C99 36 105 37 107 43 C104 49 99 50 95 47 Z"
              fill="#FFF3E8"
              opacity="0.72"
            />
          </motion.g>

          {/* Index Finger */}
          <motion.g
            data-part="index"
            style={{ transformOrigin: "118px 84px" }}
            initial={reduced ? false : { rotate: 42, scaleX: 0.45 }}
            animate={
              reduced
                ? { rotate: 0, scaleX: 1 }
                : pose === "preview"
                  ? { rotate: [-6, 4, 0], scaleX: 1 }
                  : { rotate: 0, scaleX: 1 }
            }
            transition={{ type: "spring", stiffness: 280, damping: 17, delay: 0.03 }}
          >
            <path
              d="M110 80 L170 43 C179 38 190 45 186 55 C183 62 175 66 168 70 L125 97"
              fill={`url(#${uid}-skin)`}
              stroke="#111827"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M168 48 C174 45 180 48 179 54 C174 58 168 56 167 52 Z" fill="#FFF3E8" opacity="0.7" />
          </motion.g>

          {/* Middle Finger */}
          <motion.g
            data-part="middle"
            style={{ transformOrigin: "126px 98px" }}
            initial={reduced ? false : { rotate: 34, scaleX: 0.4 }}
            animate={
              reduced
                ? { rotate: 0, scaleX: 1 }
                : pose === "preview"
                  ? { rotate: [-3, 3, 0], scaleX: 1 }
                  : { rotate: 0, scaleX: 1 }
            }
            transition={{ type: "spring", stiffness: 280, damping: 17, delay: 0.05 }}
          >
            <path
              d="M122 92 L192 75 C202 73 209 84 202 92 C197 97 187 99 178 101 L126 114"
              fill={`url(#${uid}-skin)`}
              stroke="#111827"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M187 80 C194 79 199 83 196 89 C191 92 185 90 185 84 Z" fill="#FFF3E8" opacity="0.7" />
          </motion.g>

          {/* Ring Finger */}
          <motion.g
            data-part="ring"
            style={{ transformOrigin: "124px 116px" }}
            initial={reduced ? false : { rotate: 28, scaleX: 0.42 }}
            animate={
              reduced
                ? { rotate: 0, scaleX: 1 }
                : pose === "preview"
                  ? { rotate: [2, -3, 0], scaleX: 1 }
                  : { rotate: 0, scaleX: 1 }
            }
            transition={{ type: "spring", stiffness: 280, damping: 17, delay: 0.07 }}
          >
            <path
              d="M120 110 L186 110 C197 110 201 122 193 128 C186 132 175 131 164 131 L118 131"
              fill={`url(#${uid}-skin)`}
              stroke="#111827"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M179 114 C186 114 190 118 187 123 C181 125 176 123 176 118 Z" fill="#FFF3E8" opacity="0.7" />
          </motion.g>

          {/* Pinky Finger */}
          <motion.g
            data-part="pinky"
            style={{ transformOrigin: "112px 136px" }}
            initial={reduced ? false : { rotate: 22, scaleX: 0.48 }}
            animate={
              reduced
                ? { rotate: 0, scaleX: 1 }
                : pose === "preview"
                  ? { rotate: [5, -3, 0], scaleX: 1 }
                  : { rotate: 0, scaleX: 1 }
            }
            transition={{ type: "spring", stiffness: 280, damping: 17, delay: 0.09 }}
          >
            <path
              d="M108 130 L166 144 C175 147 177 158 168 162 C160 165 149 162 138 159 L102 150"
              fill={`url(#${uid}-skin)`}
              stroke="#111827"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M158 147 C165 149 167 154 163 158 C158 159 154 156 155 151 Z" fill="#FFF3E8" opacity="0.7" />
          </motion.g>

          {/* Open Palm Center Group */}
          <g data-part="palm">
            <path
              d="M62 122 C59 95 76 76 105 76 C122 76 135 88 137 108 C139 131 126 155 104 159 C83 163 65 148 62 122 Z"
              fill={`url(#${uid}-inner)`}
              stroke="#111827"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {/* Palmar creases */}
            <path
              d="M84 100 C95 106 105 117 108 134"
              stroke="#C9734B"
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity="0.55"
            />
            <path
              d="M92 92 C108 94 120 100 128 110"
              stroke="#C9734B"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.5"
            />
          </g>
        </motion.g>
      </g>
    </svg>
  );
}
