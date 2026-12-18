"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { X, ChevronDown, ChevronUp, Lock, Globe, Loader2, ArrowRight, Dices } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { MultiplayerGameType } from "@/lib/multiplayerShared";
import type { CustomRoomOptions, MultiplayerRoom } from "@/lib/multiplayerStore";
import { MULTIPLAYER_GAMES } from "@/lib/multiplayerGames";
import {
  getRandomAvatarId,
  getRandomNickname,
  MAX_PLAYER_NAME_LENGTH,
  sanitizePlayerName,
  validatePlayerName,
} from "@/lib/avatars";
import {
  getClientId,
  getSavedAvatar,
  getSavedPlayerName,
  saveAvatar,
  savePlayerName,
  saveRoomSession,
} from "@/lib/playerIdentity";
import { sound } from "@/lib/audio";
import { PlayerAvatar } from "@/components/multiplayer/PlayerAvatar";
import { AvatarSelector } from "@/components/multiplayer/AvatarSelector";
import { GameThumbnail } from "./GameThumbnail";

interface CreateRoomDialogProps {
  isOpen: boolean;
  onClose: () => void;
  defaultGameType?: MultiplayerGameType;
  onCreated?: (data: { room: MultiplayerRoom; playerToken: string }) => void;
}

export function CreateRoomDialog({
  isOpen,
  onClose,
  defaultGameType = "dots-and-boxes",
  onCreated,
}: CreateRoomDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <CreateRoomModalContent
          onClose={onClose}
          defaultGameType={defaultGameType}
          onCreated={onCreated}
        />
      )}
    </AnimatePresence>
  );
}

