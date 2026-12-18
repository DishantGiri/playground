"use client";

import React, { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ActivityCard } from "@/components/activities/ActivityCard";
import type { CatalogItem } from "@/lib/categoryCatalog";

interface CategoryGamesBrowserProps {
  items: CatalogItem[];
  categoryName: string;
}

export function CategoryGamesBrowser({ items, categoryName }: CategoryGamesBrowserProps) {
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState<string>("ALL");
  const [mode, setMode] = useState<"ALL" | "SOLO" | "MULTIPLAYER">("ALL");

  const hasMultiplayerOptions = useMemo(
    () => items.some((i) => i.isMultiplayer) && items.some((i) => i.isSolo),
    [items]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (difficulty !== "ALL" && item.difficulty.toUpperCase() !== difficulty) {
        return false;
      }
      if (mode === "SOLO" && !item.isSolo) return false;
      if (mode === "MULTIPLAYER" && !item.isMultiplayer) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q)
      );
    });
  }, [items, query, difficulty, mode]);

  const hasFilters = query.trim().length > 0 || difficulty !== "ALL" || mode !== "ALL";

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-[#2B303B] bg-[#171A22] p-3.5 sm:p-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${categoryName.toLowerCase()}...`}
            aria-label={`Search ${categoryName.toLowerCase()}`}
            className="w-full h-11 rounded-xl border border-[#2B303B] bg-[#10131A] pl-10 pr-9 text-sm text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#BEF43E]/60 transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#A1A1AA] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] mr-1">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Filters:
          </span>

          {(["ALL", "EASY", "MEDIUM", "HARD"] as const).map((level) => {
            const active = difficulty === level;
            return (
              <button
                key={level}
                type="button"
                onClick={() => setDifficulty(level)}
                className={`h-9 px-3 rounded-lg text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#BEF43E] text-[#090B10]"
                    : "bg-[#1D212B] text-[#A1A1AA] border border-[#2B303B] hover:text-white hover:border-[#3F4656]"
                }`}
              >
                {level === "ALL" ? "All levels" : level[0] + level.slice(1).toLowerCase()}
              </button>
            );
          })}

          {hasMultiplayerOptions && (
            <div className="flex items-center gap-1.5 pl-1 border-l border-[#2B303B]">
              {(
                [
                  { id: "ALL", label: "Any mode" },
                  { id: "SOLO", label: "Solo" },
                  { id: "MULTIPLAYER", label: "Multiplayer" },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setMode(option.id)}
                  className={`h-9 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    mode === option.id
                      ? "bg-[#242935] text-[#BEF43E] border border-[#BEF43E]/40"
                      : "bg-[#1D212B] text-[#A1A1AA] border border-[#2B303B] hover:text-white"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setDifficulty("ALL");
                setMode("ALL");
              }}
              className="h-9 px-3 rounded-lg text-xs font-semibold text-[#F87171] hover:bg-[#F87171]/10 transition-colors"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {filtered.map((item, idx) => (
            <ActivityCard key={item.slug} activity={item} priority={idx < 4} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#2B303B] bg-[#171A22] px-6 py-12 text-center space-y-3">
          <p className="text-base font-semibold text-white">
            No {categoryName.toLowerCase()} matched your current filter.
          </p>
          <p className="text-sm text-[#A1A1AA]">
            Clear your search or switch difficulty to browse all {items.length} titles in this category.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setDifficulty("ALL");
              setMode("ALL");
            }}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#BEF43E] px-5 text-sm font-bold text-[#090B10] hover:bg-[#CCFF52] transition-colors"
          >
            Show all {items.length} games
          </button>
        </div>
      )}
    </div>
  );
}
