"use client";

import React, { useEffect, useState } from "react";
import { MORRIS_ADJACENCY, isPartOfAnyMill } from "@/lib/multiplayerShared";
import type { MultiplayerRoom, RoomActionPayload } from "@/lib/multiplayerStore";
import { TurnBeacon } from "@/components/game/GameMotion";
import { sound } from "@/lib/audio";

interface Props {
  room: MultiplayerRoom;
  playerNumber: 1 | 2;
  onAction: (action: string, payload?: RoomActionPayload) => Promise<void>;
  isSubmitting: boolean;
}

const POSITIONS = [
  { id: 0, x: 50, y: 50 },
  { id: 1, x: 250, y: 50 },
  { id: 2, x: 450, y: 50 },
  { id: 3, x: 450, y: 250 },
  { id: 4, x: 450, y: 450 },
  { id: 5, x: 250, y: 450 },
  { id: 6, x: 50, y: 450 },
  { id: 7, x: 50, y: 250 },
  { id: 8, x: 115, y: 115 },
  { id: 9, x: 250, y: 115 },
  { id: 10, x: 385, y: 115 },
  { id: 11, x: 385, y: 250 },
  { id: 12, x: 385, y: 385 },
  { id: 13, x: 250, y: 385 },
  { id: 14, x: 115, y: 385 },
  { id: 15, x: 115, y: 250 },
  { id: 16, x: 180, y: 180 },
  { id: 17, x: 250, y: 180 },
  { id: 18, x: 320, y: 180 },
  { id: 19, x: 320, y: 250 },
  { id: 20, x: 320, y: 320 },
  { id: 21, x: 250, y: 320 },
  { id: 22, x: 180, y: 320 },
  { id: 23, x: 180, y: 250 },
];