function CreateRoomModalContent({
  onClose,
  defaultGameType,
  onCreated,
}: Omit<CreateRoomDialogProps, "isOpen">) {
  const router = useRouter();
  const [nickname, setNickname] = useState(() => getSavedPlayerName() || getRandomNickname());
  const [avatar, setAvatar] = useState(() => getSavedAvatar());
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isPublic, setIsPublic] = useState(true);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [creatingGameId, setCreatingGameId] = useState<MultiplayerGameType | null>(null);
  const [error, setError] = useState("");
  const inFlightRef = useRef(false);

  const handleSelectAndCreate = async (selectedGame: MultiplayerGameType) => {
    if (inFlightRef.current || creatingGameId) return;
    const validation = validatePlayerName(nickname);
    if (!validation.valid) {
      setError(validation.error || "Please enter a valid player name.");
      return;
    }
    inFlightRef.current = true;
    const hostName = sanitizePlayerName(nickname);
    setCreatingGameId(selectedGame);
    setError("");
    sound.playClick();
    savePlayerName(hostName);
    saveAvatar(avatar);

    const customOptions: CustomRoomOptions = {
      isPublic,
      lobbyMode: true,
      timerSeconds,
    };

    try {
      const res = await fetch("/api/multiplayer/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameType: selectedGame,
          playerName: hostName,
          avatar,
          clientId: getClientId(),
          customOptions,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.room) {
        setError(data.error || "Could not create room. Try again.");
        sound.playError();
        return;
      }

      saveRoomSession({
        roomCode: data.room.code,
        playerToken: data.playerToken,
        playerNumber: 1,
      });

      sound.playSuccess();
      onClose();
      if (onCreated) {
        onCreated(data);
      } else {
        router.push(`/room/${data.room.code}`);
      }
    } catch {
      setError("Network error creating room. Please try again.");
      sound.playError();
    } finally {
      inFlightRef.current = false;
      setCreatingGameId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-room-title"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 14 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg rounded-t-[24px] sm:rounded-[24px] bg-[#171A22] border border-[#2B303B] p-5 sm:p-6 space-y-4 shadow-2xl relative max-h-[90dvh] overflow-y-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close create room dialog"
          className="absolute top-3.5 right-3.5 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-[#242935] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="pr-10">
          <h2 id="create-room-title" className="font-display text-xl sm:text-2xl font-bold text-white">
            Create Room
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Pick a game to open your room instantly.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#F87171]/15 border border-[#F87171]/35 text-[#F87171] text-xs font-medium" role="alert">
            {error}
          </div>
        )}

        {/* Host Character Strip */}
        <div className="rounded-2xl border border-[#2B303B] bg-[#0B0D12]/90 p-3 space-y-2.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowAvatarPicker((prev) => !prev)}
              title="Choose avatar"
              className="shrink-0 rounded-full transition-transform hover:scale-105 cursor-pointer"
            >
              <PlayerAvatar avatarId={avatar} name={nickname} size={52} isCurrentTurn />
            </button>
            <div className="flex-1 min-w-0 flex items-center gap-1.5">
              <input
                type="text"
                maxLength={MAX_PLAYER_NAME_LENGTH}
                value={nickname}
                onChange={(e) => {
                  setNickname(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Your player name..."
                className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-[#171A22] border border-[#2B303B] focus:border-[#BEF43E] focus:outline-none text-xs sm:text-sm font-semibold text-white"
              />
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  const nextName = getRandomNickname(nickname);
                  setNickname(nextName);
                  savePlayerName(nextName);
                }}
                title="Random nickname"
                aria-label="Random nickname"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#2B303B] bg-[#171A22] text-[#A1A1AA] hover:text-[#BEF43E]"
              >
                <Dices className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowAvatarPicker((prev) => !prev)}
                className="min-h-[40px] px-2.5 rounded-xl border border-[#2B303B] bg-[#171A22] text-xs font-semibold text-[#BEF43E] hover:bg-[#1D212B] shrink-0"
              >
                {showAvatarPicker ? "Hide" : "Avatar"}
              </button>
            </div>
          </div>

          {showAvatarPicker ? (
            <div className="pt-1 border-t border-[#2B303B]">
              <AvatarSelector
                selectedId={avatar}
                onSelect={(nextId) => {
                  sound.playClick();
                  setAvatar(nextId);
                  saveAvatar(nextId);
                }}
                onRandomize={() => {
                  sound.playClick();
                  const nextId = getRandomAvatarId(avatar);
                  setAvatar(nextId);
                  saveAvatar(nextId);
                }}
                compact
                showCategoryFilter={false}
              />
            </div>
          ) : null}
        </div>

        {/* Compact Visual Game Picker */}
        <div className="grid grid-cols-2 gap-2.5">
          {MULTIPLAYER_GAMES.map((g) => {
            const isBusy = creatingGameId === g.id;
            const isHighlighted = defaultGameType === g.id;
            return (
              <button
                key={g.id}
                type="button"
                disabled={Boolean(creatingGameId)}
                onClick={() => handleSelectAndCreate(g.id)}
                className={`group rounded-2xl overflow-hidden bg-[#1D212B] border text-left transition-all duration-200 cursor-pointer hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed ${
                  isHighlighted
                    ? "border-[#BEF43E]/60 hover:border-[#BEF43E]"
                    : "border-[#2B303B] hover:border-[#BEF43E]/60"
                }`}
              >
                <div className="relative aspect-video w-full overflow-hidden bg-[#0B0D12]">
                  <GameThumbnail
                    src={g.thumbnail}
                    alt={g.title}
                    className="group-hover:scale-105 transition-transform duration-200"
                  />
                  <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-[#0B0D12]/80 border border-[#2B303B] text-[10px] font-mono font-semibold text-white">
                    {g.badge}
                  </span>
                  {isBusy && (
                    <div className="absolute inset-0 bg-[#0B0D12]/70 flex items-center justify-center">
                      <Loader2 className="w-5 h-5 animate-spin text-[#BEF43E]" />
                    </div>
                  )}
                </div>
                <div className="p-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-display text-xs sm:text-sm font-bold text-white truncate group-hover:text-[#BEF43E] transition-colors">
                      {g.title}
                    </div>
                    <div className="text-[11px] text-[#A1A1AA] truncate">
                      {g.duration}
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#A1A1AA] group-hover:text-[#BEF43E] shrink-0 transition-colors" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Collapsible Optional Settings */}
        <div className="rounded-xl border border-[#2B303B] bg-[#0B0D12] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full min-h-[44px] px-3.5 flex items-center justify-between text-xs font-semibold text-[#A1A1AA] hover:text-white cursor-pointer"
          >
            <span>Room Settings (Optional)</span>
            {showAdvanced ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {showAdvanced && (
            <div className="p-3.5 pt-2 border-t border-[#2B303B] space-y-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#A1A1AA]">
                  Host Nickname
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#171A22] border border-[#2B303B] focus:border-[#BEF43E] focus:outline-none text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsPublic(true)}
                  className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    isPublic
                      ? "bg-[#1D212B] border-[#BEF43E] text-[#BEF43E]"
                      : "bg-[#171A22] border-[#2B303B] text-[#A1A1AA]"
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Public</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPublic(false)}
                  className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    !isPublic
                      ? "bg-[#1D212B] border-[#818CF8] text-[#818CF8]"
                      : "bg-[#171A22] border-[#2B303B] text-[#A1A1AA]"
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Private</span>
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { v: 0, l: "No Timer" },
                  { v: 15, l: "15s" },
                  { v: 30, l: "30s" },
                  { v: 60, l: "60s" },
                ].map((t) => (
                  <button
                    key={t.v}
                    type="button"
                    onClick={() => setTimerSeconds(t.v)}
                    className={`min-h-[38px] rounded-xl border text-xs font-mono font-semibold cursor-pointer ${
                      timerSeconds === t.v
                        ? "bg-[#BEF43E] border-[#BEF43E] text-[#0B0D12]"
                        : "bg-[#171A22] border-[#2B303B] text-[#A1A1AA]"
                    }`}
                  >
                    {t.l}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
