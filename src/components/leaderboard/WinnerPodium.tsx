"use client";

import React from "react";
import { LeaderboardEntry } from "@/lib/leaderboard";
import { PodiumPlayer } from "./PodiumPlayer";

interface WinnerPodiumProps {
  topThree: LeaderboardEntry[];
  onSelectPlayer: (player: LeaderboardEntry) => void;
}

export function WinnerPodium({ topThree, onSelectPlayer }: WinnerPodiumProps) {
  if (!topThree || topThree.length === 0) return null;

  const first = topThree[0];
  const second = topThree[1];
  const third = topThree[2];

  // Center #1 cleanly when fewer than 3 players exist
  if (topThree.length === 1 && first) {
    return (
      <section aria-label="Top player podium" className="py-2 flex justify-center">
        <div className="w-full max-w-[260px]">
          <PodiumPlayer player={first} place={1} onSelect={onSelectPlayer} />
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Top three winners podium"
      className="pt-1 pb-2"
    >
      <div className="grid grid-cols-3 items-end gap-2 sm:gap-5 max-w-4xl mx-auto">
        {/* Left: Second Place */}
        <div className="min-w-0">
          {second && (
            <PodiumPlayer player={second} place={2} onSelect={onSelectPlayer} />
          )}
        </div>

        {/* Center: First Place (Highest) */}
        <div className="min-w-0">
          {first && (
            <PodiumPlayer player={first} place={1} onSelect={onSelectPlayer} />
          )}
        </div>

        {/* Right: Third Place */}
        <div className="min-w-0">
          {third && (
            <PodiumPlayer player={third} place={3} onSelect={onSelectPlayer} />
          )}
        </div>
      </div>
    </section>
  );
}
