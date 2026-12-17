"use client";

import React, { useEffect, useState, useRef } from "react";
import { CheckCircle2, Eye, Sparkles } from "lucide-react";
import { MultiplayerRoom } from "@/lib/multiplayerStore";
import { sound } from "@/lib/audio";

interface Props {
  room: MultiplayerRoom;
  playerNumber: 1 | 2;
  onAction: (action: string, payload?: any) => Promise<void>;
  isSubmitting: boolean;
  serverClockOffsetMs?: number;
}

export function OnlineMemoryDuel({
  room,
  playerNumber,
  onAction,
  isSubmitting,
  serverClockOffsetMs = 0,
}: Props) {
  const state = room.memoryDuel;
  const isMyTurn = room.status === "playing" && state?.currentTurn === playerNumber;
  const isFinished = room.status === "finished";

  const [localFlipped, setLocalFlipped] = useState<number[]>([]);
  const [isPeekActive, setIsPeekActive] = useState<boolean>(false);
  const peekTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isMyTurn && !isPeekActive) sound.playTurnChime();
  }, [state?.currentTurn, isMyTurn, isPeekActive]);

  useEffect(() => {
    if (!state) return;
    if (peekTimerRef.current) {
      clearTimeout(peekTimerRef.current);
      peekTimerRef.current = null;
    }

    const serverFlipped = state.flippedIndices || [];
    if (serverFlipped.length >= 2 && state.flipTimestamp) {
      const serverNow = Date.now() + serverClockOffsetMs;
      const elapsed = Math.max(0, serverNow - state.flipTimestamp);
      const remaining = Math.max(0, 1200 - elapsed);

      if (remaining > 50) {
        setLocalFlipped(serverFlipped);
        setIsPeekActive(true);
        peekTimerRef.current = setTimeout(() => {
          setLocalFlipped([]);
          setIsPeekActive(false);
        }, remaining);
      } else {
        setLocalFlipped([]);
        setIsPeekActive(false);
      }
    } else {
      setLocalFlipped(serverFlipped);
      setIsPeekActive(false);
    }

    return () => {
      if (peekTimerRef.current) clearTimeout(peekTimerRef.current);
    };
  }, [state?.flippedIndices, state?.flipTimestamp, serverClockOffsetMs]);

  const handleCardClick = async (index: number) => {
    if (!isMyTurn || isSubmitting || !state || isPeekActive || isFinished) return;
    const card = state.cards[index];
    if (!card || card.matched || card.isWildcard || localFlipped.includes(index)) return;
    sound.playFlip();
    await onAction("flip_card", { index });
  };

  if (!state) return null;

  const cards = state.cards || [];
  const matchedCount = state.p1Score + state.p2Score;
  const cols = state.cols || (cards.length === 24 ? 6 : 4);
  const totalPairs = state.totalPairs || Math.floor(cards.length / 2);

  return (
    <div className="w-full rounded-2xl bg-[#171B24] border border-[#2A3140] p-3 sm:p-5 flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#10131A] border border-[#2A3140] text-[#F8FAFC] font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" />
          <span className="font-mono">
            {matchedCount}/{totalPairs}
          </span>
          <span className="text-[#94A3B8]">Pairs</span>
        </span>

        {isPeekActive && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#FBBF24]/15 border border-[#FBBF24]/30 text-[#FBBF24] font-semibold">
            <Eye className="w-3.5 h-3.5" />
            Memorize…
          </span>
        )}
      </div>

      {/* Responsive Grid: 4 cols on mobile, 6 cols on sm+ when 24 cards */}
      <div
        className={`grid gap-2 sm:gap-2.5 w-full mx-auto ${
          cols === 6
            ? "grid-cols-4 sm:grid-cols-6 max-w-[560px]"
            : "grid-cols-4 max-w-[440px]"
        }`}
      >
        {cards.map((card, idx) => {
          const isFlipped = localFlipped.includes(idx);
          const isMatched = card.matched;
          const isClickable =
            isMyTurn && !isMatched && !isFlipped && !isFinished && !isPeekActive;

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleCardClick(idx)}
              disabled={!isClickable}
              aria-label={isFlipped || isMatched ? card.iconKey : `Card ${idx + 1}`}
              className={`aspect-[3/4] w-full select-none relative ${
                isClickable ? "cursor-pointer" : "cursor-default"
              }`}
              style={{ perspective: "900px" }}
            >
              <div
                className="w-full h-full relative transition-transform duration-300 ease-out"
                style={{
                  transformStyle: "preserve-3d",
                  transform: isFlipped || isMatched ? "rotateY(180deg)" : "rotateY(0deg)",
                }}
              >
                {/* Card Back */}
                <div
                  className={`absolute inset-0 rounded-xl border flex items-center justify-center transition-colors ${
                    isClickable
                      ? "bg-[#202632] border-[#3B4459] hover:border-[#A3E635]"
                      : "bg-[#171B24] border-[#2A3140] opacity-85"
                  }`}
                  style={{
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                  }}
                >
                  <Sparkles className="w-5 h-5 text-[#818CF8]" />
                </div>

                {/* Card Front */}
                <div
                  className={`absolute inset-0 rounded-xl border-2 bg-[#10131A] flex flex-col items-center justify-between p-1.5 overflow-hidden ${
                    isMatched
                      ? card.matchedBy === 1
                        ? "border-[#818CF8]"
                        : "border-[#A3E635]"
                      : "border-[#F8FAFC]/60"
                  }`}
                  style={{
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                    transform: "rotateY(180deg)",
                  }}
                >
                  <div className="w-full flex justify-end">
                    {isMatched && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold text-[#090B10] ${
                          card.matchedBy === 1 ? "bg-[#818CF8]" : "bg-[#A3E635]"
                        }`}
                      >
                        P{card.matchedBy}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 w-full flex items-center justify-center overflow-hidden p-0.5">
                    {card.image && (card.image.startsWith("/") || card.image.startsWith("http")) ? (
                      <img
                        src={card.image}
                        alt={card.iconKey}
                        className="w-full h-full object-contain pointer-events-none select-none"
                      />
                    ) : (
                      <span className="text-2xl">{card.image || card.iconKey}</span>
                    )}
                  </div>

                  <span className="text-[9px] font-semibold uppercase tracking-wider text-[#94A3B8] truncate w-full text-center">
                    {card.iconKey}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
