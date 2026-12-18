"use client";

import { memo } from "react";
import type { AvatarReactionEmoji } from "@/types/multiplayer";

export interface PlayerReactionProps {
  emoji: AvatarReactionEmoji | string;
  reactionKey?: number | string;
  className?: string;
}

/**
 * Floating emoji reaction bubble anchored above a player's animated avatar.
 */
export const PlayerReaction = memo(function PlayerReaction({
  emoji,
  reactionKey,
  className = "",
}: PlayerReactionProps) {
  if (!emoji) return null;

  return (
    <span
      key={reactionKey ?? emoji}
      aria-live="polite"
      className={[
        "pointer-events-none absolute -top-3 left-1/2 z-30 inline-flex items-center justify-center rounded-full border border-[#2A3140] bg-[#141821]/95 px-2 py-0.5 text-sm leading-none shadow-[0_8px_20px_rgba(0,0,0,0.45)] animate-avatar-reaction-pop select-none",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {emoji}
    </span>
  );
});
