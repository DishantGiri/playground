"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  Check,
  Clock,
  Copy,
  LogOut,
  Maximize,
  Minimize,
  Settings,
  Users,
  Volume2,
  VolumeX,
  MessageSquare,
  Trophy,
} from "lucide-react";
import { sound } from "@/lib/audio";
import { ConnectionState } from "../ConnectionStatus";

interface DrawGuessHeaderProps {
  roomCode: string;
  round: number;
  maxRounds: number;
  turnIndex: number;
  totalTurns: number;
  playerCount: number;
  maxPlayers: number;
  secondsLeft: number;
  phase: "countdown" | "choosing" | "drawing" | "turn_result" | "done";
  connectionState: ConnectionState;
  muted: boolean;
  fullscreen: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onOpenSettings: () => void;
  onLeave: () => void;
  onToggleMobileScores?: () => void;
  onToggleMobileChat?: () => void;
  unreadChatCount?: number;
}

export function DrawGuessHeader({
  roomCode,
  round,
  maxRounds,
  playerCount,
  maxPlayers,
  secondsLeft,
  phase,
  connectionState,
  muted,
  fullscreen,
  onToggleMute,
  onToggleFullscreen,
  onOpenSettings,
  onLeave,
  onToggleMobileScores,
  onToggleMobileChat,
  unreadChatCount = 0,
}: DrawGuessHeaderProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      sound.playClick();
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const isUrgent = phase === "drawing" && secondsLeft <= 10 && secondsLeft > 0;
  const displaySec = Math.max(0, Math.ceil(secondsLeft));

  return (
    <header className="relative z-20 flex items-center justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-4 h-13 sm:h-14 bg-[#141821]/95 border-b border-[#29303D] shrink-0">
      {/* Left: Bored? Logo Icon + Title + Room Code */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
        <div
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#1B202C] border border-[#29303D] flex items-center justify-center shrink-0"
          title="Bored? Draw & Guess"
        >
          <Image
            src="/logo.png"
            alt="Bored?"
            width={512}
            height={512}
            className="w-5 h-5 sm:w-6 sm:h-6 object-contain"
          />
        </div>

        <div className="hidden sm:flex flex-col min-w-0">
          <span className="font-display text-sm font-extrabold text-[#F5F7FA] leading-tight truncate">
            Draw &amp; Guess
          </span>
          <span className="text-[11px] font-medium text-[#A5ADBD] leading-tight">
            {connectionState === "connected" ? "Live Match" : "Reconnecting…"}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopyCode}
          title="Copy room code"
          className="h-8 sm:h-9 px-2 sm:px-2.5 rounded-xl bg-[#1B202C] hover:bg-[#232A38] border border-[#29303D] flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-mono font-bold text-[#B8F13B] cursor-pointer transition-colors shrink-0"
        >
          <span>#{roomCode}</span>
          <span className="hidden sm:inline-flex">
            {copied ? <Check className="w-3.5 h-3.5 text-[#34D399]" /> : <Copy className="w-3.5 h-3.5 text-[#A5ADBD]" />}
          </span>
        </button>

        <div className="hidden md:flex items-center gap-1.5 px-2.5 h-9 rounded-xl bg-[#1B202C]/70 border border-[#29303D] text-xs font-semibold text-[#F5F7FA]">
          <span className="text-[#A5ADBD]">Round</span>
          <span className="font-mono font-bold text-[#B8F13B]">
            {round}/{maxRounds}
          </span>
        </div>

        <div className="hidden lg:flex items-center gap-1.5 px-2.5 h-9 rounded-xl bg-[#1B202C]/70 border border-[#29303D] text-xs font-mono text-[#A5ADBD]">
          <Users className="w-3.5 h-3.5 text-[#B8F13B]" />
          <span>
            {playerCount}/{maxPlayers}
          </span>
        </div>
      </div>

      {/* Center: Synchronized Countdown Clock */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div
          className={`h-8 sm:h-9 px-2 sm:px-3 rounded-xl border flex items-center gap-1 sm:gap-1.5 font-mono text-xs sm:text-sm font-black transition-colors ${
            isUrgent
              ? "bg-[#F87171]/15 border-[#F87171]/50 text-[#F87171]"
              : "bg-[#1B202C] border-[#29303D] text-[#F5F7FA]"
          }`}
          aria-label="Turn countdown timer"
        >
          <Clock className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isUrgent ? "text-[#F87171]" : "text-[#B8F13B]"}`} />
          <span className="tabular-nums">{displaySec}s</span>
        </div>
      </div>

      {/* Right: Mobile drawer buttons + Sound + Settings + Fullscreen + Leave */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {onToggleMobileScores && (
          <button
            type="button"
            onClick={onToggleMobileScores}
            aria-label="Players scoreboard"
            className="lg:hidden h-8 px-2 rounded-xl bg-[#1B202C] border border-[#29303D] text-[#F5F7FA] flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 text-[#B8F13B]" />
            <span className="font-mono">{playerCount}</span>
          </button>
        )}

        {onToggleMobileChat && (
          <button
            type="button"
            onClick={onToggleMobileChat}
            aria-label="Open live chat"
            className="lg:hidden relative h-8 px-2 rounded-xl bg-[#1B202C] border border-[#29303D] text-[#F5F7FA] flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#34D399]" />
            {unreadChatCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#B8F13B] text-[#090B10] text-[10px] font-black flex items-center justify-center">
                {Math.min(9, unreadChatCount)}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? "Unmute sound" : "Mute sound"}
          title={muted ? "Unmute sound" : "Mute sound"}
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#1B202C] hover:bg-[#232A38] border border-[#29303D] text-[#F5F7FA] flex items-center justify-center cursor-pointer transition-colors"
        >
          {muted ? (
            <VolumeX className="w-4 h-4 text-[#A5ADBD]" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#B8F13B]" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Sound and game settings"
          title="Settings"
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#1B202C] hover:bg-[#232A38] border border-[#29303D] text-[#F5F7FA] flex items-center justify-center cursor-pointer transition-colors"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
          title={fullscreen ? "Exit fullscreen" : "Fullscreen"}
          className="hidden sm:flex w-9 h-9 rounded-xl bg-[#1B202C] hover:bg-[#232A38] border border-[#29303D] text-[#F5F7FA] items-center justify-center cursor-pointer transition-colors"
        >
          {fullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onLeave}
          aria-label="Leave room"
          className="h-8 sm:h-9 px-2 sm:px-3 rounded-xl bg-[#F87171]/12 hover:bg-[#F87171]/22 border border-[#F87171]/35 text-[#F87171] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Leave</span>
        </button>
      </div>
    </header>
  );
}
