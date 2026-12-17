"use client";

import { useState } from "react";
import { Copy, Check, Share2, LogOut, Swords, RotateCcw } from "lucide-react";
import { GAME_TITLES } from "@/lib/multiplayerShared";
import type { MultiplayerRoom } from "@/lib/multiplayerStore";
import { sound } from "@/lib/audio";

interface Props {
  room: MultiplayerRoom;
  playerNumber: 1 | 2;
  playerToken: string;
  onLeave: () => void;
  onRematch?: () => void;
}

export function MultiplayerHeader({ room, onLeave, onRematch }: Props) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyCode = () => {
    sound.playClick();
    navigator.clipboard?.writeText(room.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyLink = () => {
    sound.playClick();
    const url = `${window.location.origin}/room/${room.code}`;
    navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="w-full bg-[#171B24] border border-[#2A3140] rounded-2xl p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#202632] border border-[#2A3140] flex items-center justify-center text-[#A3E635] shrink-0">
            <Swords className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-sm sm:text-base font-bold text-[#F8FAFC]">
              {GAME_TITLES[room.gameType] || room.gameType.replace(/-/g, " ")}
            </h2>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#22C55E]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
              <span>Live Sync</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-[#10131A] px-3 py-1.5 rounded-xl border border-[#2A3140] text-xs font-bold">
            <span className="text-[#94A3B8] text-[10px] uppercase">Code</span>
            <span className="font-mono text-sm text-[#A3E635] tracking-wider">{room.code}</span>
            <button
              type="button"
              onClick={handleCopyCode}
              title="Copy Room Code"
              className="p-1 text-[#94A3B8] hover:text-[#F8FAFC] rounded-md transition-colors cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-[#22C55E]" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyLink}
            className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#F8FAFC] bg-[#10131A] hover:bg-[#202632] border border-[#2A3140] transition-colors cursor-pointer"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-[#22C55E]" /> : <Share2 className="w-3.5 h-3.5 text-[#818CF8]" />}
            <span>{copiedLink ? "Copied!" : "Invite Link"}</span>
          </button>

          {room.status === "finished" && onRematch && (
            <button
              type="button"
              onClick={onRematch}
              className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#090B10] bg-[#A3E635] hover:bg-[#BEF264] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Rematch</span>
            </button>
          )}

          <button
            type="button"
            onClick={onLeave}
            className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#F87171] bg-[#F87171]/12 hover:bg-[#F87171]/22 border border-[#F87171]/35 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave</span>
          </button>
        </div>
      </div>
    </div>
  );
}
