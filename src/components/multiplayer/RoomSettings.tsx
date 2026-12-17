"use client";

import React, { useState } from "react";
import { Sliders, ChevronDown, ChevronUp, Globe, Lock } from "lucide-react";
import { MultiplayerGameType, GAME_TITLES } from "@/lib/multiplayerShared";
import type { MultiplayerRoom, CustomRoomOptions } from "@/lib/multiplayerStore";
import { sound } from "@/lib/audio";

interface RoomSettingsProps {
  room: MultiplayerRoom;
  isHost: boolean;
  onUpdateSettings: (payload: {
    gameType?: MultiplayerGameType;
    roomName?: string;
    isPublic?: boolean;
    customOptions?: CustomRoomOptions;
  }) => Promise<void>;
}

const GAME_LIST: MultiplayerGameType[] = [
  "dots-and-boxes",
  "connect-4",
  "nine-mens-morris",
  "memory-duel",
  "tic-tac-toe",
  "bomb-pass",
  "quiz-battle",
  "rps-arena",
  "reaction-duel",
  "number-guess",
];

export function RoomSettings({ room, isHost, onUpdateSettings }: RoomSettingsProps) {
  const [open, setOpen] = useState(false);

  const opts = room.customOptions || {};
  const timerSeconds = opts.timerSeconds || 0;
  const dotsGridSize = opts.dotsGridSize || 3;
  const memoryGridSize = opts.memoryGridSize || "4x6";
  const morrisFlyAllowed = opts.morrisFlyAllowed ?? true;
  const reactionTargetScore = opts.reactionTargetScore || 3;
  const numberGuessMaxAttempts = opts.numberGuessMaxAttempts || 5;

  return (
    <div className="rounded-2xl bg-[#10131A] border border-[#2A3140] overflow-hidden">
      <button
        type="button"
        onClick={() => {
          sound.playClick();
          setOpen((v) => !v);
        }}
        className="w-full min-h-[48px] px-4 flex items-center justify-between text-sm font-semibold text-[#F8FAFC] hover:bg-[#171B24] transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#818CF8]" />
          <span>Room Settings</span>
          <span className="text-xs font-normal text-[#94A3B8]">
            • {GAME_TITLES[room.gameType]}
          </span>
        </span>
        {open ? (
          <ChevronUp className="w-4 h-4 text-[#94A3B8]" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#94A3B8]" />
        )}
      </button>

      {open && (
        <div className="p-4 pt-3 border-t border-[#2A3140] space-y-4">
          {!isHost && (
            <p className="text-xs text-[#94A3B8]">
              Only the room host can modify match settings.
            </p>
          )}

          {/* Game Type */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Game
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {GAME_LIST.map((g) => {
                const active = room.gameType === g;
                return (
                  <button
                    key={g}
                    type="button"
                    disabled={!isHost}
                    onClick={() => {
                      sound.playClick();
                      onUpdateSettings({ gameType: g });
                    }}
                    className={`min-h-[40px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold truncate transition-colors ${
                      active
                        ? "bg-[#A3E635] border-[#A3E635] text-[#090B10]"
                        : "bg-[#171B24] border-[#2A3140] text-[#94A3B8] hover:text-[#F8FAFC]"
                    } ${!isHost ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
                  >
                    {GAME_TITLES[g]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Room Access & Turn Timer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                Room Access
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() => {
                    sound.playClick();
                    onUpdateSettings({ isPublic: true });
                  }}
                  className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                    room.isPublic
                      ? "bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]"
                      : "bg-[#171B24] border-[#2A3140] text-[#94A3B8]"
                  } ${!isHost ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Public</span>
                </button>
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() => {
                    sound.playClick();
                    onUpdateSettings({ isPublic: false });
                  }}
                  className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                    !room.isPublic
                      ? "bg-[#FBBF24]/15 border-[#FBBF24]/40 text-[#FBBF24]"
                      : "bg-[#171B24] border-[#2A3140] text-[#94A3B8]"
                  } ${!isHost ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Private</span>
                </button>
              </div>
            </div>

            {room.gameType !== "reaction-duel" && room.gameType !== "rps-arena" && room.maxPlayers === 2 && (
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Turn Timer
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { val: 0, label: "Off" },
                    { val: 15, label: "15s" },
                    { val: 30, label: "30s" },
                    { val: 60, label: "60s" },
                  ].map((t) => (
                    <button
                      key={t.val}
                      type="button"
                      disabled={!isHost}
                      onClick={() => {
                        sound.playClick();
                        onUpdateSettings({ customOptions: { timerSeconds: t.val } });
                      }}
                      className={`min-h-[40px] rounded-xl border text-xs font-mono font-semibold ${
                        timerSeconds === t.val
                          ? "bg-[#818CF8] border-[#818CF8] text-[#090B10]"
                          : "bg-[#171B24] border-[#2A3140] text-[#94A3B8]"
                      } ${!isHost ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Game-specific options */}
          {room.gameType === "dots-and-boxes" && (
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                Grid Size
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { val: 3, label: "2×2" },
                  { val: 4, label: "3×3" },
                  { val: 5, label: "4×4" },
                  { val: 11, label: "10×10" },
                ].map((g) => (
                  <button
                    key={g.val}
                    type="button"
                    disabled={!isHost}
                    onClick={() => {
                      sound.playClick();
                      onUpdateSettings({ customOptions: { dotsGridSize: g.val } });
                    }}
                    className={`min-h-[40px] rounded-xl border text-xs font-mono font-semibold ${
                      dotsGridSize === g.val
                        ? "bg-[#A3E635] border-[#A3E635] text-[#090B10]"
                        : "bg-[#171B24] border-[#2A3140] text-[#94A3B8]"
                    } ${!isHost ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {room.gameType === "memory-duel" && (
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                Deck Size
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { val: "3x4", label: "3×4 (6 Pairs)" },
                  { val: "4x4", label: "4×4 (8 Pairs)" },
                  { val: "4x6", label: "4×6 (12 Pairs)" },
                ].map((g) => (
                  <button
                    key={g.val}
                    type="button"
                    disabled={!isHost}
                    onClick={() => {
                      sound.playClick();
                      onUpdateSettings({ customOptions: { memoryGridSize: g.val } });
                    }}
                    className={`min-h-[40px] rounded-xl border text-xs font-semibold ${
                      memoryGridSize === g.val
                        ? "bg-[#A3E635] border-[#A3E635] text-[#090B10]"
                        : "bg-[#171B24] border-[#2A3140] text-[#94A3B8]"
                    } ${!isHost ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {room.gameType === "nine-mens-morris" && (
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#171B24] border border-[#2A3140]">
              <span className="text-xs font-semibold text-[#F8FAFC]">
                Allow Flying at 3 Pieces
              </span>
              <button
                type="button"
                disabled={!isHost}
                onClick={() => {
                  sound.playClick();
                  onUpdateSettings({ customOptions: { morrisFlyAllowed: !morrisFlyAllowed } });
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  morrisFlyAllowed
                    ? "bg-[#A3E635]/20 text-[#A3E635]"
                    : "bg-[#202632] text-[#94A3B8]"
                } ${!isHost ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
              >
                {morrisFlyAllowed ? "Enabled" : "Disabled"}
              </button>
            </div>
          )}

          {room.gameType === "reaction-duel" && (
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                Target Points to Win
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[3, 5, 7].map((pts) => (
                  <button
                    key={pts}
                    type="button"
                    disabled={!isHost}
                    onClick={() => {
                      sound.playClick();
                      onUpdateSettings({ customOptions: { reactionTargetScore: pts } });
                    }}
                    className={`min-h-[40px] rounded-xl border text-xs font-mono font-semibold ${
                      reactionTargetScore === pts
                        ? "bg-[#A3E635] border-[#A3E635] text-[#090B10]"
                        : "bg-[#171B24] border-[#2A3140] text-[#94A3B8]"
                    } ${!isHost ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
                  >
                    First to {pts}
                  </button>
                ))}
              </div>
            </div>
          )}

          {room.gameType === "number-guess" && (
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                Attempts Per Player
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[5, 7, 10].map((att) => (
                  <button
                    key={att}
                    type="button"
                    disabled={!isHost}
                    onClick={() => {
                      sound.playClick();
                      onUpdateSettings({ customOptions: { numberGuessMaxAttempts: att } });
                    }}
                    className={`min-h-[40px] rounded-xl border text-xs font-mono font-semibold ${
                      numberGuessMaxAttempts === att
                        ? "bg-[#A3E635] border-[#A3E635] text-[#090B10]"
                        : "bg-[#171B24] border-[#2A3140] text-[#94A3B8]"
                    } ${!isHost ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
                  >
                    {att} Tries
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
