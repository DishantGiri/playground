"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Footer() {
  const pathname = usePathname();
  if (
    pathname?.startsWith("/play/") ||
    pathname?.startsWith("/quiz/") ||
    pathname?.startsWith("/room/")
  ) {
    return null;
  }

  return (
    <footer className="w-full border-t border-[#2A3140] bg-[#10131A] text-[#94A3B8]">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-lg bg-[#A3E635] text-[#090B10] font-display font-bold text-xs flex items-center justify-center">
            B
          </span>
          <span className="font-display font-bold text-[#F8FAFC]">Bored?</span>
          <span className="text-[#475569]">•</span>
          <span>Instant arcade &amp; 1v1 multiplayer</span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <Link href="/explore" className="hover:text-[#F8FAFC] transition-colors">
            All Games
          </Link>
          <Link href="/multiplayer" className="hover:text-[#F8FAFC] transition-colors">
            Multiplayer
          </Link>
          <Link href="/leaderboard" className="hover:text-[#F8FAFC] transition-colors">
            Leaderboard
          </Link>
          <Link href="/daily" className="hover:text-[#F8FAFC] transition-colors">
            Daily Challenge
          </Link>
          <Link href="/login" className="hover:text-[#F8FAFC] transition-colors">
            Account
          </Link>
        </div>
      </div>
    </footer>
  );
}
