"use client";

import React from "react";
import { Crown } from "lucide-react";
import { getAvatarOption } from "@/lib/playerIdentity";

interface PlayerAvatarProps {
  avatarId?: string;
  name?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  isHost?: boolean;
  connected?: boolean;
  activeTurn?: boolean;
  className?: string;
}

function AvatarGlyph({ id, color }: { id: string; color: string }) {
  switch (id) {
    case "bolt":
      return (
        <svg viewBox="0 0 32 32" className="w-3/5 h-3/5" fill="none">
          <path
            d="M17.5 4L8 18h7.5L14 28l10-14h-7.5L17.5 4z"
            fill={color}
          />
        </svg>
      );
    case "crown":
      return (
        <svg viewBox="0 0 32 32" className="w-3/5 h-3/5" fill="none">
          <path
            d="M5 23L7.5 10l5.5 5 3-7 3 7 5.5-5L27 23H5z"
            fill={color}
          />
          <rect x="6" y="25" width="20" height="2.5" rx="1.25" fill={color} />
        </svg>
      );
    case "rocket":
      return (
        <svg viewBox="0 0 32 32" className="w-3/5 h-3/5" fill="none">
          <path
            d="M16 4c4.5 3.5 6.5 8.5 6 14l-6 4-6-4c-.5-5.5 1.5-10.5 6-14z"
            fill={color}
          />
          <circle cx="16" cy="13" r="2.5" fill="#090B10" />
          <path d="M12 22l4 6 4-6" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "ghost":
      return (
        <svg viewBox="0 0 32 32" className="w-3/5 h-3/5" fill="none">
          <path
            d="M8 26V15a8 8 0 1116 0v11l-3-2.5-2.5 2.5-2.5-2.5-2.5 2.5-2.5-2.5L8 26z"
            fill={color}
          />
          <circle cx="13" cy="14" r="1.8" fill="#090B10" />
          <circle cx="19" cy="14" r="1.8" fill="#090B10" />
        </svg>
      );
    case "dragon":
      return (
        <svg viewBox="0 0 32 32" className="w-3/5 h-3/5" fill="none">
          <path
            d="M7 9l5 3 4-6 4 6 5-3-1.5 11.5L16 26l-7.5-5.5L7 9z"
            fill={color}
          />
          <circle cx="12.5" cy="16" r="1.6" fill="#090B10" />
          <circle cx="19.5" cy="16" r="1.6" fill="#090B10" />
        </svg>
      );
    case "prism":
      return (
        <svg viewBox="0 0 32 32" className="w-3/5 h-3/5" fill="none">
          <polygon points="16,4 27,23 5,23" stroke={color} strokeWidth="2.6" fill="none" />
          <polygon points="16,10 22,21 10,21" fill={color} />
        </svg>
      );
    case "cyber":
      return (
        <svg viewBox="0 0 32 32" className="w-3/5 h-3/5" fill="none">
          <rect x="6" y="8" width="20" height="16" rx="5" stroke={color} strokeWidth="2.5" />
          <rect x="10" y="13" width="4.5" height="3.5" rx="1" fill={color} />
          <rect x="17.5" y="13" width="4.5" height="3.5" rx="1" fill={color} />
        </svg>
      );
    case "fox":
    default:
      return (
        <svg viewBox="0 0 32 32" className="w-3/5 h-3/5" fill="none">
          <path
            d="M6 7l6.5 4.5h7L26 7l-1.5 12L16 26l-8.5-7L6 7z"
            fill={color}
          />
          <circle cx="12.5" cy="15.5" r="1.6" fill="#090B10" />
          <circle cx="19.5" cy="15.5" r="1.6" fill="#090B10" />
        </svg>
      );
  }
}

export function PlayerAvatar({
  avatarId,
  name,
  size = "md",
  isHost = false,
  connected,
  activeTurn = false,
  className = "",
}: PlayerAvatarProps) {
  const opt = getAvatarOption(avatarId);

  const dims: Record<NonNullable<PlayerAvatarProps["size"]>, string> = {
    xs: "w-7 h-7 rounded-lg",
    sm: "w-9 h-9 rounded-xl",
    md: "w-11 h-11 rounded-xl",
    lg: "w-14 h-14 rounded-2xl",
    xl: "w-16 h-16 rounded-2xl",
  };

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 border transition-all ${dims[size]} ${
        activeTurn ? "ring-2 ring-[#A3E635] ring-offset-2 ring-offset-[#171B24]" : ""
      } ${className}`}
      style={{
        backgroundColor: opt.bg,
        borderColor: activeTurn ? "#A3E635" : `${opt.ring}55`,
      }}
      aria-label={name ? `${name} avatar` : opt.label}
    >
      <AvatarGlyph id={opt.id} color={opt.fg} />

      {isHost && (
        <span
          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#FBBF24] text-[#090B10] flex items-center justify-center shadow-sm border border-[#090B10]"
          title="Room Host"
        >
          <Crown className="w-3 h-3 fill-current" />
        </span>
      )}

      {typeof connected === "boolean" && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#171B24] ${
            connected ? "bg-[#22C55E]" : "bg-[#FBBF24]"
          }`}
          title={connected ? "Online" : "Reconnecting"}
        />
      )}
    </div>
  );
}
