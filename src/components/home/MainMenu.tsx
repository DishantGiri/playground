"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Brain,
  CalendarCheck,
  Compass,
  Crown,
  Gamepad2,
  HelpCircle,
  Palette,
  Play,
  Sparkles,
  Type,
  Users,
} from "lucide-react";
import { sound } from "@/lib/audio";
import { JoinRoomDialog } from "@/components/multiplayer/JoinRoomDialog";
import { GameCard } from "@/components/games/GameCard";
import { CATEGORY_LIST, getGamesByCategory } from "@/lib/categoryCatalog";
import { getActivityImage } from "@/lib/activityImages";
import { readLastPlayedGame } from "@/lib/playHistory";
import { GamingHero } from "./GamingHero";
import { GameSearch, type QuickFilterId } from "./GameSearch";
import { PopularGames } from "./PopularGames";
import { CategoryCard } from "./CategoryCard";
import { RecentlyAdded } from "./RecentlyAdded";
import { MultiplayerBanner } from "./MultiplayerBanner";
import { YourGamingJourney } from "./YourGamingJourney";
import { HowItWorks } from "./HowItWorks";
import { FAQAccordion } from "./FAQAccordion";
import { GamingCTA } from "./GamingCTA";
import type { HomeCatalogItem } from "@/app/page";

const POPULAR_SLUGS = [
  "sudoku",
  "connect-4",
  "dots-and-boxes",
  "daily-word-guess",
  "guess-the-country",
  "reaction-test",
  "memory-game",
  "typing-test",
  "hangman",
];

interface MainMenuProps {
  activities: HomeCatalogItem[];
  recentSlugs?: string[];
}

