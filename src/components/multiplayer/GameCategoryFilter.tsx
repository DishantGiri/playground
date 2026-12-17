"use client";

import React from "react";
import { Search, X, ChevronDown } from "lucide-react";
import { sound } from "@/lib/audio";

export type MultiplayerSortOption = "popular" | "fastest" | "az";

interface GameCategoryFilterProps {
  categories: { label: string; value: string }[];
  selectedCategory: string;
  onSelectCategory: (value: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
  sortBy: MultiplayerSortOption;
  onSortChange: (value: MultiplayerSortOption) => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

export function GameCategoryFilter({
  categories,
  selectedCategory,
  onSelectCategory,
  search,
  onSearchChange,
  sortBy,
  onSortChange,
  searchInputRef,
}: GameCategoryFilterProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      {/* Dynamic horizontally-scrollable category pills */}
      <div
        className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0"
        role="tablist"
        aria-label="Filter multiplayer games by category"
      >
        {categories.map((cat) => {
          const active = selectedCategory === cat.value;
          return (
            <button
              key={cat.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                sound.playClick();
                onSelectCategory(cat.value);
              }}
              className={`min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-medium shrink-0 border transition-all duration-200 cursor-pointer ${
                active
                  ? "bg-[#BEF43E] border-[#BEF43E] text-[#0B0D12] font-semibold"
                  : "bg-[#171A22] border-[#2B303B] text-[#A1A1AA] hover:text-white hover:bg-[#1D212B]"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Right side: Search & Sort */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="relative flex-1 sm:w-60 min-w-0">
          <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search games…"
            aria-label="Search multiplayer games"
            className="w-full min-h-[42px] pl-9 pr-9 rounded-xl bg-[#171A22] border border-[#2B303B] focus:border-[#BEF43E] focus:outline-none text-xs sm:text-sm text-white placeholder-[#A1A1AA] transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-[#1D212B] hover:bg-[#242935] text-[#A1A1AA] hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="relative shrink-0">
          <select
            value={sortBy}
            onChange={(e) => {
              sound.playClick();
              onSortChange(e.target.value as MultiplayerSortOption);
            }}
            aria-label="Sort multiplayer games"
            className="appearance-none min-h-[42px] pl-3.5 pr-9 rounded-xl bg-[#171A22] border border-[#2B303B] hover:bg-[#1D212B] focus:border-[#BEF43E] focus:outline-none text-xs sm:text-sm font-medium text-white cursor-pointer transition-colors"
          >
            <option value="popular">Popular</option>
            <option value="fastest">Fastest Match</option>
            <option value="az">A – Z</option>
          </select>
          <ChevronDown className="w-4 h-4 text-[#A1A1AA] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>
    </div>
  );
}
