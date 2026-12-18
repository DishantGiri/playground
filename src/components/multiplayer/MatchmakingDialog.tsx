"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { X, Users, Bot, RefreshCw, Loader2, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { MultiplayerGameMeta } from "@/lib/multiplayerGames";
import { MultiplayerRoom } from "@/lib/multiplayerStore";
import {
  getClientId,
  getSavedAvatar,
  getSavedPlayerName,
  savePlayerName,
  saveRoomSession,
} from "@/lib/playerIdentity";
import { sound } from "@/lib/audio";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";
import { GameThumbnail } from "./GameThumbnail";

interface MatchmakingDialogProps {
  game: MultiplayerGameMeta | null;
  onClose: () => void;
  onCreatePrivateRoom?: (game: MultiplayerGameMeta) => void;
}

export function MatchmakingDialog({
  game,
  onClose,
  onCreatePrivateRoom,
}: MatchmakingDialogProps) {
  return (
    <AnimatePresence>
      {game && (
        <MatchmakingModalContent
          key={game.id}
          game={game}
          onClose={onClose}
          onCreatePrivateRoom={onCreatePrivateRoom}
        />
      )}
    </AnimatePresence>
  );
}

function MatchmakingModalContent({
  game,
  onClose,
  onCreatePrivateRoom,
}: {
  game: MultiplayerGameMeta;
  onClose: () => void;
  onCreatePrivateRoom?: (game: MultiplayerGameMeta) => void;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<"searching" | "found" | "error">("searching");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [matchedRoom, setMatchedRoom] = useState<MultiplayerRoom | null>(null);
  const [searchAttempt, setSearchAttempt] = useState(0);

  const [myName] = useState(() => (typeof window !== "undefined" ? getSavedPlayerName() : "") || "Player");
  const [myAvatar] = useState(() => (typeof window !== "undefined" ? getSavedAvatar() : "fox"));

  const queueRef = useRef<{ roomCode: string; playerToken: string } | null>(null);
  const esRef = useRef<EventSource | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const redirectedRef = useRef(false);

  const cleanupQueue = useCallback((cancelOnServer: boolean) => {
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (cancelOnServer && queueRef.current && !redirectedRef.current) {
      const { roomCode, playerToken } = queueRef.current;
      queueRef.current = null;
      fetch("/api/multiplayer/matchmake", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomCode, playerToken }),
        keepalive: true,
      }).catch(() => {});
    }
  }, []);

  const enterMatchedRoom = useCallback(
    (room: MultiplayerRoom, playerToken: string, playerNumber: 1 | 2) => {
      if (redirectedRef.current) return;
      redirectedRef.current = true;
      setMatchedRoom(room);
      setStatus("found");
      sound.playSuccess();

      saveRoomSession({
        roomCode: room.code,
        playerToken,
        playerNumber,
      });

      cleanupQueue(false);
      setTimeout(() => {
        router.push(`/room/${room.code}`);
      }, 900);
    },
    [cleanupQueue, router]
  );

  useEffect(() => {
    let disposed = false;
    cleanupQueue(true);
    redirectedRef.current = false;
    savePlayerName(myName);

    timerRef.current = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);

    (async () => {
      try {
        const res = await fetch("/api/multiplayer/matchmake", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            gameType: game.id,
            playerName: myName,
            avatar: myAvatar,
            clientId: getClientId(),
          }),
        });
        const data = await res.json();
        if (disposed) {
          if (data?.room?.code && data?.playerToken && !data.matched) {
            fetch("/api/multiplayer/matchmake", {
              method: "DELETE",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ roomCode: data.room.code, playerToken: data.playerToken }),
              keepalive: true,
            }).catch(() => {});
          }
          return;
        }

        if (!res.ok || !data.success || !data.room) {
          setStatus("error");
          setErrorMsg(data.error || "Unable to enter matchmaking queue.");
          cleanupQueue(false);
          return;
        }

        const room: MultiplayerRoom = data.room;
        const token: string = data.playerToken;
        const playerNum: 1 | 2 = data.playerNumber || 1;
        queueRef.current = { roomCode: room.code, playerToken: token };

        if (data.matched || room.players.length >= 2) {
          enterMatchedRoom(room, token, playerNum);
          return;
        }

        const es = new EventSource(
          `/api/multiplayer/room/${room.code}/events?token=${encodeURIComponent(token)}`
        );
        esRef.current = es;
        es.onmessage = (evt) => {
          if (disposed) return;
          try {
            const payload = JSON.parse(evt.data);
            if (payload.type === "room_update" && payload.room) {
              const updated: MultiplayerRoom = payload.room;
              if (updated.players.length >= 2) {
                enterMatchedRoom(updated, token, playerNum);
              }
            }
          } catch {}
        };

        pollRef.current = setInterval(async () => {
          if (disposed) return;
          try {
            const check = await fetch(
              `/api/multiplayer/room/${room.code}?token=${encodeURIComponent(token)}`
            );
            if (!check.ok) return;
            const snap = await check.json();
            if (snap.room && snap.room.players?.length >= 2) {
              enterMatchedRoom(snap.room, token, playerNum);
            }
          } catch {}
        }, 2200);
      } catch {
        if (!disposed) {
          setStatus("error");
          setErrorMsg("Connection error starting matchmaking.");
          cleanupQueue(false);
        }
      }
    })();

    return () => {
      disposed = true;
      cleanupQueue(true);
    };
  }, [game.id, myName, myAvatar, searchAttempt, cleanupQueue, enterMatchedRoom]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && status !== "found") {
        cleanupQueue(true);
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status, cleanupQueue, onClose]);

  const handleCancel = () => {
    sound.playClick();
    cleanupQueue(true);
    onClose();
  };

  const handleRetry = () => {
    sound.playClick();
    setStatus("searching");
    setElapsedSec(0);
    setErrorMsg("");
    setMatchedRoom(null);
    setSearchAttempt((n) => n + 1);
  };

  const handleSwitchPrivateRoom = () => {
    sound.playClick();
    cleanupQueue(true);
    onClose();
    onCreatePrivateRoom?.(game);
  };

  const handleSwitchPracticeAI = () => {
    if (!game.soloSlug) return;
    sound.playClick();
    cleanupQueue(true);
    onClose();
    router.push(`/play/${game.soloSlug}`);
  };

  const formatElapsed = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  };

  const opponent = matchedRoom?.players.find((p) => p.name !== myName) || matchedRoom?.players[1];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="matchmaking-title"
      onClick={() => {
        if (status !== "found") handleCancel();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 14 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[420px] rounded-t-[24px] sm:rounded-[24px] bg-[#171A22] border border-[#2B303B] overflow-hidden shadow-2xl relative"
      >
        <div className="relative h-28 w-full bg-[#1D212B] overflow-hidden">
          <GameThumbnail src={game.thumbnail} alt={game.title} priority />
          <div className="absolute inset-0 bg-gradient-to-t from-[#171A22] via-[#171A22]/55 to-transparent" />
          {status !== "found" && (
            <button
              type="button"
              onClick={handleCancel}
              aria-label="Cancel matchmaking"
              className="absolute top-3 right-3 min-w-[40px] min-h-[40px] rounded-xl bg-[#0B0D12]/80 hover:bg-[#0B0D12] border border-[#2B303B] text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between">
            <span className="font-display text-sm font-bold text-white truncate">
              {game.title}
            </span>
            <span className="font-mono text-xs font-semibold text-[#BEF43E] bg-[#0B0D12]/80 border border-[#2B303B] px-2.5 py-0.5 rounded-lg">
              {formatElapsed(elapsedSec)}
            </span>
          </div>
        </div>

        <div className="p-6 space-y-5 text-center">
          <div className="flex items-center justify-center gap-5 pt-1">
            <div className="flex flex-col items-center gap-1.5">
              <PlayerAvatar avatarId={myAvatar} name={myName} size={72} isYou />
              <span className="text-xs font-semibold text-white truncate max-w-[96px]">
                {myName}
              </span>
            </div>

            <div className="w-10 h-10 rounded-full bg-[#1D212B] border border-[#2B303B] flex items-center justify-center font-display text-xs font-bold text-[#BEF43E] shrink-0">
              VS
            </div>

            <div className="flex flex-col items-center gap-1.5">
              {status === "found" && opponent ? (
                <motion.div
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className="flex flex-col items-center gap-1.5"
                >
                  <PlayerAvatar
                    avatarId={opponent.avatar}
                    name={opponent.name}
                    size={72}
                    isCurrentTurn
                  />
                  <span className="text-xs font-semibold text-[#BEF43E] truncate max-w-[96px]">
                    {opponent.name}
                  </span>
                </motion.div>
              ) : (
                <>
                  <div className="w-14 h-14 rounded-2xl bg-[#1D212B] border-2 border-dashed border-[#2B303B] flex items-center justify-center relative">
                    <Loader2 className="w-5 h-5 text-[#BEF43E] animate-spin" />
                  </div>
                  <span className="text-xs text-[#A1A1AA]">Searching…</span>
                </>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <h2
              id="matchmaking-title"
              className="font-display text-xl font-bold text-white flex items-center justify-center gap-2"
            >
              {status === "found" ? (
                <>
                  <Sparkles className="w-5 h-5 text-[#BEF43E]" />
                  <span>Opponent Found!</span>
                </>
              ) : status === "error" ? (
                "Matchmaking Paused"
              ) : (
                "Finding an opponent..."
              )}
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              {status === "found"
                ? "Launching your match…"
                : status === "error"
                ? errorMsg
                : "Matching you with another player queued for this game."}
            </p>
          </div>

          {(status === "error" || (status === "searching" && elapsedSec >= 10)) && (
            <div className="rounded-2xl bg-[#0B0D12] border border-[#2B303B] p-3.5 space-y-2.5 text-left">
              <p className="text-xs text-[#A1A1AA] text-center">
                Taking longer than usual — you can keep waiting or try another mode:
              </p>
              <div className="grid grid-cols-1 gap-2">
                {status === "error" ? (
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="min-h-[42px] px-3.5 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] text-xs font-display font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry Matchmaking</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setElapsedSec(0)}
                    className="min-h-[40px] px-3.5 rounded-xl bg-[#1D212B] hover:bg-[#242935] border border-[#2B303B] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#BEF43E]" />
                    <span>Continue Searching</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSwitchPrivateRoom}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#1D212B] hover:bg-[#242935] border border-[#2B303B] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-[#BEF43E]" />
                  <span>Create a Private Room</span>
                </button>

                {game.soloSlug && (
                  <button
                    type="button"
                    onClick={handleSwitchPracticeAI}
                    className="min-h-[40px] px-3.5 rounded-xl bg-[#1D212B] hover:bg-[#242935] border border-[#2B303B] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5 text-[#22C55E]" />
                    <span>Practice vs AI</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {status !== "found" && (
            <button
              type="button"
              onClick={handleCancel}
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#1D212B] hover:bg-[#242935] border border-[#2B303B] text-xs sm:text-sm font-semibold text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
            >
              Cancel Search
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
