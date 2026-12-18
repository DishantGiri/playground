"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  const spans = gridSize - 1;
  const edgesSet = useMemo(() => new Set(state?.edges || []), [state?.edges]);
  const boxes = state?.boxes || {};
  const totalBoxes = spans * spans;
  const p1Score = state?.p1Score || 0;
  const p2Score = state?.p2Score || 0;
  const openBoxes = Math.max(0, totalBoxes - (p1Score + p2Score));

  const boardRef = useRef<HTMLDivElement>(null);
  const pendingRef = useRef(false);
  const [nearestEdge, setNearestEdge] = useState<string | null>(null);

  useEffect(() => {
    if (isMyTurn) sound.playTurnChime();
  }, [state?.currentTurn, isMyTurn]);

  const handleClaimEdge = useCallback(
    async (edgeKey: string) => {
      if (!isMyTurn || isSubmitting || pendingRef.current || edgesSet.has(edgeKey) || isFinished) {
        return;
      }
      pendingRef.current = true;
      sound.playClick();
      try {
        await onAction("claim_edge", { edge: edgeKey });
      } finally {
        pendingRef.current = false;
      }
    },
    [edgesSet, isFinished, isMyTurn, isSubmitting, onAction]
  );

  /**
   * Computes the closest legal unclaimed edge under pointer coordinates so
   * tapping slightly off-center still snaps cleanly to the nearest segment.
   */
  const findNearestLegalEdge = (clientX: number, clientY: number): string | null => {
    if (!boardRef.current || !isMyTurn || isFinished) return null;
    const rect = boardRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    let bestKey: string | null = null;
    let bestDist = Infinity;

    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < spans; c++) {
        const key = `h-${r}-${c}`;
        if (!edgesSet.has(key)) {
          const cx = (c + 0.5) / spans;
          const cy = r / spans;
          const d = Math.hypot(nx - cx, ny - cy);
          if (d < bestDist) {
            bestDist = d;
            bestKey = key;
          }
        }
      }
    }

    for (let r = 0; r < spans; r++) {
      for (let c = 0; c < gridSize; c++) {
        const key = `v-${r}-${c}`;
        if (!edgesSet.has(key)) {
          const cx = c / spans;
          const cy = (r + 0.5) / spans;
          const d = Math.hypot(nx - cx, ny - cy);
          if (d < bestDist) {
            bestDist = d;
            bestKey = key;
          }
        }
      }
    }

    const snapRadius = 0.72 / spans;
    return bestDist <= snapRadius ? bestKey : null;
  };

  if (!state) return null;

  const dotSizePx = gridSize >= 10 ? 8 : gridSize >= 6 ? 11 : 14;
  const barThicknessPx = gridSize >= 10 ? 4 : gridSize >= 6 ? 6 : 8;

  return (
    <div className="w-full rounded-2xl bg-[#171B24] border border-[#2A3140] p-3 sm:p-5 flex flex-col items-center gap-3.5 max-h-[calc(100dvh-11rem)]">
      <div className="w-full flex items-center justify-between text-xs text-[#94A3B8]">
        <span className="inline-flex items-center gap-2">
          <TurnBeacon active={isMyTurn} colorClass="bg-[#BEF43E]" />
          Grid: <strong className="font-mono text-[#F8FAFC]">{spans}×{spans}</strong>
        </span>
        <span>
          Open boxes:{" "}
          <ScorePulse value={openBoxes} className="font-mono font-bold text-[#BEF43E]">
            {openBoxes}
          </ScorePulse>
        </span>
      </div>

      {/* Responsive Percentage-Positioned Board with Nearest-Edge Snap Preview */}
      <div className="w-full flex justify-center">
        <div
          className="w-full max-w-[min(84vw,470px)] aspect-square rounded-2xl bg-[#10131A] border border-[#2A3140] p-5 sm:p-7 select-none touch-none"
          onPointerMove={(e) => setNearestEdge(findNearestLegalEdge(e.clientX, e.clientY))}
          onPointerLeave={() => setNearestEdge(null)}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("button")) return;
            const target = findNearestLegalEdge(e.clientX, e.clientY);
            if (target) void handleClaimEdge(target);
          }}
        >
          <div ref={boardRef} className="relative w-full h-full">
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
                        ? "bg-[#818CF8]/24 text-[#818CF8] border border-[#818CF8]/50"
                        : "bg-[#BEF43E]/24 text-[#BEF43E] border border-[#BEF43E]/50"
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

            {/* Horizontal Edges */}
            {Array.from({ length: gridSize }).map((_, r) =>
              Array.from({ length: spans }).map((_, c) => {
                const edgeKey = `h-${r}-${c}`;
                const isClaimed = edgesSet.has(edgeKey);
                const isLast = state.lastEdge === edgeKey;
                const isNearest = !isClaimed && nearestEdge === edgeKey;
                const canClick = isMyTurn && !isClaimed && !isSubmitting && !isFinished;

                return (
                  <button
                    key={edgeKey}
                    type="button"
                    disabled={!canClick}
                    onClick={() => void handleClaimEdge(edgeKey)}
                    aria-label={`Horizontal edge row ${r} col ${c}`}
                    className={`group absolute -translate-y-1/2 flex items-center justify-center z-10 ${
                      canClick ? "cursor-pointer" : "cursor-default"
                    }`}
                    style={{
                      left: `calc(${(c / spans) * 100}% + ${Math.ceil(dotSizePx / 2)}px)`,
                      top: `${(r / spans) * 100}%`,
                      width: `calc(${(1 / spans) * 100}% - ${dotSizePx}px)`,
                      height: `${Math.max(26, barThicknessPx * 3)}px`,
                    }}
                  >
                    <span
                      className={`w-full rounded-full transition-all duration-150 origin-left ${
                        isClaimed
                          ? isLast
                            ? "bg-[#BEF43E] animate-game-pop"
                            : "bg-[#818CF8]"
                          : isNearest && canClick
                            ? "bg-[#BEF43E]/70 scale-y-125"
                            : canClick
                              ? "bg-[#2A3140] group-hover:bg-[#BEF43E]/65"
                              : "bg-[#1E2430]"
                      }`}
                      style={{
                        height: `${
                          isClaimed || (isNearest && canClick)
                            ? barThicknessPx
                            : Math.max(3, barThicknessPx - 2)
                        }px`,
                      }}
                    />
                  </button>
                );
              })
            )}

            {/* Vertical Edges */}
            {Array.from({ length: spans }).map((_, r) =>
              Array.from({ length: gridSize }).map((_, c) => {
                const edgeKey = `v-${r}-${c}`;
                const isClaimed = edgesSet.has(edgeKey);
                const isLast = state.lastEdge === edgeKey;
                const isNearest = !isClaimed && nearestEdge === edgeKey;
                const canClick = isMyTurn && !isClaimed && !isSubmitting && !isFinished;

                return (
                  <button
                    key={edgeKey}
                    type="button"
                    disabled={!canClick}
                    onClick={() => void handleClaimEdge(edgeKey)}
                    aria-label={`Vertical edge row ${r} col ${c}`}
                    className={`group absolute -translate-x-1/2 flex items-center justify-center z-10 ${
                      canClick ? "cursor-pointer" : "cursor-default"
                    }`}
                    style={{
                      left: `${(c / spans) * 100}%`,
                      top: `calc(${(r / spans) * 100}% + ${Math.ceil(dotSizePx / 2)}px)`,
                      width: `${Math.max(26, barThicknessPx * 3)}px`,
                      height: `calc(${(1 / spans) * 100}% - ${dotSizePx}px)`,
                    }}
                  >
                    <span
                      className={`h-full rounded-full transition-all duration-150 origin-top ${
                        isClaimed
                          ? isLast
                            ? "bg-[#BEF43E] animate-game-pop"
                            : "bg-[#818CF8]"
                          : isNearest && canClick
                            ? "bg-[#BEF43E]/70 scale-x-125"
                            : canClick
                              ? "bg-[#2A3140] group-hover:bg-[#BEF43E]/65"
                              : "bg-[#1E2430]"
                      }`}
                      style={{
                        width: `${
                          isClaimed || (isNearest && canClick)
                            ? barThicknessPx
                            : Math.max(3, barThicknessPx - 2)
                        }px`,
                      }}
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
        Tap or hover any line between dots. Completing a box awards a bonus turn!
      </p>
    </div>
  );
}
