"use client";

import React, { useCallback, useEffect, useRef } from "react";
import type { MultiplayerRoom, RoomActionPayload } from "@/lib/multiplayerStore";
import { TurnBeacon } from "@/components/game/GameMotion";
import { sound } from "@/lib/audio";

interface Props {
  room: MultiplayerRoom;
  playerNumber: 1 | 2;
  onAction: (action: string, payload?: RoomActionPayload) => Promise<void>;
  isSubmitting: boolean;
}

function cellCenter(idx: number): { x: number; y: number } {
  const col = idx % 3;
  const row = Math.floor(idx / 3);
  return { x: 50 + col * 100, y: 50 + row * 100 };
}

export function OnlineTicTacToe({ room, playerNumber, onAction, isSubmitting }: Props) {
  const state = room.ticTacToe;
  const isMyTurn = room.status === "playing" && state?.currentTurn === playerNumber;
  const isFinished = room.status === "finished";
  const mySymbol = playerNumber === 1 ? "X" : "O";
  const pendingRef = useRef(false);

  useEffect(() => {
    if (isMyTurn) sound.playTurnChime();
  }, [state?.currentTurn, isMyTurn]);

  const handleCellClick = useCallback(
    async (index: number) => {
      if (
        !isMyTurn ||
        isSubmitting ||
        pendingRef.current ||
        !state ||
        state.board[index] !== null ||
        isFinished
      ) {
        return;
      }
      pendingRef.current = true;
      sound.playClick();
      try {
        await onAction("move", { index });
      } finally {
        pendingRef.current = false;
      }
    },
    [isFinished, isMyTurn, isSubmitting, onAction, state]
  );

  // Keyboard 1-9 support matching standard keypad/row grid order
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
      if (/^[1-9]$/.test(e.key)) {
        void handleCellClick(Number(e.key) - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleCellClick]);

  if (!state) return null;

  const winLine = state.winningLine;
  const winStart = winLine && winLine.length >= 2 ? cellCenter(winLine[0]) : null;
  const winEnd = winLine && winLine.length >= 2 ? cellCenter(winLine[winLine.length - 1]) : null;

  return (
    <div className="w-full rounded-2xl bg-[#171B24] border border-[#2A3140] p-4 sm:p-5 flex flex-col items-center gap-3.5 max-h-[calc(100dvh-12rem)]">
      <div className="w-full flex items-center justify-between text-xs text-[#94A3B8]">
        <span className="inline-flex items-center gap-2">
          <TurnBeacon active={isMyTurn} colorClass="bg-[#BEF43E]" />
          You are <strong className="font-mono text-[#F8FAFC]">{mySymbol}</strong>
        </span>
        <span>{isMyTurn ? "Your turn (Keys 1-9)" : isFinished ? "Match finished" : "Opponent's turn"}</span>
      </div>

      <div className="relative w-full max-w-[min(82vw,340px)] aspect-square">
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 w-full h-full">
          {state.board.map((cell, idx) => {
            const isWinningCell = Boolean(winLine?.includes(idx));
            const canPlay = isMyTurn && !isSubmitting && cell === null && !isFinished;

            return (
              <button
                key={idx}
                type="button"
                disabled={!canPlay}
                onClick={() => void handleCellClick(idx)}
                aria-label={`Square ${idx + 1}${cell ? ` (${cell})` : ""}`}
                className={`relative rounded-2xl flex items-center justify-center transition-colors aspect-square btn-tactile ${
                  isWinningCell
                    ? "bg-[#BEF43E]/16 border-2 border-[#BEF43E]"
                    : cell === "X"
                      ? "bg-[#202632] border border-[#818CF8]/40"
                      : cell === "O"
                        ? "bg-[#202632] border border-[#BEF43E]/40"
                        : canPlay
                          ? "bg-[#10131A] hover:bg-[#202632] border border-[#2A3140] hover:border-[#BEF43E]/60 cursor-pointer"
                          : "bg-[#10131A] border border-[#2A3140] opacity-75 cursor-default"
                }`}
              >
                {cell === "X" && (
                  <svg viewBox="0 0 64 64" className="w-[56%] h-[56%] stroke-[#818CF8]" fill="none" strokeWidth="7" strokeLinecap="round">
                    <line
                      x1="15"
                      y1="15"
                      x2="49"
                      y2="49"
                      pathLength={100}
                      strokeDasharray="100"
                      className="animate-svg-draw"
                    />
                    <line
                      x1="49"
                      y1="15"
                      x2="15"
                      y2="49"
                      pathLength={100}
                      strokeDasharray="100"
                      className="animate-svg-draw-delay"
                    />
                  </svg>
                )}
                {cell === "O" && (
                  <svg viewBox="0 0 64 64" className="w-[58%] h-[58%] stroke-[#BEF43E]" fill="none" strokeWidth="7" strokeLinecap="round">
                    <circle
                      cx="32"
                      cy="32"
                      r="18"
                      pathLength={100}
                      strokeDasharray="100"
                      transform="rotate(-90 32 32)"
                      className="animate-svg-draw"
                    />
                  </svg>
                )}
                {!cell && canPlay && (
                  <span className="font-mono text-[10px] font-semibold text-[#475569] opacity-60">
                    {idx + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Animated Winning Line Strike */}
        {winStart && winEnd && (
          <svg
            viewBox="0 0 300 300"
            className="pointer-events-none absolute inset-0 w-full h-full z-20"
          >
            <line
              x1={winStart.x}
              y1={winStart.y}
              x2={winEnd.x}
              y2={winEnd.y}
              pathLength={100}
              strokeDasharray="100"
              stroke="#BEF43E"
              strokeWidth="10"
              strokeLinecap="round"
              className="animate-win-line drop-shadow-[0_0_8px_rgba(190,244,62,0.55)]"
            />
          </svg>
        )}
      </div>
    </div>
  );
}
