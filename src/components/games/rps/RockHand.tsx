"use client";

import React, { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface HandSvgProps {
  mirrored?: boolean;
  accentColor?: string;
  pose?: "idle" | "ready" | "active" | "preview";
  impact?: boolean;
  className?: string;
}

/** Custom anatomical closed-fist SVG with separated wrist, palm, curled fingers, and folded thumb groups. */
export function RockHand({
  mirrored = false,
  accentColor = "#F97316",
  pose = "ready",
  impact = false,
  className = "w-full h-full",
}: HandSvgProps) {
  const uid = useId().replace(/:/g, "");
  const reduced = useReducedMotion();

  const clenchAnim =
    reduced || pose === "ready"
      ? { scale: 1, x: 0, rotate: 0 }
      : pose === "active"
        ? { scale: [0.9, 1.06, 1], x: [-6, 4, 0], rotate: [-4, 2, 0] }
        : { scale: [1, 1.05, 0.98, 1], rotate: [0, -5, 2, 0] };

  const fingerCurlAnim =
    reduced || pose === "ready"
      ? { x: 0, scaleX: 1 }
      : pose === "active"
        ? { x: [14, -3, 0], scaleX: [0.76, 1.04, 1] }
        : { x: [0, -3, 0], scaleX: [1, 0.93, 1] };

  const thumbFoldAnim =
    reduced || pose === "ready"
      ? { rotate: 0, y: 0 }
      : pose === "active"
        ? { rotate: [-22, 4, 0], y: [-10, 2, 0] }
        : { rotate: [0, 6, 0], y: [0, 2, 0] };

  return (
    <svg
      viewBox="0 0 220 200"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={`${uid}-skin`} x1="30" y1="40" x2="185" y2="170" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE1C6" />
          <stop offset="55%" stopColor="#F8B98E" />
          <stop offset="100%" stopColor="#DE8D63" />
        </linearGradient>
        <linearGradient id={`${uid}-shadow`} x1="80" y1="70" x2="180" y2="165" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EA9D72" />
          <stop offset="100%" stopColor="#C77149" />
        </linearGradient>
        <linearGradient id={`${uid}-cuff`} x1="12" y1="130" x2="72" y2="188" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#262E45" />
          <stop offset="100%" stopColor="#121623" />
        </linearGradient>
      </defs>

      <g transform={mirrored ? "translate(220 0) scale(-1 1)" : undefined}>
        {/* Ground shadow */}
        <ellipse cx="116" cy="176" rx="58" ry="11" fill="#000000" opacity="0.24" />

        <motion.g
          style={{ transformOrigin: "84px 128px" }}
          animate={clenchAnim}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Wrist & Cuff Group */}
          <g data-part="wrist">
            <path
              d="M14 146 L68 122 L84 164 L26 190 Z"
              fill={`url(#${uid}-skin)`}
              stroke="#111827"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path
              d="M8 143 L52 124 C58 121 63 125 65 131 L77 161 C79 167 75 173 69 175 L22 195 Z"
              fill={`url(#${uid}-cuff)`}
              stroke="#111827"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path
              d="M48 131 L62 167"
              stroke={accentColor}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </g>

          {/* Palm & Knuckle Body Group */}
          <g data-part="palm">
            <path
              d="M64 118 C60 88 78 68 108 66 L142 66 C164 66 178 82 176 106 L172 134 C169 152 152 162 126 162 L92 162 C76 162 67 148 64 118 Z"
              fill={`url(#${uid}-skin)`}
              stroke="#111827"
              strokeWidth="4.2"
              strokeLinejoin="round"
            />
            <path
              d="M80 144 C102 153 136 153 156 144"
              stroke="#C9734B"
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.55"
            />
          </g>

          {/* Curled Fingers Group */}
          <motion.g
            data-part="fingers"
            style={{ transformOrigin: "126px 112px" }}
            animate={fingerCurlAnim}
            transition={{ type: "spring", stiffness: 280, damping: 20 }}
          >
            {/* Index Knuckle */}
            <rect
              x="118"
              y="64"
              width="58"
              height="26"
              rx="12"
              fill={`url(#${uid}-skin)`}
              stroke="#111827"
              strokeWidth="4"
            />
            <path d="M150 71 C156 71 160 74 160 77" stroke="#FFF4EA" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />

            {/* Middle Knuckle */}
            <rect
              x="122"
              y="88"
              width="62"
              height="26"
              rx="12"
              fill={`url(#${uid}-skin)`}
              stroke="#111827"
              strokeWidth="4"
            />
            <path d="M155 95 C162 95 166 98 166 101" stroke="#FFF4EA" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />

            {/* Ring Knuckle */}
            <rect
              x="118"
              y="112"
              width="56"
              height="24"
              rx="11.5"
              fill={`url(#${uid}-shadow)`}
              stroke="#111827"
              strokeWidth="4"
            />

            {/* Pinky Knuckle */}
            <rect
              x="108"
              y="134"
              width="49"
              height="22"
              rx="11"
              fill={`url(#${uid}-shadow)`}
              stroke="#111827"
              strokeWidth="4"
            />
          </motion.g>

          {/* Folded Thumb Group */}
          <motion.g
            data-part="thumb"
            style={{ transformOrigin: "82px 86px" }}
            animate={thumbFoldAnim}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
          >
            <path
              d="M72 92 C70 69 88 55 112 58 L146 66 C158 69 162 82 154 91 C146 99 131 99 116 95 L96 90 C88 94 78 96 72 92 Z"
              fill={`url(#${uid}-skin)`}
              stroke="#111827"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {/* Thumb Joint & Nail */}
            <path d="M108 69 C112 75 112 81 108 86" stroke="#C9734B" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
            <path
              d="M137 70 C145 71 149 77 146 83 C142 86 135 85 133 80 Z"
              fill="#FFF3E8"
              opacity="0.7"
            />
          </motion.g>
        </motion.g>

        {/* Subtle Rock Smash Impact Lines */}
        {impact && !reduced && (
          <motion.g
            initial={{ opacity: 0.9, scale: 0.7 }}
            animate={{ opacity: [0.95, 0], scale: [0.75, 1.28] }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            style={{ transformOrigin: "178px 104px" }}
            stroke={accentColor}
            strokeWidth="3.2"
            strokeLinecap="round"
          >
            <line x1="188" y1="62" x2="205" y2="48" />
            <line x1="194" y1="102" x2="214" y2="102" />
            <line x1="188" y1="140" x2="205" y2="154" />
          </motion.g>
        )}
      </g>
    </svg>
  );
}