export function MainMenu({ activities, recentSlugs = [] }: MainMenuProps) {
  const [joinOpen, setJoinOpen] = useState(false);
  const [quickFilter, setQuickFilter] = useState<QuickFilterId>("all");
  const [favorites, setFavorites] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const savedFavs = localStorage.getItem("bored_fav_games");
      return savedFavs ? JSON.parse(savedFavs) : [];
    } catch {
      return [];
    }
  });
  const [lastGameSlug, setLastGameSlug] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      const last = readLastPlayedGame();
      if (last?.slug) setLastGameSlug(last.slug);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const bySlug = useMemo(() => {
    const map = new Map<string, HomeCatalogItem>();
    for (const act of activities) {
      map.set(act.slug, act);
    }
    return map;
  }, [activities]);

  const continueGame = lastGameSlug ? bySlug.get(lastGameSlug) ?? null : null;

  const categorySlugSets = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const cat of CATEGORY_LIST) {
      map.set(cat.slug, new Set(getGamesByCategory(cat.slug).map((g) => g.slug)));
    }
    return map;
  }, []);

  const popularGames = useMemo(() => {
    const selected: HomeCatalogItem[] = [];
    for (const slug of POPULAR_SLUGS) {
      const hit = bySlug.get(slug);
      if (hit) selected.push(hit);
    }
    if (selected.length < 9) {
      for (const act of [...activities].sort((a, b) => b.playCount - a.playCount)) {
        if (selected.length >= 9) break;
        if (!selected.some((s) => s.slug === act.slug)) selected.push(act);
      }
    }
    return selected.slice(0, 9);
  }, [activities, bySlug]);

  const recentGames = useMemo(() => {
    const selected = recentSlugs
      .map((slug) => bySlug.get(slug))
      .filter((item): item is HomeCatalogItem => Boolean(item));
    if (selected.length < 8) {
      for (const act of activities) {
        if (selected.length >= 8) break;
        if (!selected.some((s) => s.slug === act.slug)) selected.push(act);
      }
    }
    return selected.slice(0, 8);
  }, [recentSlugs, activities, bySlug]);

  const quickFilteredGames = useMemo(() => {
    if (quickFilter === "all") return [];
    const set = categorySlugSets.get(quickFilter);
    return activities.filter((a) => set?.has(a.slug)).slice(0, 8);
  }, [activities, categorySlugSets, quickFilter]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of CATEGORY_LIST) {
      counts[cat.slug] = categorySlugSets.get(cat.slug)?.size ?? 0;
    }
    return counts;
  }, [categorySlugSets]);

  const toggleFavorite = (slug: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    sound.playClick();
    const updated = favorites.includes(slug)
      ? favorites.filter((s) => s !== slug)
      : [...favorites, slug];
    setFavorites(updated);
    try {
      localStorage.setItem("bored_fav_games", JSON.stringify(updated));
    } catch {}
  };

  return (
    <div className="w-full min-w-0 bg-[#090B10] text-[#F5F7FA] space-y-12 sm:space-y-16 pb-10">
      {/* 02. Gaming Hero */}
      <GamingHero activities={activities} />

      {/* 03. Search and Quick Filters */}
      <div className="space-y-6">
        <GameSearch
          activities={activities}
          activeFilter={quickFilter}
          onFilterChange={setQuickFilter}
        />

        {quickFilter !== "all" && quickFilteredGames.length > 0 && (
          <section
            aria-label="Filtered games preview"
            className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-xl font-bold text-[#F5F7FA] capitalize">
                {quickFilter === "word" ? "Word Games" : quickFilter === "quiz" ? "Trivia & Quizzes" : `${quickFilter} Games`}
              </h2>
              <Link
                href={`/experiences?category=${quickFilter}`}
                className="text-xs sm:text-sm font-bold text-[#B8F13B] hover:underline inline-flex items-center gap-1"
              >
                <span>See all in /experiences</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {quickFilteredGames.map((game) => (
                <GameCard
                  key={`qf-${game.slug}`}
                  game={game}
                  categoryLabel={game.categoryLabel}
                  ctaLabel="Play Now"
                  isFavorite={favorites.includes(game.slug)}
                  onFavoriteToggle={toggleFavorite}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* 04. Continue Playing (only shown when real browser history exists) */}
      {continueGame && (
        <section
          aria-labelledby="continue-playing-heading"
          className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="rounded-[20px] border border-[#272D39] bg-[#141821] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative w-24 aspect-video rounded-xl overflow-hidden bg-[#0E1118] border border-[#272D39] shrink-0">
                <Image
                  src={getActivityImage(continueGame)}
                  alt={continueGame.title}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#B8F13B]">
                  Continue Playing
                </p>
                <h2
                  id="continue-playing-heading"
                  className="font-heading text-lg font-bold text-[#F5F7FA] truncate"
                >
                  {continueGame.title}
                </h2>
                <p className="text-xs text-[#8993A5] truncate">{continueGame.categoryLabel}</p>
              </div>
            </div>

            <Link
              href={continueGame.playUrl}
              onClick={() => sound.playClick()}
              className="h-11 px-5 rounded-[14px] bg-[#B8F13B] hover:bg-[#CCFF55] text-[#090B10] font-heading text-sm font-extrabold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Resume Game</span>
            </Link>
          </div>
        </section>
      )}

      {/* 05. Popular Games */}
      <PopularGames
        games={popularGames}
        favorites={favorites}
        onFavoriteToggle={toggleFavorite}
      />

      {/* 06. Illustrated Game Categories */}
      <section
        aria-labelledby="categories-heading"
        className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5"
      >
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8B5CF6]">
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Play By Genre</span>
            </div>
            <h2
              id="categories-heading"
              className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F5F7FA]"
            >
              Browse by Category
            </h2>
          </div>

          <Link
            href="/experiences"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#B8F13B] hover:underline shrink-0"
          >
            <span>All Categories</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3.5 sm:gap-4">
          {CATEGORY_LIST.map((cat) => (
            <CategoryCard
              key={cat.slug}
              slug={cat.slug}
              name={cat.name}
              count={categoryCounts[cat.slug] ?? 0}
            />
          ))}
        </div>
      </section>

      {/* 07. Recently Added Games Carousel */}
      <RecentlyAdded
        games={recentGames}
        favorites={favorites}
        onFavoriteToggle={toggleFavorite}
      />

      {/* 08. Multiplayer Feature Banner */}
      <MultiplayerBanner onOpenJoin={() => setJoinOpen(true)} />

      {/* 09. Daily Challenges Spotlight */}
      <section
        aria-labelledby="daily-spotlight-heading"
        className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="rounded-[24px] border border-[#272D39] bg-[#141821] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#1B202C] border border-[#FBBF24]/30 flex items-center justify-center shrink-0">
              <Image
                src="/images/daily-chest.webp"
                alt="Daily Challenge treasure reward chest"
                width={64}
                height={64}
                className="w-12 h-12 sm:w-14 sm:h-14 object-contain"
              />
            </div>
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
                <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Daily Challenge</span>
              </div>
              <h2
                id="daily-spotlight-heading"
                className="font-heading text-xl sm:text-2xl font-extrabold text-[#F5F7FA]"
              >
                Keep Your Daily Streak Alive
              </h2>
              <p className="text-sm text-[#A5ADBD] max-w-xl">
                Complete today&apos;s featured browser challenges before the daily reset to grow
                your streak and earn bonus XP multipliers.
              </p>
            </div>
          </div>

          <Link
            href="/daily"
            className="h-11 px-5 rounded-[14px] bg-[#1B202C] hover:bg-[#B8F13B] border border-[#272D39] hover:border-[#B8F13B] text-[#F5F7FA] hover:text-[#090B10] font-heading text-sm font-extrabold inline-flex items-center gap-2 shrink-0 transition-colors"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Open Daily Challenges</span>
          </Link>
        </div>
      </section>

      {/* 10. Your Gaming Journey */}
      <YourGamingJourney />

      {/* 11. How It Works */}
      <HowItWorks />

      {/* 12. Instant Browser Arcade Directory & Overview */}
      <section
        aria-labelledby="seo-overview-heading"
        className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="rounded-[24px] border border-[#272D39] bg-[#141821] p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1B202C] border border-[#272D39] text-xs font-bold text-[#B8F13B]">
              <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Instant Web Arcade</span>
            </div>

            <h2
              id="seo-overview-heading"
              className="font-heading text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#F5F7FA] leading-tight"
            >
              Free Instant Play Browser Games on Bored?
            </h2>

            <p className="text-sm text-[#A5ADBD] leading-relaxed">
              Jump straight into free arcade reflex games, 9x9 Sudoku puzzles, 5-letter word
              challenges, trivia quizzes, and live two-player matches with friends using 4-digit
              room codes—all right inside your desktop or mobile browser.
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs font-semibold text-[#CBD5E1]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B8F13B]" aria-hidden="true" />
                Zero downloads
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE]" aria-hidden="true" />
                4-digit room codes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6]" aria-hidden="true" />
                Desktop &amp; mobile ready
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {CATEGORY_LIST.map((cat) => {
              const Icon =
                cat.slug === "arcade"
                  ? Gamepad2
                  : cat.slug === "puzzle"
                    ? Brain
                    : cat.slug === "word"
                      ? Type
                      : cat.slug === "quiz"
                        ? HelpCircle
                        : cat.slug === "strategy"
                          ? Crown
                          : cat.slug === "multiplayer"
                            ? Users
                            : Palette;
              const accent =
                cat.slug === "arcade"
                  ? "text-[#38BDF8]"
                  : cat.slug === "puzzle"
                    ? "text-[#A78BFA]"
                    : cat.slug === "word"
                      ? "text-[#22D3EE]"
                      : cat.slug === "quiz"
                        ? "text-[#FBBF24]"
                        : cat.slug === "strategy"
                          ? "text-[#818CF8]"
                          : cat.slug === "multiplayer"
                            ? "text-[#B8F13B]"
                            : "text-[#FB7185]";
              const count = categoryCounts[cat.slug] ?? 0;

              return (
                <Link
                  key={`seo-${cat.slug}`}
                  href={`/games/${cat.slug}`}
                  onClick={() => sound.playClick()}
                  className="group rounded-2xl bg-[#0E1118] hover:bg-[#1B202C] border border-[#272D39] hover:border-[#B8F13B]/45 p-3.5 flex flex-col justify-between gap-2.5 min-h-[88px] transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-8 h-8 rounded-xl bg-[#141821] border border-[#272D39] flex items-center justify-center ${accent}`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <ArrowRight
                      className="w-3.5 h-3.5 text-[#64748B] group-hover:text-[#B8F13B] group-hover:translate-x-0.5 transition-all"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-[13px] font-bold text-[#F5F7FA] group-hover:text-[#B8F13B] truncate transition-colors">
                      {cat.shortLabel}
                    </div>
                    <div className="font-mono text-[11px] text-[#8993A5]">{count} games</div>
                  </div>
                </Link>
              );
            })}

            <Link
              href="/experiences"
              onClick={() => sound.playClick()}
              className="group rounded-2xl bg-[#B8F13B]/10 hover:bg-[#B8F13B]/18 border border-[#B8F13B]/35 hover:border-[#B8F13B] p-3.5 flex flex-col justify-between gap-2.5 min-h-[88px] transition-all"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="w-8 h-8 rounded-xl bg-[#B8F13B] text-[#090B10] flex items-center justify-center">
                  <Compass className="w-4 h-4" aria-hidden="true" />
                </span>
                <ArrowRight
                  className="w-3.5 h-3.5 text-[#B8F13B] group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-[13px] font-extrabold text-[#B8F13B] truncate">
                  Explore All
                </div>
                <div className="font-mono text-[11px] text-[#D9F99D]">
                  {activities.length} total
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 13. Interactive FAQ Accordion */}
      <FAQAccordion />

      {/* 14. Final Play Now Banner */}
      <GamingCTA activities={activities} />

      {/* Existing 4-digit Join Room Modal */}
      <JoinRoomDialog isOpen={joinOpen} onClose={() => setJoinOpen(false)} />
    </div>
  );
}
