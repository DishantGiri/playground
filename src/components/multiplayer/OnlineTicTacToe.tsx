"use client";

import React, { useEffect } from "react";
import type { MultiplayerRoom, RoomActionPayload } from "@/lib/multiplayerStore";
import { TurnBeacon } from "@/components/game/GameMotion";
import { sound } from "@/lib/audio";

interface Props {
  room: MultiplayerRoom;
  playerNumber: 1 | 2;
  onAction: (action: string, payload?: RoomActionPayload) => Promise<void>;
  isSubmitting: boolean;
}

export function OnlineTicTacToe({ room, playerNumber, onAction, isSubmitting }: Props) {
  const state = room.ticTacToe;
  const isMyTurn = room.status === "playing" && state?.currentTurn === playerNumber;
  const isFinished = room.status === "finished";
  const mySymbol = playerNumber === 1 ? "X" : "O";

  useEffect(() => {
    if (isMyTurn) sound.playTurnChime();
  }, [state?.currentTurn, isMyTurn]);

  const handleCellClick = async (index: number) => {
    if (!isMyTurn || isSubmitting || !state || state.board[index] !== null || isFinished) return;
    sound.playClick();
    await onAction("move", { index });
  };

  if (!state) return null;

  return (
    <div className="w-full rounded-2xl bg-[#171B24] border border-[#2A3140] p-4 sm:p-6 flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between text-xs text-[#94A3B8]">
        <span className="inline-flex items-center gap-2">
          <TurnBeacon active={isMyTurn} colorClass="bg-[#A3E635]" />
          You are <strong className="font-mono text-[#F8FAFC]">{mySymbol}</strong>
        </span>
        <span>{isMyTurn ? "Your turn" : isFinished ? "Match finished" : "Opponent's turn"}</span>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-3 w-full max-w-[340px] aspect-square">
        {state.board.map((cell, idx) => {
          const isWinningCell = state.winningLine?.includes(idx);
          const canPlay = isMyTurn && !isSubmitting && cell === null && !isFinished;

          return (
            <button
              key={idx}
              type="button"
              disabled={!canPlay}
              onClick={() => handleCellClick(idx)}
              aria-label={`Square ${idx + 1}${cell ? ` (${cell})` : ""}`}
              className={`rounded-2xl flex items-center justify-center font-display text-4xl sm:text-5xl font-bold transition-all aspect-square btn-tactile ${
                isWinningCell
                  ? "bg-[#A3E635]/20 text-[#A3E635] border-2 border-[#A3E635] animate-win-pulse"
                  : cell === "X"
                  ? "bg-[#202632] text-[#818CF8] border border-[#818CF8]/40"
                  : cell === "O"
                  ? "bg-[#202632] text-[#A3E635] border border-[#A3E635]/40"
                  : canPlay
                  ? "bg-[#10131A] hover:bg-[#202632] border border-[#2A3140] hover:border-[#A3E635]/60 cursor-pointer"
                  : "bg-[#10131A] border border-[#2A3140] opacity-70 cursor-default"
              }`}
            >
              {cell && <span className="animate-game-pop">{cell}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
