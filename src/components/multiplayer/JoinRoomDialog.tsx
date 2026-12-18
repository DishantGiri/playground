"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { X, Link2, ArrowRight, Dices, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { sound } from "@/lib/audio";
import { MultiplayerRoom } from "@/lib/multiplayerStore";
import {
  getRandomAvatarId,
  getRandomNickname,
  MAX_PLAYER_NAME_LENGTH,
  sanitizePlayerName,
  validatePlayerName,
} from "@/lib/avatars";
import {
  extractRoomCodeClient,
  getClientId,
  getSavedAvatar,
  getSavedPlayerName,
  saveAvatar,
  savePlayerName,
  saveRoomSession,
} from "@/lib/playerIdentity";
import { PlayerAvatar } from "@/components/multiplayer/PlayerAvatar";
import { AvatarSelector } from "@/components/multiplayer/AvatarSelector";
import { RoomCodeInput } from "@/components/ui/RoomCodeInput";
import { GameButton } from "@/components/ui/GameButton";

interface JoinRoomDialogProps {
  isOpen: boolean;
  onClose: () => void;
  initialCode?: string;
  onJoined?: (data: { room: MultiplayerRoom; playerToken: string; playerNumber: 1 | 2 }) => void;
}

export function JoinRoomDialog({
  isOpen,
  onClose,
  initialCode = "",
  onJoined,
}: JoinRoomDialogProps) {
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
        <JoinRoomModalContent
          onClose={onClose}
          initialCode={initialCode}
          onJoined={onJoined}
        />
      )}
    </AnimatePresence>
  );
}

