"use client";

import React, { useEffect, useState } from "react";
import { LogOut, Maximize2, Minimize2, Settings } from "lucide-react";
import { GAME_TITLES } from "@/lib/multiplayerShared";
import type { MultiplayerRoom } from "@/lib/multiplayerStore";
import { ConnectionIndicator, ConnectionState } from "@/components/ui/ConnectionIndicator";
import { AudioControls } from "@/components/ui/AudioControls";
import { GameTimer } from "./GameTimer";

interface GameHUDProps {
  room: MultiplayerRoom;
  playerNumber: 1 | 2;
  currentTurn?: 1 | 2;
  connectionState: ConnectionState;
  serverClockOffsetMs?: number;
  onRetryConnection?: () => void;
  onOpenSettings?: () => void;
  onLeave: () => void;
}

export function GameHUD({
  room,
  playerNumber,
  currentTurn,
  connectionState,
  serverClockOffsetMs = 0,
  onRetryConnection,
  onOpenSettings,
  onLeave,
}: GameHUDProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement));
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const opponent = room.players.find((p) => p.playerNumber !== playerNumber);
  const isMyTurn = room.status === "playing" && currentTurn === playerNumber;
  const timerSeconds = room.customOptions?.timerSeconds || 0;

  let statusLabel = "Waiting for Opponent";
  let statusTone = "bg-[#202632] text-[#94A3B8] border-[#2A3140]";

  if (room.status === "finished") {
    if (room.winner === "draw") {
      statusLabel = "Match Draw";
      statusTone = "bg-[#818CF8]/15 text-[#818CF8] border-[#818CF8]/35";
    } else if (room.winner === playerNumber) {
      statusLabel = "You Won!";
      statusTone = "bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/35";
    } else {
      statusLabel = `${opponent?.name || "Opponent"} Won`;
      statusTone = "bg-[#F87171]/15 text-[#F87171] border-[#F87171]/35";
    }
  } else if (room.status === "playing") {
    if (room.rps) {
      statusLabel = "Round " + room.rps.round;
    } else if (room.gameType === "reaction-duel") {
      statusLabel = `Round ${room.reactionDuel?.round || 1}`;
      statusTone = "bg-[#A3E635]/15 text-[#A3E635] border-[#A3E635]/35";
    } else if (isMyTurn) {
      statusLabel = "Your Turn";
      statusTone = "bg-[#A3E635] text-[#090B10] border-[#A3E635]";
    } else {
      statusLabel = opponent?.connected === false ? "Opponent Reconnecting…" : `${opponent?.name || "Opponent"}'s Turn`;
      statusTone = "bg-[#202632] text-[#F8FAFC] border-[#2A3140]";
    }
  }

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {}
  };

  return (
    <div className="w-full rounded-2xl bg-[#171B24] border border-[#2A3140] px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
      {/* Left: Game title, round, room code */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm sm:text-base font-bold text-[#F8FAFC] truncate">
              {GAME_TITLES[room.gameType]}
            </h2>
            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-lg bg-[#10131A] border border-[#2A3140] text-[#94A3B8]">
              #{room.code}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[#94A3B8]">
            <span>Match #{room.round || 1}</span>
            <span>•</span>
            <span>
              Score <strong className="font-mono text-[#F8FAFC]">{room.scores.p1}</strong>–
              <strong className="font-mono text-[#F8FAFC]">{room.scores.p2}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Center: Turn Notification + Timer */}
      <div className="flex items-center gap-2">
        <span
          className={`px-3.5 py-1.5 rounded-xl border text-xs font-display font-bold tracking-tight transition-all ${statusTone}`}
        >
          {statusLabel}
        </span>

        {room.status === "playing" && timerSeconds > 0 && (
          <GameTimer
            turnStartedAt={room.turnStartedAt}
            timerSeconds={timerSeconds}
            serverClockOffsetMs={serverClockOffsetMs}
            active={room.status === "playing"}
          />
        )}
      </div>

      {/* Right: Connection, Audio, Fullscreen, Settings, Exit */}
      <div className="flex items-center gap-1.5">
        <ConnectionIndicator state={connectionState} onRetry={onRetryConnection} />
        <AudioControls compact />

        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label="Toggle fullscreen"
          title="Fullscreen"
          className="hidden sm:flex min-w-[44px] min-h-[44px] rounded-xl items-center justify-center bg-[#171B24] border border-[#2A3140] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#202632] transition-colors cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            title="Settings"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center bg-[#171B24] border border-[#2A3140] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#202632] transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onLeave}
          aria-label="Exit game"
          title="Exit game"
          className="min-h-[44px] px-3 rounded-xl flex items-center gap-1.5 bg-[#F87171]/12 hover:bg-[#F87171]/22 border border-[#F87171]/35 text-[#F87171] text-xs font-semibold cursor-pointer btn-tactile"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Exit</span>
        </button>
      </div>
    </div>
  );
}
