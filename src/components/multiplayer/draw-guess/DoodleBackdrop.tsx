import React from "react";

/**
 * Low-opacity custom SVG doodle pattern background with original gaming & drawing motifs
 * (pencils, brushes, stars, alien icons, controllers, question marks, shapes).
 */
export function DoodleBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.045] select-none"
    >
      <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id="bored-draw-doodle-pattern"
            width="240"
            height="240"
            patternUnits="userSpaceOnUse"
          >
            {/* Pencil */}
            <g transform="translate(26 24) rotate(-22)" stroke="#B8F13B" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M0 10 L26 10 L34 15 L26 20 L0 20 Z" />
              <path d="M6 10 V20" />
            </g>
            {/* Pixel Star */}
            <path
              d="M118 22 L122 32 L132 36 L122 40 L118 50 L114 40 L104 36 L114 32 Z"
              stroke="#FBBF24"
              strokeWidth="2"
              fill="none"
            />
            {/* Alien Antenna */}
            <g transform="translate(185 26)" stroke="#B8F13B" strokeWidth="2" fill="none">
              <circle cx="16" cy="18" r="11" />
              <path d="M9 9 L4 2 M23 9 L28 2" />
              <circle cx="4" cy="2" r="2" fill="#B8F13B" />
              <circle cx="28" cy="2" r="2" fill="#B8F13B" />
              <circle cx="12" cy="17" r="2" fill="#B8F13B" />
              <circle cx="20" cy="17" r="2" fill="#B8F13B" />
            </g>
            {/* Paintbrush */}
            <g transform="translate(42 128) rotate(18)" stroke="#38BDF8" strokeWidth="2.2" fill="none" strokeLinecap="round">
              <path d="M0 14 C6 8, 12 8, 16 14 C12 20, 4 20, 0 14 Z" />
              <path d="M16 14 L38 14" />
            </g>
            {/* Question mark */}
            <path
              d="M136 120 C136 112, 150 112, 150 120 C150 126, 143 128, 143 134 M143 141 L143 143"
              stroke="#F5F7FA"
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
            />
            {/* Mini Controller */}
            <g transform="translate(178 140)" stroke="#A78BFA" strokeWidth="2" fill="none" strokeLinejoin="round">
              <rect x="0" y="6" width="36" height="20" rx="9" />
              <path d="M9 16 H15 M12 13 V19" />
              <circle cx="24" cy="14" r="1.5" fill="#A78BFA" />
              <circle cx="28" cy="18" r="1.5" fill="#A78BFA" />
            </g>
            {/* Palette Triangle */}
            <polygon
              points="76,204 94,186 108,214"
              stroke="#34D399"
              strokeWidth="2"
              fill="none"
              strokeLinejoin="round"
            />
            {/* Circle Squiggle */}
            <circle cx="195" cy="212" r="11" stroke="#F87171" strokeWidth="2" fill="none" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bored-draw-doodle-pattern)" />
      </svg>
    </div>
  );
}
