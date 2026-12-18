"use client";

import React, { useState } from "react";
import { getSeededAvatarOption } from "@/lib/playerIdentity";

export type AvatarRingVariant = "default" | "gold" | "silver" | "bronze" | "lime";

interface PlayerAvatarProps {
  name: string;
  image?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  ring?: AvatarRingVariant;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PlayerAvatarProps["size"]>, string> = {
  sm: "w-9 h-9 text-xs",
  md: "w-11 h-11 text-sm",
  lg: "w-16 h-16 sm:w-20 sm:h-20 text-lg sm:text-xl",
  xl: "w-20 h-20 sm:w-24 sm:h-24 text-xl sm:text-2xl",
};

const RING_CLASSES: Record<AvatarRingVariant, string> = {
  default: "ring-1 ring-[#2B303B]",
  gold: "ring-[3px] ring-[#FBBF24] shadow-[0_0_24px_-6px_rgba(251,191,36,0.45)]",
  silver: "ring-[3px] ring-[#CBD5E1] shadow-[0_0_18px_-6px_rgba(203,213,225,0.3)]",
  bronze: "ring-[3px] ring-[#D97706] shadow-[0_0_18px_-6px_rgba(217,119,6,0.35)]",
  lime: "ring-2 ring-[#BEF43E]",
};

function getInitials(name: string): string {
  const parts = (name || "PL").trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || "PL").slice(0, 2).toUpperCase();
}

export function PlayerAvatar({
  name,
  image,
  size = "md",
  ring = "default",
  className = "",
}: PlayerAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const resolvedSrc = image || getSeededAvatarOption(name).src;
  const showImage = Boolean(resolvedSrc && failedSrc !== resolvedSrc);

  return (
    <div
      className={`relative rounded-full overflow-hidden bg-[#1D212B] flex items-center justify-center font-display font-bold text-white shrink-0 select-none ${SIZE_CLASSES[size]} ${RING_CLASSES[ring]} ${className}`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolvedSrc}
          alt={name}
          onError={() => setFailedSrc(resolvedSrc)}
          className="w-full h-full object-contain p-0.5"
        />
      ) : (
        <span className="tracking-tight text-white/95">{getInitials(name)}</span>
      )}
    </div>
  );
}
