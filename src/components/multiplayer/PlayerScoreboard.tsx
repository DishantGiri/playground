"use client";

import { memo, useEffect, useRef, useState } from "react";
import { Pencil, Trophy } from "lucide-react";
import type { Player } from "@/lib/multiplayerStore";
import { PlayerAvatar } from "./PlayerAvatar";

export interface ScoreboardEntry {
  playerNumber: number;
  name: string;
  avatarId?: string;
  score: number;
  isHost?: boolean;
  isConnected?: boolean;
  isCurrentTurn?: boolean;
  hasGuessed?: boolean;
  isEliminated?: boolean;
  statusText?: string;
  reaction?: { emoji: string; key?: number | string } | null;
}

export interface PlayerScoreboardProps {
  entries: ScoreboardEntry[];
  myPlayerNumber: number;
  /** Compact strip mode for tight screens or horizontal headers. */
  variant?: "list" | "grid";
  scoreUnit?: string;
  showPodiumIcons?: boolean;
  className?: string;
}

/**
 * Helper to build normalized ScoreboardEntry[] from Room.players + score map.
 */
export function buildScoreboardEntries(
  players: Player[],
  scores: Record<number, number>,
  options?: {
    currentTurnPlayerNumber?: number | null;
    guessedPlayerNumbers?: number[];
    eliminatedPlayerNumbers?: number[];
    reactions?: Record<number, { emoji: string; key?: number | string }>;
  }
): ScoreboardEntry[] {
  const guessedSet = new Set(options?.guessedPlayerNumbers ?? []);
  const elimSet = new Set(options?.eliminatedPlayerNumbers ?? []);

  return players
    .filter((p) => !p.spectator)
    .map((p) => ({
      playerNumber: p.playerNumber,
      name: p.name,
      avatarId: p.avatar,
      score: scores[p.playerNumber] ?? 0,
      isHost: p.role === "host",
      isConnected: p.connected !== false,
      isCurrentTurn: options?.currentTurnPlayerNumber === p.playerNumber,
      hasGuessed: guessedSet.has(p.playerNumber),
      isEliminated: elimSet.has(p.playerNumber),
      reaction: options?.reactions?.[p.playerNumber] ?? null,
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.playerNumber - b.playerNumber;
    });
}

/**
 * Reusable live scoreboard rendered across all multiplayer games with animated SVG avatars,
 * rank order, turn indicator, host crown, guessed checkmark, and floating +delta badges.
 */
export const PlayerScoreboard = memo(function PlayerScoreboard({
  entries,
  myPlayerNumber,
  variant = "list",
  scoreUnit = "pts",
  showPodiumIcons = false,
  className = "",
}: PlayerScoreboardProps) {
  const prevScoresRef = useRef<Record<number, number>>({});
  const [deltas, setDeltas] = useState<Record<number, number>>({});

  useEffect(() => {
    const gained: Record<number, number> = {};
    for (const entry of entries) {
      const prev = prevScoresRef.current[entry.playerNumber];
      if (typeof prev === "number" && entry.score > prev) {
        gained[entry.playerNumber] = entry.score - prev;
      }
      prevScoresRef.current[entry.playerNumber] = entry.score;
    }

    if (Object.keys(gained).length === 0) return;

    const showTimer = setTimeout(() => {
      setDeltas((curr) => ({ ...curr, ...gained }));
    }, 0);

    const clearTimer = setTimeout(() => {
      setDeltas((curr) => {
        const next = { ...curr };
        for (const key of Object.keys(gained)) {
          delete next[Number(key)];
        }
        return next;
      });
    }, 1600);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(clearTimer);
    };
  }, [entries]);

  return (
    <div
      className={[
        variant === "grid"
          ? "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4"
          : "flex flex-col gap-1.5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {entries.map((entry, idx) => {
        const isYou = entry.playerNumber === myPlayerNumber;
        const delta = deltas[entry.playerNumber];
        const rank = idx + 1;

        return (
          <div
            key={entry.playerNumber}
            className={[
              "relative flex items-center justify-between gap-2.5 rounded-xl border px-2.5 py-2 transition-colors",
              entry.isCurrentTurn
                ? "border-[#BEF43E]/70 bg-[#202C16]/75"
                : entry.hasGuessed
                  ? "border-[#34D399]/50 bg-[#0F241B]/70"
                  : isYou
                    ? "border-[#BEF43E]/40 bg-[#1B202C]"
                    : "border-[#29303D] bg-[#141821]",
              entry.isEliminated ? "opacity-55" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={[
                  "w-6 shrink-0 text-center font-mono text-xs font-bold",
                  rank === 1 ? "text-[#FBBF24]" : "text-[#8993A5]",
                ].join(" ")}
              >
                {showPodiumIcons && rank === 1 ? (
                  <Trophy className="mx-auto h-3.5 w-3.5 text-[#FBBF24]" />
                ) : (
                  `#${rank}`
                )}
              </span>

              <div className="hidden sm:block">
                <PlayerAvatar
                  avatarId={entry.avatarId}
                  name={entry.name}
                  size={44}
                  isHost={entry.isHost}
                  isConnected={entry.isConnected}
                  isCurrentTurn={entry.isCurrentTurn}
                  hasGuessed={entry.hasGuessed}
                  isYou={isYou}
                  reaction={entry.reaction}
                  statusAnimation={delta ? "jump" : entry.hasGuessed ? "bounce" : "idle"}
                />
              </div>
              <div className="block sm:hidden">
                <PlayerAvatar
                  avatarId={entry.avatarId}
                  name={entry.name}
                  size={34}
                  isHost={entry.isHost}
                  isConnected={entry.isConnected}
                  isCurrentTurn={entry.isCurrentTurn}
                  hasGuessed={entry.hasGuessed}
                  isYou={isYou}
                  reaction={entry.reaction}
                  statusAnimation={delta ? "jump" : entry.hasGuessed ? "bounce" : "idle"}
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-semibold text-[#F5F7FA] sm:text-sm">
                    {entry.name}
                  </span>
                  {isYou ? (
                    <span className="shrink-0 rounded bg-[#BEF43E]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#BEF43E]">
                      You
                    </span>
                  ) : null}
                  {entry.isCurrentTurn ? (
                    <Pencil className="h-3 w-3 shrink-0 text-[#BEF43E]" />
                  ) : null}
                </div>

                {entry.statusText ? (
                  <span className="block truncate text-[10px] text-[#A5ADBD]">
                    {entry.statusText}
                  </span>
                ) : entry.isConnected === false ? (
                  <span className="block text-[10px] text-[#FBBF24]">Reconnecting...</span>
                ) : null}
              </div>
            </div>

            <div className="relative shrink-0 text-right">
              {delta ? (
                <span className="pointer-events-none absolute -top-4 right-0 rounded-full bg-[#BEF43E] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#090B10] shadow-sm">
                  +{delta}
                </span>
              ) : null}
              <span className="block font-mono text-sm font-bold text-[#F5F7FA] tabular-nums">
                {entry.isEliminated ? "Out" : entry.score.toLocaleString()}
              </span>
              {!entry.isEliminated && scoreUnit ? (
                <span className="block font-mono text-[10px] uppercase text-[#8993A5]">
                  {scoreUnit}
                </span>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
});