function JoinRoomModalContent({
  onClose,
  initialCode = "",
  onJoined,
}: Omit<JoinRoomDialogProps, "isOpen">) {
  const router = useRouter();
  const savedNameInit = getSavedPlayerName();
  const [nickname, setNickname] = useState(savedNameInit);
  const [hasSavedNickname] = useState(() => Boolean(savedNameInit));
  const [avatar, setAvatar] = useState(() => getSavedAvatar());
  const [showAvatarGrid, setShowAvatarGrid] = useState(true);
  const [roomCode, setRoomCode] = useState(() =>
    initialCode ? extractRoomCodeClient(initialCode) : ""
  );
  const [error, setError] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [pasteNotice, setPasteNotice] = useState("");

  const nicknameRef = useRef<HTMLInputElement | null>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (!hasSavedNickname) {
      const id = setTimeout(() => nicknameRef.current?.focus(), 60);
      return () => clearTimeout(id);
    }
  }, [hasSavedNickname]);

  const handleSelectAvatar = (nextId: string) => {
    sound.playClick();
    setAvatar(nextId);
    saveAvatar(nextId);
  };

  const handleRandomAvatar = () => {
    const nextId = getRandomAvatarId(avatar);
    handleSelectAvatar(nextId);
  };

  const handleRandomName = () => {
    sound.playClick();
    const nextName = getRandomNickname(nickname);
    setNickname(nextName);
    savePlayerName(nextName);
    if (error) setError("");
  };

  const handlePasteInviteLink = async () => {
    sound.playClick();
    setError("");
    try {
      const text = await navigator.clipboard.readText();
      const extracted = extractRoomCodeClient(text);
      if (extracted) {
        setRoomCode(extracted);
        setPasteNotice(`Room ${extracted} pasted`);
        setTimeout(() => setPasteNotice(""), 2000);
      } else {
        setError("Clipboard didn't contain a valid room code or invite link.");
      }
    } catch {
      setPasteNotice("Paste your link or code directly into the box above.");
      setTimeout(() => setPasteNotice(""), 2500);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current || isJoining) return;

    const cleanCode = extractRoomCodeClient(roomCode);
    if (cleanCode.length < 3) {
      setError("Enter a valid room code or invitation link.");
      return;
    }

    const nameCheck = validatePlayerName(nickname);
    if (!nameCheck.valid) {
      setError(nameCheck.error || "Please enter a valid nickname (2-20 characters).");
      setTimeout(() => nicknameRef.current?.focus(), 40);
      return;
    }
    const finalName = sanitizePlayerName(nickname);

    inFlightRef.current = true;
    setIsJoining(true);
    setError("");
    sound.playClick();
    savePlayerName(finalName);
    saveAvatar(avatar);

    try {
      const res = await fetch("/api/multiplayer/room/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: cleanCode,
          playerName: finalName,
          avatar,
          clientId: getClientId(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.room) {
        setError(data.error || "Room not found. Check your code and try again.");
        sound.playError();
        return;
      }

      saveRoomSession({
        roomCode: data.room.code,
        playerToken: data.playerToken,
        playerNumber: data.playerNumber || 2,
      });

      sound.playSuccess();
      onClose();
      if (onJoined) {
        onJoined(data);
      } else {
        router.push(`/room/${data.room.code}`);
      }
    } catch {
      setError("Connection error. Check your internet and try again.");
      sound.playError();
    } finally {
      inFlightRef.current = false;
      setIsJoining(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-room-title"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[24px] bg-[#171A22] border border-[#2B303B] p-5 sm:p-6 space-y-4 shadow-2xl relative max-h-[92dvh] overflow-y-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close join dialog"
          className="absolute top-3.5 right-3.5 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-[#242935] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3.5 pt-1 pr-10">
          <button
            type="button"
            onClick={handleRandomAvatar}
            title="Randomize avatar"
            className="shrink-0 rounded-full transition-transform hover:scale-105 cursor-pointer"
          >
            <PlayerAvatar avatarId={avatar} name={nickname || "Player"} size={64} isCurrentTurn />
          </button>
          <div className="min-w-0">
            <h2 id="join-room-title" className="font-display text-xl font-bold text-white">
              Join a Room
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Pick your avatar, nickname, and enter the room code.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-2xl border border-[#2B303B] bg-[#0B0D12]/80 p-3">
            <button
              type="button"
              onClick={() => setShowAvatarGrid((prev) => !prev)}
              className="flex w-full items-center justify-between text-xs font-semibold text-[#A1A1AA] hover:text-white"
            >
              <span>Choose Avatar</span>
              {showAvatarGrid ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showAvatarGrid ? (
              <div className="mt-2.5">
                <AvatarSelector
                  selectedId={avatar}
                  onSelect={handleSelectAvatar}
                  onRandomize={handleRandomAvatar}
                  compact
                  showCategoryFilter={false}
                />
              </div>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="join-nickname"
                className="block text-xs font-semibold text-[#A1A1AA]"
              >
                Your nickname
              </label>
              <span className="font-mono text-[11px] text-[#8993A5]">
                {nickname.trim().length}/{MAX_PLAYER_NAME_LENGTH}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={nicknameRef}
                id="join-nickname"
                type="text"
                required
                maxLength={MAX_PLAYER_NAME_LENGTH}
                value={nickname}
                onChange={(e) => {
                  setNickname(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Enter your player name..."
                className="flex-1 min-w-0 min-h-[46px] px-4 rounded-xl bg-[#0B0D12] border border-[#2B303B] focus:border-[#BEF43E] focus:outline-none text-sm font-semibold text-white"
              />
              <button
                type="button"
                onClick={handleRandomName}
                title="Random nickname"
                aria-label="Random nickname"
                className="inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-[#2B303B] bg-[#0B0D12] text-[#A1A1AA] hover:border-[#BEF43E]/60 hover:text-[#BEF43E]"
              >
                <Dices className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="join-room-code"
              className="block text-xs font-semibold text-[#A1A1AA]"
            >
              Room code
            </label>
            <RoomCodeInput
              id="join-room-code"
              value={roomCode}
              onChange={(val) => {
                setRoomCode(val);
                if (error) setError("");
              }}
              autoFocus={hasSavedNickname}
              disabled={isJoining}
              error={error}
            />
          </div>

          <GameButton
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={isJoining}
            icon={!isJoining ? <ArrowRight className="w-4 h-4" /> : undefined}
          >
            {isJoining ? "Connecting…" : "Join Game"}
          </GameButton>
        </form>

        <div className="text-center pt-1">
          <button
            type="button"
            onClick={handlePasteInviteLink}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#BEF43E] hover:text-[#CCFF52] hover:bg-[#242935] transition-colors cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>{pasteNotice || "Or paste an invitation link"}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
