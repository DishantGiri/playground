"use client";

import React from "react";
import { Crown, Check, Clock, UserX, Loader2, WifiOff, VolumeX, Eye, ArrowUpRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Player } from "@/lib/multiplayerStore";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";

interface PlayerVersusProps {
  players: Player[];
  maxPlayers: number;
  myToken: string;
  isHost: boolean;
  onKick?: (playerId: string) => void;
  onMute?: (playerNumber: number) => void;
  onTransferHost?: (playerNumber: number) => void;
}

export function PlayerVersus({
  players,
  maxPlayers,
  myToken,
  isHost,
  onKick,
  onMute,
  onTransferHost,
}: PlayerVersusProps) {
  const me = players.find((p) => p.id === myToken) || players[0];
  const others = players.filter((p) => p.id !== me?.id);
  const opponent = others[0];

  // For >2 player modes, render responsive compact player grid
  if (maxPlayers > 2) {
    const emptySlots = Math.min(4, Math.max(0, maxPlayers - players.filter((p) => !p.spectator).length));
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-[260px] overflow-y-auto pr-1">
        {players.map((p) => (
          <PlayerSlotCard
            key={p.id}
            player={p}
            compact
            isYou={p.id === myToken}
            canKick={isHost && p.role !== "host"}
            onKick={onKick ? () => onKick(p.id) : undefined}
            onMute={onMute && isHost && p.role !== "host" ? () => onMute(p.playerNumber) : undefined}
            onTransferHost={
              onTransferHost && isHost && p.role !== "host"
                ? () => onTransferHost(p.playerNumber)
                : undefined
            }
          />
        ))}
        {Array.from({ length: emptySlots }).map((_, i) => (
          <div
            key={`empty-${i}`}
            className="p-3 rounded-2xl border border-dashed border-[#2B303B] bg-[#0B0D12]/60 flex items-center justify-center gap-2 text-[11px] text-[#A1A1AA] min-h-[100px]"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#BEF43E]" />
            <span>Open seat</span>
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
  compact = false,
  canKick,
  onKick,
  onMute,
  onTransferHost,
}: {
  player: Player;
  isYou: boolean;
  compact?: boolean;
  canKick: boolean;
  onKick?: () => void;
  onMute?: () => void;
  onTransferHost?: () => void;
}) {
  const disconnected = player.connected === false;

  return (
    <div
      className={`relative rounded-2xl ${compact ? "p-2.5 min-h-[100px] gap-1.5" : "p-4 min-h-[146px] gap-2.5"} border flex flex-col items-center text-center justify-center transition-colors ${
        isYou
          ? "bg-[#1D212B] border-[#BEF43E]/40"
          : "bg-[#0B0D12]/80 border-[#2B303B]"
      }`}
    >
      {/* Top status badges */}
      <div className="w-full flex items-center justify-between gap-1">
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
            player.role === "host"
              ? "bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/30"
              : player.spectator
                ? "bg-[#818CF8]/15 text-[#818CF8] border border-[#818CF8]/30"
                : "bg-[#171A22] text-[#A1A1AA] border border-[#2B303B]"
          }`}
        >
          {player.role === "host" && <Crown className="w-3 h-3" />}
          {player.spectator && <Eye className="w-3 h-3" />}
          <span>{player.role === "host" ? "Host" : player.spectator ? "Spectator" : "Player"}</span>
        </span>

        {canKick ? (
          <div className="flex items-center gap-1">
            {onTransferHost && (
              <button
                type="button"
                onClick={onTransferHost}
                title={`Make ${player.name} host`}
                aria-label={`Make ${player.name} host`}
                className="w-6 h-6 rounded-md bg-[#171A22] hover:bg-[#FBBF24]/20 border border-[#2B303B] text-[#A1A1AA] hover:text-[#FBBF24] flex items-center justify-center cursor-pointer"
              >
                <ArrowUpRight className="w-3 h-3" />
              </button>
            )}
            {onMute && (
              <button
                type="button"
                onClick={onMute}
                title={player.muted ? `Unmute ${player.name}` : `Mute ${player.name}`}
                aria-label={player.muted ? `Unmute ${player.name}` : `Mute ${player.name}`}
                className={`w-6 h-6 rounded-md border flex items-center justify-center cursor-pointer ${
                  player.muted
                    ? "bg-[#F87171]/20 border-[#F87171]/40 text-[#F87171]"
                    : "bg-[#171A22] border-[#2B303B] text-[#A1A1AA] hover:text-white"
                }`}
              >
                <VolumeX className="w-3 h-3" />
              </button>
            )}
            {onKick && (
              <button
                type="button"
                onClick={onKick}
                title={`Remove ${player.name}`}
                aria-label={`Remove ${player.name}`}
                className="w-6 h-6 rounded-md bg-[#171A22] hover:bg-[#F87171]/20 border border-[#2B303B] text-[#A1A1AA] hover:text-[#F87171] flex items-center justify-center cursor-pointer"
              >
                <UserX className="w-3 h-3" />
              </button>
            )}
          </div>
        ) : (
          <span
            className={`w-2 h-2 rounded-full ${
              disconnected ? "bg-[#FBBF24] animate-pulse" : "bg-[#22C55E]"
            }`}
            title={disconnected ? "Reconnecting" : "Connected"}
          />
        )}
      </div>

      {/* Avatar */}
      <PlayerAvatar
        avatarId={player.avatar || "fox"}
        size={compact ? "sm" : "lg"}
        isHost={player.role === "host"}
        connected={!disconnected}
      />

      {/* Name & Ready Indicator */}
      <div className="space-y-0.5 min-w-0 w-full">
        <div className={`font-display ${compact ? "text-xs" : "text-sm sm:text-base"} font-bold text-white truncate px-1`}>
          {player.name}
          {isYou && <span className="text-[#BEF43E] font-medium text-[10px] ml-1">(You)</span>}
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
