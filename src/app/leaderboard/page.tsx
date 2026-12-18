"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { RotateCcw, Trophy } from "lucide-react";
import {
  LeaderboardEntry,
  LeaderboardPeriod,
  UnrankedPlayerInfo,
} from "@/lib/leaderboard";
import { LeaderboardHeader } from "@/components/leaderboard/LeaderboardHeader";
import { WinnerPodium } from "@/components/leaderboard/WinnerPodium";
import { PersonalRankCard } from "@/components/leaderboard/PersonalRankCard";
import { LeaderboardTable } from "@/components/leaderboard/LeaderboardTable";
import { PlayerProfileDialog } from "@/components/leaderboard/PlayerProfileDialog";
import { LeaderboardSkeleton } from "@/components/leaderboard/LeaderboardSkeleton";

interface LeaderboardApiResponse {
  period: LeaderboardPeriod;
  resetsAt: string | null;
  totalPlayers: number;
  topThree: LeaderboardEntry[];
  tableEntries: LeaderboardEntry[];
  hasMore: boolean;
  currentUserRank: LeaderboardEntry | null;
  unrankedUser: UnrankedPlayerInfo | null;
  games: { slug: string; title: string }[];
}

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<LeaderboardPeriod>("global");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedGame, setSelectedGame] = useState("");
  const [page, setPage] = useState(1);

  const [topThree, setTopThree] = useState<LeaderboardEntry[]>([]);
  const [tableEntries, setTableEntries] = useState<LeaderboardEntry[]>([]);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [resetsAt, setResetsAt] = useState<string | null>(null);
  const [currentUserRank, setCurrentUserRank] = useState<LeaderboardEntry | null>(null);
  const [unrankedUser, setUnrankedUser] = useState<UnrankedPlayerInfo | null>(null);
  const [games, setGames] = useState<{ slug: string; title: string }[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [highlightedUserId, setHighlightedUserId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 180);
    return () => clearTimeout(id);
  }, [search]);

  const fetchBoard = useCallback(
    async (targetPage: number, append: boolean) => {
      if (abortRef.current) abortRef.current.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      if (append) setLoadingMore(true);
      else setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          period,
          page: String(targetPage),
          limit: "25",
        });
        if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
        if (selectedGame) params.set("game", selectedGame);

        const res = await fetch(`/api/leaderboard?${params.toString()}`, {
          signal: ctrl.signal,
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Failed to load leaderboard");
        const json: LeaderboardApiResponse = await res.json();

        setTopThree(json.topThree || []);
        setTableEntries((prev) =>
          append ? [...prev, ...(json.tableEntries || [])] : json.tableEntries || []
        );
        setTotalPlayers(json.totalPlayers || 0);
        setHasMore(Boolean(json.hasMore));
        setResetsAt(json.resetsAt || null);
        setCurrentUserRank(json.currentUserRank || null);
        setUnrankedUser(json.unrankedUser || null);
        setGames(json.games || []);
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setError("Unable to load rankings right now. Please retry.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [period, debouncedSearch, selectedGame]
  );

  useEffect(() => {
    const id = setTimeout(() => {
      void fetchBoard(1, false);
    }, 0);
    const onRefresh = () => {
      void fetchBoard(1, false);
    };
    window.addEventListener("bored:xp_updated", onRefresh);
    const poll = setInterval(onRefresh, 15_000);
    return () => {
      clearTimeout(id);
      window.removeEventListener("bored:xp_updated", onRefresh);
      clearInterval(poll);
    };
  }, [fetchBoard]);

  const handlePeriodChange = (next: LeaderboardPeriod) => {
    setPeriod(next);
    setPage(1);
  };

  const handleGameChange = (slug: string) => {
    setSelectedGame(slug);
    setPage(1);
  };

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    void fetchBoard(nextPage, true);
  };

  const handleJumpToMyRank = () => {
    if (!currentUserRank) return;
    const el = document.querySelector(`[data-rank-id="${currentUserRank.id}"]`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setHighlightedUserId(currentUserRank.id);
      setTimeout(() => setHighlightedUserId(null), 2200);
    } else if (currentUserRank.rank <= 3) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-[calc(100dvh-4rem)] w-full bg-[#0B0D12]">
      <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* 1. Compact Competitive Header */}
        <LeaderboardHeader
          period={period}
          onPeriodChange={handlePeriodChange}
          resetsAt={resetsAt}
        />

        {loading ? (
          <LeaderboardSkeleton />
        ) : error ? (
          <div className="rounded-[20px] bg-[#171A22] border border-[#F87171]/35 p-8 text-center space-y-3">
            <p className="font-display text-lg font-bold text-white">Couldn&apos;t load rankings</p>
            <p className="text-xs sm:text-sm text-[#A1A1AA]">{error}</p>
            <button
              type="button"
              onClick={() => void fetchBoard(1, false)}
              className="min-h-[42px] px-4 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : totalPlayers === 0 ? (
          <div className="rounded-[20px] bg-[#171A22] border border-[#2B303B] p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#1D212B] border border-[#2B303B] text-[#FBBF24] flex items-center justify-center mx-auto">
              <Trophy className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg font-bold text-white">
              No rankings recorded for this period yet
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-md mx-auto">
              Be the first player on the board by completing a game or quiz right now.
            </p>
            <div className="pt-1 flex items-center justify-center gap-2.5">
              {(selectedGame || period !== "global") && (
                <button
                  type="button"
                  onClick={() => {
                    setPeriod("global");
                    setSelectedGame("");
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-[#1D212B] hover:bg-[#242935] border border-[#2B303B] text-xs font-semibold text-white cursor-pointer"
                >
                  View All-Time Ranks
                </button>
              )}
              <Link
                href="/explore"
                className="min-h-[42px] px-5 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display text-xs sm:text-sm font-bold inline-flex items-center"
              >
                Play &amp; Earn XP
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* 2. Centerpiece 3-Player Winner Podium (hidden only while searching specific text) */}
            {!debouncedSearch.trim() && (
              <WinnerPodium
                topThree={topThree}
                onSelectPlayer={(p) => setSelectedProfileId(p.id)}
              />
            )}

            {/* 3. Personal Rank Card */}
            <PersonalRankCard
              currentUserRank={currentUserRank}
              unrankedUser={unrankedUser}
              onSelectPlayer={(id) => setSelectedProfileId(id)}
            />

            {/* 4. Search, Filters & Ranking Table */}
            <LeaderboardTable
              entries={tableEntries}
              totalPlayers={totalPlayers}
              search={search}
              onSearchChange={setSearch}
              selectedGame={selectedGame}
              onGameChange={handleGameChange}
              games={games}
              hasCurrentUserRank={Boolean(currentUserRank)}
              onJumpToMyRank={handleJumpToMyRank}
              highlightedUserId={highlightedUserId}
              hasMore={hasMore}
              loadingMore={loadingMore}
              onLoadMore={handleLoadMore}
              onSelectPlayer={(p) => setSelectedProfileId(p.id)}
              onResetFilters={() => {
                setSearch("");
                setDebouncedSearch("");
                setSelectedGame("");
              }}
            />
          </>
        )}

        {/* 5. Public Player Profile Preview Dialog */}
        <PlayerProfileDialog
          playerId={selectedProfileId}
          onClose={() => setSelectedProfileId(null)}
        />
      </div>
    </div>
  );
}
