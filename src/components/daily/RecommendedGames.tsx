"use client";

import React from "react";
import Link from "next/link";
import { Star, Clock, Play, Sparkles } from "lucide-react";
import { sound } from "@/lib/audio";

export interface RecommendedGameItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  type: string;
  thumbnail: string;
  difficulty: string;
  estimatedTime: string;
  points: number;
  playCount: number;
  rating: number;
}

const MASTER_PLAY_GAMES = new Set([
  "dots-and-boxes",
  "nine-mens-morris",
  "whack-a-mole",
  "sudoku",
  "daily-word-guess",
  "hangman",
  "general-knowledge-quiz",
  "flag-country-quiz",
  "science-quiz",
  "guess-the-country",
  "true-or-false",
]);

interface RecommendedGamesProps {
  games: RecommendedGameItem[];
}

export function RecommendedGames({ games }: RecommendedGamesProps) {
  if (!games || games.length === 0) return null;

  return (
    <section id="recommended-games" aria-labelledby="recommended-games-heading" className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 id="recommended-games-heading" className="font-display text-lg sm:text-xl font-bold text-white">
            Complete Today&apos;s Challenge
          </h2>
          <p className="text-xs sm:text-sm text-[#A1A1AA]">
            Choose a game to continue your progress.
          </p>
        </div>

        <Link
          href="/explore?from=daily"
          className="text-xs font-display font-semibold text-[#BEF43E] hover:text-[#CCFF52] shrink-0"
        >
          View all →
        </Link>
      </div>

      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {games.map((g) => {
          const isQuiz =
            (g.category === "QUIZ" || g.type === "TRIVIA") &&
            !MASTER_PLAY_GAMES.has(g.slug);
          const href = isQuiz ? `/quiz/${g.slug}?from=daily` : `/play/${g.slug}?from=daily`;

          return (
            <Link
              key={g.id}
              href={href}
              onClick={() => sound.playClick()}
              className="group h-full flex flex-col justify-between rounded-[16px] overflow-hidden bg-[#171A22] border border-[#2B303B] hover:border-[#BEF43E]/55 hover:-translate-y-1 transition-all duration-200 ease-out focus-visible:outline-2 focus-visible:outline-[#BEF43E] focus-visible:outline-offset-2"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-[#1D212B] shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={g.thumbnail}
                  alt={g.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300 ease-out"
                />
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#0B0D12]/80 border border-[#BEF43E]/40 text-[10px] font-mono font-semibold text-[#BEF43E] inline-flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" />
                  Counts today
                </span>
              </div>

              <div className="p-4 flex flex-col justify-between flex-1 gap-3">
                <h3 className="font-display text-sm sm:text-base font-semibold text-white leading-snug line-clamp-2 group-hover:text-[#BEF43E] transition-colors">
                  {g.title}
                </h3>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A1A1AA] min-w-0">
                    <span className="inline-flex items-center gap-1 text-white font-mono font-medium">
                      <Star className="w-3.5 h-3.5 fill-[#FBBF24] text-[#FBBF24]" />
                      {g.rating.toFixed(1)}
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                      {g.estimatedTime}
                    </span>
                    <span className="font-mono font-semibold text-[#BEF43E] shrink-0">
                      +{g.points} XP
                    </span>
                  </div>

                  <span
                    aria-hidden="true"
                    className="w-9 h-9 rounded-full bg-[#1D212B] border border-[#2B303B] text-white group-hover:bg-[#BEF43E] group-hover:border-[#BEF43E] group-hover:text-[#0B0D12] flex items-center justify-center shrink-0 transition-all duration-200"
                  >
                    <Play className="w-3.5 h-3.5 fill-current translate-x-[1px]" />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
