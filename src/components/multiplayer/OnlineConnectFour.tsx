"use client";

import React, { useEffect, useState } from "react";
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

export function OnlineConnectFour({ room, playerNumber, onAction, isSubmitting }: Props) {
  const state = room.connectFour;
  const isMyTurn = room.status === "playing" && state?.currentTurn === playerNumber;
  const isFinished = room.status === "finished";
  const [hoverCol, setHoverCol] = useState<number | null>(null);

  const myColorName = playerNumber === 1 ? "Red" : "Gold";

  useEffect(() => {
    if (isMyTurn) sound.playTurnChime();
  }, [state?.currentTurn, isMyTurn]);

  const handleDrop = async (col: number) => {
    if (!isMyTurn || isSubmitting || !state || isFinished) return;
    if (state.board[col] !== null) return;
    sound.playDrop();
    await onAction("drop_disc", { col });
  };

  const board = state?.board || Array(42).fill(null);
  const winningCells = state?.winningCells || [];

  return (
    <div className="w-full rounded-2xl bg-[#171B24] border border-[#2A3140] p-3 sm:p-5 flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-[#10131A] border border-[#2A3140] text-[#F8FAFC] font-semibold">
          <TurnBeacon active={isMyTurn} colorClass={playerNumber === 1 ? "bg-[#F87171]" : "bg-[#FBBF24]"} />
          You play {myColorName}
        </span>
        <span className="text-[#94A3B8]">Connect 4 in a line to win</span>
      </div>

      <div className="w-full max-w-[min(92vw,520px)] flex flex-col items-center">
        {/* Column Drop Selectors */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2 w-full mb-2">
          {Array.from({ length: 7 }).map((_, col) => {
            const isColFull = board[col] !== null;
            const canDrop = isMyTurn && !isColFull && !isFinished;

            return (
              <button
                key={col}
                type="button"
                onClick={() => handleDrop(col)}
                onMouseEnter={() => setHoverCol(col)}
                onMouseLeave={() => setHoverCol(null)}
                disabled={!canDrop}
                aria-label={`Drop disc in column ${col + 1}`}
                className={`min-h-[44px] rounded-xl flex items-center justify-center transition-colors btn-tactile ${
                  canDrop
                    ? playerNumber === 1
                      ? "bg-[#F87171]/15 hover:bg-[#F87171] text-[#F87171] hover:text-[#090B10] border border-[#F87171]/35 cursor-pointer"
                      : "bg-[#FBBF24]/15 hover:bg-[#FBBF24] text-[#FBBF24] hover:text-[#090B10] border border-[#FBBF24]/35 cursor-pointer"
                    : "opacity-25 cursor-not-allowed bg-[#10131A] border border-[#2A3140] text-[#94A3B8]"
                }`}
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            );
          })}
        </div>

        {/* 7x6 Board */}
        <div className="connect-grid w-full aspect-[7/6] bg-[#202632] p-2 sm:p-3 rounded-2xl border-2 border-[#2A3140] shadow-inner">
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 h-full">
            {Array.from({ length: 42 }).map((_, idx) => {
              const cellVal = board[idx];
              const isWinningCell = winningCells.includes(idx);
              const col = idx % 7;
              const isPreview = isMyTurn && hoverCol === col && cellVal === null && (idx>=35||board[idx+7]!==null) && !isFinished;

              return (
                <button
                  key={idx}
                        data-disc={cellVal} style={{"--fall":Math.floor(idx/7)+1} as React.CSSProperties}
                  type="button"
                  disabled={!isMyTurn || isFinished || board[col] !== null}
                  onClick={() => handleDrop(col)}
                  onMouseEnter={() => setHoverCol(col)}
                  onMouseLeave={() => setHoverCol(null)}
                  aria-label={`Row ${Math.floor(idx / 7) + 1} Column ${col + 1}`}
                  className={`aspect-square rounded-full flex items-center justify-center transition-all ${
                    cellVal === null
                      ? "bg-[#090B10] border border-[#2A3140]"
                      : cellVal === 1
                      ? "bg-[#F87171] shadow-md animate-disc-drop"
                      : "bg-[#FBBF24] shadow-md animate-disc-drop"
                  } ${isWinningCell ? "ring-3 ring-[#A3E635] scale-105 animate-win-pulse" : ""} ${
                    isMyTurn && !isFinished && board[col] === null ? "cursor-pointer" : "cursor-default"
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
        </div>
      </div>
    </div>
  );
}
