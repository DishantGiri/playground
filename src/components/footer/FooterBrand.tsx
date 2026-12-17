import Image from "next/image";
import React from "react";

/**
 * Custom monumental Y2K geometric SVG lettering for "BORED? ARCADE"
 * paired with a hand-signed neon marker graffiti overlay.
 */
export function FooterBrand() {
  return (
    <div className="relative w-full select-none pb-7 sm:pb-8 md:pb-9">
      <h2 className="sr-only">Bored? Arcade</h2>

      {/* Subtle top-edge technical calibration bar */}
      <div
        aria-hidden="true"
        className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-[0.22em] text-[#526774] uppercase"
      >
        <span className="inline-flex items-center gap-2">
          <Image
            src="/images/bored-alien-mark.png"
            alt=""
            width={512}
            height={512}
            className="h-3.5 w-3.5 object-contain opacity-85"
          />
          <span>SYS // BRD-01</span>
        </span>
        <span className="hidden sm:inline">INTERACTIVE TERMINAL FOOTER</span>
        <span>REV 2.4</span>
      </div>

      {/* Main oversized geometric SVG wordmark */}
      <div className="relative w-full">
        <svg
          viewBox="0 0 1190 124"
          className="w-full h-auto block text-[#BEF43E]"
          fill="currentColor"
          aria-hidden="true"
        >
          {/* B */}
          <path
            fillRule="evenodd"
            d="M0 10 H70 L84 24 V48 L74 58 L84 68 V98 L70 112 H0 Z M24 30 H58 L62 34 V44 L58 48 H24 Z M24 72 H58 L62 76 V88 L58 92 H24 Z"
          />
          {/* O */}
          <path
            fillRule="evenodd"
            d="M112 10 H168 L182 24 V98 L168 112 H112 L98 98 V24 Z M122 32 H158 V90 H122 Z"
          />
          {/* R */}
          <path
            fillRule="evenodd"
            d="M196 10 H266 L280 24 V52 L264 68 L282 112 H256 L240 72 H220 V112 H196 Z M220 30 H254 L258 34 V48 L254 52 H220 Z"
          />
          {/* E */}
          <path d="M308 10 H372 V30 H318 V50 H364 V70 H318 V92 H372 V112 H306 L294 100 V24 Z" />
          {/* D */}
          <path
            fillRule="evenodd"
            d="M386 10 H454 L470 26 V96 L454 112 H386 Z M410 31 H442 L446 35 V87 L442 91 H410 Z"
          />
          {/* ? */}
          <path d="M494 10 H544 L558 24 V52 L544 66 H530 V82 H508 V50 L534 48 V30 H506 V42 H482 V22 Z" />
          <path d="M507 92 H531 V112 H507 Z" />

          {/* Word separator accent notches */}
          <rect x="577" y="48" width="12" height="5" fill="#526774" />
          <rect x="577" y="61" width="12" height="5" fill="#526774" />

          {/* A */}
          <path
            fillRule="evenodd"
            d="M628 10 H686 L702 26 V112 H678 V74 H636 V112 H612 V26 Z M636 30 H678 V54 H636 Z"
          />
          {/* R */}
          <path
            fillRule="evenodd"
            d="M716 10 H786 L800 24 V52 L784 68 L802 112 H776 L760 72 H740 V112 H716 Z M740 30 H774 L778 34 V48 L774 52 H740 Z"
          />
          {/* C */}
          <path d="M828 10 H894 V32 H838 V90 H894 V112 H828 L814 98 V24 Z" />
          {/* A */}
          <path
            fillRule="evenodd"
            d="M924 10 H982 L998 26 V112 H974 V74 H932 V112 H908 V26 Z M932 30 H974 V54 H932 Z"
          />
          {/* D */}
          <path
            fillRule="evenodd"
            d="M1012 10 H1080 L1096 26 V96 L1080 112 H1012 Z M1036 31 H1068 L1072 35 V87 L1068 91 H1036 Z"
          />
          {/* E */}
          <path d="M1124 10 H1188 V30 H1134 V50 H1180 V70 H1134 V92 H1188 V112 H1122 L1110 100 V24 Z" />
        </svg>

        {/* Handwritten graffiti marker overlay anchored cleanly below bottom-right of wordmark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-7 right-0 sm:-bottom-8 sm:right-1 md:-bottom-9 md:right-2 w-[38%] min-w-[132px] max-w-[216px] -rotate-[8deg] origin-bottom-right"
        >
          <svg
            viewBox="0 0 280 96"
            fill="none"
            className="w-full h-auto drop-shadow-[0_4px_10px_rgba(2,3,4,0.95)]"
          >
            {/* Dark marker knockout backing so strokes read sharply if grazing letters */}
            <g
              stroke="#020304"
              strokeWidth="9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* "Never" */}
              <path d="M22 36 L27 10 L46 34 L51 8" />
              <path d="M58 26 C64 25 71 21 69 17 C67 14 58 17 57 24 C56 31 65 34 73 29" />
              <path d="M79 17 L86 32 L95 16" />
              <path d="M101 25 C108 24 114 20 112 16 C109 13 101 16 100 23 C99 30 108 32 116 28" />
              <path d="M123 31 L125 17 C127 17 133 14 138 17" />

              {/* "Stop Playing!" */}
              <path d="M52 49 C40 44 29 51 35 58 C42 64 56 64 51 73 C46 79 31 78 27 72" />
              <path d="M64 43 L62 76 M55 56 L73 53" />
              <path d="M84 58 C76 58 74 71 82 72 C90 73 93 60 84 58 Z" />
              <path d="M99 84 L101 56 C109 53 116 58 113 66 C110 72 103 71 100 68" />

              <path d="M129 73 L133 45 C144 43 151 48 148 56 C145 62 135 62 131 60" />
              <path d="M156 42 L154 73" />
              <path d="M174 58 C165 57 162 69 170 71 C176 72 180 65 180 58 L180 72" />
              <path d="M188 57 L194 70 M202 55 L190 84" />
              <path d="M210 56 L209 71 M211 47 L211 49" />
              <path d="M219 71 L220 57 C224 53 231 55 231 62 L231 71" />
              <path d="M249 58 C240 56 238 68 245 70 C250 71 254 64 254 58 L252 79 C250 85 242 86 238 82" />
              <path d="M265 41 L263 63 M263 71 L263 74" />
            </g>

            {/* Primary neon marker ink */}
            <g
              stroke="#7CFF00"
              strokeWidth="4.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* "Never" */}
              <path d="M22 36 L27 10 L46 34 L51 8" />
              <path d="M58 26 C64 25 71 21 69 17 C67 14 58 17 57 24 C56 31 65 34 73 29" />
              <path d="M79 17 L86 32 L95 16" />
              <path d="M101 25 C108 24 114 20 112 16 C109 13 101 16 100 23 C99 30 108 32 116 28" />
              <path d="M123 31 L125 17 C127 17 133 14 138 17" />

              {/* "Stop Playing!" */}
              <path d="M52 49 C40 44 29 51 35 58 C42 64 56 64 51 73 C46 79 31 78 27 72" />
              <path d="M64 43 L62 76 M55 56 L73 53" />
              <path d="M84 58 C76 58 74 71 82 72 C90 73 93 60 84 58 Z" />
              <path d="M99 84 L101 56 C109 53 116 58 113 66 C110 72 103 71 100 68" />

              <path d="M129 73 L133 45 C144 43 151 48 148 56 C145 62 135 62 131 60" />
              <path d="M156 42 L154 73" />
              <path d="M174 58 C165 57 162 69 170 71 C176 72 180 65 180 58 L180 72" />
              <path d="M188 57 L194 70 M202 55 L190 84" />
              <path d="M210 56 L209 71 M211 47 L211 49" />
              <path d="M219 71 L220 57 C224 53 231 55 231 62 L231 71" />
              <path d="M249 58 C240 56 238 68 245 70 C250 71 254 64 254 58 L252 79 C250 85 242 86 238 82" />
              <path d="M265 41 L263 63 M263 71 L263 74" />
            </g>

            {/* Hand-drawn swooping underline + paint dots */}
            <path
              d="M20 88 C95 81 182 81 268 86"
              stroke="#A78BFA"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M115 92 C164 89 216 90 256 93"
              stroke="#7CFF00"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.85"
            />
            <circle cx="15" cy="24" r="2.2" fill="#7CFF00" />
            <circle cx="272" cy="34" r="2.6" fill="#7CFF00" />
            <circle cx="268" cy="25" r="1.5" fill="#A78BFA" />
            <circle cx="146" cy="14" r="1.6" fill="#7CFF00" />
          </svg>
        </div>
      </div>
    </div>
  );
}
