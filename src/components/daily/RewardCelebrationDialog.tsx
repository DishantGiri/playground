"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { X, Sparkles, Flame, ArrowRight, Trophy } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { MissionProgressBar } from "./MissionProgressBar";

interface RewardCelebrationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  xpEarned: number;
  streak: number;
  level: number;
  currentLevelXp: number;
  xpUntilNextLevel: number;
  streak7Unlocked?: boolean;
}

const CONFETTI_SPOTS = [
  { x: -110, y: -60, c: "#BEF43E" },
  { x: 115, y: -50, c: "#FBBF24" },
  { x: -85, y: 40, c: "#FB923C" },
  { x: 92, y: 48, c: "#BEF43E" },
  { x: -40, y: -95, c: "#FBBF24" },
  { x: 46, y: -90, c: "#22C55E" },
];

export function RewardCelebrationDialog({
  isOpen,
  onClose,
  xpEarned,
  streak,
  level,
  currentLevelXp,
  xpUntilNextLevel,
  streak7Unlocked = false,
}: RewardCelebrationDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <RewardCelebrationContent
          onClose={onClose}
          xpEarned={xpEarned}
          streak={streak}
          level={level}
          currentLevelXp={currentLevelXp}
          xpUntilNextLevel={xpUntilNextLevel}
          streak7Unlocked={streak7Unlocked}
        />
      )}
    </AnimatePresence>
  );
}

function RewardCelebrationContent({
  onClose,
  xpEarned,
  streak,
  level,
  currentLevelXp,
  xpUntilNextLevel,
  streak7Unlocked,
}: Omit<RewardCelebrationDialogProps, "isOpen">) {
  const reducedMotion = useReducedMotion();
  const [animatedXp, setAnimatedXp] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      const t = setTimeout(() => setAnimatedXp(xpEarned), 0);
      return () => clearTimeout(t);
    }
    let rafId = 0;
    const start = performance.now();
    const duration = 900;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setAnimatedXp(Math.round(xpEarned * eased));
      if (p < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [xpEarned, reducedMotion]);

  const totalForLevel = currentLevelXp + xpUntilNextLevel || 700;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reward-celebration-title"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 10 }}
        transition={{ duration: 0.24, ease: "easeOut" }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[24px] bg-[#171A22] border border-[#FBBF24]/50 p-6 space-y-5 shadow-2xl relative text-center overflow-hidden"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close reward dialog"
          className="absolute top-3.5 right-3.5 min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-[#242935] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Chest Showcase + Restrained Particles */}
        <div className="relative flex items-center justify-center pt-2">
          {!reducedMotion &&
            CONFETTI_SPOTS.map((pt, i) => (
              <motion.span
                key={i}
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                animate={{ opacity: [0, 1, 0], scale: [0.4, 1.1, 0.5], x: pt.x, y: pt.y }}
                transition={{ duration: 1.2, delay: i * 0.06, ease: "easeOut" }}
                style={{ backgroundColor: pt.c }}
                className="absolute w-2.5 h-2.5 rounded-full pointer-events-none"
              />
            ))}

          <motion.div
            initial={reducedMotion ? false : { scale: 0.85, rotate: -3 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="w-40 h-28 rounded-2xl overflow-hidden border border-[#FBBF24]/40 bg-[#171A22]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/daily-chest.webp"
              alt="Opened daily reward chest"
              className="w-full h-full object-cover"
            />
          </motion.div>
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-[#FBBF24]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Mission Reward</span>
          </div>
          <h2 id="reward-celebration-title" className="font-display text-2xl font-bold text-white">
            Challenge Complete!
          </h2>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-[#BEF43E]">
            +{animatedXp} XP Earned
          </div>
        </div>

        {/* Streak & Level Progress */}
        <div className="rounded-2xl bg-[#0B0D12] border border-[#2B303B] p-4 space-y-3 text-left">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <Flame className="w-4 h-4 text-[#FB923C] fill-current" />
              Your streak is now {streak} {streak === 1 ? "day" : "days"}!
            </span>
            <span className="font-mono font-semibold text-[#BEF43E]">
              Lv.{level}
            </span>
          </div>

          <MissionProgressBar
            progress={currentLevelXp}
            target={totalForLevel}
            accentHex="#BEF43E"
          />

          <div className="flex items-center justify-between text-[11px] text-[#A1A1AA] font-mono">
            <span>{xpUntilNextLevel} XP to Level {level + 1}</span>
            {streak7Unlocked && (
              <span className="text-[#FBBF24] font-semibold">Week Warrior Unlocked!</span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <Link
            href="/explore"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>Continue Playing</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href="/leaderboard"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl bg-[#1D212B] hover:bg-[#242935] border border-[#2B303B] text-white font-display text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Trophy className="w-4 h-4 text-[#FBBF24]" />
            <span>View Leaderboard</span>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
