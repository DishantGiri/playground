"use client";

import { memo, useState } from "react";
import { Check, Crown } from "lucide-react";
import { getAvatarById, normalizeAvatarId } from "@/lib/avatars";
import type { AvatarStatusAnimation } from "@/types/multiplayer";
import { PlayerReaction } from "./PlayerReaction";

export type AvatarSizePreset = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_MAP: Record<AvatarSizePreset, number> = {
  xs: 24,
  sm: 32,
  md: 44,
  lg: 72,
  xl: 120,
};

export interface PlayerAvatarProps {
  /** Normalized avatar ID (or legacy ID / path). */
  avatarId?: string | null;
  /** Optional custom image URL (e.g., synced user profile image). */
  image?: string | null;
  /** Player display name for accessible alt text and initial fallback. */
  name?: string | null;
  /** Pixel size or preset token ("xs" | "sm" | "md" | "lg" | "xl"). Defaults to "md" (44px). */
  size?: number | AvatarSizePreset;
  /** Highlights active turn ring with lime glow. */
  isCurrentTurn?: boolean;
  /** Alias for compatibility with existing scoreboard callers. */
  activeTurn?: boolean;
  /** Displays host crown badge. */
  isHost?: boolean;
  /** Connection status; disconnected avatars dim gracefully. */
  isConnected?: boolean;
  /** Alias for compatibility with existing callers. */
  connected?: boolean;
  /** Displays green check badge when player solved/guessed. */
  hasGuessed?: boolean;
  /** Displays subtle lime inner highlight for local player. */
  isYou?: boolean;
  /** Optional floating reaction emoji shown above the avatar. */
  reaction?: { emoji: string; key?: number | string } | null;
  /** Optional short event animation (turn start, correct guess, wrong guess). */
  statusAnimation?: AvatarStatusAnimation;
  /** Show small online/offline dot indicator on the bottom-right edge. */
  showStatusDot?: boolean;
  className?: string;
}

function resolvePixelSize(size: number | AvatarSizePreset | undefined): number {
  if (typeof size === "number") {
    return Number.isFinite(size) ? Math.max(20, Math.round(size)) : 44;
  }
  return SIZE_MAP[size ?? "md"] ?? 44;
}

function resolveImageSrc(image: string | null | undefined, avatarId: string | null | undefined): string {
  if (image && (image.startsWith("/avatars/") || image.startsWith("/svg/"))) {
    return image;
  }
  const normalized = normalizeAvatarId(avatarId || image);
  return getAvatarById(normalized).path;
}

/**
 * Renders an animated SVG character avatar via native <img> so embedded SVG CSS
 * animations (blink, wink, gaze, head bob) play natively without heavy JS loops.
 */
export const PlayerAvatar = memo(function PlayerAvatar({
  avatarId,
  image,
  name,
  size = "md",
  isCurrentTurn,
  activeTurn,
  isHost = false,
  isConnected,
  connected,
  hasGuessed = false,
  isYou = false,
  reaction = null,
  statusAnimation = "idle",
  showStatusDot = false,
  className = "",
}: PlayerAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const pixelSize = resolvePixelSize(size);
  const avatar = getAvatarById(normalizeAvatarId(avatarId || image));
  const resolvedSrc = resolveImageSrc(image, avatarId);
  const showFallback = failedSrc === resolvedSrc || (image && !image.startsWith("/") && !image.startsWith("http"));

  const turnActive = Boolean(isCurrentTurn ?? activeTurn);
  const online = isConnected ?? connected ?? true;
  const displayName = (name ?? "").trim();
  const initial = (displayName || avatar.name || "?").slice(0, 1).toUpperCase();

  const motionClass =
    statusAnimation === "bounce" || statusAnimation === "ready"
      ? "animate-avatar-bounce"
      : statusAnimation === "jump" || statusAnimation === "turn" || statusAnimation === "winner"
        ? "animate-avatar-jump"
        : statusAnimation === "shake" || statusAnimation === "wrong"
          ? "animate-avatar-shake"
          : "";

  const borderStyle = turnActive
    ? "border-[#BEF43E] ring-2 ring-[#BEF43E]/40 shadow-[0_0_16px_rgba(190,244,62,0.28)]"
    : hasGuessed
      ? "border-[#34D399] ring-2 ring-[#34D399]/30"
      : isYou
        ? "border-[#BEF43E]/70"
        : "border-[#2A3140]";

  const crownSize = pixelSize >= 72 ? 15 : pixelSize >= 40 ? 12 : 10;
  const checkSize = pixelSize >= 48 ? 13 : 11;

  return (
    <div
      className={[
        "relative inline-flex shrink-0 items-center justify-center select-none transition-transform duration-200",
        motionClass,
        online ? "opacity-100" : "opacity-45 grayscale",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ width: pixelSize, height: pixelSize }}
    >
      {reaction?.emoji ? (
        <PlayerReaction emoji={reaction.emoji} reactionKey={reaction.key} />
      ) : null}

      <div
        className={[
          "relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 bg-[#141821] transition-colors",
          borderStyle,
        ].join(" ")}
        style={{ backgroundColor: avatar.bg }}
      >
        {!showFallback ? (
          // Native <img> keeps animated SVG keyframes intact with zero JS cost
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolvedSrc}
            alt={displayName ? `${displayName} (${avatar.name})` : avatar.alt}
            width={pixelSize}
            height={pixelSize}
            draggable={false}
            loading="eager"
            decoding="async"
            onError={() => setFailedSrc(resolvedSrc)}
            className="avatar-svg-img h-[92%] w-[92%] object-contain"
          />
        ) : image && (image.startsWith("http://") || image.startsWith("https://")) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={displayName || avatar.name}
            width={pixelSize}
            height={pixelSize}
            draggable={false}
            onError={() => setFailedSrc(resolvedSrc)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span
            className="font-bold text-[#F5F7FA]"
            style={{ fontSize: Math.max(11, Math.round(pixelSize * 0.42)) }}
          >
            {initial}
          </span>
        )}
      </div>

      {isHost ? (
        <span
          title="Room Host"
          className="absolute -top-1.5 -right-1 flex items-center justify-center rounded-full border border-[#090B10] bg-[#FBBF24] p-0.5 text-[#090B10] shadow-sm"
        >
          <Crown size={crownSize} strokeWidth={2.5} />
        </span>
      ) : null}

      {hasGuessed && !isHost ? (
        <span
          title="Correct"
          className="absolute -top-1 -right-1 flex items-center justify-center rounded-full border border-[#090B10] bg-[#22C55E] p-0.5 text-[#090B10] shadow-sm"
        >
          <Check size={checkSize} strokeWidth={3} />
        </span>
      ) : null}

      {hasGuessed && isHost ? (
        <span
          title="Correct"
          className="absolute -bottom-1 -right-1 flex items-center justify-center rounded-full border border-[#090B10] bg-[#22C55E] p-0.5 text-[#090B10] shadow-sm"
        >
          <Check size={checkSize} strokeWidth={3} />
        </span>
      ) : null}

      {showStatusDot && !(hasGuessed && isHost) ? (
        <span
          title={online ? "Online" : "Reconnecting..."}
          className={[
            "absolute bottom-0 right-0 block rounded-full border-2 border-[#090B10]",
            online ? "bg-[#22C55E]" : "bg-[#FBBF24]",
          ].join(" ")}
          style={{
            width: Math.max(8, Math.round(pixelSize * 0.22)),
            height: Math.max(8, Math.round(pixelSize * 0.22)),
          }}
        />
      ) : null}
    </div>
  );
});