export function OnlineNineMensMorris({ room, playerNumber, onAction, isSubmitting }: Props) {
  const state = room.nineMensMorris;
  const isMyTurn = room.status === "playing" && state?.currentTurn === playerNumber;
  const isFinished = room.status === "finished";
  const [selectedForTurn, setSelectedForTurn] = useState<{ turn: number; node: number | null }>({
    turn: -1,
    node: null,
  });
  const currentTurnVal = state?.currentTurn ?? -1;
  const selectedNode = selectedForTurn.turn === currentTurnVal ? selectedForTurn.node : null;

  useEffect(() => {
    if (isMyTurn) sound.playTurnChime();
  }, [state?.currentTurn, isMyTurn]);

  if (!state) return null;

  const opponentNum: 1 | 2 = playerNumber === 1 ? 2 : 1;
  const myAlive = playerNumber === 1 ? state.p1Alive : state.p2Alive;
  const canFly = state.phase !== "place" && myAlive === 3 && state.flyAllowed;

  // Determine legal target nodes when moving
  const legalTargets = new Set<number>();
  if (isMyTurn && state.phase !== "place" && !state.millToClaim && selectedNode !== null) {
    if (canFly) {
      state.board.forEach((cell, idx) => {
        if (cell === null) legalTargets.add(idx);
      });
    } else {
      (MORRIS_ADJACENCY[selectedNode] || []).forEach((n) => {
        if (state.board[n] === null) legalTargets.add(n);
      });
    }
  }

  // Determine removable enemy pieces when millToClaim is active
  const removableTargets = new Set<number>();
  if (isMyTurn && state.millToClaim) {
    const oppPositions = state.board
      .map((v, i) => (v === opponentNum ? i : -1))
      .filter((i) => i !== -1);
    const nonMill = oppPositions.filter((i) => !isPartOfAnyMill(state.board, i, opponentNum));
    const eligible = nonMill.length > 0 ? nonMill : oppPositions;
    eligible.forEach((i) => removableTargets.add(i));
  }

  const handleNodeClick = async (pos: number) => {
    if (!isMyTurn || isSubmitting || isFinished) return;

    if (state.millToClaim) {
      if (removableTargets.has(pos)) {
        sound.playClick();
        await onAction("remove_piece", { pos });
      }
      return;
    }

    if (state.phase === "place") {
      if (state.board[pos] === null) {
        sound.playClick();
        await onAction("place_piece", { pos });
      }
      return;
    }

    const piece = state.board[pos];
    if (piece === playerNumber) {
      sound.playClick();
      setSelectedForTurn((prev) => ({
        turn: currentTurnVal,
        node: prev.turn === currentTurnVal && prev.node === pos ? null : pos,
      }));
    } else if (selectedNode !== null && legalTargets.has(pos)) {
      sound.playClick();
      await onAction("move_piece", { from: selectedNode, to: pos });
      setSelectedForTurn({ turn: currentTurnVal, node: null });
    }
  };

  let instruction = "Wait for opponent's move";
  if (isFinished) {
    instruction = room.winReason || "Match complete";
  } else if (isMyTurn) {
    if (state.millToClaim) instruction = "Mill formed! Tap an enemy piece to remove it.";
    else if (state.phase === "place") instruction = "Place a piece on any empty intersection.";
    else if (selectedNode === null)
      instruction = canFly
        ? "Flying active (3 pieces): Select a piece, then tap any empty spot."
        : "Select one of your pieces to move.";
    else instruction = "Tap a highlighted empty spot to move.";
  }

  return (
    <div className="w-full rounded-2xl bg-[#171B24] border border-[#2A3140] p-3 sm:p-5 flex flex-col items-center gap-4">
      <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-1 rounded-xl bg-[#10131A] border border-[#2A3140] text-[#818CF8] font-mono font-bold">
            P1: {state.p1Hand > 0 ? `${state.p1Hand} hand` : `${state.p1Alive} on board`}
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-[#10131A] border border-[#2A3140] text-[#A3E635] font-mono font-bold">
            P2: {state.p2Hand > 0 ? `${state.p2Hand} hand` : `${state.p2Alive} on board`}
          </span>
        </div>
        <span
          className={`inline-flex items-center gap-2 font-semibold ${
            state.millToClaim && isMyTurn ? "text-[#FBBF24]" : "text-[#94A3B8]"
          }`}
        >
          <TurnBeacon active={isMyTurn} colorClass={state.millToClaim ? "bg-[#FBBF24]" : "bg-[#A3E635]"} />
          {instruction}
        </span>
      </div>

      {/* Board */}
      <div className="w-full max-w-[min(88vw,460px)] aspect-square bg-[#10131A] rounded-2xl border border-[#2A3140] p-3 relative select-none">
        <svg viewBox="0 0 500 500" className="w-full h-full stroke-[#3B4459] stroke-[3]">
          <rect x="50" y="50" width="400" height="400" fill="none" rx="4" />
          <rect x="115" y="115" width="270" height="270" fill="none" rx="4" />
          <rect x="180" y="180" width="140" height="140" fill="none" rx="4" />
          <line x1="250" y1="50" x2="250" y2="180" />
          <line x1="250" y1="320" x2="250" y2="450" />
          <line x1="50" y1="250" x2="180" y2="250" />
          <line x1="320" y1="250" x2="450" y2="250" />
        </svg>

        {POSITIONS.map((pos) => {
          const piece = state.board[pos.id];
          const isSelected = selectedNode === pos.id;
          const isLegalTarget = legalTargets.has(pos.id);
          const isRemovable = removableTargets.has(pos.id);
          const canPlaceHere = isMyTurn && state.phase === "place" && !state.millToClaim && piece === null;
          const canSelectMine = isMyTurn && state.phase !== "place" && !state.millToClaim && piece === playerNumber;
          const clickable = canPlaceHere || canSelectMine || isLegalTarget || isRemovable;

          return (
            <button
              key={pos.id}
              type="button"
              onClick={() => handleNodeClick(pos.id)}
              disabled={!clickable || isSubmitting || isFinished}
              aria-label={`Board node ${pos.id}`}
              style={{
                left: `${(pos.x / 500) * 100}%`,
                top: `${(pos.y / 500) * 100}%`,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full ${
                clickable ? "cursor-pointer" : "cursor-default"
              }`}
            >
              <span
                key={piece ?? "empty"}
                className={`rounded-full transition-all flex items-center justify-center font-mono text-[10px] font-bold ${
                  piece === 1
                    ? "w-7 h-7 sm:w-8 sm:h-8 bg-[#818CF8] text-[#090B10] border-2 border-[#F8FAFC] shadow-md animate-game-pop"
                    : piece === 2
                    ? "w-7 h-7 sm:w-8 sm:h-8 bg-[#A3E635] text-[#090B10] border-2 border-[#F8FAFC] shadow-md animate-game-pop"
                    : isLegalTarget
                    ? "w-5 h-5 bg-[#A3E635]/40 border-2 border-[#A3E635] animate-pulse"
                    : canPlaceHere
                    ? "w-4 h-4 bg-[#2A3140] border-2 border-[#94A3B8] hover:bg-[#A3E635]"
                    : "w-3.5 h-3.5 bg-[#202632] border border-[#3B4459]"
                } ${isSelected ? "ring-3 ring-[#FBBF24] scale-110" : ""} ${
                  isRemovable ? "ring-3 ring-[#F87171] scale-110 animate-bomb-pulse" : ""
                }`}
              >
                {piece === 1 ? "1" : piece === 2 ? "2" : ""}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
