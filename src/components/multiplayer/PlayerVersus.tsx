"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Player } from "@/lib/multiplayerStore";
import { EmptyPlayerSlotCard, PlayerCard } from "./PlayerCard";

interface PlayerVersusProps {
  players: Player[];
  maxPlayers: number;
  myToken: string;
  isHost: boolean;
  onKick?: (playerId: string) => void;
  onMute?: (playerNumber: number) => void;
  onTransferHost?: (playerNumber: number) => void;
  onEditMyAvatar?: () => void;
  onInviteFriend?: () => void;
}

/**
 * Displays joined players with their animated SVG avatars in a 1v1 duel layout
 * or an adaptive group grid with empty silhouette slots for party games.
 */
export function PlayerVersus({
  players,
  maxPlayers,
  myToken,
  isHost,
  onKick,
  onMute,
  onTransferHost,
  onEditMyAvatar,
  onInviteFriend,
}: PlayerVersusProps) {
  const me = players.find((p) => p.id === myToken) || players[0];
  const others = players.filter((p) => p.id !== me?.id);
  const opponent = others[0];

  if (maxPlayers > 2) {
    const filledCount = players.filter((p) => !p.spectator).length;
    const emptySlots = Math.min(4, Math.max(0, maxPlayers - filledCount));
    return (
      <div className="grid max-h-[340px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
        <AnimatePresence initial={false}>
          {players.map((p) => (
            <motion.div
              key={p.id}
              layout
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.88 }}
              transition={{ duration: 0.18 }}
            >
              <PlayerCard
                player={p}
                compact
                isYou={p.id === myToken}
                canManage={isHost && p.role !== "host"}
                onKick={onKick ? () => onKick(p.id) : undefined}
                onMute={
                  onMute && isHost && p.role !== "host"
                    ? () => onMute(p.playerNumber)
                    : undefined
                }
                onTransferHost={
                  onTransferHost && isHost && p.role !== "host"
                    ? () => onTransferHost(p.playerNumber)
                    : undefined
                }
                onEditAvatar={p.id === myToken ? onEditMyAvatar : undefined}
              />
            </motion.div>
          ))}
        </AnimatePresence>

        {Array.from({ length: emptySlots }).map((_, i) => (
          <EmptyPlayerSlotCard
            key={`empty-${i}`}
            compact
            onInviteFriend={onInviteFriend}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_auto_1fr] sm:gap-4">
      {me ? (
        <PlayerCard
          player={me}
          isYou
          canManage={false}
          onEditAvatar={onEditMyAvatar}
        />
      ) : null}

      <div className="flex items-center justify-center py-1 sm:py-0">
        <motion.div
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#29303D] bg-[#1B202C] font-display text-sm font-bold text-[#BEF43E] shadow-lg"
        >
          VS
        </motion.div>
      </div>

      <AnimatePresence mode="wait">
        {opponent ? (
          <motion.div
            key={opponent.id}
            initial={{ opacity: 0, scale: 0.92, x: 10 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.92, x: 10 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            <PlayerCard
              player={opponent}
              isYou={false}
              canManage={isHost && opponent.role !== "host"}
              onKick={onKick ? () => onKick(opponent.id) : undefined}
              onMute={
                onMute && isHost && opponent.role !== "host"
                  ? () => onMute(opponent.playerNumber)
                  : undefined
              }
              onTransferHost={
                onTransferHost && isHost && opponent.role !== "host"
                  ? () => onTransferHost(opponent.playerNumber)
                  : undefined
              }
            />
          </motion.div>
        ) : (
          <motion.div
            key="waiting-slot"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <EmptyPlayerSlotCard onInviteFriend={onInviteFriend} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
