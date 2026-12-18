"use client";

import { memo, useState } from "react";
import { Check, Shuffle } from "lucide-react";
import { AVATARS, type AvatarCategory } from "@/lib/avatars";

export interface AvatarSelectorProps {
  selectedId: string;
  onSelect: (avatarId: string) => void;
  onRandomize?: () => void;
  /** Render compact 4/6-col variant for modals and lobby switcher. */
  compact?: boolean;
  /** Show Boys / Girls category filter pills. */
  showCategoryFilter?: boolean;
}

type CategoryFilter = "all" | AvatarCategory;

/**
 * Responsive grid of the 12 animated SVG character avatars.
 * Desktop renders 6 per row, tablet 4 per row, mobile 3–4 per row.
 */
export const AvatarSelector = memo(function AvatarSelector({
  selectedId,
  onSelect,
  onRandomize,
  compact = false,
  showCategoryFilter = true,
}: AvatarSelectorProps) {
  const [filter, setFilter] = useState<CategoryFilter>("all");

  const visibleAvatars =
    filter === "all"
      ? AVATARS
      : AVATARS.filter((avatar) => avatar.category === filter);

  return (
    <div className="space-y-3">
      {(showCategoryFilter || onRandomize) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {showCategoryFilter ? (
            <div
              role="tablist"
              aria-label="Avatar category filter"
              className="inline-flex rounded-xl border border-[#29303D] bg-[#0E1118] p-1"
            >
              {(["all", "boys", "girls"] as const).map((tab) => {
                const active = filter === tab;
                const label = tab === "all" ? "All (12)" : tab === "boys" ? "Boys (6)" : "Girls (6)";
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab)}
                    className={[
                      "rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors",
                      active
                        ? "bg-[#BEF43E] text-[#090B10]"
                        : "text-[#A5ADBD] hover:text-[#F5F7FA]",
                    ].join(" ")}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          ) : (
            <span className="text-xs font-semibold uppercase tracking-wider text-[#A5ADBD]">
              Select Avatar
            </span>
          )}

          {onRandomize ? (
            <button
              type="button"
              onClick={onRandomize}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#29303D] bg-[#1B202C] px-3 py-1.5 text-xs font-semibold text-[#F5F7FA] transition-colors hover:border-[#BEF43E]/60 hover:bg-[#232938]"
            >
              <Shuffle size={13} className="text-[#BEF43E]" />
              Random
            </button>
          ) : null}
        </div>
      )}

      <div
        role="radiogroup"
        aria-label="Character avatars"
        className={[
          "grid gap-2.5",
          compact
            ? "grid-cols-4 sm:grid-cols-6"
            : "grid-cols-3 sm:grid-cols-4 md:grid-cols-6",
        ].join(" ")}
      >
        {visibleAvatars.map((avatar) => {
          const isSelected = avatar.id === selectedId;
          return (
            <button
              key={avatar.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={`Select avatar ${avatar.name}`}
              onClick={() => onSelect(avatar.id)}
              className={[
                "group relative flex flex-col items-center justify-center rounded-2xl border p-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BEF43E]",
                compact ? "min-h-[72px]" : "min-h-[88px] sm:min-h-[96px]",
                isSelected
                  ? "border-[#BEF43E] bg-[#202C16] shadow-[0_0_0_1px_rgba(190,244,62,0.45)]"
                  : "border-[#29303D] bg-[#141821] hover:-translate-y-0.5 hover:border-[#3A4354] hover:bg-[#1B202C]",
              ].join(" ")}
            >
              {isSelected ? (
                <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#BEF43E] text-[#090B10]">
                  <Check size={11} strokeWidth={3} />
                </span>
              ) : null}

              <div
                className={[
                  "flex items-center justify-center overflow-hidden rounded-full border border-[#29303D]/80 transition-transform duration-150 group-hover:scale-105",
                  compact ? "h-11 w-11" : "h-13 w-13 sm:h-14 sm:w-14",
                ].join(" ")}
                style={{ backgroundColor: avatar.bg }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatar.path}
                  alt={avatar.alt}
                  width={56}
                  height={56}
                  draggable={false}
                  loading="eager"
                  decoding="async"
                  className="avatar-svg-img h-[92%] w-[92%] object-contain"
                />
              </div>

              <span
                className={[
                  "mt-1.5 truncate text-[11px] font-semibold",
                  isSelected ? "text-[#BEF43E]" : "text-[#A5ADBD] group-hover:text-[#F5F7FA]",
                ].join(" ")}
              >
                {avatar.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
});
