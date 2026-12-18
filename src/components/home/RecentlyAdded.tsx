"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { GameCard } from "@/components/games/GameCard";
import type { HomeCatalogItem } from "@/app/page";

interface RecentlyAddedProps {
  games: HomeCatalogItem[];
  favorites: string[];
  onFavoriteToggle: (slug: string, e: React.MouseEvent) => void;
}

export function RecentlyAdded({
  games,
  favorites,
  onFavoriteToggle,
}: RecentlyAddedProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);

  if (games.length === 0) return null;

  const updateProgress = () => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) {
      setProgress(100);
      return;
    }
    setProgress(Math.min(100, Math.max(0, Math.round((el.scrollLeft / maxScroll) * 100))));
  };

  const scrollByCard = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const delta = Math.max(280, Math.round(el.clientWidth * 0.72)) * dir;
    el.scrollBy({ left: delta, behavior: "smooth" });
  };

  return (
    <section
      aria-labelledby="recently-added-heading"
      className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Just Landed</span>
          </div>
          <h2
            id="recently-added-heading"
            className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F5F7FA]"
          >
            Fresh Games. New Challenges.
          </h2>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            aria-label="Previous fresh games"
            className="w-10 h-10 rounded-xl bg-[#141821] hover:bg-[#1B202C] border border-[#272D39] text-[#F5F7FA] flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label="Next fresh games"
            className="w-10 h-10 rounded-xl bg-[#141821] hover:bg-[#1B202C] border border-[#272D39] text-[#F5F7FA] flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <Link
            href="/experiences"
            className="h-10 px-3.5 rounded-xl bg-[#141821] hover:bg-[#1B202C] border border-[#272D39] text-xs font-bold text-[#B8F13B] inline-flex items-center gap-1.5 transition-colors"
          >
            <span>See All</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Horizontal Touch Swipe / Snap Track */}
      <div
        ref={trackRef}
        onScroll={updateProgress}
        className="flex gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory pb-2 scrollbar-none"
      >
        {games.map((game) => (
          <div
            key={`fresh-${game.slug}`}
            className="snap-start shrink-0 w-[260px] sm:w-[290px] lg:w-[305px]"
          >
            <GameCard
              game={game}
              categoryLabel={game.categoryLabel}
              ctaLabel="Play Now"
              badge="NEW"
              isFavorite={favorites.includes(game.slug)}
              onFavoriteToggle={onFavoriteToggle}
              className="h-full"
            />
          </div>
        ))}
      </div>

      {/* Subtle Scroll Progress Indicator */}
      <div className="h-1 w-full rounded-full bg-[#141821] overflow-hidden border border-[#272D39]/50">
        <div
          className="h-full rounded-full bg-[#B8F13B] transition-[width] duration-150"
          style={{ width: `${Math.max(18, progress)}%` }}
        />
      </div>
    </section>
  );
}
