"use client";

import Image from "next/image";
import React from "react";
import { CardBackPattern, type CardThemeMode } from "./CardBackPattern";

interface CardBackProps {
  interactive?: boolean;
  theme?: CardThemeMode;
}

/**
 * Uniform collector-grade card back featuring custom geometric SVG lattice
 * and the official Bored? platform emblem centered inside an illuminated ring.
 */
export function CardBack({ interactive = false, theme = "dark" }: CardBackProps) {
  const isLight = theme === "light";

  return (
    <div
      className={`absolute inset-0 w-full h-full rounded-[14px] overflow-hidden border-2 flex items-center justify-center transition-colors duration-200 ${
        isLight
          ? interactive
            ? "bg-gradient-to-br from-[#F8FAFC] via-[#EEF2F6] to-[#E2E8F0] border-[#94A3B8]/80 group-hover:border-[#6366F1]"
            : "bg-gradient-to-br from-[#F8FAFC] to-[#E2E8F0] border-[#CBD5E1]"
          : interactive
            ? "bg-gradient-to-br from-[#14192B] via-[#0F1322] to-[#090C16] border-[#333C57] group-hover:border-[#BEF43E]"
            : "bg-gradient-to-br from-[#121626] to-[#090C15] border-[#252B40]"
      }`}
      style={{
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
        boxShadow: isLight
          ? "inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -10px 22px rgba(15,23,42,0.08), 0 8px 18px rgba(15,23,42,0.12)"
          : "inset 0 1px 0 rgba(255,255,255,0.09), inset 0 -12px 24px rgba(0,0,0,0.55), 0 10px 22px rgba(0,0,0,0.45)",
      }}
    >
      <CardBackPattern theme={theme} />

      {/* Centered Circular Brand Emblem */}
      <div
        className={`relative z-10 w-[52%] aspect-square rounded-full flex items-center justify-center p-[14%] border transition-transform duration-200 ${
          isLight
            ? "bg-[#0F172A]/95 border-[#6366F1]/55 shadow-[0_0_18px_rgba(99,102,241,0.22)]"
            : "bg-[#0C101B]/95 border-[#BEF43E]/45 shadow-[0_0_20px_rgba(190,244,62,0.2)]"
        }`}
      >
        <Image
          src="/images/bored-alien-mark.png"
          alt="Bored?"
          width={512}
          height={512}
          className="w-full h-full object-contain pointer-events-none select-none"
        />
      </div>
    </div>
  );
}
