"use client";

import React from "react";
import { Search, X, LocateFixed, ChevronDown, Loader2, RotateCcw } from "lucide-react";
import { LeaderboardEntry } from "@/lib/leaderboard";
import { LeaderboardRow } from "./LeaderboardRow";
import { sound } from "@/lib/audio";

interface GameFilterOption {
  slug: string;
  title: string;
}

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  totalPlayers: number;
  search: string;
  onSearchChange: (val: string) => void;
  selectedGame: string;
  onGameChange: (slug: string) => void;
  games: GameFilterOption[];
  hasCurrentUserRank: boolean;
  onJumpToMyRank: () => void;
  highlightedUserId?: string | null;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onSelectPlayer: (entry: LeaderboardEntry) => void;
  onResetFilters: () => void;
}

export function LeaderboardTable({
  entries,
  totalPlayers,
  search,
  onSearchChange,
  selectedGame,
  onGameChange,
  games,
  hasCurrentUserRank,
  onJumpToMyRank,
  highlightedUserId,
  hasMore,
  loadingMore,
  onLoadMore,
  onSelectPlayer,
  onResetFilters,
}: LeaderboardTableProps) {
  const showToolbar = totalPlayers > 3 || Boolean(search.trim()) || Boolean(selectedGame);

  return (
    <section aria-label="Leaderboard rankings" className="space-y-3.5">
      {/* Compact Search & Filter Toolbar (hidden when <= 3 total players and unfiltered) */}
      {showToolbar && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 sm:max-w-sm min-w-0">
            <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search players by username…"
              aria-label="Search players by username"
              className="w-full min-h-[42px] pl-10 pr-9 rounded-xl bg-[#171A22] border border-[#2B303B] focus:border-[#BEF43E] focus:outline-none text-xs sm:text-sm text-white placeholder-[#A1A1AA] transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear player search"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-[#1D212B] hover:bg-[#242935] text-[#A1A1AA] hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {games.length > 0 && (
              <div className="relative flex-1 sm:flex-initial">
                <select
                  value={selectedGame}
                  onChange={(e) => {
                    sound.playClick();
                    onGameChange(e.target.value);
                  }}
                  aria-label="Filter by game"
                  className="appearance-none w-full sm:w-48 min-h-[42px] pl-3.5 pr-9 rounded-xl bg-[#171A22] border border-[#2B303B] hover:bg-[#1D212B] focus:border-[#BEF43E] focus:outline-none text-xs sm:text-sm font-medium text-white cursor-pointer"
                >
                  <option value="">All Games &amp; Quizzes</option>
                  {games.map((g) => (
                    <option key={g.slug} value={g.slug}>
                      {g.title}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#A1A1AA] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            )}

            {hasCurrentUserRank && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onJumpToMyRank();
                }}
                className="min-h-[42px] px-3.5 rounded-xl bg-[#171A22] hover:bg-[#1D212B] border border-[#2B303B] text-xs font-display font-semibold text-[#BEF43E] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                <span>Jump to My Rank</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Table Container */}
      {entries.length > 0 ? (
        <div className="rounded-[20px] bg-[#171A22] border border-[#2B303B] overflow-hidden">
          {/* Desktop Column Headers */}
          <div className="hidden sm:grid sm:grid-cols-[72px_1fr_92px_96px_130px_96px] items-center gap-3 px-5 py-3 bg-[#1D212B]/65 border-b border-[#2B303B] text-[11px] font-mono font-semibold uppercase tracking-wider text-[#A1A1AA]">
            <span>Rank</span>
            <span>Player</span>
            <span>Level</span>
            <span>Streak</span>
            <span className="text-right">XP</span>
            <span className="text-right">Change</span>
          </div>

          <div>
            {entries.map((entry) => (
              <LeaderboardRow
                key={entry.id}
                entry={entry}
                highlighted={highlightedUserId === entry.id}
                onSelect={onSelectPlayer}
              />
            ))}
          </div>

          {hasMore && (
            <div className="p-3.5 border-t border-[#2B303B] flex justify-center bg-[#1D212B]/30">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => {
                  sound.playClick();
                  onLoadMore();
                }}
                className="min-h-[40px] px-5 rounded-xl bg-[#1D212B] hover:bg-[#242935] border border-[#2B303B] text-xs font-display font-semibold text-white inline-flex items-center gap-2 cursor-pointer disabled:opacity-55"
              >
                {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#BEF43E]" />}
                <span>{loadingMore ? "Loading…" : "Load More Players"}</span>
              </button>
            </div>
          )}
        </div>
      ) : (search.trim() || selectedGame) ? (
        <div className="rounded-[20px] bg-[#171A22] border border-[#2B303B] py-10 px-6 text-center space-y-3">
          <p className="font-display text-base font-bold text-white">
            No matching players found
          </p>
          <p className="text-xs text-[#A1A1AA]">
            No ranked players match your current search or game filter.
          </p>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onResetFilters();
            }}
            className="min-h-[40px] px-4 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset filters</span>
          </button>
        </div>
      ) : null}
    </section>
  );
}
