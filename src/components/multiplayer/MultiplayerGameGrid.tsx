"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MultiplayerGameMeta } from "@/lib/multiplayerGames";
import { MultiplayerGameType } from "@/lib/multiplayerShared";
import { MultiplayerGameCard } from "./MultiplayerGameCard";

interface MultiplayerGameGridProps {
  games: MultiplayerGameMeta[];
  openRoomsByGame?: Partial<Record<MultiplayerGameType, number>>;
  onSelectGame: (game: MultiplayerGameMeta) => void;
}

export function MultiplayerGameGrid({
  games,
  openRoomsByGame = {},
  onSelectGame,
}: MultiplayerGameGridProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div
      data-testid="multiplayer-grid"
      className="grid grid-cols-1 min-[340px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5"
    >
      {games.map((game, index) => (
        <motion.div
          key={game.id}
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reducedMotion ? 0 : 0.22,
            delay: reducedMotion ? 0 : Math.min(index * 0.035, 0.25),
            ease: "easeOut",
          }}
        >
          <MultiplayerGameCard
            game={game}
            liveRoomCount={openRoomsByGame[game.id] || 0}
            priority={index < 5}
            onSelect={onSelectGame}
          />
        </motion.div>
      ))}
    </div>
  );
}

export function MultiplayerSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 min-[340px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className="rounded-[18px] overflow-hidden bg-[#171A22] border border-[#2B303B] animate-pulse"
          >
            <div className="aspect-video w-full bg-[#1D212B]" />
            <div className="p-4 space-y-3">
              <div className="h-4 w-3/4 rounded bg-[#1D212B]" />
              <div className="h-3 w-full rounded bg-[#1D212B]" />
              <div className="flex gap-2">
                <div className="h-5 w-16 rounded bg-[#1D212B]" />
                <div className="h-5 w-14 rounded bg-[#1D212B]" />
              </div>
              <div className="h-9 w-full rounded-xl bg-[#1D212B]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
