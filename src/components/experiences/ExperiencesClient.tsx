"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownUp,
  Gamepad2,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { DiscoveryGameCard } from "@/components/games/DiscoveryGameCard";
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

  // Sync URL query params cleanly when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    if (category !== "all") params.set("category", category);
    if (sort !== "featured") params.set("sort", sort);
    if (search.trim()) params.set("search", search.trim());
    const qs = params.toString();
    router.replace(qs ? `/experiences?${qs}` : "/experiences", { scroll: false });
  }, [category, sort, search, router]);

  // Press "/" to focus game search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !(e.target as HTMLElement)?.closest("input,textarea,select,[contenteditable]")
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const resetFilters = useCallback(() => {
    setCategory("all");
    setSort("featured");
    setSearch("");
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

  const hasActiveFilters = category !== "all" || sort !== "featured" || search.trim().length > 0;

  return (
    <div className="min-h-[calc(100dvh-4rem)] w-full bg-[#090B10] text-[#F8FAFC]">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Compact Discovery Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#BEF43E]">
              <Gamepad2 className="w-4 h-4" aria-hidden="true" />
              Full Browser Game Library
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white">
              Discover Every Game
            </h1>
            <p className="text-sm sm:text-base text-[#94A3B8]">
              Browse all {games.length} instant-play arcade games, brain puzzles, word challenges,
              quizzes, and multiplayer rooms—ready right in your browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/multiplayer"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] px-4 text-sm font-extrabold text-[#090B10] transition-colors"
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Play with Friends</span>
            </Link>
            <Link
              href="/daily"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#2A3140] bg-[#171B24] hover:bg-[#202632] px-4 text-sm font-semibold text-white transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#BEF43E]" aria-hidden="true" />
              <span>Daily Challenge</span>
            </Link>
          </div>
        </header>

        {/* Search & Sort Toolbar */}
        <section
          aria-label="Search and filter games"
          className="rounded-2xl border border-[#2A3140] bg-[#10131A] p-3.5 sm:p-4 space-y-3.5"
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search games by title, description, or category… (Press /)"
                aria-label="Search games"
                className="w-full h-12 rounded-xl border border-[#2A3140] bg-[#171B24] pl-10 pr-10 text-sm text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#BEF43E] transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#94A3B8] hover:text-white hover:bg-[#202632] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="experiences-sort" className="sr-only">
                Sort games
              </label>
              <div className="relative flex items-center">
                <ArrowDownUp
                  className="pointer-events-none absolute left-3 w-4 h-4 text-[#BEF43E]"
                  aria-hidden="true"
                />
                <select
                  id="experiences-sort"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  className="h-12 rounded-xl border border-[#2A3140] bg-[#171B24] pl-9 pr-8 text-sm font-semibold text-white focus:outline-none focus:border-[#BEF43E] cursor-pointer"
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

          {/* Category Filter Chips */}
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
                  onClick={() => setCategory(opt.slug)}
                  className={`shrink-0 h-10 px-3.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    active
                      ? "bg-[#BEF43E] text-[#090B10]"
                      : "bg-[#171B24] text-[#CBD5E1] border border-[#2A3140] hover:text-white hover:border-[#3E475B]"
                  }`}
                >
                  <span>{opt.label}</span>
                  <span
                    className={`font-mono text-[11px] px-1.5 py-0.5 rounded-md ${
                      active ? "bg-[#090B10]/15 text-[#090B10]" : "bg-[#10131A] text-[#94A3B8]"
                    }`}
                  >
                    {opt.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Result Count & Active Filter Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#94A3B8]">
          <p>
            Showing <strong className="text-white font-mono">{filteredGames.length}</strong> of{" "}
            <strong className="text-white font-mono">{games.length}</strong> games
            {category !== "all" && (
              <>
                {" "}
                in <strong className="text-[#BEF43E]">{categoryOptions.find((c) => c.slug === category)?.label}</strong>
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
              className="text-xs font-semibold text-[#BEF43E] hover:underline"
            >
              Open dedicated {categoryOptions.find((c) => c.slug === category)?.label} hub →
            </Link>
          )}
        </div>

        {/* Games Grid or Empty State */}
        {filteredGames.length > 0 ? (
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
            {filteredGames.map((game, idx) => (
              <DiscoveryGameCard
                key={game.slug}
                game={game}
                categoryLabel={game.categoryLabel}
                ctaLabel="Play Now"
                priority={idx < 8}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-[#2A3140] bg-[#171B24] px-6 py-14 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#202632] border border-[#2A3140] flex items-center justify-center text-[#BEF43E]">
              <Search className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-heading text-xl font-bold text-white">
                No games matched your filter
              </h2>
              <p className="text-sm text-[#94A3B8] max-w-md mx-auto">
                Try another search term or reset your category filter to view all {games.length}{" "}
                games available on Bored?.
              </p>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] px-5 text-sm font-extrabold text-[#090B10] cursor-pointer transition-colors"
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
