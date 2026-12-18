"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { CardThemeMode } from "./CardBackPattern";
import { CARD_IMAGE_ITEMS } from "@/lib/multiplayerShared";
import { MemoryEmblemSvg } from "./MemoryEmblemSvg";

interface CardFrontProps {
  iconKey: string;
  image?: string;
  label?: string;
  matched: boolean;
  matchedBy?: 1 | 2;
  isMismatch?: boolean;
  theme?: CardThemeMode;
}

/**
 * Face-up playing card showcasing the illustrated character/icon card face
 * artwork from public/images, with match/mismatch glow rings and animated checkmark.
 */
export function CardFront({
  iconKey,
  image,
  label,
  matched,
  matchedBy,
  isMismatch = false,
  theme = "dark",
}: CardFrontProps) {
  const reduced = useReducedMotion();
  const isLight = theme === "light";

  const resolvedImage =
    image ||
    CARD_IMAGE_ITEMS.find(
      (item) => item.key.toLowerCase() === iconKey.toLowerCase()
    )?.image;

  let borderClass = isLight ? "border-[#CBD5E1]" : "border-[#3B445E]";
  let glowShadow = isLight
    ? "0 6px 14px rgba(15, 23, 42, 0.08)"
    : "0 8px 18px rgba(0, 0, 0, 0.42)";

  if (isMismatch) {
    borderClass = "border-[#F43F5E]";
    glowShadow = "0 0 16px rgba(244, 63, 94, 0.45)";
  } else if (matched) {
    if (matchedBy === 2) {
      borderClass = "border-[#818CF8]";
      glowShadow = "0 0 16px rgba(129, 140, 248, 0.4)";
    } else {
      borderClass = "border-[#22C55E]";
      glowShadow = "0 0 18px rgba(34, 197, 94, 0.42)";
    }
  }

  return (
    <div
      className={`absolute inset-0 w-full h-full rounded-[14px] border-2 flex flex-col justify-between overflow-hidden transition-colors duration-200 ${
        resolvedImage ? "p-0 bg-[#FFFDF7]" : "p-1.5 sm:p-2"
      } ${
        !resolvedImage &&
        (isLight
          ? matched
            ? "bg-gradient-to-b from-[#F0FDF4] to-[#FFFFFF]"
            : "bg-gradient-to-b from-[#FFFFFF] to-[#F8FAFC]"
          : matched
            ? "bg-gradient-to-b from-[#13251D] via-[#0F1824] to-[#0B101B]"
            : "bg-gradient-to-b from-[#182034] via-[#121829] to-[#0C101C]")
      } ${borderClass}`}
      style={{
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
        transform: "rotateY(180deg)",
        boxShadow: glowShadow,
      }}
    >
      {resolvedImage ? (
        <>
          {/* Full illustrated card face from /public/images/*-card.png */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolvedImage}
            alt={label || iconKey}
            draggable={false}
            className="w-full h-full object-cover select-none"
          />

          {/* Compact overlay badge when matched */}
          {(matchedBy || matched) && (
            <div className="absolute top-1.5 inset-x-1.5 flex items-center justify-between gap-1 pointer-events-none">
              {matchedBy ? (
                <span
                  className={`px-1.5 py-0.5 rounded-md font-mono text-[8px] font-black leading-none text-[#090B10] shadow-sm ${
                    matchedBy === 1 ? "bg-[#BEF43E]" : "bg-[#818CF8]"
                  }`}
                >
                  P{matchedBy}
                </span>
              ) : (
                <span />
              )}

              {matched && (
                <span
                  className={`inline-flex items-center justify-center w-4 h-4 rounded-full shadow-sm ${
                    matchedBy === 2 ? "bg-[#818CF8]" : "bg-[#22C55E]"
                  } text-[#090B10]`}
                >
                  <svg viewBox="0 0 16 16" className="w-2.5 h-2.5" fill="none" aria-hidden="true">
                    <motion.path
                      d="M3.5 8.5 L6.5 11.5 L12.5 5"
                      stroke="currentColor"
                      strokeWidth="2.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={reduced ? false : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.28, ease: "easeOut" }}
                    />
                  </svg>
                </span>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          {/* Fallback SVG emblem layout */}
          <div className="w-full flex items-center justify-between gap-1 min-h-[16px]">
            {matchedBy ? (
              <span
                className={`px-1.5 py-0.5 rounded-md font-mono text-[8px] font-black leading-none text-[#090B10] ${
                  matchedBy === 1 ? "bg-[#BEF43E]" : "bg-[#818CF8]"
                }`}
              >
                P{matchedBy}
              </span>
            ) : (
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isLight ? "bg-[#CBD5E1]" : "bg-white/20"
                }`}
              />
            )}

            {matched && (
              <span
                className={`inline-flex items-center justify-center w-4 h-4 rounded-full ${
                  matchedBy === 2 ? "bg-[#818CF8]" : "bg-[#22C55E]"
                } text-[#090B10]`}
              >
                <svg viewBox="0 0 16 16" className="w-2.5 h-2.5" fill="none" aria-hidden="true">
                  <motion.path
                    d="M3.5 8.5 L6.5 11.5 L12.5 5"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={reduced ? false : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.28, ease: "easeOut" }}
                  />
                </svg>
              </span>
            )}
          </div>

          <div className="flex-1 w-full flex items-center justify-center min-h-0 px-1 py-0.5">
            <MemoryEmblemSvg
              iconKey={iconKey}
              className="w-full h-full max-w-[56px] max-h-[56px]"
            />
          </div>

          <div
            className={`w-full rounded-md py-0.5 px-1 text-center shrink-0 ${
              isLight ? "bg-[#F1F5F9]" : "bg-[#090C15]/80 border border-white/5"
            }`}
          >
            <span
              className={`block truncate font-display text-[7px] sm:text-[8px] font-extrabold uppercase tracking-[0.12em] ${
                isLight ? "text-[#1E293B]" : "text-[#E2E8F0]"
              }`}
            >
              {label || iconKey}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
