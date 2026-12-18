"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Crown,
  Eye,
  MoreHorizontal,
  Pencil,
  UserX,
  VolumeX,
  WifiOff,
  ArrowUpRight,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { Player } from "@/lib/multiplayerStore";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";

interface PlayerScoreboardProps {
  players: Player[];
  scores: Record<number, number>;
  drawerSeat: number;
  solvedSeats: number[];
  mySeat: number;
  isHost: boolean;
  canReorderLive: boolean;
  onKick?: (playerNumber: number) => void;
  onMute?: (playerNumber: number) => void;
  onTransferHost?: (playerNumber: number) => void;
}

export function PlayerScoreboard({
  players,
  scores,
  drawerSeat,
  solvedSeats,
  mySeat,
  isHost,
  onKick,
  onMute,
  onTransferHost,
}: PlayerScoreboardProps) {
  const prevScoresRef = useRef<Record<number, number>>({});
  const [deltas, setDeltas] = useState<Record<number, number>>({});
  const [openMenuSeat, setOpenMenuSeat] = useState<number | null>(null);

  useEffect(() => {
    const newDeltas: Record<number, number> = {};
    for (const p of players) {
      const cur = scores[p.playerNumber] ?? 0;
      const prev = prevScoresRef.current[p.playerNumber] ?? cur;
      if (cur > prev) {
        newDeltas[p.playerNumber] = cur - prev;
      }
      prevScoresRef.current[p.playerNumber] = cur;
    }

    if (Object.keys(newDeltas).length > 0) {
      const showT = setTimeout(() => {
        setDeltas((d) => ({ ...d, ...newDeltas }));
      }, 0);
      const clearT = setTimeout(() => {
        setDeltas({});
      }, 1700);
      return () => {
        clearTimeout(showT);
        clearTimeout(clearT);
      };
    }
  }, [scores, players]);

  const competitors = [...players]
    .filter((p) => !p.spectator)
    .sort((a, b) => {
      const diff = (scores[b.playerNumber] ?? 0) - (scores[a.playerNumber] ?? 0);
      return diff !== 0 ? diff : a.playerNumber - b.playerNumber;
    });

  const spectators = players.filter((p) => p.spectator);

  return (
    <aside
      aria-label="Player scoreboard"
      className="h-full min-h-0 flex flex-col rounded-[16px] bg-[#141821] border border-[#29303D] overflow-hidden"
    >
      <div className="px-3 py-2.5 border-b border-[#29303D] flex items-center justify-between shrink-0 bg-[#1B202C]/60">
        <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#F5F7FA]">
          Players
        </span>
        <span className="font-mono text-[11px] font-bold text-[#B8F13B]">
          {competitors.length} active
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1.5 scrollbar-thin">
        {competitors.map((player, idx) => {
          const isMe = player.playerNumber === mySeat;
          const isDrawing = player.playerNumber === drawerSeat;
          const isSolved = solvedSeats.includes(player.playerNumber);
          const pts = scores[player.playerNumber] ?? 0;
          const delta = deltas[player.playerNumber];
          const disconnected = player.connected === false;

          return (
            <div
              key={player.id || player.playerNumber}
              className={`relative rounded-xl px-2.5 py-2 border transition-colors flex items-center gap-2 ${
                isDrawing
                  ? "bg-[#B8F13B]/10 border-[#B8F13B]/55"
                  : isSolved
                    ? "bg-[#34D399]/10 border-[#34D399]/40"
                    : isMe
                      ? "bg-[#1B202C] border-[#B8F13B]/35"
                      : "bg-[#1B202C]/65 border-[#29303D]/80"
              } ${disconnected ? "opacity-55" : ""}`}
            >
              {/* Rank */}
              <span
                className={`w-5 text-center font-mono text-[11px] font-black shrink-0 ${
                  idx === 0
                    ? "text-[#FBBF24]"
                    : idx === 1
                      ? "text-[#CBD5E1]"
                      : idx === 2
                        ? "text-[#D97706]"
                        : "text-[#A5ADBD]"
                }`}
              >
                #{idx + 1}
              </span>

              {/* Cartoon Avatar */}
              <PlayerAvatar
                avatarId={player.avatar}
                name={player.name}
                size={44}
                isHost={player.role === "host"}
                isCurrentTurn={isDrawing}
                hasGuessed={isSolved}
                isYou={isMe}
                connected={!disconnected}
                statusAnimation={delta ? "jump" : isSolved ? "bounce" : "idle"}
              />

              {/* Username & States */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="text-xs font-bold text-[#F5F7FA] truncate">
                    {player.name}
                  </span>
                  {isMe && (
                    <span className="text-[10px] font-bold text-[#B8F13B] shrink-0">
                      (You)
                    </span>
                  )}
                  {player.role === "host" && (
                    <Crown className="w-3 h-3 text-[#FBBF24] shrink-0" aria-label="Host" />
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#A5ADBD]">
                  <span className="font-bold text-[#F5F7FA] tabular-nums">{pts} pts</span>
                  {player.muted && (
                    <VolumeX className="w-3 h-3 text-[#F87171]" aria-label="Muted" />
                  )}
                  {disconnected && (
                    <WifiOff className="w-3 h-3 text-[#FBBF24]" aria-label="Reconnecting" />
                  )}
                </div>
              </div>

              {/* Right Icon: Pencil / Solved Check / Host Mod Menu */}
              <div className="flex items-center gap-1 shrink-0">
                {isDrawing && (
                  <span
                    className="w-6 h-6 rounded-lg bg-[#B8F13B]/20 text-[#B8F13B] flex items-center justify-center"
                    title="Currently drawing"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </span>
                )}
                {!isDrawing && isSolved && (
                  <span
                    className="w-6 h-6 rounded-lg bg-[#34D399]/20 text-[#34D399] flex items-center justify-center"
                    title="Guessed the word"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}

                {isHost && player.role !== "host" && (
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenuSeat((cur) =>
                        cur === player.playerNumber ? null : player.playerNumber
                      )
                    }
                    title={`Manage ${player.name}`}
                    aria-label={`Manage ${player.name}`}
                    className="w-6 h-6 rounded-md text-[#A5ADBD] hover:text-white hover:bg-[#29303D] flex items-center justify-center cursor-pointer"
                  >
                    <MoreHorizontal className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {isHost && player.role !== "host" && openMenuSeat === player.playerNumber && (
                <div
                  className="absolute right-2 top-10 z-20 rounded-xl bg-[#090B10] border border-[#29303D] shadow-xl p-1 flex items-center gap-1"
                  onMouseLeave={() => setOpenMenuSeat(null)}
                >
                  {onMute && (
                    <button
                      type="button"
                      onClick={() => {
                        onMute(player.playerNumber);
                        setOpenMenuSeat(null);
                      }}
                      title={player.muted ? `Unmute ${player.name}` : `Mute ${player.name}`}
                      className={`h-7 px-2 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                        player.muted
                          ? "bg-[#F87171]/20 text-[#F87171]"
                          : "bg-[#1B202C] text-[#A5ADBD] hover:text-white"
                      }`}
                    >
                      <VolumeX className="w-3 h-3" />
                      <span>{player.muted ? "Unmute" : "Mute"}</span>
                    </button>
                  )}
                  {onTransferHost && (
                    <button
                      type="button"
                      onClick={() => {
                        onTransferHost(player.playerNumber);
                        setOpenMenuSeat(null);
                      }}
                      title={`Make ${player.name} host`}
                      className="h-7 px-2 rounded-lg bg-[#1B202C] text-[#FBBF24] hover:bg-[#29303D] text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowUpRight className="w-3 h-3" />
                      <span>Host</span>
                    </button>
                  )}
                  {onKick && (
                    <button
                      type="button"
                      onClick={() => {
                        onKick(player.playerNumber);
                        setOpenMenuSeat(null);
                      }}
                      title={`Kick ${player.name}`}
                      className="h-7 px-2 rounded-lg bg-[#F87171]/15 text-[#F87171] hover:bg-[#F87171]/25 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <UserX className="w-3 h-3" />
                      <span>Kick</span>
                    </button>
                  )}
                </div>
              )}

              {/* Floating Score Delta Pop */}
              <AnimatePresence>
                {delta && (
                  <motion.span
                    initial={{ opacity: 0, y: 6, scale: 0.85 }}
                    animate={{ opacity: 1, y: -10, scale: 1 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.45 }}
                    className="pointer-events-none absolute right-2 top-0 px-1.5 py-0.5 rounded-md bg-[#34D399] text-[#090B10] font-mono text-[10px] font-black shadow"
                  >
                    +{delta}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          );
        })}

        {spectators.length > 0 && (
          <div className="pt-2 border-t border-[#29303D] mt-2 space-y-1">
            <div className="px-1.5 text-[10px] font-bold uppercase tracking-wider text-[#A5ADBD] flex items-center gap-1">
              <Eye className="w-3 h-3" />
              <span>Spectators ({spectators.length})</span>
            </div>
            {spectators.map((spec) => (
              <div
                key={spec.id || spec.playerNumber}
                className="px-2.5 py-1.5 rounded-lg bg-[#1B202C]/40 border border-[#29303D]/60 flex items-center gap-2 text-xs text-[#A5ADBD]"
              >
                <PlayerAvatar avatarId={spec.avatar || "fox"} size="xs" />
                <span className="truncate">{spec.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
