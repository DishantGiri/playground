"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Clock, Eye, Maximize2, Minimize2, Moon, Sun, Volume2, VolumeX } from "lucide-react";
import { MultiplayerRoom, RoomActionPayload } from "@/lib/multiplayerStore";
import { sound } from "@/lib/audio";
import { MemoryGameBoard } from "@/components/games/memory/MemoryGameBoard";
import { PlayerScoreboard } from "@/components/games/memory/PlayerScoreboard";
import type { CardThemeMode } from "@/components/games/memory/CardBackPattern";

interface Props {
  room: MultiplayerRoom;
  playerNumber: 1 | 2;
  onAction: (action: string, payload?: RoomActionPayload) => Promise<void>;
  isSubmitting: boolean;
  serverClockOffsetMs?: number;
}

export function OnlineMemoryDuel({
  room,
  playerNumber,
  onAction,
  isSubmitting,
  serverClockOffsetMs = 0,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const state = room.memoryDuel;
  const isPlaying = room.status === "playing";
  const isMyTurn = isPlaying && state?.currentTurn === playerNumber;
  const isFinished = room.status === "finished";

  const [cardTheme, setCardTheme] = useState<CardThemeMode>("dark");
  const [isMuted, setIsMuted] = useState<boolean>(() => sound.isMuted());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  const [localFlipped, setLocalFlipped] = useState<number[]>([]);
  const [isPeekActive, setIsPeekActive] = useState<boolean>(false);
  const peekTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevTurnRef = useRef<1 | 2 | undefined>(state?.currentTurn);

  useEffect(() => sound.subscribe(setIsMuted), []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Compact match elapsed timer
  useEffect(() => {
    if (!isPlaying) return;
    const t = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isPlaying]);

  // Chime gently when local turn begins
  useEffect(() => {
    if (
      isMyTurn &&
      !isPeekActive &&
      prevTurnRef.current !== undefined &&
      prevTurnRef.current !== playerNumber
    ) {
      sound.playTurnChime();
    }
    prevTurnRef.current = state?.currentTurn;
  }, [state?.currentTurn, isMyTurn, isPeekActive, playerNumber]);

  // Synchronize flipped cards & 1.2s peek countdown cleanly across clients
  const serverFlippedKey = (state?.flippedIndices ?? []).join(",");
  const serverFlipTs = state?.flipTimestamp ?? null;

  useEffect(() => {
    if (!state) return;
    if (peekTimerRef.current) {
      clearTimeout(peekTimerRef.current);
      peekTimerRef.current = null;
    }

    const parsed = serverFlippedKey
      ? serverFlippedKey.split(",").map(Number).filter((n) => !Number.isNaN(n))
      : [];

    let initTimer: ReturnType<typeof setTimeout> | null = null;

    if (parsed.length >= 2 && serverFlipTs) {
      const serverNow = Date.now() + serverClockOffsetMs;
      const elapsed = Math.max(0, serverNow - serverFlipTs);
      const remaining = Math.max(0, 1200 - elapsed);

      if (remaining > 50) {
        initTimer = setTimeout(() => {
          setLocalFlipped(parsed);
          setIsPeekActive(true);
        }, 0);
        peekTimerRef.current = setTimeout(() => {
          setLocalFlipped([]);
          setIsPeekActive(false);
        }, remaining);
      } else {
        initTimer = setTimeout(() => {
          setLocalFlipped([]);
          setIsPeekActive(false);
        }, 0);
      }
    } else {
      initTimer = setTimeout(() => {
        setLocalFlipped(parsed);
        setIsPeekActive(false);
      }, 0);
    }

    return () => {
      if (initTimer) clearTimeout(initTimer);
      if (peekTimerRef.current) clearTimeout(peekTimerRef.current);
    };
  }, [state, serverFlippedKey, serverFlipTs, serverClockOffsetMs]);

  const handleCardClick = useCallback(
    async (index: number) => {
      if (!isMyTurn || isSubmitting || !state || isPeekActive || isFinished) return;
      const card = state.cards[index];
      if (!card || card.matched || card.isWildcard || localFlipped.includes(index)) return;
      sound.playFlip();
      await onAction("flip_card", { index });
    },
    [isMyTurn, isSubmitting, state, isPeekActive, isFinished, localFlipped, onAction]
  );

  const toggleFullscreen = async () => {
    sound.playClick();
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {}
  };

  const p1 = room.players.find((p) => p.playerNumber === 1);
  const p2 = room.players.find((p) => p.playerNumber === 2);

  const boardCards = useMemo(() => {
    return (state?.cards ?? []).map((c) => ({
      id: c.id,
      iconKey: c.iconKey,
      image: c.image,
      name: c.iconKey,
      matched: c.matched,
      matchedBy: c.matchedBy,
    }));
  }, [state?.cards]);

  if (!state) return null;

  const matchedCount = state.p1Score + state.p2Score;
  const cols = state.cols || (boardCards.length >= 24 ? 6 : 4);
  const totalPairs = state.totalPairs || Math.floor(boardCards.length / 2);
  const isLight = cardTheme === "light";

  const mins = Math.floor(elapsedSeconds / 60);
  const secs = elapsedSeconds % 60;
  const timeText = `${mins}:${secs < 10 ? "0" : ""}${secs}`;

  return (
    <div
      ref={containerRef}
      className={`w-full rounded-2xl border p-2.5 sm:p-4 flex flex-col items-center gap-2.5 sm:gap-3 transition-colors duration-200 ${
        isLight
          ? "bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A]"
          : "bg-[#121624] border-[#262E45] text-[#F8FAFC]"
      } ${isFullscreen ? "min-h-screen justify-center" : ""}`}
    >
      {/* Top Arena Controls: Timer, Peek Indicator, Theme, Sound, Fullscreen */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border font-mono font-bold ${
              isLight
                ? "bg-white border-[#CBD5E1] text-[#0F172A]"
                : "bg-[#0B0E18] border-[#262E45] text-[#E2E8F0]"
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-[#BEF43E]" aria-hidden="true" />
            <span>{timeText}</span>
          </span>

          {isPeekActive && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-400 font-semibold">
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              Memorizing...
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setCardTheme((t) => (t === "dark" ? "light" : "dark"));
            }}
            aria-label={isLight ? "Switch to dark card theme" : "Switch to light card theme"}
            className={`min-h-[34px] px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
              isLight
                ? "bg-white border-[#CBD5E1] text-[#1E293B] hover:bg-[#F1F5F9]"
                : "bg-[#1A2033] border-[#2C344E] text-[#CBD5E1] hover:text-white"
            }`}
          >
            {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isLight ? "Dark" : "Light"}</span>
          </button>

          <button
            type="button"
            onClick={() => sound.toggleMute()}
            aria-label={isMuted ? "Unmute sound" : "Mute sound"}
            className={`min-h-[34px] w-[34px] rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer ${
              isLight
                ? "bg-white border-[#CBD5E1] text-[#1E293B] hover:bg-[#F1F5F9]"
                : "bg-[#1A2033] border-[#2C344E] text-[#CBD5E1] hover:text-white"
            }`}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            className={`min-h-[34px] w-[34px] rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer ${
              isLight
                ? "bg-white border-[#CBD5E1] text-[#1E293B] hover:bg-[#F1F5F9]"
                : "bg-[#1A2033] border-[#2C344E] text-[#CBD5E1] hover:text-white"
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Player Avatars, Live Scores & Active Turn Highlight */}
      <PlayerScoreboard
        players={[
          {
            seat: 1,
            name: p1?.name || "Player 1",
            avatar: p1?.avatar,
            score: state.p1Score,
            connected: p1?.connected,
            isYou: playerNumber === 1,
          },
          {
            seat: 2,
            name: p2?.name || "Player 2",
            avatar: p2?.avatar,
            score: state.p2Score,
            connected: p2?.connected,
            isYou: playerNumber === 2,
          },
        ]}
        activeTurn={state.currentTurn}
        isPlaying={isPlaying}
        totalPairs={totalPairs}
        matchedPairs={matchedCount}
        theme={cardTheme}
      />

      {/* Synchronized Branded Card Grid */}
      <MemoryGameBoard
        cards={boardCards}
        flippedIndices={localFlipped}
        cols={cols}
        disabled={!isMyTurn || isSubmitting || isPeekActive || isFinished}
        theme={cardTheme}
        onSelectCard={handleCardClick}
      />
    </div>
  );
}
