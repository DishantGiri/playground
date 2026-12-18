"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { MultiplayerRoom, RoomActionPayload } from "@/lib/multiplayerStore";
import { TurnBeacon } from "@/components/game/GameMotion";
import { sound } from "@/lib/audio";

interface Props {
  room: MultiplayerRoom;
  playerNumber: 1 | 2;
  onAction: (action: string, payload?: RoomActionPayload) => Promise<void>;
  isSubmitting: boolean;
}

function cellCenter7x6(idx: number): { x: number; y: number } {
  const col = idx % 7;
  const row = Math.floor(idx / 7);
  return {
    x: ((col + 0.5) / 7) * 700,
    y: ((row + 0.5) / 6) * 600,
  };
}

export function OnlineConnectFour({ room, playerNumber, onAction, isSubmitting }: Props) {
  const state = room.connectFour;
  const isMyTurn = room.status === "playing" && state?.currentTurn === playerNumber;
  const isFinished = room.status === "finished";
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const pendingRef = useRef(false);

  const myColorName = playerNumber === 1 ? "Red" : "Gold";

  useEffect(() => {
    if (isMyTurn) sound.playTurnChime();
  }, [state?.currentTurn, isMyTurn]);

  const handleDrop = useCallback(
    async (col: number) => {
      if (!isMyTurn || isSubmitting || pendingRef.current || !state || isFinished) return;
      if (col < 0 || col > 6 || state.board[col] !== null) return;
      pendingRef.current = true;
      sound.playDrop();
      try {
        await onAction("drop_disc", { col });
      } finally {
        pendingRef.current = false;
      }
    },
    [isFinished, isMyTurn, isSubmitting, onAction, state]
  );

  // Keyboard 1-7 and arrow controls for one-hand / desktop play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target as HTMLElement)?.closest("input,textarea")
      ) {
        return;
      }
      if (/^[1-7]$/.test(e.key)) {
        const col = Number(e.key) - 1;
        setHoverCol(col);
        void handleDrop(col);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setHoverCol((c) => (c === null ? 3 : (c + 6) % 7));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setHoverCol((c) => (c === null ? 3 : (c + 1) % 7));
      } else if ((e.key === "Enter" || e.key === " ") && hoverCol !== null) {
        e.preventDefault();
        void handleDrop(hoverCol);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDrop, hoverCol]);

  const board = state?.board || Array(42).fill(null);
  const winningCells = state?.winningCells || [];

  const winStart = winningCells.length >= 2 ? cellCenter7x6(winningCells[0]) : null;
  const winEnd =
    winningCells.length >= 2 ? cellCenter7x6(winningCells[winningCells.length - 1]) : null;

  return (
    <div className="w-full rounded-2xl bg-[#171B24] border border-[#2A3140] p-3 sm:p-5 flex flex-col items-center gap-3.5 max-h-[calc(100dvh-11rem)]">
      <div className="w-full flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-[#10131A] border border-[#2A3140] text-[#F8FAFC] font-semibold">
          <TurnBeacon
            active={isMyTurn}
            colorClass={playerNumber === 1 ? "bg-[#F87171]" : "bg-[#FBBF24]"}
          />
          You play {myColorName}
        </span>
        <span className="text-[#94A3B8]">Connect 4 in a line · Keys 1–7</span>
      </div>

      <div className="w-full max-w-[min(90vw,490px)] flex flex-col items-center">
        {/* Column Drop Selectors */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2 w-full mb-2">
          {Array.from({ length: 7 }).map((_, col) => {
            const isColFull = board[col] !== null;
            const canDrop = isMyTurn && !isColFull && !isFinished;
            const isFocused = hoverCol === col && canDrop;

            return (
              <button
                key={col}
                type="button"
                onClick={() => void handleDrop(col)}
                onMouseEnter={() => setHoverCol(col)}
                onMouseLeave={() => setHoverCol(null)}
                disabled={!canDrop}
                aria-label={`Drop disc in column ${col + 1}`}
                className={`min-h-[42px] rounded-xl flex items-center justify-center transition-colors btn-tactile ${
                  canDrop
                    ? playerNumber === 1
                      ? `${
                          isFocused ? "bg-[#F87171] text-[#090B10]" : "bg-[#F87171]/15 text-[#F87171]"
                        } hover:bg-[#F87171] hover:text-[#090B10] border border-[#F87171]/35 cursor-pointer`
                      : `${
                          isFocused ? "bg-[#FBBF24] text-[#090B10]" : "bg-[#FBBF24]/15 text-[#FBBF24]"
                        } hover:bg-[#FBBF24] hover:text-[#090B10] border border-[#FBBF24]/35 cursor-pointer`
                    : "opacity-25 cursor-not-allowed bg-[#10131A] border border-[#2A3140] text-[#94A3B8]"
                }`}
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            );
          })}
        </div>

        {/* 7x6 Board with Winning Line Drawn After Disc Settles */}
        <div className="relative connect-grid w-full aspect-[7/6] bg-[#202632] p-2 sm:p-3 rounded-2xl border-2 border-[#2A3140] shadow-inner overflow-hidden">
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 h-full">
            {Array.from({ length: 42 }).map((_, idx) => {
              const cellVal = board[idx];
              const isWinningCell = winningCells.includes(idx);
              const col = idx % 7;
              const row = Math.floor(idx / 7);
              const isPreview =
                isMyTurn &&
                hoverCol === col &&
                cellVal === null &&
                (idx >= 35 || board[idx + 7] !== null) &&
                !isFinished;

              return (
                <button
                  key={idx}
                  data-disc={cellVal}
                  style={{ "--fall": row + 1 } as React.CSSProperties}
                  type="button"
                  disabled={!isMyTurn || isFinished || board[col] !== null}
                  onClick={() => void handleDrop(col)}
                  onMouseEnter={() => setHoverCol(col)}
                  onMouseLeave={() => setHoverCol(null)}
                  aria-label={`Row ${row + 1} Column ${col + 1}`}
                  className={`aspect-square rounded-full flex items-center justify-center transition-colors ${
                    cellVal === null
                      ? "bg-[#090B10] border border-[#2A3140]"
                      : cellVal === 1
                        ? "bg-[#F87171] shadow-md animate-disc-drop"
                        : "bg-[#FBBF24] shadow-md animate-disc-drop"
                  } ${isWinningCell ? "ring-2 ring-[#BEF43E]" : ""} ${
                    isMyTurn && !isFinished && board[col] === null
                      ? "cursor-pointer"
                      : "cursor-default"
                  }`}
                >
                  {cellVal !== null && (
                    <span className="w-2/3 h-2/3 rounded-full border border-white/25 pointer-events-none" />
                  )}
                  {cellVal === null && isPreview && (
                    <span
                      className={`w-2/3 h-2/3 rounded-full opacity-35 pointer-events-none ${
                        playerNumber === 1 ? "bg-[#F87171]" : "bg-[#FBBF24]"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {winStart && winEnd && (
            <svg
              viewBox="0 0 700 600"
              className="pointer-events-none absolute inset-2 sm:inset-3 w-[calc(100%-1rem)] sm:w-[calc(100%-1.5rem)] h-[calc(100%-1rem)] sm:h-[calc(100%-1.5rem)] z-20"
            >
              <line
                x1={winStart.x}
                y1={winStart.y}
                x2={winEnd.x}
                y2={winEnd.y}
                pathLength={100}
                strokeDasharray="100"
                stroke="#BEF43E"
                strokeWidth="12"
                strokeLinecap="round"
                style={{ animationDelay: "280ms" }}
                className="animate-win-line drop-shadow-[0_0_8px_rgba(190,244,62,0.5)]"
              />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}
