"use client";

import React from "react";
import { Pencil, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { sound } from "@/lib/audio";

interface WordSelectionProps {
  isDrawer: boolean;
  drawerName: string;
  wordChoices: string[] | null;
  secondsLeft: number;
  busy: boolean;
  onSelectWord: (word: string) => void;
}

export function WordSelection({
  isDrawer,
  drawerName,
  wordChoices,
  secondsLeft,
  busy,
  onSelectWord,
}: WordSelectionProps) {
  const progressPct = Math.max(0, Math.min(100, (secondsLeft / 12) * 100));

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#090B10]/80 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="w-full max-w-lg rounded-[18px] bg-[#141821] border border-[#29303D] p-5 sm:p-6 shadow-2xl text-center space-y-4"
      >
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#B8F13B]/15 border border-[#B8F13B]/35 text-[#B8F13B] text-xs font-bold uppercase tracking-wider">
          <Pencil className="w-3.5 h-3.5" />
          <span>{isDrawer ? "Choose a Word" : "Word Selection"}</span>
        </div>

        {isDrawer && wordChoices && wordChoices.length > 0 ? (
          <>
            <p className="text-xs sm:text-sm text-[#A5ADBD]">
              Pick what you want to draw before the timer runs out:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {wordChoices.map((word) => (
                <button
                  key={word}
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    sound.playClick();
                    onSelectWord(word);
                  }}
                  className="min-h-[54px] px-4 py-3 rounded-2xl bg-[#1B202C] hover:bg-[#B8F13B] border border-[#29303D] hover:border-[#B8F13B] text-[#F5F7FA] hover:text-[#090B10] font-display text-sm sm:text-base font-extrabold transition-all hover:-translate-y-0.5 active:scale-[0.97] cursor-pointer disabled:opacity-60"
                >
                  {word}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="py-4 space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#1B202C] border border-[#29303D] flex items-center justify-center mx-auto">
              <Sparkles className="w-5 h-5 text-[#B8F13B] animate-pulse" />
            </div>
            <h3 className="font-display text-lg font-extrabold text-[#F5F7FA]">
              {drawerName} is choosing a word…
            </h3>
            <p className="text-xs text-[#A5ADBD]">Get ready to type your guesses!</p>
          </div>
        )}

        {/* Countdown Progress Bar */}
        <div className="space-y-1">
          <div className="h-1.5 w-full rounded-full bg-[#1B202C] overflow-hidden">
            <div
              className="h-full bg-[#B8F13B] transition-[width] duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-mono text-[11px] font-bold text-[#A5ADBD] tabular-nums">
            {Math.max(0, Math.ceil(secondsLeft))}s remaining
          </span>
        </div>
      </motion.div>
    </div>
  );
}
