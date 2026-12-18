"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Dices, History, Search, Sparkles, X } from "lucide-react";
import { motion } from "framer-motion";
import { getActivityImage } from "@/lib/activityImages";
import { sound } from "@/lib/audio";
import {
  readPlayHistory,
  readRecentSearches,
  saveRecentSearch,
} from "@/lib/playHistory";
import type { HomeCatalogItem } from "@/app/page";

const ROTATING_PLACEHOLDERS = [
  "Search Sudoku, Connect 4, Wordle…",
  "Try Reaction Test, Aim Trainer, or Stack Tower…",
  "Find 2-player rooms or daily trivia quizzes…",
  "Jump into Hangman or Alien Escape…",
];

export const QUICK_FILTER_OPTIONS = [
  { id: "all", label: "All Games" },
  { id: "multiplayer", label: "Multiplayer" },
  { id: "arcade", label: "Arcade" },
  { id: "puzzle", label: "Puzzle" },
  { id: "word", label: "Word Games" },
  { id: "quiz", label: "Trivia" },
  { id: "strategy", label: "Strategy" },
  { id: "creative", label: "Creative" },
] as const;

export type QuickFilterId = (typeof QUICK_FILTER_OPTIONS)[number]["id"];

interface GameSearchProps {
  activities: HomeCatalogItem[];
  activeFilter: QuickFilterId;
  onFilterChange: (id: QuickFilterId) => void;
}

