"use client";

import React, { useEffect } from "react";
import {
  X,
  Zap,
  Users,
  KeyRound,
  Bot,
  ChevronRight,
  Clock,
  Loader2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { MultiplayerGameMeta } from "@/lib/multiplayerGames";
import { GameThumbnail } from "./GameThumbnail";
import { sound } from "@/lib/audio";

interface GameModeDialogProps {
  game: MultiplayerGameMeta | null;
  onClose: () => void;
  onQuickMatch: (game: MultiplayerGameMeta) => void;
  onPlayWithFriends: (game: MultiplayerGameMeta) => void;
  onJoinRoom: (game: MultiplayerGameMeta) => void;
  onPracticeAI: (game: MultiplayerGameMeta) => void;
  creatingFriendsRoom?: boolean;
  error?: string;
}

export function GameModeDialog({
  game,
  onClose,
  onQuickMatch,
  onPlayWithFriends,
  onJoinRoom,
  onPracticeAI,
  creatingFriendsRoom = false,
  error,
}: GameModeDialogProps) {
  useEffect(() => {
    if (!game) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [game, onClose]);

  return (
    <AnimatePresence>
      {game && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="game-mode-dialog-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-[440px] rounded-t-[24px] sm:rounded-[24px] bg-[#171A22] border border-[#2B303B] overflow-hidden shadow-2xl relative"
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-[#171A22]">
              <span className="w-10 h-1 rounded-full bg-[#2B303B]" />
            </div>

            {/* Artwork Header */}
            <div className="relative aspect-[16/9] w-full bg-[#1D212B] overflow-hidden">
              <GameThumbnail src={game.thumbnail} alt={game.title} priority />
              <div className="absolute inset-0 bg-gradient-to-t from-[#171A22] via-[#171A22]/25 to-transparent" />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close game options"
                className="absolute top-3 right-3 min-w-[40px] min-h-[40px] rounded-xl bg-[#0B0D12]/75 hover:bg-[#0B0D12] border border-[#2B303B] text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#0B0D12]/80 border border-[#2B303B] text-xs font-mono font-semibold text-white">
                {game.badge}
              </span>
            </div>

            {/* Game Info + Mode List */}
            <div className="p-5 sm:p-6 pt-2 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id="game-mode-dialog-title"
                    className="font-display text-xl font-bold text-white"
                  >
                    {game.title}
                  </h2>
                </div>
                <p className="text-xs text-[#A1A1AA] leading-relaxed">
                  {game.shortDescription}
                </p>
                <div className="flex items-center gap-2 pt-1 text-[11px] text-[#A1A1AA]">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1D212B] border border-[#2B303B] text-white/90 font-medium">
                    <Users className="w-3 h-3 text-[#BEF43E]" />
                    {game.playersLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1D212B] border border-[#2B303B] font-mono">
                    <Clock className="w-3 h-3 text-[#A1A1AA]" />
                    {game.duration}
                  </span>
                </div>
              </div>

              {error && (
                <div
                  className="p-3 rounded-xl bg-[#F87171]/15 border border-[#F87171]/35 text-[#F87171] text-xs font-medium"
                  role="alert"
                >
                  {error}
                </div>
              )}

              <div className="space-y-2.5">
                {/* 1. Quick Match (Highlighted Lime) */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onQuickMatch(game);
                  }}
                  className="w-full min-h-[60px] px-4 py-3 rounded-2xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] flex items-center justify-between gap-3 transition-all duration-150 cursor-pointer btn-tactile"
                >
                  <div className="flex items-center gap-3 text-left min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-[#0B0D12]/12 flex items-center justify-center shrink-0">
                      <Zap className="w-5 h-5 fill-current" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold leading-tight">
                        Quick Match
                      </div>
                      <div className="text-xs text-[#0B0D12]/75 truncate">
                        Find an online opponent automatically
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 shrink-0" />
                </button>

                {/* 2. Play with Friends */}
                <button
                  type="button"
                  disabled={creatingFriendsRoom}
                  onClick={() => {
                    sound.playClick();
                    onPlayWithFriends(game);
                  }}
                  className="w-full min-h-[58px] px-4 py-3 rounded-2xl bg-[#1D212B] hover:bg-[#242935] border border-[#2B303B] text-white flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-3 text-left min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-[#0B0D12] border border-[#2B303B] text-[#BEF43E] flex items-center justify-center shrink-0">
                      {creatingFriendsRoom ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Users className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold leading-tight">
                        Play with Friends
                      </div>
                      <div className="text-xs text-[#A1A1AA] truncate">
                        {creatingFriendsRoom
                          ? "Creating private room…"
                          : "Create a private room and invite a friend"}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                </button>

                {/* 3. Join Room */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onJoinRoom(game);
                  }}
                  className="w-full min-h-[58px] px-4 py-3 rounded-2xl bg-[#1D212B] hover:bg-[#242935] border border-[#2B303B] text-white flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer"
                >
                  <div className="flex items-center gap-3 text-left min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-[#0B0D12] border border-[#2B303B] text-[#818CF8] flex items-center justify-center shrink-0">
                      <KeyRound className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold leading-tight">
                        Join Room
                      </div>
                      <div className="text-xs text-[#A1A1AA] truncate">
                        Enter an existing room code
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                </button>

                {/* 4. Practice vs AI (Only shown when supported by this game) */}
                {game.soloSlug && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onPracticeAI(game);
                    }}
                    className="w-full min-h-[58px] px-4 py-3 rounded-2xl bg-[#1D212B] hover:bg-[#242935] border border-[#2B303B] text-white flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 text-left min-w-0">
                      <span className="w-10 h-10 rounded-xl bg-[#0B0D12] border border-[#2B303B] text-[#22C55E] flex items-center justify-center shrink-0">
                        <Bot className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold leading-tight">
                          Practice vs AI
                        </div>
                        <div className="text-xs text-[#A1A1AA] truncate">
                          Play solo against the computer
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
