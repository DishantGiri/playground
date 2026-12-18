import Link from "next/link";
import React from "react";

interface QuickNavItem {
  label: string;
  href: string;
  renderIcon: () => React.ReactNode;
}

const QUICK_NAV_ITEMS: QuickNavItem[] = [
  {
    label: "EXPLORE GAMES",
    href: "/explore",
    renderIcon: () => (
      /* Pixel Alien Sprite */
      <svg viewBox="0 0 28 24" className="w-6 h-5" fill="currentColor" aria-hidden="true">
        <rect x="6" y="2" width="2" height="2" />
        <rect x="20" y="2" width="2" height="2" />
        <rect x="8" y="4" width="2" height="2" />
        <rect x="18" y="4" width="2" height="2" />
        <rect x="6" y="6" width="16" height="2" />
        <rect x="4" y="8" width="4" height="2" />
        <rect x="10" y="8" width="8" height="2" />
        <rect x="20" y="8" width="4" height="2" />
        <rect x="2" y="10" width="24" height="4" />
        <rect x="2" y="14" width="2" height="4" />
        <rect x="6" y="14" width="16" height="2" />
        <rect x="24" y="14" width="2" height="4" />
        <rect x="8" y="18" width="4" height="2" />
        <rect x="16" y="18" width="4" height="2" />
      </svg>
    ),
  },
  {
    label: "MULTIPLAYER",
    href: "/multiplayer",
    renderIcon: () => (
      /* Retro Arcade Machine Silhouette */
      <svg
        viewBox="0 0 28 26"
        className="w-6 h-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <path d="M7 2 H21 L23 7 V24 H5 V7 Z" />
        <rect x="8" y="8" width="12" height="7" rx="1" />
        <line x1="7" y1="18" x2="21" y2="18" />
        <circle cx="10.5" cy="18" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="16.5" cy="18" r="1" fill="currentColor" stroke="none" />
        <circle cx="19" cy="18" r="1" fill="currentColor" stroke="none" />
        <rect x="11" y="20.5" width="6" height="2" rx="0.5" />
      </svg>
    ),
  },
  {
    label: "LEADERBOARD",
    href: "/leaderboard",
    renderIcon: () => (
      /* Retro Wireframe Trophy */
      <svg
        viewBox="0 0 28 26"
        className="w-6 h-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <path d="M8 4 H20 V11 C20 14.5 17.5 17 14 17 C10.5 17 8 14.5 8 11 Z" />
        <path d="M8 6 H4.5 C3.5 6 3 6.8 3 8 C3 10.5 4.8 12 7.5 12" />
        <path d="M20 6 H23.5 C24.5 6 25 6.8 25 8 C25 10.5 23.2 12 20.5 12" />
        <line x1="14" y1="17" x2="14" y2="21" />
        <path d="M9 21 H19 V23.5 H9 Z" />
      </svg>
    ),
  },
  {
    label: "DAILY CHALLENGE",
    href: "/daily",
    renderIcon: () => (
      /* Retro Pixel Lightning Bolt */
      <svg
        viewBox="0 0 26 26"
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <path d="M14.5 2 L5.5 14 H12.5 L11 24 L20.5 11.5 H13.5 Z" strokeLinejoin="round" />
      </svg>
    ),
  },
];

const CATEGORY_LINKS = [
  { label: "Arcade", href: "/games/arcade" },
  { label: "Puzzle", href: "/games/puzzle" },
  { label: "Word", href: "/games/word" },
  { label: "Quiz", href: "/games/quiz" },
  { label: "Strategy", href: "/games/strategy" },
  { label: "Multiplayer", href: "/games/multiplayer" },
  { label: "Creative", href: "/games/creative" },
];

/** Four compact technical quick-navigation icons anchored below the controller. */
export function FooterQuickLinks() {
  return (
    <nav aria-label="Footer quick navigation" className="@container w-full">
      <div className="grid grid-cols-2 @md:grid-cols-4 gap-3 sm:gap-4">
        {QUICK_NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group flex flex-col items-center justify-center gap-1.5 py-2 px-1.5 text-center text-[#526774] hover:text-[#BEF43E] focus-visible:text-[#BEF43E] transition-colors duration-200 min-w-0"
          >
            <span className="inline-flex items-center justify-center transition-transform duration-200 ease-out group-hover:-translate-y-0.5">
              {item.renderIcon()}
            </span>
            <span className="font-mono text-[9px] @sm:text-[10px] tracking-[0.12em] uppercase text-[#94A3B8] group-hover:text-[#BEF43E] transition-colors duration-200 leading-tight">
              {item.label}
            </span>
          </Link>
        ))}
      </div>
      <div className="mt-3 h-px w-full bg-[#182029]" />
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
        {CATEGORY_LINKS.map((cat) => (
          <Link
            key={cat.href}
            href={cat.href}
            className="font-mono text-[10px] tracking-[0.08em] uppercase text-[#7D8F9D] hover:text-[#BEF43E] transition-colors"
          >
            {cat.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
