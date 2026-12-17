"use client";

import React from "react";
import { Plus, Zap, RefreshCw } from "lucide-react";
import { LiveRoomCard, PublicRoomSummary } from "./LiveRoomCard";
import { sound } from "@/lib/audio";

interface LiveRoomsProps {
  rooms: PublicRoomSummary[];
  joiningCode?: string | null;
  onJoinRoom: (roomCode: string) => void;
  onRefresh: () => void;
  onCreateRoom: () => void;
  onQuickMatch: () => void;
}

export function LiveRooms({
  rooms,
  joiningCode = null,
  onJoinRoom,
  onRefresh,
  onCreateRoom,
  onQuickMatch,
}: LiveRoomsProps) {
  return (
    <section aria-labelledby="live-rooms-heading" className="space-y-3.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
          <h2 id="live-rooms-heading" className="font-display text-base sm:text-lg font-bold text-white">
            Live Rooms
          </h2>
          {rooms.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[#171A22] border border-[#2B303B] font-mono text-xs font-semibold text-[#BEF43E]">
              {rooms.length}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onRefresh();
          }}
          aria-label="Refresh live rooms"
          className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-[#171A22] hover:bg-[#242935] border border-[#2B303B] text-xs font-medium text-[#A1A1AA] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {rooms.length === 0 ? (
        <div className="rounded-2xl bg-[#171A22] border border-[#2B303B] px-5 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-[#A1A1AA]">
            No open rooms right now. Start a match or open a room for others to join.
          </p>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onCreateRoom();
              }}
              className="min-h-[40px] px-4 rounded-xl bg-[#1D212B] hover:bg-[#242935] border border-[#2B303B] text-xs font-display font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#BEF43E]" />
              <span>Create a Room</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onQuickMatch();
              }}
              className="min-h-[40px] px-4 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Quick Match</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {rooms.map((r) => (
            <LiveRoomCard
              key={r.code}
              room={r}
              joining={joiningCode === r.code}
              onJoin={onJoinRoom}
            />
          ))}
        </div>
      )}
    </section>
  );
}