export function GameSearch({
  activities,
  activeFilter,
  onFilterChange,
}: GameSearchProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => readRecentSearches());
  const [recentPlayedSlugs] = useState<string[]>(() =>
    readPlayHistory()
      .map((s) => s.slug)
      .filter((v, i, a) => a.indexOf(v) === i)
      .slice(0, 4)
  );

  // Rotate placeholder hint subtly while idle
  useEffect(() => {
    if (query) return;
    const id = setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % ROTATING_PLACEHOLDERS.length);
    }, 3600);
    return () => clearInterval(id);
  }, [query]);

  // Ctrl+K / Cmd+K & "/" shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setFocused(true);
      } else if (
        e.key === "/" &&
        !target?.closest("input,textarea,select,[contenteditable]")
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        setFocused(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close popover on outside click
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return activities
      .filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q) ||
          g.categoryLabel.toLowerCase().includes(q) ||
          g.slug.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [activities, query]);

  const recentPlayedGames = useMemo(() => {
    const map = new Map(activities.map((a) => [a.slug, a]));
    return recentPlayedSlugs
      .map((s) => map.get(s))
      .filter((x): x is HomeCatalogItem => Boolean(x));
  }, [activities, recentPlayedSlugs]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeSuggestionIdx >= 0 && suggestions[activeSuggestionIdx]) {
      const picked = suggestions[activeSuggestionIdx];
      sound.playClick();
      setRecentSearches(saveRecentSearch(picked.title));
      setFocused(false);
      router.push(picked.playUrl);
      return;
    }

    const q = query.trim();
    sound.playClick();
    if (q) setRecentSearches(saveRecentSearch(q));
    setFocused(false);
    router.push(q ? `/experiences?search=${encodeURIComponent(q)}` : "/experiences");
  };

  const handleRandomLaunch = () => {
    if (activities.length === 0) return;
    sound.playClick();
    const pick = activities[Math.floor(Math.random() * activities.length)];
    router.push(pick.playUrl);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!focused) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveSuggestionIdx((i) => Math.min(suggestions.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveSuggestionIdx((i) => Math.max(-1, i - 1));
    } else if (e.key === "Escape") {
      setFocused(false);
      inputRef.current?.blur();
    }
  };

  const showPopover =
    focused &&
    (query.trim().length > 0 || recentSearches.length > 0 || recentPlayedGames.length > 0);

  return (
    <section
      aria-label="Search and quick filters"
      className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-4"
    >
      <div ref={containerRef} className="relative max-w-4xl mx-auto">
        <form
          onSubmit={handleSubmit}
          className={`flex items-center gap-2 rounded-2xl bg-[#141821] border transition-colors p-1.5 pl-3.5 shadow-sm ${
            focused ? "border-[#B8F13B]" : "border-[#272D39]"
          }`}
        >
          <Search className="w-4 h-4 text-[#B8F13B] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded={showPopover}
            aria-controls="home-search-suggestions"
            aria-label="Search games"
            value={query}
            onFocus={() => setFocused(true)}
            onKeyDown={handleInputKeyDown}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveSuggestionIdx(-1);
              setFocused(true);
            }}
            placeholder={ROTATING_PLACEHOLDERS[placeholderIdx]}
            className="flex-1 min-w-0 h-10 bg-transparent text-sm text-[#F5F7FA] placeholder:text-[#8993A5] focus:outline-none"
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveSuggestionIdx(-1);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[#A5ADBD] hover:text-white hover:bg-[#1B202C] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded-lg border border-[#272D39] bg-[#0E1118] px-2 py-1 font-mono text-[11px] font-semibold text-[#8993A5]">
            Ctrl K
          </kbd>

          <button
            type="button"
            onClick={handleRandomLaunch}
            title="Play Random Game"
            className="h-10 px-3 rounded-xl bg-[#1B202C] hover:bg-[#272D39] border border-[#272D39] text-xs font-bold text-[#F5F7FA] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Dices className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" />
            <span className="hidden sm:inline">Random</span>
          </button>

          <button
            type="submit"
            className="h-10 px-4 rounded-xl bg-[#B8F13B] hover:bg-[#CCFF55] text-[#090B10] text-xs font-extrabold cursor-pointer transition-colors"
          >
            Go
          </button>
        </form>

        {/* Instant Suggestions & Local History Dropdown */}
        {showPopover && (
          <div
            id="home-search-suggestions"
            role="listbox"
            className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 rounded-2xl border border-[#272D39] bg-[#141821] shadow-2xl p-3 space-y-3"
          >
            {query.trim().length > 0 ? (
              suggestions.length > 0 ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#8993A5]">
                    <span>Instant Matches</span>
                    <Link
                      href={`/experiences?search=${encodeURIComponent(query.trim())}`}
                      onClick={() => setFocused(false)}
                      className="text-[#B8F13B] hover:underline normal-case font-semibold"
                    >
                      View all in /experiences →
                    </Link>
                  </div>
                  {suggestions.map((game, idx) => {
                    const highlighted = idx === activeSuggestionIdx;
                    return (
                      <Link
                        key={game.slug}
                        href={game.playUrl}
                        role="option"
                        aria-selected={highlighted}
                        onClick={() => {
                          sound.playClick();
                          setRecentSearches(saveRecentSearch(game.title));
                          setFocused(false);
                        }}
                        className={`flex items-center gap-3 p-2 rounded-xl transition-colors ${
                          highlighted ? "bg-[#1B202C] ring-1 ring-[#B8F13B]/60" : "hover:bg-[#1B202C]"
                        }`}
                      >
                        <div className="relative w-14 aspect-video rounded-lg overflow-hidden bg-[#0E1118] shrink-0">
                          <Image
                            src={getActivityImage(game)}
                            alt={game.title}
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[#F5F7FA] truncate">{game.title}</p>
                          <p className="text-xs text-[#8993A5] truncate">{game.description}</p>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-[#0E1118] border border-[#272D39] text-[11px] font-semibold text-[#A5ADBD] shrink-0">
                          {game.categoryLabel}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="px-3 py-4 text-center text-sm text-[#A5ADBD]">
                  No quick matches for &ldquo;{query.trim()}&rdquo;. Press Enter to browse{" "}
                  <Link href="/experiences" className="text-[#B8F13B] font-semibold hover:underline">
                    all games
                  </Link>
                  .
                </div>
              )
            ) : (
              <div className="space-y-3 p-1">
                {recentSearches.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8993A5]">
                      <History className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Recent Searches</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setQuery(term)}
                          className="px-3 py-1.5 rounded-lg bg-[#1B202C] hover:bg-[#272D39] border border-[#272D39] text-xs font-semibold text-[#F5F7FA] cursor-pointer"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {recentPlayedGames.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8993A5]">
                      <Sparkles className="w-3.5 h-3.5 text-[#B8F13B]" aria-hidden="true" />
                      <span>Recent Games</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {recentPlayedGames.map((game) => (
                        <Link
                          key={`hist-${game.slug}`}
                          href={game.playUrl}
                          onClick={() => setFocused(false)}
                          className="flex items-center gap-2.5 p-2 rounded-xl bg-[#0E1118] hover:bg-[#1B202C] border border-[#272D39] transition-colors"
                        >
                          <div className="relative w-12 aspect-video rounded-md overflow-hidden shrink-0">
                            <Image
                              src={getActivityImage(game)}
                              alt={game.title}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{game.title}</p>
                            <p className="text-[10px] text-[#8993A5]">{game.categoryLabel}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Animated Quick Filter Chips */}
      <div
        role="tablist"
        aria-label="Quick game category filters"
        className="flex items-center justify-start md:justify-center gap-2 overflow-x-auto pb-1 scrollbar-none"
      >
        {QUICK_FILTER_OPTIONS.map((opt) => {
          const active = activeFilter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                sound.playClick();
                onFilterChange(opt.id);
              }}
              className={`relative shrink-0 h-10 px-4 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                active
                  ? "text-[#090B10]"
                  : "bg-[#141821] text-[#A5ADBD] border border-[#272D39] hover:text-white hover:border-[#3A4355]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="home-quick-filter-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-[#B8F13B]"
                />
              )}
              <span className="relative z-10">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
