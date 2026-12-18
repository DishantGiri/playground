"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowDownUp,
  Dices,
  Gamepad2,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { GameCard } from "@/components/games/GameCard";
import { sound } from "@/lib/audio";
import type { CatalogItem, CategorySlug } from "@/lib/categoryCatalog";

export interface ExperienceItem extends CatalogItem {
  primaryCategory: CategorySlug;
  categoryLabel: string;
  categoriesMatched: CategorySlug[];
}

interface CategoryFilterOption {
  slug: "all" | CategorySlug;
  label: string;
  count: number;
}

type SortKey = "featured" | "popular" | "az" | "za" | "quick" | "easy";

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "featured", label: "Featured Order" },
  { value: "popular", label: "Most Played" },
  { value: "az", label: "Title: A to Z" },
  { value: "za", label: "Title: Z to A" },
  { value: "quick", label: "Shortest Time" },
  { value: "easy", label: "Easiest First" },
];

function parseMinutes(estimatedTime: string): number {
  const match = estimatedTime.match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : 5;
}

function difficultyRank(diff: string): number {
  const upper = diff.toUpperCase();
  if (upper === "EASY") return 1;
  if (upper === "MEDIUM") return 2;
  if (upper === "HARD") return 3;
  return 4;
}

interface ExperiencesClientProps {
  games: ExperienceItem[];
  categoryOptions: CategoryFilterOption[];
}

