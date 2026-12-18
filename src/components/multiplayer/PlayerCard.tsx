"use client";

import { memo } from "react";
import {
  ArrowUpRight,
  Check,
  Clock,
  Crown,
  Eye,
  UserPlus,
  UserRound,
  UserX,
  VolumeX,
  WifiOff,
} from "lucide-react";
import type { Player } from "@/lib/multiplayerStore";
import { PlayerAvatar } from "./PlayerAvatar";

export interface PlayerCardProps {
  player: Player;
  isYou: boolean;
  compact?: boolean;
  canManage?: boolean;
  onKick?: () => void;
  onMute?: () => void;
  onTransferHost?: () => void;
  onEditAvatar?: () => void;
}

/**
 * Lobby card displaying a joined player's animated SVG avatar, role crown,
 * ready badge, and host moderation actions.
 */
export const PlayerCard = memo(function PlayerCard({
  player,
  isYou,
  compact = false,
  canManage = false,
  onKick,
  onMute,
  onTransferHost,
  onEditAvatar,
}: PlayerCardProps) {
  const disconnected = player.connected === false;
  const isHost = player.role === "host";

  return (
    <div
      className={[
        "relative flex flex-col items-center justify-center rounded-2xl border text-center transition-all duration-200",
        compact ? "min-h-[124px] gap-2 p-3" : "min-h-[164px] gap-3 p-4",
        isYou
          ? "border-[#BEF43E]/55 bg-[#202C16]/75 shadow-[0_0_0_1px_rgba(190,244,62,0.18)]"
          : "border-[#29303D] bg-[#141821]",
      ].join(" ")}
    >
      {/* Top status bar */}
      <div className="flex w-full items-center justify-between gap-1">
        <span
          className={[
            "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold",
            isHost
              ? "border-[#FBBF24]/35 bg-[#FBBF24]/15 text-[#FBBF24]"
              : player.spectator
                ? "border-[#818CF8]/35 bg-[#818CF8]/15 text-[#818CF8]"
                : "border-[#29303D] bg-[#1B202C] text-[#A5ADBD]",
          ].join(" ")}
        >
          {isHost ? <Crown className="h-3 w-3" /> : null}
          {player.spectator ? <Eye className="h-3 w-3" /> : null}
          <span>{isHost ? "Host" : player.spectator ? "Spectator" : "Player"}</span>
        </span>

        {canManage ? (
          <div className="flex items-center gap-1">
            {onTransferHost ? (
              <button
                type="button"
                onClick={onTransferHost}
                title={`Make ${player.name} host`}
                aria-label={`Make ${player.name} host`}
                className="flex h-6 w-6 items-center justify-center rounded-md border border-[#29303D] bg-[#1B202C] text-[#A5ADBD] transition-colors hover:border-[#FBBF24]/50 hover:text-[#FBBF24]"
              >
                <ArrowUpRight className="h-3 w-3" />
              </button>
            ) : null}
            {onMute ? (
              <button
                type="button"
                onClick={onMute}
                title={player.muted ? `Unmute ${player.name}` : `Mute ${player.name}`}
                aria-label={player.muted ? `Unmute ${player.name}` : `Mute ${player.name}`}
                className={[
                  "flex h-6 w-6 items-center justify-center rounded-md border transition-colors",
                  player.muted
                    ? "border-[#F87171]/40 bg-[#F87171]/20 text-[#F87171]"
                    : "border-[#29303D] bg-[#1B202C] text-[#A5ADBD] hover:text-white",
                ].join(" ")}
              >
                <VolumeX className="h-3 w-3" />
              </button>
            ) : null}
            {onKick ? (
              <button
                type="button"
                onClick={onKick}
                title={`Remove ${player.name}`}
                aria-label={`Remove ${player.name}`}
                className="flex h-6 w-6 items-center justify-center rounded-md border border-[#29303D] bg-[#1B202C] text-[#A5ADBD] transition-colors hover:border-[#F87171]/50 hover:bg-[#F87171]/15 hover:text-[#F87171]"
              >
                <UserX className="h-3 w-3" />
              </button>
            ) : null}
          </div>
        ) : (
          <span
            className={[
              "h-2 w-2 rounded-full",
              disconnected ? "bg-[#FBBF24]" : "bg-[#22C55E]",
            ].join(" ")}
            title={disconnected ? "Reconnecting" : "Online"}
          />
        )}
      </div>

      {/* Large Lobby Animated Avatar */}
      <div className="relative">
        <PlayerAvatar
          avatarId={player.avatar}
          name={player.name}
          size={compact ? 72 : 84}
          isHost={isHost}
          isConnected={!disconnected}
          isYou={isYou}
        />
        {isYou && onEditAvatar ? (
          <button
            type="button"
            onClick={onEditAvatar}
            className="mt-1.5 inline-flex items-center justify-center rounded-full border border-[#BEF43E]/40 bg-[#1B202C] px-2 py-0.5 text-[10px] font-semibold text-[#BEF43E] transition-colors hover:bg-[#BEF43E] hover:text-[#090B10]"
          >
            Change Avatar
          </button>
        ) : null}
      </div>

      {/* Name & Ready State */}
      <div className="w-full min-w-0 space-y-0.5">
        <div
          className={[
            "truncate px-1 font-display font-bold text-[#F5F7FA]",
            compact ? "text-xs" : "text-sm sm:text-base",
          ].join(" ")}
        >
          {player.name}
          {isYou ? (
            <span className="ml-1 text-[10px] font-semibold text-[#BEF43E]">(You)</span>
          ) : null}
        </div>

        <div className="flex items-center justify-center gap-1.5">
          {disconnected ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#FBBF24]">
              <WifiOff className="h-3 w-3" />
              Reconnecting...
            </span>
          ) : player.ready !== false ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#34D399]">
              <Check className="h-3 w-3" />
              Ready
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A5ADBD]">
              <Clock className="h-3 w-3" />
              Not Ready
            </span>
          )}
        </div>
      </div>
    </div>
  );
});

export interface EmptyPlayerSlotCardProps {
  compact?: boolean;
  onInviteFriend?: () => void;
}

/**
 * Empty lobby slot showing an atmospheric character silhouette until another player joins.
 */
export const EmptyPlayerSlotCard = memo(function EmptyPlayerSlotCard({
  compact = false,
  onInviteFriend,
}: EmptyPlayerSlotCardProps) {
  return (
    <div
      className={[
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#29303D] bg-[#0E1118]/75 text-center",
        compact ? "min-h-[124px] gap-2 p-3" : "min-h-[164px] gap-2.5 p-4",
      ].join(" ")}
    >
      <div
        className={[
          "flex items-center justify-center rounded-full border border-dashed border-[#363F51] bg-[#141821] text-[#64748B]",
          compact ? "h-12 w-12" : "h-16 w-16",
        ].join(" ")}
      >
        <UserRound className={compact ? "h-5 w-5" : "h-7 w-7"} />
      </div>
      <div className="space-y-0.5">
        <span className="block text-xs font-semibold text-[#A5ADBD]">Waiting for player...</span>
        {onInviteFriend ? (
          <button
            type="button"
            onClick={onInviteFriend}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#BEF43E] transition-colors hover:text-[#CCFF55]"
          >
            <UserPlus className="h-3 w-3" />
            Invite Friend
          </button>
        ) : (
          <span className="block text-[11px] text-[#64748B]">Share invite link</span>
        )}
      </div>
    </div>
  );
});
