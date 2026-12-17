"use client";

import React from "react";

interface MemoryEmblemSvgProps {
  iconKey: string;
  className?: string;
}

const KEY_COLORS: Record<string, { main: string; sub: string }> = {
  balmond: { main: "#F97316", sub: "#FDE047" },
  banana: { main: "#FACC15", sub: "#4ADE80" },
  burger: { main: "#FB923C", sub: "#4ADE80" },
  diamond: { main: "#38BDF8", sub: "#E0F2FE" },
  dragon: { main: "#F43F5E", sub: "#FBBF24" },
  fox: { main: "#FB923C", sub: "#F8FAFC" },
  franco: { main: "#60A5FA", sub: "#CBD5E1" },
  heart: { main: "#FB7185", sub: "#FDE047" },
  lightning: { main: "#BEF43E", sub: "#38BDF8" },
  lion: { main: "#FBBF24", sub: "#F97316" },
  moon: { main: "#A78BFA", sub: "#E2E8F0" },
  muzan: { main: "#C084FC", sub: "#FB7185" },
  panda: { main: "#E2E8F0", sub: "#38BDF8" },
  pizza: { main: "#FBBF24", sub: "#EF4444" },
  rocket: { main: "#38BDF8", sub: "#BEF43E" },
  sun: { main: "#FACC15", sub: "#FB923C" },
};

/**
 * Cohesive 16-symbol collector vector artwork suite with uniform stroke weight
 * and proportions across all pairs (zero PNG/emoji mismatches).
 */
