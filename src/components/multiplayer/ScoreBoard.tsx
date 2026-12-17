"use client";

import React from "react";
import { MultiplayerRoom } from "@/lib/multiplayerStore";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";

interface ScoreBoardProps {
  room: MultiplayerRoom;
  playerNumber: 1 | 2;
  currentTurn?: 1 | 2;
  p1Score?: number;
  p2Score?: number;
}

export function ScoreBoard({
  room,
  playerNumber,
  currentTurn,
  p1Score,
  p2Score,
}: ScoreBoardProps) {
  const p1 = room.players.find((p) => p.playerNumber === 1);
  const p2 = room.players.find((p) => p.playerNumber === 2);

  const s1 = p1Score ?? room.scores.p1;
  const s2 = p2Score ?? room.scores.p2;
  const isPlaying = room.status === "playing";

  return (
    <div className="grid grid-cols-2 gap-2.5 w-full">
      {/* Player 1 */}
      <div
        className={`flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-xl border transition-all ${
          isPlaying && currentTurn === 1
            ? "bg-[#202632] border-[#818CF8]"
            : "bg-[#171B24] border-[#2A3140]"
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <PlayerAvatar
            avatarId={p1?.avatar || "fox"}
            name={p1?.name}
            size="sm"
            isHost={p1?.role === "host"}
            connected={p1?.connected}
            activeTurn={isPlaying && currentTurn === 1}
          />
          <div className="min-w-0">
            <span className="text-xs font-display font-bold text-[#F8FAFC] block truncate">
              {p1?.name || "Player 1"} {playerNumber === 1 ? "(You)" : ""}
            </span>
            <span className="text-[10px] font-medium text-[#818CF8] block">
              {isPlaying && currentTurn === 1 ? "Active Turn" : "Player 1"}
            </span>
          </div>
        </div>
        <span className="font-mono text-lg sm:text-xl font-bold text-[#F8FAFC] shrink-0">
          {s1}
        </span>
      </div>

      {/* Player 2 */}
      <div
        className={`flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-xl border transition-all ${
          isPlaying && currentTurn === 2
            ? "bg-[#202632] border-[#A3E635]"
            : "bg-[#171B24] border-[#2A3140]"
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <PlayerAvatar
            avatarId={p2?.avatar || "bolt"}
            name={p2?.name}
            size="sm"
            isHost={p2?.role === "host"}
            connected={p2 ? p2.connected : false}
            activeTurn={isPlaying && currentTurn === 2}
          />
          <div className="min-w-0">
            <span className="text-xs font-display font-bold text-[#F8FAFC] block truncate">
              {p2 ? `${p2.name}${playerNumber === 2 ? " (You)" : ""}` : "Waiting…"}
            </span>
            <span className="text-[10px] font-medium text-[#A3E635] block">
              {isPlaying && currentTurn === 2 ? "Active Turn" : "Player 2"}
            </span>
          </div>
        </div>
        <span className="font-mono text-lg sm:text-xl font-bold text-[#F8FAFC] shrink-0">
          {s2}
        </span>
      </div>
    </div>
  );
}
