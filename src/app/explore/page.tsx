"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  SlidersHorizontal,
  Users,
  Plus,
  X,
  ChevronDown,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { ActivityCard, ActivityCardSkeleton } from "@/components/activities/ActivityCard";
import { AdSlot } from "@/components/ads/AdSlot";
import { JoinRoomDialog } from "@/components/multiplayer/JoinRoomDialog";
import { sound } from "@/lib/audio";
import {
  getClientId,
  getSavedAvatar,
  getSavedPlayerName,
  saveRoomSession,
} from "@/lib/playerIdentity";

const CATEGORIES = [
  { label: "All activities", value: "ALL" },
  { label: "Games", value: "GAME" },
  { label: "Quizzes", value: "QUIZ" },
  { label: "Jokes & Fun", value: "FUN" },
  { label: "Creative", value: "CREATIVE" },
  { label: "Random", value: "RANDOM" },
  { label: "Multiplayer", value: "MULTIPLAYER" },
];

const SORT_OPTIONS = [
  { label: "Trending", value: "trending" },
  { label: "Most Played", value: "most_played" },
  { label: "Highest Rated", value: "highest_rated" },
  { label: "Newest", value: "newest" },
];

const DIFFICULTY_OPTIONS = [
  { label: "All", value: "ALL" },
  { label: "Easy", value: "EASY" },
  { label: "Medium", value: "MEDIUM" },
  { label: "Hard", value: "HARD" },
];

const DURATION_OPTIONS = [
  { label: "Any length", value: "ALL" },
  { label: "Quick (≤ 2 min)", value: "quick" },
  { label: "Medium (3–5 min)", value: "medium" },
];

export default function ExplorePage() {
  return (
    <Suspense fallback={<ExploreSkeletonShell />}>
      <ExploreContent />
    </Suspense>
  );
}