export function ExperiencesClient({ games, categoryOptions }: ExperiencesClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchRef = useRef<HTMLInputElement | null>(null);

  const validCatSet = useMemo(
    () => new Set<string>(categoryOptions.map((c) => c.slug)),
    [categoryOptions]
  );

  const initialCat = searchParams.get("category") || "all";
  const initialSort = (searchParams.get("sort") as SortKey) || "featured";
  const initialSearch = searchParams.get("search") || "";

  const [category, setCategory] = useState<"all" | CategorySlug>(
    validCatSet.has(initialCat) ? (initialCat as "all" | CategorySlug) : "all"
  );
  const [sort, setSort] = useState<SortKey>(
    SORT_OPTIONS.some((o) => o.value === initialSort) ? initialSort : "featured"
  );
  const [search, setSearch] = useState(initialSearch);
  const [favorites, setFavorites] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem("bored_fav_games");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const params = new URLSearchParams();
    if (category !== "all") params.set("category", category);
    if (sort !== "featured") params.set("sort", sort);
    if (search.trim()) params.set("search", search.trim());
    const qs = params.toString();
    router.replace(qs ? `/experiences?${qs}` : "/experiences", { scroll: false });
  }, [category, sort, search, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (
        e.key === "/" &&
        !target?.closest("input,textarea,select,[contenteditable]")
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const resetFilters = useCallback(() => {
    sound.playClick();
    setCategory("all");
    setSort("featured");
    setSearch("");
  }, []);

  const toggleFavorite = useCallback((slug: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    sound.playClick();
    setFavorites((prev) => {
      const updated = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      try {
        localStorage.setItem("bored_fav_games", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = games.filter((game) => {
      if (category !== "all" && !game.categoriesMatched.includes(category)) {
        return false;
      }
      if (!q) return true;
      return (
        game.title.toLowerCase().includes(q) ||
        game.description.toLowerCase().includes(q) ||
        game.categoryLabel.toLowerCase().includes(q) ||
        game.category.toLowerCase().includes(q) ||
        game.slug.toLowerCase().includes(q)
      );
    });

    if (sort === "featured") return list;
    const sorted = [...list];
    if (sort === "popular") {
      sorted.sort((a, b) => b.playCount - a.playCount || a.title.localeCompare(b.title));
    } else if (sort === "az") {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sort === "za") {
      sorted.sort((a, b) => b.title.localeCompare(a.title));
    } else if (sort === "quick") {
      sorted.sort((a, b) => parseMinutes(a.estimatedTime) - parseMinutes(b.estimatedTime));
    } else if (sort === "easy") {
      sorted.sort((a, b) => difficultyRank(a.difficulty) - difficultyRank(b.difficulty));
    }
    return sorted;
  }, [games, category, search, sort]);

  const handleRandomPick = () => {
    const source = filteredGames.length > 0 ? filteredGames : games;
    if (source.length === 0) return;
    sound.playClick();
    const pick = source[Math.floor(Math.random() * source.length)];
    router.push(pick.playUrl);
  };

  const hasActiveFilters = category !== "all" || sort !== "featured" || search.trim().length > 0;

  return (
    <div className="min-h-[calc(100dvh-4rem)] w-full bg-[#090B10] text-[#F5F7FA]">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B8F13B]">
              <Gamepad2 className="w-4 h-4" aria-hidden="true" />
              <span>Full Game Discovery</span>
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#F5F7FA]">
              Discover Every Game
            </h1>
            <p className="text-sm sm:text-base text-[#A5ADBD]">
              Explore all {games.length} instant-play browser games, puzzles, word challenges,
              quizzes, and multiplayer rooms.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleRandomPick}
              className="h-11 px-4 rounded-[14px] bg-[#1B202C] hover:bg-[#272D39] border border-[#22D3EE]/35 text-[#22D3EE] font-heading text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Dices className="w-4 h-4" aria-hidden="true" />
              <span>Surprise Me</span>
            </button>
            <Link
              href="/multiplayer"
              className="h-11 px-4 rounded-[14px] bg-[#B8F13B] hover:bg-[#CCFF55] text-[#090B10] font-heading text-sm font-extrabold inline-flex items-center gap-2 transition-colors"
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Play with Friends</span>
            </Link>
            <Link
              href="/daily"
              className="h-11 px-4 rounded-[14px] border border-[#272D39] bg-[#141821] hover:bg-[#1B202C] text-[#F5F7FA] font-heading text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#B8F13B]" aria-hidden="true" />
              <span>Daily</span>
            </Link>
          </div>
        </header>

        {/* Search & Animated Category Filter Toolbar */}
        <section
          aria-label="Search and filter games"
          className="rounded-[20px] border border-[#272D39] bg-[#0E1118] p-4 space-y-4"
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B8F13B]"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search games by title, description, or category…"
                aria-label="Search games"
                className="w-full h-12 rounded-xl border border-[#272D39] bg-[#141821] pl-10 pr-24 text-sm text-[#F5F7FA] placeholder:text-[#8993A5] focus:outline-none focus:border-[#B8F13B] transition-colors"
              />
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#A5ADBD] hover:text-white hover:bg-[#1B202C] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <kbd className="hidden sm:inline-flex items-center rounded-md border border-[#272D39] bg-[#090B10] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#8993A5]">
                  Ctrl K
                </kbd>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="experiences-sort" className="sr-only">
                Sort games
              </label>
              <div className="relative flex items-center">
                <ArrowDownUp
                  className="pointer-events-none absolute left-3 w-4 h-4 text-[#B8F13B]"
                  aria-hidden="true"
                />
                <select
                  id="experiences-sort"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  className="h-12 rounded-xl border border-[#272D39] bg-[#141821] pl-9 pr-8 text-sm font-semibold text-[#F5F7FA] focus:outline-none focus:border-[#B8F13B] cursor-pointer"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="h-12 px-4 rounded-xl border border-[#F87171]/35 bg-[#F87171]/10 hover:bg-[#F87171]/20 text-xs font-bold text-[#FCA5A5] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Filter by category"
            className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none"
          >
            {categoryOptions.map((opt) => {
              const active = category === opt.slug;
              return (
                <button
                  key={opt.slug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    sound.playClick();
                    setCategory(opt.slug);
                  }}
                  className={`relative shrink-0 h-10 px-3.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    active
                      ? "text-[#090B10]"
                      : "bg-[#141821] text-[#A5ADBD] border border-[#272D39] hover:text-white hover:border-[#3A4355]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="experiences-cat-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-[#B8F13B]"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                  <span
                    className={`relative z-10 font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded-md ${
                      active ? "bg-[#090B10]/15 text-[#090B10]" : "bg-[#0E1118] text-[#8993A5]"
                    }`}
                  >
                    {opt.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Count Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#A5ADBD]">
          <p>
            Showing <strong className="text-[#F5F7FA] font-mono tabular-nums">{filteredGames.length}</strong> of{" "}
            <strong className="text-[#F5F7FA] font-mono tabular-nums">{games.length}</strong> games
            {category !== "all" && (
              <>
                {" "}
                in{" "}
                <strong className="text-[#B8F13B]">
                  {categoryOptions.find((c) => c.slug === category)?.label}
                </strong>
              </>
            )}
            {search.trim() && (
              <>
                {" "}
                matching &ldquo;<strong className="text-white">{search.trim()}</strong>&rdquo;
              </>
            )}
          </p>

          {category !== "all" && (
            <Link
              href={`/games/${category}`}
              className="text-xs font-bold text-[#B8F13B] hover:underline"
            >
              Open {categoryOptions.find((c) => c.slug === category)?.label} Hub →
            </Link>
          )}
        </div>

        {/* Grid or Empty State */}
        {filteredGames.length > 0 ? (
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5">
            {filteredGames.map((game, idx) => (
              <GameCard
                key={game.slug}
                game={game}
                categoryLabel={game.categoryLabel}
                ctaLabel="Play Now"
                priority={idx < 10}
                isFavorite={favorites.includes(game.slug)}
                onFavoriteToggle={toggleFavorite}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-[24px] border border-[#272D39] bg-[#141821] px-6 py-14 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#1B202C] border border-[#272D39] flex items-center justify-center text-[#B8F13B]">
              <Search className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-heading text-xl font-bold text-[#F5F7FA]">
                No games matched your filter
              </h2>
              <p className="text-sm text-[#A5ADBD] max-w-md mx-auto">
                Try clearing your search or resetting filters to explore all {games.length} games on
                Bored?.
              </p>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-11 items-center gap-2 rounded-[14px] bg-[#B8F13B] hover:bg-[#CCFF55] px-5 text-sm font-extrabold text-[#090B10] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
