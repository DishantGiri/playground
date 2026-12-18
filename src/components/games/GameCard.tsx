"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Clock, Heart, Play, User, Users } from "lucide-react";
import { getActivityImage } from "@/lib/activityImages";
import { sound } from "@/lib/audio";
import type { CatalogItem } from "@/lib/categoryCatalog";

export interface GameCardProps {
  game: CatalogItem;
  categoryLabel: string;
  ctaLabel?: "Play" | "Play Now";
  featured?: boolean;
  priority?: boolean;
  badge?: string;
  isFavorite?: boolean;
  onFavoriteToggle?: (slug: string, e: React.MouseEvent) => void;
  className?: string;
}

const DIFFICULTY_STYLES: Record<string, string> = {
  EASY: "text-[#22C55E] bg-[#22C55E]/10 border-[#22C55E]/25",
  MEDIUM: "text-[#FBBF24] bg-[#FBBF24]/10 border-[#FBBF24]/25",
  HARD: "text-[#F87171] bg-[#F87171]/10 border-[#F87171]/25",
};

export function GameCard({
  game,
  categoryLabel,
  ctaLabel = "Play",
  featured = false,
  priority = false,
  badge,
  isFavorite = false,
  onFavoriteToggle,
  className = "",
}: GameCardProps) {
  const [imgSrc, setImgSrc] = useState(() => getActivityImage(game));
  const diffUpper = (game.difficulty || "MEDIUM").toUpperCase();
  const diffClass =
    DIFFICULTY_STYLES[diffUpper] ?? "text-[#A5ADBD] bg-[#1B202C] border-[#272D39]";

  return (
    <Link
      href={game.playUrl}
      onClick={() => sound.playClick()}
      className={`group relative flex flex-col justify-between rounded-[18px] overflow-hidden bg-[#141821] border border-[#272D39] hover:border-[#B8F13B]/65 hover:-translate-y-1 motion-reduce:hover:translate-y-0 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-[#B8F13B] focus-visible:outline-offset-2 shadow-sm hover:shadow-[0_14px_34px_-12px_rgba(0,0,0,0.75)] ${className}`}
    >
      <div className={featured ? "flex-1 flex flex-col" : ""}>
        {/* 16:9 Unique Thumbnail */}
        <div
          className={`relative w-full overflow-hidden bg-[#0E1118] ${
            featured ? "aspect-video sm:flex-1 sm:min-h-[210px]" : "aspect-video"
          }`}
        >
          <Image
            src={imgSrc}
            alt={`${game.title} — ${categoryLabel} game`}
            fill
            sizes={
              featured
                ? "(max-width: 640px) 100vw, (max-width: 1280px) 66vw, 40vw"
                : "(max-width: 480px) 100vw, (max-width: 1024px) 50vw, 25vw"
            }
            priority={priority}
            onError={() => setImgSrc("/images/thumbs/general-knowledge-quiz.webp")}
            className="object-cover object-center group-hover:scale-105 motion-reduce:group-hover:scale-100 transition-transform duration-300 ease-out"
          />

          {/* Subtle dark vignette + hover Play overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090B10]/80 via-transparent to-[#090B10]/30 opacity-85 group-hover:opacity-95 transition-opacity duration-200"
          />

          {/* Top Left Badges: Category + NEW */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
            <span className="px-2 py-0.5 rounded-md bg-[#090B10]/85 backdrop-blur-xs border border-[#272D39] text-[10px] font-bold uppercase tracking-wide text-[#F5F7FA]">
              {categoryLabel}
            </span>
            {badge && (
              <span className="px-2 py-0.5 rounded-md bg-[#B8F13B] text-[#090B10] text-[10px] font-black uppercase tracking-wider">
                {badge}
              </span>
            )}
          </div>

          {/* Top Right: Favorite + Solo/Multiplayer Badge */}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
            <span
              title={game.isMultiplayer ? "Multiplayer supported" : "Single-player"}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#090B10]/85 backdrop-blur-xs border text-[10px] font-semibold ${
                game.isMultiplayer
                  ? "border-[#B8F13B]/45 text-[#B8F13B]"
                  : "border-[#272D39] text-[#A5ADBD]"
              }`}
            >
              {game.isMultiplayer ? (
                <>
                  <Users className="w-3 h-3" aria-hidden="true" />
                  <span>{game.isSolo ? "1–2P" : "2P+"}</span>
                </>
              ) : (
                <>
                  <User className="w-3 h-3" aria-hidden="true" />
                  <span>Solo</span>
                </>
              )}
            </span>

            {onFavoriteToggle && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onFavoriteToggle(game.slug, e);
                }}
                aria-label={
                  isFavorite
                    ? `Remove ${game.title} from favorites`
                    : `Save ${game.title} to favorites`
                }
                aria-pressed={isFavorite}
                className="w-8 h-8 rounded-lg bg-[#090B10]/85 hover:bg-[#1B202C] border border-[#272D39] flex items-center justify-center text-[#A5ADBD] hover:text-white transition-colors cursor-pointer"
              >
                <Heart
                  className={`w-3.5 h-3.5 transition-colors ${
                    isFavorite ? "fill-[#F87171] text-[#F87171]" : ""
                  }`}
                />
              </button>
            )}
          </div>

          {/* Desktop Hover Play Overlay */}
          <div
            aria-hidden="true"
            className="hidden md:flex pointer-events-none absolute inset-0 items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          >
            <span className="h-10 px-4 rounded-full bg-[#B8F13B] text-[#090B10] font-extrabold text-xs inline-flex items-center gap-1.5 shadow-lg scale-95 group-hover:scale-100 transition-transform duration-200">
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{ctaLabel}</span>
            </span>
          </div>
        </div>

        {/* Title & Compact Info */}
        <div className={`p-3.5 pb-2 space-y-1 ${featured ? "sm:p-4 sm:pb-2" : ""}`}>
          <h3
            className={`font-heading font-bold text-[#F5F7FA] leading-snug line-clamp-1 group-hover:text-[#B8F13B] transition-colors ${
              featured ? "text-base sm:text-xl" : "text-sm sm:text-[15px]"
            }`}
          >
            {game.title}
          </h3>
          <p
            className={`text-xs text-[#A5ADBD] leading-relaxed ${
              featured ? "line-clamp-2 sm:text-sm" : "line-clamp-2 min-h-[2.3em]"
            }`}
          >
            {game.description}
          </p>
        </div>
      </div>

      {/* Footer Row: Time, Difficulty, Always-visible Mobile / Subtle Desktop Play CTA */}
      <div className="px-3.5 pb-3.5 pt-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#8993A5] min-w-0">
          <span className="inline-flex items-center gap-1 font-mono tabular-nums shrink-0">
            <Clock className="w-3 h-3" aria-hidden="true" />
            {game.estimatedTime}
          </span>
          <span
            className={`px-1.5 py-0.5 rounded border text-[10px] font-bold uppercase tracking-wide shrink-0 ${diffClass}`}
          >
            {diffUpper}
          </span>
        </div>

        <span className="inline-flex md:opacity-90 md:group-hover:opacity-100 h-8 px-3 rounded-lg bg-[#1B202C] border border-[#272D39] group-hover:bg-[#B8F13B] group-hover:border-[#B8F13B] text-[#F5F7FA] group-hover:text-[#090B10] text-xs font-bold items-center gap-1 shrink-0 transition-colors duration-200">
          <Play className="w-3 h-3 fill-current" aria-hidden="true" />
          <span>{ctaLabel}</span>
        </span>
      </div>
    </Link>
  );
}