function ExploreSkeletonShell() {
  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="h-11 w-56 rounded-xl bg-[#181B23] animate-pulse" />
      <div className="h-12 w-full rounded-xl bg-[#181B23] animate-pulse" />
      <div className="grid grid-cols-1 min-[375px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5">
        {Array.from({ length: 10 }).map((_, i) => (
          <ActivityCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [category, setCategory] = useState(searchParams.get("category") || "ALL");
  const [difficulty, setDifficulty] = useState(searchParams.get("difficulty") || "ALL");
  const [duration, setDuration] = useState(searchParams.get("duration") || "ALL");
  const [sort, setSort] = useState(searchParams.get("sort") || "trending");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const [createError, setCreateError] = useState("");

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const filterPopoverRef = useRef<HTMLDivElement | null>(null);

  // Debounce instant search input slightly to avoid redundant API bursts
  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search), 160);
    return () => clearTimeout(id);
  }, [search]);

  // Persist filters cleanly in URL query string
  useEffect(() => {
    const params = new URLSearchParams();
    if (category !== "ALL") params.set("category", category);
    if (difficulty !== "ALL") params.set("difficulty", difficulty);
    if (duration !== "ALL") params.set("duration", duration);
    if (sort !== "trending") params.set("sort", sort);
    if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());

    const qs = params.toString();
    const target = qs ? `/explore?${qs}` : "/explore";
    router.replace(target, { scroll: false });
  }, [category, difficulty, duration, sort, debouncedSearch, router]);

  // Keyboard shortcut "/" to focus search, Escape to close popover/blur
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/") {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
      } else if (e.key === "Escape") {
        setFiltersOpen(false);
        if (document.activeElement === searchInputRef.current) {
          searchInputRef.current?.blur();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close desktop popover on outside click
  useEffect(() => {
    if (!filtersOpen) return;
    const onClick = (e: MouseEvent) => {
      if (
        filterPopoverRef.current &&
        !filterPopoverRef.current.contains(e.target as Node)
      ) {
        setFiltersOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [filtersOpen]);

  // Fetch activities from backend API
  const fetchActivities = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (category !== "ALL") params.append("category", category);
      if (difficulty !== "ALL") params.append("difficulty", difficulty);
      if (duration !== "ALL") params.append("duration", duration);
      if (debouncedSearch.trim()) params.append("search", debouncedSearch.trim());
      if (sort) params.append("sort", sort);
      params.append("limit", "120");

      const res = await fetch(`/api/activities?${params.toString()}`);
      const data = await res.json();
      setActivities(data.activities || []);
    } catch (err) {
      console.error("Failed to fetch activities:", err);
    } finally {
      setLoading(false);
    }
  }, [category, difficulty, duration, sort, debouncedSearch]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  // Instant 1-click Create Room with sensible defaults -> opens multiplayer lobby
  const handleCreateRoom = async () => {
    if (isCreatingRoom) return;
    setIsCreatingRoom(true);
    setCreateError("");
    sound.playClick();

    const hostName = getSavedPlayerName() || "Player 1";
    try {
      const res = await fetch("/api/multiplayer/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameType: "dots-and-boxes",
          playerName: hostName,
          avatar: getSavedAvatar(),
          clientId: getClientId(),
          customOptions: { isPublic: true, lobbyMode: true },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.room) {
        setCreateError(data.error || "Could not create room. Please try again.");
        sound.playError();
        return;
      }

      saveRoomSession({
        roomCode: data.room.code,
        playerToken: data.playerToken,
        playerNumber: 1,
        savedAt: Date.now(),
      });
      router.push(`/room/${data.room.code}`);
    } catch {
      setCreateError("Network error creating room. Please try again.");
      sound.playError();
    } finally {
      setIsCreatingRoom(false);
    }
  };

  const clearAllFilters = () => {
    sound.playClick();
    setCategory("ALL");
    setDifficulty("ALL");
    setDuration("ALL");
    setSort("trending");
    setSearch("");
    setDebouncedSearch("");
    setFiltersOpen(false);
  };

  const activeFilterCount =
    (difficulty !== "ALL" ? 1 : 0) + (duration !== "ALL" ? 1 : 0);
  const hasAnyFilter =
    activeFilterCount > 0 || category !== "ALL" || Boolean(search.trim());

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
      {/* ================================================================= */}
      {/* 1. COMPACT HEADER: Heading + Multiplayer Room Actions             */}
      {/* ================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="w-1.5 h-7 rounded-full bg-[#C1FA38] shrink-0"
          />
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Explore games
          </h1>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setJoinOpen(true);
            }}
            className="flex-1 sm:flex-none min-h-[44px] px-4 py-2.5 rounded-xl bg-[#C1FA38] hover:bg-[#D0FC65] text-[#0C0E13] font-display font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer btn-tactile"
          >
            <Users className="w-4 h-4" />
            <span>Join room</span>
          </button>

          <button
            type="button"
            onClick={handleCreateRoom}
            disabled={isCreatingRoom}
            className="flex-1 sm:flex-none min-h-[44px] px-4 py-2.5 rounded-xl bg-[#181B23] hover:bg-[#20232C] border border-[#2C303A] hover:border-[#3F4554] text-white font-display font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer btn-tactile disabled:opacity-50"
          >
            {isCreatingRoom ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>{isCreatingRoom ? "Creating…" : "Create room"}</span>
          </button>
        </div>
      </div>

      {createError && (
        <div className="px-4 py-2.5 rounded-xl bg-[#F87171]/12 border border-[#F87171]/35 text-[#F87171] text-xs font-medium">
          {createError}
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. SINGLE CLEAN SEARCH + FILTERS + SORT TOOLBAR                   */}
      {/* ================================================================= */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        {/* Search Input with "/" Shortcut */}
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search games, quizzes, puzzles…"
            aria-label="Search games"
            className="w-full min-h-[46px] pl-10 pr-16 rounded-xl bg-[#181B23] border border-[#2C303A] focus:border-[#C1FA38] text-sm text-white placeholder-[#A1A1AA] transition-colors"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="w-7 h-7 rounded-lg bg-[#20232C] hover:bg-[#2C303A] text-[#A1A1AA] hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded-md bg-[#20232C] border border-[#2C303A] font-mono text-[11px] font-semibold text-[#A1A1AA]">
                /
              </kbd>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {/* Filters Popover Trigger */}
          <div className="relative" ref={filterPopoverRef}>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setFiltersOpen((v) => !v);
              }}
              aria-expanded={filtersOpen}
              className={`min-h-[46px] px-3.5 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                filtersOpen || activeFilterCount > 0
                  ? "bg-[#20232C] border-[#C1FA38]/60 text-white"
                  : "bg-[#181B23] border-[#2C303A] text-[#A1A1AA] hover:text-white hover:bg-[#20232C]"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#C1FA38] text-[#0C0E13] font-mono text-[11px] font-bold flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Desktop Filter Popover */}
            <AnimatePresence>
              {filtersOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="hidden sm:block absolute right-0 mt-2 w-72 rounded-2xl bg-[#181B23] border border-[#2C303A] shadow-2xl p-4 space-y-4 z-40"
                >
                  <FilterPanelBody
                    difficulty={difficulty}
                    setDifficulty={setDifficulty}
                    duration={duration}
                    setDuration={setDuration}
                    onClear={clearAllFilters}
                    onDone={() => setFiltersOpen(false)}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Sort Dropdown */}
          <div className="relative flex-1 sm:flex-none">
            <select
              value={sort}
              onChange={(e) => {
                sound.playClick();
                setSort(e.target.value);
              }}
              aria-label="Sort games"
              className="w-full sm:w-auto min-h-[46px] appearance-none pl-3.5 pr-9 rounded-xl bg-[#181B23] hover:bg-[#20232C] border border-[#2C303A] focus:border-[#C1FA38] text-xs sm:text-sm font-medium text-white cursor-pointer transition-colors"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#181B23] text-white">
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-[#A1A1AA] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* 3. CATEGORY PILLS (Horizontally Scrollable on Mobile)             */}
      {/* ================================================================= */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {CATEGORIES.map((c) => {
          const isSelected = category === c.value;
          return (
            <button
              key={c.value}
              type="button"
              onClick={() => {
                sound.playClick();
                setCategory(c.value);
              }}
              className={`min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-medium shrink-0 transition-colors cursor-pointer border ${
                isSelected
                  ? "bg-[#C1FA38] text-[#0C0E13] border-[#C1FA38] font-semibold"
                  : "bg-[#181B23] border-[#2C303A] text-[#A1A1AA] hover:text-white hover:bg-[#20232C]"
              }`}
            >
              {c.label}
            </button>
          );
        })}

        {hasAnyFilter && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="min-h-[40px] px-3.5 rounded-full text-xs font-medium text-[#A1A1AA] hover:text-white bg-transparent hover:bg-[#20232C] inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* ================================================================= */}
      {/* 4. RESPONSIVE GAME GRID                                           */}
      {/* ================================================================= */}
      {loading ? (
        <div className="grid grid-cols-1 min-[375px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <ActivityCardSkeleton key={i} />
          ))}
        </div>
      ) : activities.length === 0 ? (
        <div className="py-16 px-6 rounded-[16px] bg-[#181B23] border border-[#2C303A] text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#20232C] border border-[#2C303A] flex items-center justify-center mx-auto text-[#A1A1AA]">
            <Search className="w-5 h-5" />
          </div>
          <h2 className="font-display text-lg font-bold text-white">No matching games</h2>
          <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-sm mx-auto">
            Try another keyword or clear your active category and filter selections.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="min-h-[44px] px-5 rounded-xl bg-[#C1FA38] hover:bg-[#D0FC65] text-[#0C0E13] font-display font-bold text-xs cursor-pointer btn-tactile"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <motion.div
          key={`${category}-${difficulty}-${duration}-${sort}`}
          initial={{ opacity: 0.6 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          className="grid grid-cols-1 min-[375px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5 items-stretch"
        >
          {activities.map((act, index) => {
            const showAd = index === 5;
            return (
              <div key={act.id} className="contents">
                <ActivityCard activity={act} priority={index < 5} />
                {showAd && <AdSlot placement="inline" />}
              </div>
            );
          })}
        </motion.div>
      )}

      {/* Mobile Filter Bottom Sheet */}
      <AnimatePresence>
        {filtersOpen && (
          <div
            className="sm:hidden fixed inset-0 z-50 bg-black/70 flex items-end"
            onClick={() => setFiltersOpen(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-[20px] bg-[#181B23] border-t border-[#2C303A] p-5 pb-8 space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">Filters</h2>
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  aria-label="Close filters"
                  className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#A1A1AA] hover:text-white bg-[#20232C]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <FilterPanelBody
                difficulty={difficulty}
                setDifficulty={setDifficulty}
                duration={duration}
                setDuration={setDuration}
                onClear={clearAllFilters}
                onDone={() => setFiltersOpen(false)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Join Room Dialog */}
      <JoinRoomDialog isOpen={joinOpen} onClose={() => setJoinOpen(false)} />
    </div>
  );
}

function FilterPanelBody({
  difficulty,
  setDifficulty,
  duration,
  setDuration,
  onClear,
  onDone,
}: {
  difficulty: string;
  setDifficulty: (v: string) => void;
  duration: string;
  setDuration: (v: string) => void;
  onClear: () => void;
  onDone: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <span className="text-xs font-semibold text-[#A1A1AA] block">Difficulty</span>
        <div className="grid grid-cols-2 gap-1.5">
          {DIFFICULTY_OPTIONS.map((opt) => {
            const active = difficulty === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setDifficulty(opt.value);
                }}
                className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#C1FA38] border-[#C1FA38] text-[#0C0E13]"
                    : "bg-[#20232C] border-[#2C303A] text-[#A1A1AA] hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-semibold text-[#A1A1AA] block">Duration</span>
        <div className="grid grid-cols-1 gap-1.5">
          {DURATION_OPTIONS.map((opt) => {
            const active = duration === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setDuration(opt.value);
                }}
                className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold text-left transition-colors cursor-pointer ${
                  active
                    ? "bg-[#C1FA38] border-[#C1FA38] text-[#0C0E13]"
                    : "bg-[#20232C] border-[#2C303A] text-[#A1A1AA] hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#2C303A]">
        <button
          type="button"
          onClick={onClear}
          className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#A1A1AA] hover:text-white hover:bg-[#20232C] cursor-pointer"
        >
          Clear filters
        </button>
        <button
          type="button"
          onClick={onDone}
          className="min-h-[40px] px-4 rounded-xl text-xs font-bold bg-[#C1FA38] hover:bg-[#D0FC65] text-[#0C0E13] cursor-pointer"
        >
          Apply
        </button>
      </div>
    </div>
  );
}
