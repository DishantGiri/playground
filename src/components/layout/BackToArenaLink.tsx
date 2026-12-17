"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";

function BackToArenaInner({ compact = false }: { compact?: boolean }) {
  const searchParams = useSearchParams();
  const fromDaily = searchParams.get("from") === "daily";

  if (compact) {
    return (
      <Link
        href={fromDaily ? "/daily" : "/explore"}
        className="min-h-[38px] flex items-center gap-1 text-xs font-semibold text-[#A1A1AA] hover:text-white px-2 rounded-xl hover:bg-[#1D212B] transition-colors shrink-0"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{fromDaily ? "Daily" : "Games"}</span>
      </Link>
    );
  }

  return (
    <Link
      href={fromDaily ? "/daily" : "/explore"}
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors"
    >
      <ArrowLeft className="w-3.5 h-3.5" />
      <span>{fromDaily ? "Back to Daily Challenges" : "Back to Games"}</span>
    </Link>
  );
}

export function BackToArenaLink({ compact = false }: { compact?: boolean }) {
  return (
    <Suspense
      fallback={
        <Link
          href="/explore"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#A1A1AA] shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{compact ? "Games" : "Back to Games"}</span>
        </Link>
      }
    >
      <BackToArenaInner compact={compact} />
    </Suspense>
  );
}
