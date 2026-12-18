"use client";

import React, { useEffect, useRef, useState } from "react";
import type { CardThemeMode } from "./CardBackPattern";
import { MemoryCard } from "./MemoryCard";

export interface MemoryBoardCard {
  id: string | number;
  iconKey: string;
  image?: string;
  name?: string;
  matched: boolean;
  matchedBy?: 1 | 2;
}

interface MemoryGameBoardProps {
  cards: MemoryBoardCard[];
  flippedIndices: number[];
  cols: number;
  disabled: boolean;
  theme?: CardThemeMode;
  onSelectCard: (index: number) => void;
}

/**
 * Responsive, viewport-fitted Memory Card grid tracking newly matched bursts
 * and brief mismatch shakes without overlapping card flip transitions.
 */
export function MemoryGameBoard({
  cards,
  flippedIndices,
  cols,
  disabled,
  theme = "dark",
  onSelectCard,
}: MemoryGameBoardProps) {
  const prevMatchedRef = useRef<Set<string | number>>(new Set());
  const [recentMatched, setRecentMatched] = useState<Set<string | number>>(
    () => new Set()
  );

  // Detect newly matched cards to trigger 900ms star particle celebration once
  useEffect(() => {
    const currentMatched = new Set(
      cards.filter((c) => c.matched).map((c) => c.id)
    );
    const newlyAdded: Array<string | number> = [];
    for (const id of currentMatched) {
      if (!prevMatchedRef.current.has(id)) {
        newlyAdded.push(id);
      }
    }
    prevMatchedRef.current = currentMatched;

    if (newlyAdded.length === 0) return;

    const addTimer = setTimeout(() => {
      setRecentMatched((prev) => {
        const next = new Set(prev);
        newlyAdded.forEach((id) => next.add(id));
        return next;
      });
    }, 0);

    const clearTimer = setTimeout(() => {
      setRecentMatched((prev) => {
        const next = new Set(prev);
        newlyAdded.forEach((id) => next.delete(id));
        return next;
      });
    }, 900);

    return () => {
      clearTimeout(addTimer);
      clearTimeout(clearTimer);
    };
  }, [cards]);

  // Identify temporary mismatch pair when 2 unmatched cards are flipped
  const isMismatchPair =
    flippedIndices.length >= 2 &&
    cards[flippedIndices[0]] &&
    cards[flippedIndices[1]] &&
    cards[flippedIndices[0]].iconKey !== cards[flippedIndices[1]].iconKey;

  const rows = Math.max(1, Math.ceil(cards.length / Math.max(1, cols)));
  const gridTag = `${cols}x${rows}`;
  const gridClass =
    cols >= 6
      ? "grid-cols-4 sm:grid-cols-6"
      : "grid-cols-4";

  return (
    <div className="w-full flex items-center justify-center">
      <div
        data-grid={gridTag}
        className={`memory-deck grid gap-1.5 sm:gap-2.5 w-full mx-auto ${gridClass}`}
      >
        {cards.map((card, idx) => {
          const isFlipped = flippedIndices.includes(idx);
          const isMismatch = Boolean(isMismatchPair && isFlipped && !card.matched);

          return (
            <MemoryCard
              key={card.id}
              index={idx}
              iconKey={card.iconKey}
              image={card.image}
              label={card.name || card.iconKey}
              flipped={isFlipped}
              matched={card.matched}
              matchedBy={card.matchedBy}
              justMatched={recentMatched.has(card.id)}
              isMismatch={isMismatch}
              disabled={disabled || flippedIndices.length >= 2}
              theme={theme}
              onSelect={onSelectCard}
            />
          );
        })}
      </div>
    </div>
  );
}