export function MemoryEmblemSvg({ iconKey, className = "w-full h-full" }: MemoryEmblemSvgProps) {
  const palette = KEY_COLORS[iconKey] ?? { main: "#BEF43E", sub: "#818CF8" };

  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className={className}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Subtle emblem backing ring */}
      <circle cx="40" cy="40" r="30" stroke={palette.main} strokeWidth="1.2" opacity="0.22" />

      {(() => {
        switch (iconKey) {
          case "diamond":
            return (
              <g strokeWidth="2.6">
                <polygon
                  points="24,22 56,22 66,36 40,64 14,36"
                  fill={palette.main}
                  fillOpacity="0.18"
                  stroke={palette.main}
                />
                <path d="M14 36 H66 M24 22 L32 36 L40 64 L48 36 L56 22" stroke={palette.sub} strokeWidth="2" />
              </g>
            );
          case "lightning":
            return (
              <g strokeWidth="2.6">
                <polygon
                  points="45,14 22,44 38,44 33,66 58,34 42,34"
                  fill={palette.main}
                  fillOpacity="0.24"
                  stroke={palette.main}
                />
                <circle cx="24" cy="24" r="2.2" fill={palette.sub} stroke="none" />
                <circle cx="56" cy="56" r="2.2" fill={palette.sub} stroke="none" />
              </g>
            );
          case "heart":
            return (
              <g strokeWidth="2.6">
                <path
                  d="M40 62 C26 52 16 42 16 30 C16 22 22 17 29 17 C34 17 38 20 40 24 C42 20 46 17 51 17 C58 17 64 22 64 30 C64 42 54 52 40 62 Z"
                  fill={palette.main}
                  fillOpacity="0.22"
                  stroke={palette.main}
                />
                <path d="M25 27 C27 23 30 22 33 23" stroke={palette.sub} strokeWidth="2.2" />
              </g>
            );
          case "moon":
            return (
              <g strokeWidth="2.6">
                <path
                  d="M49 18 C36 20 27 31 27 44 C27 56 36 65 49 65 C41 61 37 53 37 43 C37 32 42 23 49 18 Z"
                  fill={palette.main}
                  fillOpacity="0.24"
                  stroke={palette.main}
                />
                <path d="M53 26 L55 30 L59 32 L55 34 L53 38 L51 34 L47 32 L51 30 Z" fill={palette.sub} stroke="none" />
                <circle cx="57" cy="48" r="2.2" fill={palette.sub} stroke="none" />
              </g>
            );
          case "sun":
            return (
              <g strokeWidth="2.6">
                <circle cx="40" cy="40" r="14" fill={palette.main} fillOpacity="0.24" stroke={palette.main} />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                  const rad = (deg * Math.PI) / 180;
                  return (
                    <line
                      key={deg}
                      x1={40 + Math.cos(rad) * 19}
                      y1={40 + Math.sin(rad) * 19}
                      x2={40 + Math.cos(rad) * 26}
                      y2={40 + Math.sin(rad) * 26}
                      stroke={deg % 90 === 0 ? palette.main : palette.sub}
                    />
                  );
                })}
              </g>
            );
          case "rocket":
            return (
              <g strokeWidth="2.5">
                <path
                  d="M40 14 C50 24 54 38 52 52 L28 52 C26 38 30 24 40 14 Z"
                  fill={palette.main}
                  fillOpacity="0.22"
                  stroke={palette.main}
                />
                <path d="M28 42 L18 52 L28 52 M52 42 L62 52 L52 52" stroke={palette.main} />
                <circle cx="40" cy="34" r="5" stroke={palette.sub} />
                <path d="M34 54 L40 66 L46 54" stroke={palette.sub} fill={palette.sub} fillOpacity="0.3" />
              </g>
            );
          case "fox":
            return (
              <g strokeWidth="2.5">
                <polygon
                  points="20,20 33,31 47,31 60,20 58,46 40,62 22,46"
                  fill={palette.main}
                  fillOpacity="0.22"
                  stroke={palette.main}
                />
                <path d="M22 46 L40 50 L58 46" stroke={palette.sub} strokeWidth="2" />
                <circle cx="33" cy="40" r="2.2" fill={palette.sub} stroke="none" />
                <circle cx="47" cy="40" r="2.2" fill={palette.sub} stroke="none" />
                <polygon points="37,54 43,54 40,58" fill={palette.main} stroke="none" />
              </g>
            );
          case "lion":
            return (
              <g strokeWidth="2.5">
                <polygon
                  points="40,14 50,20 60,24 62,36 60,48 50,58 40,64 30,58 20,48 18,36 20,24 30,20"
                  fill={palette.sub}
                  fillOpacity="0.16"
                  stroke={palette.sub}
                />
                <circle cx="40" cy="40" r="14" fill={palette.main} fillOpacity="0.26" stroke={palette.main} />
                <circle cx="35" cy="37" r="2" fill="#F8FAFC" stroke="none" />
                <circle cx="45" cy="37" r="2" fill="#F8FAFC" stroke="none" />
                <path d="M36 45 H44 L40 49 Z" fill={palette.main} stroke="none" />
              </g>
            );
          case "panda":
            return (
              <g strokeWidth="2.5">
                <circle cx="24" cy="24" r="7" fill={palette.sub} fillOpacity="0.24" stroke={palette.sub} />
                <circle cx="56" cy="24" r="7" fill={palette.sub} fillOpacity="0.24" stroke={palette.sub} />
                <circle cx="40" cy="42" r="20" fill={palette.main} fillOpacity="0.18" stroke={palette.main} />
                <ellipse cx="32" cy="40" rx="4.5" ry="5.5" transform="rotate(-18 32 40)" fill={palette.sub} fillOpacity="0.45" stroke={palette.sub} strokeWidth="2" />
                <ellipse cx="48" cy="40" rx="4.5" ry="5.5" transform="rotate(18 48 40)" fill={palette.sub} fillOpacity="0.45" stroke={palette.sub} strokeWidth="2" />
                <path d="M37 50 H43 L40 53 Z" fill={palette.main} stroke="none" />
              </g>
            );
          case "dragon":
            return (
              <g strokeWidth="2.5">
                <path
                  d="M24 22 L34 30 L40 16 L46 30 L56 22 L54 46 L40 62 L26 46 Z"
                  fill={palette.main}
                  fillOpacity="0.22"
                  stroke={palette.main}
                />
                <path d="M31 38 L37 41 M49 38 L43 41" stroke={palette.sub} strokeWidth="2.6" />
                <path d="M34 50 L40 54 L46 50" stroke={palette.sub} />
              </g>
            );
          case "pizza":
            return (
              <g strokeWidth="2.5">
                <path
                  d="M20 24 Q40 15 60 24 L40 64 Z"
                  fill={palette.main}
                  fillOpacity="0.22"
                  stroke={palette.main}
                />
                <path d="M23 30 Q40 23 57 30" stroke={palette.sub} strokeWidth="2.2" />
                <circle cx="36" cy="38" r="3" fill={palette.sub} stroke="none" />
                <circle cx="45" cy="41" r="2.6" fill={palette.sub} stroke="none" />
                <circle cx="40" cy="50" r="2.6" fill={palette.sub} stroke="none" />
              </g>
            );
          case "burger":
            return (
              <g strokeWidth="2.5">
                <path d="M20 34 C20 21 60 21 60 34 Z" fill={palette.main} fillOpacity="0.24" stroke={palette.main} />
                <path d="M18 41 Q25 37 32 41 Q40 45 48 41 Q55 37 62 41" stroke={palette.sub} />
                <rect x="20" y="46" width="40" height="7" rx="3.5" fill={palette.main} fillOpacity="0.3" stroke={palette.main} />
                <path d="M22 56 H58 C58 61 52 63 40 63 C28 63 22 61 22 56 Z" fill={palette.main} fillOpacity="0.2" stroke={palette.main} />
              </g>
            );
          case "banana":
            return (
              <g strokeWidth="2.6">
                <path
                  d="M52 18 C58 34 48 56 22 60 C29 50 40 37 44 20 Z"
                  fill={palette.main}
                  fillOpacity="0.26"
                  stroke={palette.main}
                />
                <path d="M46 18 L52 15" stroke={palette.sub} strokeWidth="3" />
              </g>
            );
          case "balmond":
            return (
              <g strokeWidth="2.5">
                {/* Armored Crest & Twin Battle Horns */}
                <path d="M22 22 C18 32 24 40 30 42 M58 22 C62 32 56 40 50 42" stroke={palette.sub} />
                <polygon
                  points="28,28 52,28 56,48 40,62 24,48"
                  fill={palette.main}
                  fillOpacity="0.22"
                  stroke={palette.main}
                />
                <path d="M32 40 L38 43 M48 40 L42 43" stroke={palette.sub} strokeWidth="2.6" />
              </g>
            );
          case "franco":
            return (
              <g strokeWidth="2.5">
                {/* Heavy Anchor Crest */}
                <circle cx="40" cy="22" r="5" stroke={palette.sub} />
                <line x1="40" y1="27" x2="40" y2="60" stroke={palette.main} />
                <line x1="28" y1="36" x2="52" y2="36" stroke={palette.sub} />
                <path d="M20 48 C22 59 58 59 60 48" stroke={palette.main} />
              </g>
            );
          case "muzan":
            return (
              <g strokeWidth="2.5">
                {/* Crowned Geometric Mask */}
                <polygon
                  points="26,26 33,18 40,24 47,18 54,26 56,48 40,62 24,48"
                  fill={palette.main}
                  fillOpacity="0.2"
                  stroke={palette.main}
                />
                <path d="M30 40 Q35 36 38 40 Q35 44 30 40 Z M42 40 Q45 36 50 40 Q45 44 42 40 Z" fill={palette.sub} stroke={palette.sub} strokeWidth="1.4" />
              </g>
            );
          default:
            return (
              <g strokeWidth="2.6">
                <polygon
                  points="40,16 62,40 40,64 18,40"
                  fill={palette.main}
                  fillOpacity="0.2"
                  stroke={palette.main}
                />
                <circle cx="40" cy="40" r="8" stroke={palette.sub} />
              </g>
            );
        }
      })()}
    </svg>
  );
}
