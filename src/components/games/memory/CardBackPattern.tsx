"use client";

import React, { useId } from "react";

export type CardThemeMode = "dark" | "light";

interface CardBackPatternProps {
  theme?: CardThemeMode;
}

/**
 * Custom SVG card-back filigree artwork: symmetrical diamonds, fine lattice
 * texture, corner ornaments, concentric emblem rings, and double border.
 */
export function CardBackPattern({ theme = "dark" }: CardBackPatternProps) {
  const uid = useId().replace(/:/g, "");
  const isLight = theme === "light";

  const strokePrimary = isLight ? "#6366F1" : "#BEF43E";
  const strokeSecondary = isLight ? "#4F46E5" : "#818CF8";
  const borderTone = isLight ? "#CBD5E1" : "#333C57";
  const texOpacity = isLight ? 0.1 : 0.085;

  return (
    <svg
      viewBox="0 0 180 240"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full select-none"
      preserveAspectRatio="none"
    >
      <defs>
        <pattern
          id={`${uid}-diamond-grid`}
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M12 0 L24 12 L12 24 L0 12 Z"
            stroke={strokeSecondary}
            strokeWidth="0.7"
            fill="none"
          />
          <circle cx="12" cy="12" r="1.2" fill={strokePrimary} />
        </pattern>

        <linearGradient
          id={`${uid}-frame-grad`}
          x1="0"
          y1="0"
          x2="180"
          y2="240"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={strokePrimary} stopOpacity="0.7" />
          <stop offset="50%" stopColor={strokeSecondary} stopOpacity="0.45" />
          <stop offset="100%" stopColor={strokePrimary} stopOpacity="0.7" />
        </linearGradient>

        <radialGradient
          id={`${uid}-center-halo`}
          cx="90"
          cy="120"
          r="72"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={strokePrimary} stopOpacity={isLight ? "0.14" : "0.16"} />
          <stop offset="65%" stopColor={strokeSecondary} stopOpacity="0.06" />
          <stop offset="100%" stopColor="transparent" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Low-opacity repeating diamond micro-texture */}
      <rect
        x="10"
        y="10"
        width="160"
        height="220"
        rx="10"
        fill={`url(#${uid}-diamond-grid)`}
        opacity={texOpacity}
      />

      {/* Central soft radial spotlight */}
      <circle cx="90" cy="120" r="72" fill={`url(#${uid}-center-halo)`} />

      {/* Outer & inner double-layer gradient borders */}
      <rect
        x="6"
        y="6"
        width="168"
        height="228"
        rx="12"
        stroke={`url(#${uid}-frame-grad)`}
        strokeWidth="1.2"
      />
      <rect
        x="12"
        y="12"
        width="156"
        height="216"
        rx="8"
        stroke={borderTone}
        strokeWidth="0.9"
        strokeDasharray="3 2"
      />

      {/* Symmetrical geometric diamond axis lines */}
      <path
        d="M90 18 L158 120 L90 222 L22 120 Z"
        stroke={strokeSecondary}
        strokeWidth="0.85"
        opacity="0.28"
      />
      <path
        d="M90 36 L142 120 L90 204 L38 120 Z"
        stroke={strokePrimary}
        strokeWidth="0.85"
        opacity="0.24"
      />
      <line x1="90" y1="14" x2="90" y2="54" stroke={strokePrimary} strokeWidth="0.9" opacity="0.35" />
      <line x1="90" y1="186" x2="90" y2="226" stroke={strokePrimary} strokeWidth="0.9" opacity="0.35" />

      {/* Concentric rings framing centered website logo */}
      <circle
        cx="90"
        cy="120"
        r="52"
        stroke={strokeSecondary}
        strokeWidth="0.9"
        strokeDasharray="4 4"
        opacity="0.4"
      />
      <circle
        cx="90"
        cy="120"
        r="43"
        stroke={strokePrimary}
        strokeWidth="1.15"
        opacity="0.42"
      />
      <circle
        cx="90"
        cy="120"
        r="36"
        stroke={borderTone}
        strokeWidth="0.8"
        opacity="0.7"
      />

      {/* Symmetrical 4-Corner Ornaments */}
      <g stroke={strokePrimary} strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" opacity="0.7">
        {/* Top-Left */}
        <path d="M18 32 V18 H32" />
        <polygon points="22,22 26,26 22,30 18,26" fill={strokePrimary} stroke="none" opacity="0.55" />
        {/* Top-Right */}
        <path d="M162 32 V18 H148" />
        <polygon points="158,22 162,26 158,30 154,26" fill={strokePrimary} stroke="none" opacity="0.55" />
        {/* Bottom-Left */}
        <path d="M18 208 V222 H32" />
        <polygon points="22,210 26,214 22,218 18,214" fill={strokePrimary} stroke="none" opacity="0.55" />
        {/* Bottom-Right */}
        <path d="M162 208 V222 H148" />
        <polygon points="158,210 162,214 158,218 154,214" fill={strokePrimary} stroke="none" opacity="0.55" />
      </g>
    </svg>
  );
}
