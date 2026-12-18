"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Sparkles } from "lucide-react";
import { PlayerAvatar } from "@/components/multiplayer/PlayerAvatar";

interface WordHintProps {
  phase: "countdown" | "choosing" | "drawing" | "turn_result" | "done";
  isDrawer: boolean;
  drawerName: string;
  drawerAvatarId?: string;
  wordHint: string;
  wordLengthLabel: string;
  wordCategory: string;
  secretWord: string | null;
  hasSolved: boolean;
  isSpectator: boolean;
}

export function WordHint({
  phase,
  isDrawer,
  drawerName,
  drawerAvatarId,
  wordHint,
  wordLengthLabel,
  wordCategory,
  secretWord,
  hasSolved,
  isSpectator,
}: WordHintProps) {
  const [drawerVisible, setDrawerVisible] = useState(true);

  const canShowExactWord =
    (isDrawer && secretWord) ||
    ((phase === "turn_result" || phase === "done") && secretWord);

  return (
    <div className="rounded-[14px] bg-[#141821] border border-[#29303D] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        {drawerAvatarId && phase !== "done" && (
          <PlayerAvatar
            avatarId={drawerAvatarId}
            name={drawerName}
            size={28}
            isCurrentTurn={phase === "drawing" || phase === "choosing"}
          />
        )}
        {wordCategory && phase === "drawing" && (
          <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1B202C] border border-[#29303D] text-[10px] font-bold uppercase tracking-wider text-[#A5ADBD] shrink-0">
            <Sparkles className="w-3 h-3 text-[#B8F13B]" />
            {wordCategory}
          </span>
        )}
        <span className="text-xs font-semibold text-[#A5ADBD] truncate">
          {phase === "choosing"
            ? isDrawer
              ? "Pick one of the 3 words to draw!"
              : `${drawerName} is picking a word…`
            : phase === "turn_result"
              ? "Turn complete!"
              : isDrawer
                ? "Draw this word:"
                : isSpectator
                  ? `Spectating ${drawerName}`
                  : hasSolved
                    ? "You guessed it!"
                    : `${drawerName} is drawing:`}
        </span>
      </div>

      {/* Right / Center Word Mask or Secret Word */}
      {canShowExactWord ? (
        <div className="flex items-center gap-2 ml-auto">
          <span
            className={`font-mono text-sm sm:text-base font-black tracking-wider px-3 py-1 rounded-xl border ${
              isDrawer && !drawerVisible
                ? "bg-[#1B202C] border-[#29303D] text-[#A5ADBD]"
                : "bg-[#B8F13B]/15 border-[#B8F13B]/45 text-[#B8F13B]"
            }`}
          >
            {isDrawer && !drawerVisible ? "HIDDEN WORD" : secretWord?.toUpperCase()}
          </span>
          {isDrawer && (
            <button
              type="button"
              onClick={() => setDrawerVisible((v) => !v)}
              aria-label={drawerVisible ? "Hide secret word" : "Reveal secret word"}
              title={drawerVisible ? "Hide word from screen" : "Show word"}
              className="w-8 h-8 rounded-lg bg-[#1B202C] hover:bg-[#232A38] border border-[#29303D] text-[#A5ADBD] hover:text-white flex items-center justify-center cursor-pointer"
            >
              {drawerVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2.5 ml-auto">
          <span
            className="font-mono text-sm sm:text-base font-black tracking-[0.16em] text-[#F5F7FA] whitespace-pre"
            aria-label="Word hint letters"
          >
            {wordHint || "_ _ _ _"}
          </span>
          {wordLengthLabel && (
            <span className="px-2 py-0.5 rounded-md bg-[#1B202C] border border-[#29303D] font-mono text-[11px] font-bold text-[#B8F13B] shrink-0">
              {wordLengthLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
