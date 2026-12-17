"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Star, Play, Clock, Heart } from "lucide-react";
import { getActivityImage } from "@/lib/activityImages";
import { getActivityPlayUrl } from "@/lib/gameRegistry";
import { sound } from "@/lib/audio";

export interface ActivityCardProps {
  activity: {
    id: string;
    title: string;
    slug: string;
    description: string;
    category: string;
    type: string;
    thumbnail: string;
    difficulty: string;
    estimatedTime: string;
    points: number;
    playCount: number;
    rating: number;
  };
  priority?: boolean;
  className?: string;
  onClick?: () => void;
  isFavorite?: boolean;
  onFavoriteToggle?: (slug: string, e: React.MouseEvent) => void;
}

export function ActivityCard({
  activity,
  priority = false,
  className = "",
  onClick,
  isFavorite = false,
  onFavoriteToggle,
}: ActivityCardProps) {
  const targetUrl = getActivityPlayUrl(activity);
  const [imageSrc, setImageSrc] = useState(() => getActivityImage(activity));

  return (
    <Link
      href={targetUrl}
      title={activity.description}
      aria-label={`${activity.title} — ${activity.rating ? activity.rating.toFixed(1) + " stars" : "New"}, ${activity.estimatedTime}, ${activity.points ? "+" + activity.points + " XP" : "Casual"}`}
      onClick={() => {
        sound.playClick();
        onClick?.();
      }}
      className={`group h-full flex flex-col justify-between rounded-[16px] overflow-hidden bg-[#181B23] border border-[#2C303A] hover:border-[#C1FA38]/55 hover:-translate-y-1 transition-all duration-200 ease-out select-none focus-visible:outline-2 focus-visible:outline-[#C1FA38] focus-visible:outline-offset-2 ${className}`}
    >
      {/* 16:9 3D Illustrated Thumbnail */}
      <div className="relative aspect-video w-full overflow-hidden bg-[#20232C] shrink-0">
        <img
          src={imageSrc}
          alt={activity.title}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onError={() => setImageSrc("/images/thumbs/general-knowledge-quiz.webp")}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300 ease-out"
        />
        {onFavoriteToggle && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onFavoriteToggle(activity.slug, e);
            }}
            aria-label={isFavorite ? `Remove ${activity.title} from favorites` : `Save ${activity.title} to favorites`}
            className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-[#0C0E13]/75 hover:bg-[#0C0E13] border border-[#2C303A] flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 ${
                isFavorite ? "fill-[#F87171] text-[#F87171]" : "text-[#A1A1AA]"
              }`}
            />
          </button>
        )}
      </div>

      {/* Card Body (16px padding) */}
      <div className="p-4 flex flex-col justify-between flex-1 gap-3">
        <h3 className="font-display text-[15px] sm:text-base font-semibold text-white leading-snug line-clamp-2 group-hover:text-[#C1FA38] transition-colors duration-200">
          {activity.title}
        </h3>

        {/* Metadata + Circular Play Button */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A1A1AA] min-w-0">
            <span className="inline-flex items-center gap-1 text-white font-mono font-medium">
              <Star className="w-3.5 h-3.5 fill-[#FBBF24] text-[#FBBF24] shrink-0" />
              {activity.rating ? activity.rating.toFixed(1) : "New"}
            </span>

            <span className="inline-flex items-center gap-1 shrink-0">
              <Clock className="w-3.5 h-3.5 text-[#A1A1AA]" />
              {activity.estimatedTime}
            </span>

            <span className="font-mono font-semibold text-[#C1FA38] shrink-0">
              {activity.points ? "+" + activity.points + " XP" : "Casual"}
            </span>
          </div>

          <span
            aria-hidden="true"
            className="w-10 h-10 rounded-full bg-[#20232C] border border-[#2C303A] text-white group-hover:bg-[#C1FA38] group-hover:border-[#C1FA38] group-hover:text-[#0C0E13] flex items-center justify-center shrink-0 transition-all duration-200 ease-out"
          >
            <Play className="w-4 h-4 fill-current translate-x-[1px] group-hover:scale-110 transition-transform duration-200" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function ActivityCardSkeleton() {
  return (
    <div className="h-full flex flex-col rounded-[16px] overflow-hidden bg-[#181B23] border border-[#2C303A] animate-pulse">
      <div className="aspect-video w-full bg-[#20232C]" />
      <div className="p-4 flex flex-col justify-between flex-1 gap-4">
        <div className="h-5 w-4/5 rounded-lg bg-[#20232C]" />
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-4 w-10 rounded bg-[#20232C]" />
            <div className="h-4 w-12 rounded bg-[#20232C]" />
            <div className="h-4 w-12 rounded bg-[#20232C]" />
          </div>
          <div className="w-10 h-10 rounded-full bg-[#20232C]" />
        </div>
      </div>
    </div>
  );
}
