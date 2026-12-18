import React from "react";
import Link from "next/link";
import { ArrowRight, Flame } from "lucide-react";
import { GameCard } from "@/components/games/GameCard";
import type { HomeCatalogItem } from "@/app/page";

interface PopularGamesProps {
  games: HomeCatalogItem[];
  favorites: string[];
  onFavoriteToggle: (slug: string, e: React.MouseEvent) => void;
}

export function PopularGames({
  games,
  favorites,
  onFavoriteToggle,
}: PopularGamesProps) {
  if (games.length === 0) return null;

  return (
    <section
      aria-labelledby="popular-games-heading"
      className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5"
    >
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B8F13B]">
            <Flame className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Top Picks</span>
          </div>
          <h2
            id="popular-games-heading"
            className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F5F7FA]"
          >
            🔥 Popular Games
          </h2>
          <p className="text-sm text-[#A5ADBD]">
            The games everyone keeps coming back to.
          </p>
        </div>

        <Link
          href="/experiences?sort=popular"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#B8F13B] hover:text-[#CCFF55] hover:underline shrink-0"
        >
          <span>Explore All</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      {/* 1 Featured (2x2 on sm+) + 8 Cards = balanced flush across 2, 3, 4, and 6 col desktop */}
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 sm:gap-5">
        {games.map((game, idx) => (
          <GameCard
            key={`pop-${game.slug}`}
            game={game}
            categoryLabel={game.categoryLabel}
            ctaLabel="Play"
            featured={idx === 0}
            priority={idx < 4}
            isFavorite={favorites.includes(game.slug)}
            onFavoriteToggle={onFavoriteToggle}
            className={idx === 0 ? "min-[420px]:col-span-2 min-[420px]:row-span-2" : ""}
          />
        ))}
      </div>
    </section>
  );
}
