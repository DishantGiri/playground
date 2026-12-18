"use client";

import { memo } from "react";
import { ChevronLeft, ChevronRight, Shuffle } from "lucide-react";
import { getAvatarById, type AvatarDefinition } from "@/lib/avatars";
import { PlayerAvatar } from "./PlayerAvatar";

export interface AvatarPreviewProps {
  avatarId: string;
  playerName?: string;
  bounceKey?: number;
  size?: number;
  onPrev: () => void;
  onNext: () => void;
  onRandomize: () => void;
  compact?: boolean;
}

/**
 * Hero avatar preview with previous/next cycling and dice randomization controls.
 */
export const AvatarPreview = memo(function AvatarPreview({
  avatarId,
  playerName,
  bounceKey = 0,
  size = 132,
  onPrev,
  onNext,
  onRandomize,
  compact = false,
}: AvatarPreviewProps) {
  const avatar: AvatarDefinition = getAvatarById(avatarId);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={onPrev}
          aria-label="Previous avatar"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#29303D] bg-[#1B202C] text-[#A5ADBD] transition-colors hover:border-[#BEF43E]/60 hover:bg-[#232938] hover:text-[#F5F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BEF43E]"
        >
          <ChevronLeft size={18} />
        </button>

        <div className="relative flex items-center justify-center rounded-full bg-[#1B202C] p-2 ring-1 ring-[#29303D] shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
          <div key={bounceKey}>
            <PlayerAvatar
              avatarId={avatar.id}
              name={playerName || avatar.name}
              size={compact ? 96 : size}
              statusAnimation={bounceKey > 0 ? "bounce" : "idle"}
              isCurrentTurn
            />
          </div>
          <button
            type="button"
            onClick={onRandomize}
            title="Random avatar"
            aria-label="Randomize avatar"
            className="absolute -bottom-1 -right-1 inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#090B10] bg-[#BEF43E] text-[#090B10] shadow-md transition-transform hover:scale-105 hover:bg-[#CCFF55] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BEF43E]"
          >
            <Shuffle size={15} strokeWidth={2.5} />
          </button>
        </div>

        <button
          type="button"
          onClick={onNext}
          aria-label="Next avatar"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#29303D] bg-[#1B202C] text-[#A5ADBD] transition-colors hover:border-[#BEF43E]/60 hover:bg-[#232938] hover:text-[#F5F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BEF43E]"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="flex items-center gap-2 text-xs">
        <span className="rounded-full border border-[#29303D] bg-[#141821] px-2.5 py-0.5 font-semibold text-[#F5F7FA]">
          {avatar.name}
        </span>
        <span className="text-[#8993A5] capitalize">{avatar.category}</span>
      </div>
    </div>
  );
});
