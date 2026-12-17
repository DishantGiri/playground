"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { X, Link2, ArrowRight, Pencil } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { sound } from "@/lib/audio";
import { MultiplayerRoom } from "@/lib/multiplayerStore";
import {
  AVATAR_OPTIONS,
  extractRoomCodeClient,
  getClientId,
  getSavedAvatar,
  getSavedPlayerName,
  saveAvatar,
  savePlayerName,
  saveRoomSession,
} from "@/lib/playerIdentity";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";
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
  const [editingNickname, setEditingNickname] = useState(() => !savedNameInit);
  const [avatar, setAvatar] = useState(() => getSavedAvatar());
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

  const cycleAvatar = () => {
    sound.playClick();
    const idx = AVATAR_OPTIONS.findIndex((a) => a.id === avatar);
    const next = AVATAR_OPTIONS[(idx + 1) % AVATAR_OPTIONS.length].id;
    setAvatar(next);
    saveAvatar(next);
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

    const finalName = nickname.trim();
    if (!finalName) {
      setEditingNickname(true);
      setError("Please enter your nickname first.");
      setTimeout(() => nicknameRef.current?.focus(), 40);
      return;
    }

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
        className="w-full max-w-sm rounded-[24px] bg-[#171A22] border border-[#2B303B] p-6 space-y-5 shadow-2xl relative"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close join dialog"
          className="absolute top-3.5 right-3.5 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-[#242935] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-2.5 pt-1">
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={cycleAvatar}
              title="Tap to change avatar"
              className="rounded-2xl p-1 hover:bg-[#1D212B] transition-colors cursor-pointer btn-tactile"
            >
              <PlayerAvatar avatarId={avatar} size="md" />
            </button>
          </div>
          <h2 id="join-room-title" className="font-display text-xl font-bold text-white">
            Join a Room
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Enter the 4-digit code shared by your friend.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {editingNickname || !hasSavedNickname ? (
            <div className="space-y-1.5">
              <label
                htmlFor="join-nickname"
                className="block text-xs font-semibold text-[#A1A1AA]"
              >
                Your nickname
              </label>
              <input
                ref={nicknameRef}
                id="join-nickname"
                type="text"
                required
                maxLength={20}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Enter nickname"
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#0B0D12] border border-[#2B303B] focus:border-[#BEF43E] focus:outline-none text-sm font-semibold text-white"
              />
            </div>
          ) : (
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0B0D12] border border-[#2B303B]">
              <div className="text-xs">
                <span className="text-[#A1A1AA] block">Playing as</span>
                <span className="font-display font-bold text-sm text-white">
                  {nickname}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingNickname(true);
                  setTimeout(() => nicknameRef.current?.focus(), 40);
                }}
                className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-[#A1A1AA] hover:text-white hover:bg-[#1D212B] flex items-center gap-1 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </button>
            </div>
          )}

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
