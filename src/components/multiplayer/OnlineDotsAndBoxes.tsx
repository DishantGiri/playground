"use client";

import React, { useEffect } from "react";
import type { MultiplayerRoom, RoomActionPayload } from "@/lib/multiplayerStore";
import { ScorePulse, TurnBeacon } from "@/components/game/GameMotion";
import { sound } from "@/lib/audio";

interface Props {
  room: MultiplayerRoom;
  playerNumber: 1 | 2;
  onAction: (action: string, payload?: RoomActionPayload) => Promise<void>;
  isSubmitting: boolean;
}

export function OnlineDotsAndBoxes({ room, playerNumber, onAction, isSubmitting }: Props) {
  const state = room.dotsAndBoxes;
  const isMyTurn = room.status === "playing" && state?.currentTurn === playerNumber;
  const isFinished = room.status === "finished";

  const gridSize = state?.gridSize || 3;
  const edgesSet = new Set(state?.edges || []);
  const boxes = state?.boxes || {};
  const totalBoxes = (gridSize - 1) * (gridSize - 1);
  const p1Score = state?.p1Score || 0;
  const p2Score = state?.p2Score || 0;
  const openBoxes = Math.max(0, totalBoxes - (p1Score + p2Score));

  useEffect(() => {
    if (isMyTurn) sound.playTurnChime();
  }, [state?.currentTurn, isMyTurn]);

  const handleClaimEdge = async (edgeKey: string) => {
    if (!isMyTurn || isSubmitting || edgesSet.has(edgeKey) || isFinished) return;
    sound.playClick();
    await onAction("claim_edge", { edge: edgeKey });
  };

  if (!state) return null;

  const spans = gridSize - 1;
  const dotSizePx = gridSize >= 10 ? 8 : gridSize >= 6 ? 11 : 14;
  const barThicknessPx = gridSize >= 10 ? 4 : gridSize >= 6 ? 6 : 8;

  return (
    <div className="w-full rounded-2xl bg-[#171B24] border border-[#2A3140] p-3 sm:p-5 flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between text-xs text-[#94A3B8]">
        <span className="inline-flex items-center gap-2">
          <TurnBeacon active={isMyTurn} colorClass="bg-[#A3E635]" />
          Grid: <strong className="font-mono text-[#F8FAFC]">{spans}×{spans}</strong>
        </span>
        <span>
          Open boxes: <ScorePulse value={openBoxes} className="font-mono font-bold text-[#A3E635]">{openBoxes}</ScorePulse>
        </span>
      </div>

      {/* Responsive Percentage-Positioned Board (Zero overflow from 320px to 2560px) */}
      <div className="w-full flex justify-center">
        <div className="w-full max-w-[min(86vw,500px)] aspect-square rounded-2xl bg-[#10131A] border border-[#2A3140] p-5 sm:p-7 select-none">
          <div className="relative w-full h-full">
            {/* Claimed Boxes */}
            {Array.from({ length: spans }).map((_, r) =>
              Array.from({ length: spans }).map((_, c) => {
                const boxKey = `${r}-${c}`;
                const owner = boxes[boxKey];
                if (!owner) return null;
                return (
                  <div
                    key={`box-${boxKey}`}
                    className={`absolute rounded-lg flex items-center justify-center font-display font-bold transition-all duration-200 animate-game-pop ${
                      owner === 1
                        ? "bg-[#818CF8]/22 text-[#818CF8] border border-[#818CF8]/45"
                        : "bg-[#A3E635]/22 text-[#A3E635] border border-[#A3E635]/45"
                    } ${gridSize >= 10 ? "text-[10px]" : gridSize >= 6 ? "text-xs" : "text-sm"}`}
                    style={{
                      left: `calc(${(c / spans) * 100}% + ${Math.ceil(dotSizePx / 2)}px)`,
                      top: `calc(${(r / spans) * 100}% + ${Math.ceil(dotSizePx / 2)}px)`,
                      width: `calc(${(1 / spans) * 100}% - ${dotSizePx}px)`,
                      height: `calc(${(1 / spans) * 100}% - ${dotSizePx}px)`,
                    }}
                  >
                    P{owner}
                  </div>
                );
              })
            )}

            {/* Horizontal Edges (with generous touch hit area) */}
            {Array.from({ length: gridSize }).map((_, r) =>
              Array.from({ length: spans }).map((_, c) => {
                const edgeKey = `h-${r}-${c}`;
                const isClaimed = edgesSet.has(edgeKey);
                const isLast = state.lastEdge === edgeKey;
                const canClick = isMyTurn && !isClaimed && !isSubmitting && !isFinished;

                return (
                  <button
                    key={edgeKey}
                    type="button"
                    disabled={!canClick}
                    onClick={() => handleClaimEdge(edgeKey)}
                    aria-label={`Horizontal edge row ${r} col ${c}`}
                    className={`group absolute -translate-y-1/2 flex items-center justify-center z-10 ${
                      canClick ? "cursor-pointer" : "cursor-default"
                    }`}
                    style={{
                      left: `calc(${(c / spans) * 100}% + ${Math.ceil(dotSizePx / 2)}px)`,
                      top: `${(r / spans) * 100}%`,
                      width: `calc(${(1 / spans) * 100}% - ${dotSizePx}px)`,
                      height: `${Math.max(24, barThicknessPx * 3)}px`,
                    }}
                  >
                    <span
                      className={`w-full rounded-full transition-colors ${
                        isClaimed
                          ? isLast
                            ? "bg-[#A3E635] animate-game-pop"
                            : "bg-[#818CF8]"
                          : canClick
                          ? "bg-[#2A3140] group-hover:bg-[#A3E635]/70"
                          : "bg-[#1E2430]"
                      }`}
                      style={{ height: `${isClaimed ? barThicknessPx : Math.max(3, barThicknessPx - 2)}px` }}
                    />
                  </button>
                );
              })
            )}

            {/* Vertical Edges (with generous touch hit area) */}
            {Array.from({ length: spans }).map((_, r) =>
              Array.from({ length: gridSize }).map((_, c) => {
                const edgeKey = `v-${r}-${c}`;
                const isClaimed = edgesSet.has(edgeKey);
                const isLast = state.lastEdge === edgeKey;
                const canClick = isMyTurn && !isClaimed && !isSubmitting && !isFinished;

                return (
                  <button
                    key={edgeKey}
                    type="button"
                    disabled={!canClick}
                    onClick={() => handleClaimEdge(edgeKey)}
                    aria-label={`Vertical edge row ${r} col ${c}`}
                    className={`group absolute -translate-x-1/2 flex items-center justify-center z-10 ${
                      canClick ? "cursor-pointer" : "cursor-default"
                    }`}
                    style={{
                      left: `${(c / spans) * 100}%`,
                      top: `calc(${(r / spans) * 100}% + ${Math.ceil(dotSizePx / 2)}px)`,
                      width: `${Math.max(24, barThicknessPx * 3)}px`,
                      height: `calc(${(1 / spans) * 100}% - ${dotSizePx}px)`,
                    }}
                  >
                    <span
                      className={`h-full rounded-full transition-colors ${
                        isClaimed
                          ? isLast
                            ? "bg-[#A3E635] animate-game-pop"
                            : "bg-[#818CF8]"
                          : canClick
                          ? "bg-[#2A3140] group-hover:bg-[#A3E635]/70"
                          : "bg-[#1E2430]"
                      }`}
                      style={{ width: `${isClaimed ? barThicknessPx : Math.max(3, barThicknessPx - 2)}px` }}
                    />
                  </button>
                );
              })
            )}

            {/* Grid Dots */}
            {Array.from({ length: gridSize }).map((_, r) =>
              Array.from({ length: gridSize }).map((_, c) => (
                <div
                  key={`dot-${r}-${c}`}
                  className="absolute rounded-full bg-[#F8FAFC] border-2 border-[#090B10] pointer-events-none -translate-x-1/2 -translate-y-1/2 z-20"
                  style={{
                    left: `${(c / spans) * 100}%`,
                    top: `${(r / spans) * 100}%`,
                    width: `${dotSizePx}px`,
                    height: `${dotSizePx}px`,
                  }}
                />
              ))
            )}
          </div>
        </div>
      </div>

      <p className="text-xs text-[#94A3B8] text-center">
        Connect adjacent dots. Completing a box grants a bonus turn.
      </p>
    </div>
  );
}
