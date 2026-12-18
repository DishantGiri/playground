"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Clock, Play, Users } from "lucide-react";
import { getActivityImage } from "@/lib/activityImages";
import { sound } from "@/lib/audio";
import type { CatalogItem } from "@/lib/categoryCatalog";

export interface DiscoveryGameCardProps {
  game: CatalogItem;
  categoryLabel: string;
  ctaLabel?: "Play" | "Play Now";
  priority?: boolean;
  badge?: string;
  className?: string;
}

export function DiscoveryGameCard({
  game,
  categoryLabel,
  ctaLabel = "Play Now",
  priority = false,
  badge,
  className = "",
}: DiscoveryGameCardProps) {
  const [imgSrc, setImgSrc] = useState(() => getActivityImage(game));

  return (
    <Link
      href={game.playUrl}
      onClick={() => sound.playClick()}
      className={`group flex flex-col justify-between rounded-2xl overflow-hidden bg-[#171B24] border border-[#2A3140] hover:border-[#BEF43E]/60 hover:-translate-y-1 motion-reduce:hover:translate-y-0 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-[#BEF43E] focus-visible:outline-offset-2 ${className}`}
    >
      <div>
        <div className="relative aspect-video w-full overflow-hidden bg-[#10131A]">
          <Image
            src={imgSrc}
            alt={`${game.title} — ${categoryLabel} game`}
            fill
            sizes="(max-width: 480px) 100vw, (max-width: 1024px) 50vw, 25vw"
            priority={priority}
            onError={() => setImgSrc("/images/thumbs/general-knowledge-quiz.webp")}
            className="object-cover object-center group-hover:scale-105 motion-reduce:group-hover:scale-100 transition-transform duration-300"
          />
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            <span className="px-2.5 py-1 rounded-lg bg-[#090B10]/85 backdrop-blur-xs border border-[#2A3140] text-[11px] font-semibold text-[#F8FAFC]">
              {categoryLabel}
            </span>
            {badge && (
              <span className="px-2 py-1 rounded-lg bg-[#BEF43E] text-[#090B10] text-[10px] font-extrabold uppercase tracking-wider">
                {badge}
              </span>
            )}
          </div>
          {game.isMultiplayer && (
            <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#090B10]/85 backdrop-blur-xs border border-[#BEF43E]/40 text-[11px] font-semibold text-[#BEF43E]">
              <Users className="w-3 h-3" aria-hidden="true" />
              <span>Friends</span>
            </span>
          )}
        </div>

        <div className="p-4 pb-2 space-y-1.5">
          <h3 className="font-heading text-base font-bold text-[#F8FAFC] leading-snug line-clamp-1 group-hover:text-[#BEF43E] transition-colors">
            {game.title}
          </h3>
          <p className="text-xs text-[#94A3B8] leading-relaxed line-clamp-2 min-h-[2.4em]">
            {game.description}
          </p>
        </div>
      </div>

      <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-medium text-[#94A3B8] min-w-0">
          <span className="inline-flex items-center gap-1 shrink-0 font-mono">
            <Clock className="w-3 h-3" aria-hidden="true" />
            {game.estimatedTime}
          </span>
          <span aria-hidden="true" className="text-[#3E475B]">
            ·
          </span>
          <span className="truncate">{game.difficulty}</span>
        </div>

        <span className="inline-flex h-9 px-3.5 rounded-xl bg-[#BEF43E] group-hover:bg-[#CCFF52] text-[#090B10] text-xs font-extrabold items-center gap-1.5 shrink-0 transition-colors">
          <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
          <span>{ctaLabel}</span>
        </span>
      </div>
    </Link>
  );
}
