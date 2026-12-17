"use client";

import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Users, Bot } from "lucide-react";
import {
  advanceRps,
  chooseRps,
  createRps,
  moves,
  pickBotRpsMove,
  type Move,
  type Rps,
} from "@/lib/games/rps";
import { sound } from "@/lib/audio";
import { Paused } from "@/components/game/Session";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import { RpsArenaStage } from "./rps/RpsArenaStage";

/**
 * Single-player Rock Paper Scissors Arena against an adaptive Arcade Bot,
 * sharing the animated SVG hand stage and synchronized reveal engine.
 */
export function SoloRpsArena({ activitySlug = "rps-arena" }: { activitySlug?: string }) {
  const paused = useContext(Paused);
  const [gameState, setGameState] = useState<Rps>(() => createRps(Date.now()));
  const [selectedChoice, setSelectedChoice] = useState<{
    matchId: string;
    round: number;
    move: Move;
  } | null>(null);
  const [now, setNow] = useState(Date.now);
  const runIdRef = useRef<string>(createRunResultId(activitySlug));
  const submittedRef = useRef<boolean>(false);

  // Sync clock & advance solo rounds cleanly on deadlines (frozen while paused)
  useEffect(() => {
    if (paused) return;
    const interval = setInterval(() => {
      const t = Date.now();
      setNow(t);
      setGameState((prev) => {
        if (prev.phase === "done" || t < prev.until) return prev;
        const next: Rps = {
          ...prev,
          locked: [...prev.locked] as [boolean, boolean],
          points: [...prev.points] as [number, number],
          history: [...prev.history],
        };
        return advanceRps(next, t) ? next : prev;
      });
    }, 80);
    return () => clearInterval(interval);
  }, [paused]);

  // Award XP once when single-player duel concludes
  useEffect(() => {
    if (gameState.phase !== "done" || submittedRef.current) return;
    submittedRef.current = true;
    const [playerPts, botPts] = gameState.points;
    const score = playerPts * 25 + (playerPts > botPts ? 30 : 0);
    void submitGameResultOnce({
      resultId: runIdRef.current,
      activitySlug,
      score,
      moves: gameState.history.length,
    });
  }, [gameState.phase, gameState.points, gameState.history.length, activitySlug]);

  const handleSelectMove = useCallback(
    (move: Move) => {
      if (paused) return;
      sound.playClick();
      const t = Date.now();
      setSelectedChoice({ matchId: gameState.id, round: gameState.round, move });
      setGameState((prev) => {
        if (prev.phase !== "choose" || prev.locked[0] || t >= prev.until) return prev;
        const next = createRps(t);
        next.id = prev.id;
        next.round = prev.round;
        next.until = prev.until;
        next.phase = prev.phase;
        next.locked = [...prev.locked] as [boolean, boolean];
        next.history = [...prev.history];
        next.idle = prev.idle;
        next.points = [...prev.points] as [number, number];

        const botMove = pickBotRpsMove(prev.history);
        chooseRps(next, 1, next.id, next.round, move, t);
        chooseRps(next, 2, next.id, next.round, botMove, t + 1);
        return next;
      });
    },
    [paused, gameState.id, gameState.round]
  );

  // Keyboard shortcuts 1, 2, 3
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        paused ||
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target as HTMLElement)?.closest("input,textarea,select,[contenteditable]")
      ) {
        return;
      }
      const move = moves[Number(e.key) - 1];
      if (move && gameState.phase === "choose" && !gameState.locked[0]) {
        handleSelectMove(move);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [paused, gameState.phase, gameState.locked, handleSelectMove]);

  const handleRestart = () => {
    sound.playClick();
    runIdRef.current = createRunResultId(activitySlug);
    submittedRef.current = false;
    setSelectedChoice(null);
    setGameState(createRps(Date.now()));
  };

  const remaining = Math.max(0, (gameState.until - now) / 1000);
  const currentSelectedMove =
    selectedChoice &&
    selectedChoice.matchId === gameState.id &&
    selectedChoice.round === gameState.round
      ? selectedChoice.move
      : null;

  return (
    <div className="w-full max-w-2xl mx-auto space-y-3 select-none">
      {/* Mode Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#2D334A] bg-[#131726] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-slate-200 font-semibold">
          <Bot className="w-4 h-4 text-[#BEF43E]" aria-hidden="true" />
          <span>Solo Practice · vs Arcade Bot</span>
        </div>
        <Link
          href="/multiplayer?game=rps-arena"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#A78BFA]/40 bg-[#A78BFA]/15 px-3 py-1 font-bold text-[#C4B5FD] hover:bg-[#A78BFA]/25 transition-colors"
        >
          <Users className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Challenge 1v1 Online</span>
        </Link>
      </div>

      <RpsArenaStage
        matchId={gameState.id}
        round={gameState.round}
        phase={gameState.phase}
        remainingSeconds={remaining}
        leftName="You"
        rightName="Arcade Bot"
        leftScore={gameState.points[0]}
        rightScore={gameState.points[1]}
        leftLocked={gameState.locked[0]}
        rightLocked={gameState.locked[1]}
        localSeatIndex={0}
        localSelectedMove={currentSelectedMove}
        history={gameState.history}
        canSelect={!paused && gameState.phase === "choose" && !gameState.locked[0]}
        onSelectMove={handleSelectMove}
        modeLabel="SOLO · FIRST TO 5"
        onPlayAgain={handleRestart}
      />
    </div>
  );
}
