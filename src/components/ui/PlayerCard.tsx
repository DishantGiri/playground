"use client";

import React from "react";
import { Crown, Check, Clock, WifiOff, UserMinus } from "lucide-react";
import { PlayerAvatar } from "./PlayerAvatar";

interface PlayerCardProps {
  name: string;
  avatar?: string;
  role: "host" | "guest";
  playerNumber: 1 | 2;
  isYou?: boolean;
  ready?: boolean;
  connected?: boolean;
  score?: number;
  isActiveTurn?: boolean;
  canKick?: boolean;
  onKick?: () => void;
  showReadyStatus?: boolean;
}

export function PlayerCard({
  name,
  avatar,
  role,
  playerNumber,
  isYou = false,
  ready = false,
  connected = true,
  score,
  isActiveTurn = false,
  canKick = false,
  onKick,
  showReadyStatus = true,
}: PlayerCardProps) {
  const isHost = role === "host";

  return (
    <div
      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all duration-200 ${
        isActiveTurn
          ? "bg-[#202632] border-[#A3E635]/70"
          : "bg-[#171B24] border-[#2A3140]"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <PlayerAvatar
          avatarId={avatar || (playerNumber === 1 ? "fox" : "bolt")}
          name={name}
          size="md"
          isHost={isHost}
          connected={connected}
          activeTurn={isActiveTurn}
        />

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-sm text-[#F8FAFC] truncate">
              {name}
            </span>
            {isYou && (
              <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-[#A3E635]/15 text-[#A3E635] border border-[#A3E635]/30 shrink-0">
                You
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 mt-0.5 text-xs text-[#94A3B8]">
            <span>Player {playerNumber}</span>
            {!connected && (
              <span className="inline-flex items-center gap-1 text-[#FBBF24] font-medium">
                <WifiOff className="w-3 h-3" />
                Reconnecting
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {typeof score === "number" && (
          <span className="font-mono font-bold text-lg text-[#F8FAFC] px-2.5 py-1 rounded-xl bg-[#10131A] border border-[#2A3140]">
            {score}
          </span>
        )}

        {showReadyStatus && (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold border ${
              isHost
                ? "bg-[#FBBF24]/10 text-[#FBBF24] border-[#FBBF24]/30"
                : ready
                ? "bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30"
                : "bg-[#202632] text-[#94A3B8] border-[#2A3140]"
            }`}
          >
            {isHost ? (
              <>
                <Crown className="w-3.5 h-3.5" />
                <span>Host</span>
              </>
            ) : ready ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Ready</span>
              </>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5" />
                <span>Waiting</span>
              </>
            )}
          </span>
        )}

        {canKick && !isHost && onKick && (
          <button
            type="button"
            onClick={onKick}
            title={`Remove ${name}`}
            aria-label={`Remove ${name}`}
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#94A3B8] hover:text-[#F87171] hover:bg-[#F87171]/10 border border-transparent hover:border-[#F87171]/30 transition-colors cursor-pointer"
          >
            <UserMinus className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
