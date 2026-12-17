"use client";

import React from "react";
import { Users, Loader2, ArrowRight } from "lucide-react";
import { MultiplayerGameType } from "@/lib/multiplayerShared";
import { getMultiplayerGame } from "@/lib/multiplayerGames";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";
import { GameThumbnail } from "./GameThumbnail";
import { sound } from "@/lib/audio";

export interface PublicRoomSummary {
  code: string;
  name?: string;
  gameType: MultiplayerGameType;
  hostName: string;
  hostAvatar?: string;
  playerCount: number;
  maxPlayers: number;
  status?: "waiting" | "playing" | "finished";
  createdAt: number;
}

interface LiveRoomCardProps {
  room: PublicRoomSummary;
  joining?: boolean;
  onJoin: (roomCode: string) => void;
}

export function LiveRoomCard({ room, joining = false, onJoin }: LiveRoomCardProps) {
  const game = getMultiplayerGame(room.gameType);

  return (
    <div className="rounded-2xl bg-[#171A22] border border-[#2B303B] hover:border-[#BEF43E]/45 p-3 sm:p-3.5 flex items-center justify-between gap-3 transition-colors duration-200">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {/* Small 16:9 game thumbnail */}
        <div className="w-20 aspect-video rounded-xl overflow-hidden bg-[#1D212B] border border-[#2B303B] shrink-0 hidden min-[420px]:block">
          <GameThumbnail src={game.thumbnail} alt={game.title} />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display text-sm font-bold text-white truncate">
              {game.title}
            </span>
            <span className="font-mono text-[11px] font-semibold text-[#BEF43E] bg-[#0B0D12] border border-[#2B303B] px-1.5 py-0.5 rounded-md shrink-0">
              #{room.code}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A1A1AA]">
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <PlayerAvatar avatarId={room.hostAvatar || "fox"} size="xs" />
              <span className="truncate max-w-[110px] text-white/90 font-medium">
                {room.hostName}
              </span>
            </span>

            <span className="inline-flex items-center gap-1 font-mono text-[11px]">
              <Users className="w-3 h-3 text-[#BEF43E]" />
              {room.playerCount}/{room.maxPlayers}
            </span>

            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#22C55E]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
              Waiting
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={joining}
        onClick={() => {
          sound.playClick();
          onJoin(room.code);
        }}
        className="min-h-[40px] px-4 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer disabled:opacity-55 btn-tactile"
      >
        {joining ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <>
            <span>Join</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </>
        )}
      </button>
    </div>
  );
}
