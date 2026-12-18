import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CategorySlug } from "@/lib/categoryCatalog";
import { CategoryIllustration } from "./CategoryIllustration";

const CATEGORY_THEMES: Record<
  CategorySlug,
  { glow: string; borderHover: string; badge: string }
> = {
  arcade: {
    glow: "from-[#0C2442]/80 via-[#141821] to-[#141821]",
    borderHover: "hover:border-[#22D3EE]/60",
    badge: "text-[#22D3EE]",
  },
  puzzle: {
    glow: "from-[#28154E]/80 via-[#141821] to-[#141821]",
    borderHover: "hover:border-[#8B5CF6]/60",
    badge: "text-[#C4B5FD]",
  },
  word: {
    glow: "from-[#0A2F3D]/80 via-[#141821] to-[#141821]",
    borderHover: "hover:border-[#22D3EE]/60",
    badge: "text-[#67E8F9]",
  },
  quiz: {
    glow: "from-[#3D2508]/80 via-[#141821] to-[#141821]",
    borderHover: "hover:border-[#FBBF24]/60",
    badge: "text-[#FDE68A]",
  },
  strategy: {
    glow: "from-[#1A204E]/80 via-[#141821] to-[#141821]",
    borderHover: "hover:border-[#818CF8]/60",
    badge: "text-[#A5B4FC]",
  },
  multiplayer: {
    glow: "from-[#1D2E0E]/85 via-[#141821] to-[#141821]",
    borderHover: "hover:border-[#B8F13B]/65",
    badge: "text-[#B8F13B]",
  },
  creative: {
    glow: "from-[#3D1224]/80 via-[#141821] to-[#141821]",
    borderHover: "hover:border-[#FB7185]/60",
    badge: "text-[#FDA4AF]",
  },
};

interface CategoryCardProps {
  slug: CategorySlug;
  name: string;
  count: number;
}

export function CategoryCard({ slug, name, count }: CategoryCardProps) {
  const theme = CATEGORY_THEMES[slug] ?? CATEGORY_THEMES.arcade;
  const displayName = name.replace(" Games", "");

  return (
    <Link
      href={`/experiences?category=${slug}`}
      className={`group relative overflow-hidden rounded-[20px] border border-[#272D39] ${theme.borderHover} bg-gradient-to-b ${theme.glow} p-4 flex flex-col justify-between min-h-[188px] hover:scale-[1.015] motion-reduce:hover:scale-100 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-[#B8F13B] focus-visible:outline-offset-2`}
    >
      {/* Subtle geometric dot grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: "radial-gradient(#ffffff 0.75px, transparent 0.75px)",
          backgroundSize: "16px 16px",
        }}
      />

      {/* Decorative Category Illustration */}
      <div className="relative h-24 w-full transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:rotate-1 motion-reduce:group-hover:translate-y-0 motion-reduce:group-hover:rotate-0">
        <CategoryIllustration category={slug} />
      </div>

      {/* Dark Scrim + Name + Dynamic Count */}
      <div className="relative z-10 pt-2 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-heading text-base font-extrabold text-[#F5F7FA] leading-tight truncate group-hover:text-[#B8F13B] transition-colors">
            {displayName}
          </h3>
          <p className={`text-xs font-mono font-semibold mt-0.5 tabular-nums ${theme.badge}`}>
            {count} {count === 1 ? "Game" : "Games"}
          </p>
        </div>

        <span
          aria-hidden="true"
          className="w-8 h-8 rounded-full bg-[#1B202C] border border-[#272D39] group-hover:bg-[#B8F13B] group-hover:border-[#B8F13B] text-[#A5ADBD] group-hover:text-[#090B10] flex items-center justify-center shrink-0 transition-all duration-200"
        >
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </span>
      </div>
    </Link>
  );
}
