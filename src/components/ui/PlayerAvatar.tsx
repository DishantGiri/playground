"use client";

import React from "react";
import { Crown } from "lucide-react";
import { getAvatarOption } from "@/lib/playerIdentity";

interface PlayerAvatarProps {
  avatarId?: string;
  image?: string | null;
  name?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  isHost?: boolean;
  connected?: boolean;
  activeTurn?: boolean;
  className?: string;
}

export function PlayerAvatar({
  avatarId,
  image,
  name,
  size = "md",
  isHost = false,
  connected,
  activeTurn = false,
  className = "",
}: PlayerAvatarProps) {
  const opt = getAvatarOption(image || avatarId);
  const imgSrc = image && (image.startsWith("/") || image.startsWith("http")) ? image : opt.src;

  const dims: Record<NonNullable<PlayerAvatarProps["size"]>, string> = {
    xs: "w-7 h-7 rounded-lg",
    sm: "w-9 h-9 rounded-xl",
    md: "w-11 h-11 rounded-xl",
    lg: "w-14 h-14 rounded-2xl",
    xl: "w-16 h-16 rounded-2xl",
  };

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 border transition-all overflow-visible ${dims[size]} ${
        activeTurn ? "ring-2 ring-[#A3E635] ring-offset-2 ring-offset-[#171B24]" : ""
      } ${className}`}
      style={{
        backgroundColor: opt.bg,
        borderColor: activeTurn ? "#A3E635" : `${opt.ring}55`,
      }}
      aria-label={name ? `${name} avatar` : opt.label}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imgSrc}
        alt={name ? `${name} avatar` : opt.label}
        className="w-full h-full object-contain rounded-[inherit] p-0.5 select-none pointer-events-none"
      />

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
