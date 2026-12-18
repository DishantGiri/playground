"use client";

import React, { useState, useEffect } from "react";
import { ArrowUp, ArrowDown, Flame, CheckCircle2, Binary } from "lucide-react";
import type { MultiplayerRoom, RoomActionPayload } from "@/lib/multiplayerStore";
import { ScorePulse, TurnBeacon } from "@/components/game/GameMotion";
import { sound } from "@/lib/audio";
import { GameButton } from "@/components/ui/GameButton";

interface Props {
  room: MultiplayerRoom;
  playerNumber: 1 | 2;
  onAction: (action: string, payload?: RoomActionPayload) => Promise<void>;
  isSubmitting: boolean;
}

export function OnlineNumberGuess({ room, playerNumber, onAction, isSubmitting }: Props) {
  const [guessInput, setGuessInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const state = room.numberGuess;
  const isMyTurn = room.status === "playing" && state?.currentTurn === playerNumber;
  const isFinished = room.status === "finished";

  useEffect(() => {
    if (isMyTurn) sound.playTurnChime();
  }, [state?.currentTurn, isMyTurn]);

  if (!state) return null;

  const myAttempts = playerNumber === 1 ? state.p1Attempts : state.p2Attempts;
  const maxAttempts = state.maxAttemptsPerPlayer || 5;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!isMyTurn || isSubmitting || isFinished) return;

    const num = parseInt(guessInput, 10);
    if (isNaN(num) || num < 1 || num > 100) {
      setErrorMsg("Enter a number from 1 to 100.");
      return;
    }
    if (state.history.some((h) => h.guess === num)) {
      setErrorMsg(`${num} was already guessed.`);
      return;
    }

    sound.playClick();
    setGuessInput("");
    await onAction("guess", { guess: num });
  };

  return (
    <div className="w-full rounded-2xl bg-[#171B24] border border-[#2A3140] p-4 sm:p-6 space-y-5">
      <div className="flex items-center justify-between text-xs text-[#94A3B8]">
        <span className="inline-flex items-center gap-1.5 text-[#F8FAFC] font-semibold">
          <TurnBeacon active={isMyTurn} colorClass="bg-[#A3E635]" />
          <Binary className="w-4 h-4 text-[#818CF8]" />
          Secret Number (1–100)
        </span>
        <span className="font-mono">
          Attempts left:{" "}
          <ScorePulse value={Math.max(0, maxAttempts - myAttempts)} className="font-bold text-[#A3E635]">
            {Math.max(0, maxAttempts - myAttempts)}
          </ScorePulse>
        </span>
      </div>

      {!isFinished && (
        <form onSubmit={handleSubmit} className="max-w-sm mx-auto space-y-3">
          <input
            type="number"
            min={1}
            max={100}
            value={guessInput}
            onChange={(e) => {
              setGuessInput(e.target.value);
              if (errorMsg) setErrorMsg("");
            }}
            disabled={!isMyTurn || isSubmitting}
            placeholder={isMyTurn ? "1 – 100" : "Opponent's turn…"}
            className="w-full min-h-[56px] text-center font-mono text-3xl font-bold px-4 rounded-2xl bg-[#10131A] border-2 border-[#2A3140] focus:border-[#A3E635] focus:outline-none text-[#F8FAFC] disabled:opacity-50"
          />
          {errorMsg && (
            <p className="text-xs text-[#F87171] text-center font-medium">{errorMsg}</p>
          )}
          <GameButton
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={!isMyTurn || !guessInput}
            loading={isSubmitting}
          >
            {isMyTurn ? "Submit Guess" : "Waiting for Opponent…"}
          </GameButton>
        </form>
      )}

      {/* History */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-[#94A3B8] border-b border-[#2A3140] pb-2">
          <span className="font-semibold text-[#F8FAFC]">Guess Log</span>
          <span className="font-mono">{state.history.length} moves</span>
        </div>

        {state.history.length === 0 ? (
          <p className="text-xs text-[#94A3B8] text-center py-5">
            No guesses yet. Take the first guess.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {state.history.map((record, index) => {
              const isMine = record.player === playerNumber;
              return (
                <div
                  key={index}
                  className="p-2.5 rounded-xl bg-[#10131A] border border-[#2A3140] flex items-center justify-between gap-2 text-xs animate-game-pop"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                        isMine
                          ? "bg-[#A3E635]/15 text-[#A3E635]"
                          : "bg-[#818CF8]/15 text-[#818CF8]"
                      }`}
                    >
                      {isMine ? "YOU" : record.playerName}
                    </span>
                    <span className="font-mono font-bold text-sm text-[#F8FAFC]">
                      #{record.guess}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-right font-medium text-[#94A3B8]">
                    {record.type === "correct" ? (
                      <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                    ) : record.type === "hot" ? (
                      <Flame className="w-4 h-4 text-[#FBBF24] shrink-0" />
                    ) : record.type === "too-high" ? (
                      <ArrowDown className="w-4 h-4 text-[#F87171] shrink-0" />
                    ) : (
                      <ArrowUp className="w-4 h-4 text-[#818CF8] shrink-0" />
                    )}
                    <span className="truncate">{record.hint}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
