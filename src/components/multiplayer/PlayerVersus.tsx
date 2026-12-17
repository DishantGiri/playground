"use client";

import React from "react";
import { Crown, Check, Clock, UserX, Loader2, WifiOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Player } from "@/lib/multiplayerStore";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";

interface PlayerVersusProps {
  players: Player[];
  maxPlayers: number;
  myToken: string;
  isHost: boolean;
  onKick?: (playerId: string) => void;
}

export function PlayerVersus({
  players,
  maxPlayers,
  myToken,
  isHost,
  onKick,
}: PlayerVersusProps) {
  const me = players.find((p) => p.id === myToken) || players[0];
  const others = players.filter((p) => p.id !== me?.id);
  const opponent = others[0];

  // For >2 player modes, render responsive player grid
  if (maxPlayers > 2) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {players.map((p) => (
          <PlayerSlotCard
            key={p.id}
            player={p}
            isYou={p.id === myToken}
            canKick={isHost && p.role !== "host"}
            onKick={onKick ? () => onKick(p.id) : undefined}
          />
        ))}
        {Array.from({ length: Math.max(0, maxPlayers - players.length) }).map((_, i) => (
          <div
            key={`empty-${i}`}
            className="p-4 rounded-2xl border border-dashed border-[#2B303B] bg-[#0B0D12]/60 flex items-center justify-center gap-2 text-xs text-[#A1A1AA]"
          >
            <Loader2 className="w-4 h-4 animate-spin text-[#BEF43E]" />
            <span>Waiting for player…</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-4">
      {/* Left: Current Player */}
      {me && (
        <PlayerSlotCard
          player={me}
          isYou
          canKick={false}
        />
      )}

      {/* Center: Animated VS Badge */}
      <div className="flex items-center justify-center py-1 sm:py-0">
        <motion.div
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          className="w-11 h-11 rounded-2xl bg-[#1D212B] border border-[#2B303B] flex items-center justify-center font-display text-sm font-bold text-[#BEF43E] shadow-lg"
        >
          VS
        </motion.div>
      </div>

      {/* Right: Opponent or Animated Waiting Slot */}
      <AnimatePresence mode="wait">
        {opponent ? (
          <motion.div
            key={opponent.id}
            initial={{ opacity: 0, scale: 0.92, x: 10 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.92, x: 10 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <PlayerSlotCard
              player={opponent}
              isYou={false}
              canKick={isHost && opponent.role !== "host"}
              onKick={onKick ? () => onKick(opponent.id) : undefined}
            />
          </motion.div>
        ) : (
          <motion.div
            key="waiting-slot"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rounded-2xl border border-dashed border-[#2B303B] bg-[#0B0D12]/60 p-4 flex flex-col items-center justify-center gap-2.5 min-h-[146px] text-center"
          >
            <div className="w-14 h-14 rounded-2xl bg-[#171A22] border border-[#2B303B] flex items-center justify-center relative">
              <Loader2 className="w-5 h-5 text-[#BEF43E] animate-spin" />
            </div>
            <div className="space-y-0.5">
              <span className="font-display text-sm font-semibold text-white block">
                Waiting for opponent...
              </span>
              <span className="text-[11px] text-[#A1A1AA]">
                Invite a friend with the code below
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PlayerSlotCard({
  player,
  isYou,
  canKick,
  onKick,
}: {
  player: Player;
  isYou: boolean;
  canKick: boolean;
  onKick?: () => void;
}) {
  const disconnected = player.connected === false;

  return (
    <div
      className={`relative rounded-2xl p-4 border flex flex-col items-center text-center gap-2.5 min-h-[146px] justify-center transition-colors ${
        isYou
          ? "bg-[#1D212B] border-[#BEF43E]/40"
          : "bg-[#0B0D12]/80 border-[#2B303B]"
      }`}
    >
      {/* Top status badges */}
      <div className="w-full flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${
            player.role === "host"
              ? "bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/30"
              : "bg-[#171A22] text-[#A1A1AA] border border-[#2B303B]"
          }`}
        >
          {player.role === "host" && <Crown className="w-3 h-3" />}
          <span>{player.role === "host" ? "Host" : "Challenger"}</span>
        </span>

        {canKick && onKick ? (
          <button
            type="button"
            onClick={onKick}
            title={`Remove ${player.name}`}
            aria-label={`Remove ${player.name}`}
            className="w-7 h-7 rounded-lg bg-[#171A22] hover:bg-[#F87171]/20 border border-[#2B303B] text-[#A1A1AA] hover:text-[#F87171] flex items-center justify-center transition-colors cursor-pointer"
          >
            <UserX className="w-3.5 h-3.5" />
          </button>
        ) : (
          <span
            className={`w-2 h-2 rounded-full ${
              disconnected ? "bg-[#FBBF24] animate-pulse" : "bg-[#22C55E]"
            }`}
            title={disconnected ? "Reconnecting" : "Connected"}
          />
        )}
      </div>

      {/* Large Avatar */}
      <PlayerAvatar
        avatarId={player.avatar || "fox"}
        size="lg"
        isHost={player.role === "host"}
        connected={!disconnected}
      />

      {/* Name & Ready Indicator */}
      <div className="space-y-1 min-w-0 w-full">
        <div className="font-display text-sm sm:text-base font-bold text-white truncate px-2">
          {player.name}
          {isYou && <span className="text-[#BEF43E] font-medium text-xs ml-1.5">(You)</span>}
        </div>

        <div className="flex items-center justify-center gap-1.5">
          {disconnected ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#FBBF24]">
              <WifiOff className="w-3 h-3" />
              Reconnecting…
            </span>
          ) : player.ready !== false ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#22C55E]">
              <Check className="w-3 h-3" />
              Ready
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A1A1AA]">
              <Clock className="w-3 h-3" />
              Not Ready
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
