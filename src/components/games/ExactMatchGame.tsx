"use client";

import React, { useEffect, useState } from "react";
import { Award, Check, EyeOff, Lock, RotateCcw, Shuffle, Swords, Trophy, Users, Zap } from "lucide-react";
import {
  countExactPlaceMatches,
  EXACT_CODE_LENGTH,
  EXACT_DIGITS,
  generateRandomExactCode,
  isValidExactCode,
  pickBotExactGuess,
  type ExactGuessRecord,
} from "@/lib/games/exactMatch";
import {
  GamePop,
  ScorePulse,
  TurnBeacon,
  VictoryCallout,
} from "@/components/game/GameMotion";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import { MultiplayerLobby } from "@/components/multiplayer/MultiplayerLobby";
import { sound } from "@/lib/audio";

type Mode = "SOLO" | "LOCAL_2P" | "ONLINE";
type LocalPhase = "p1_setup" | "p2_curtain" | "p2_setup" | "hand_curtain" | "playing" | "done";

const DIGIT_COLORS = [
  "",
  "border-lime-300/60 bg-lime-300/15 text-lime-300",
  "border-sky-400/60 bg-sky-400/15 text-sky-300",
  "border-amber-300/60 bg-amber-300/15 text-amber-300",
  "border-violet-400/60 bg-violet-400/15 text-violet-300",
  "border-rose-400/60 bg-rose-400/15 text-rose-300",
];

function CodeSlotBuilder({
  slots,
  onChange,
  submitLabel,
  onSubmit,
  disabled = false,
}: {
  slots: number[];
  onChange: (next: number[]) => void;
  submitLabel: string;
  onSubmit: () => void;
  disabled?: boolean;
}) {
  function pickDigit(d: number) {
    if (disabled) return;
    sound.playClick();
    if (slots.includes(d)) {
      onChange(slots.filter((x) => x !== d));
    } else if (slots.length < EXACT_CODE_LENGTH) {
      onChange([...slots, d]);
    }
  }

  return (
    <div className="space-y-3">
      {/* 5 Ordered Position Slots */}
      <div className="grid grid-cols-5 gap-2 max-w-sm mx-auto">
        {[0, 1, 2, 3, 4].map((pos) => {
          const val = slots[pos];
          return (
            <button
              key={pos}
              type="button"
              disabled={disabled || !val}
              onClick={() => {
                if (!val) return;
                sound.playClick();
                onChange(slots.filter((_, idx) => idx !== pos));
              }}
              className={`h-14 sm:h-16 rounded-2xl border-2 flex flex-col items-center justify-center transition-all ${
                val
                  ? `${DIGIT_COLORS[val]} cursor-pointer hover:brightness-110 animate-game-pop`
                  : "border-dashed border-white/20 bg-black/30 text-slate-500"
              }`}
            >
              <span className="text-[9px] font-mono uppercase opacity-70">Pos {pos + 1}</span>
              <span key={val ?? "empty"} className={val ? "text-xl font-black animate-game-pop" : "text-xl font-black"}>
                {val ?? "•"}
              </span>
            </button>
          );
        })}
      </div>

      {/* 1-5 Number Palette */}
      <div className="flex flex-wrap justify-center gap-2">
        {EXACT_DIGITS.map((d) => {
          const used = slots.includes(d);
          return (
            <button
              key={d}
              type="button"
              disabled={disabled}
              onClick={() => pickDigit(d)}
              className={`w-11 h-11 rounded-xl border-2 font-black text-base transition ${
                used
                  ? "border-white/10 bg-white/5 text-slate-500 opacity-50"
                  : `${DIGIT_COLORS[d]} hover:scale-105 cursor-pointer`
              }`}
            >
              {d}
            </button>
          );
        })}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            sound.playClick();
            onChange(generateRandomExactCode());
          }}
          className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5"
        >
          <Shuffle size={14} /> Shuffle
        </button>
        <button
          type="button"
          disabled={disabled || slots.length === 0}
          onClick={() => {
            sound.playClick();
            onChange([]);
          }}
          className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-300 disabled:opacity-40"
        >
          Clear
        </button>
        <button
          type="button"
          disabled={disabled || !isValidExactCode(slots)}
          onClick={onSubmit}
          className="px-5 py-2.5 rounded-xl bg-[#BEF43E] text-[#090B10] font-black text-xs sm:text-sm inline-flex items-center gap-1.5 disabled:opacity-40 hover:bg-[#d2ff66]"
        >
          <Check size={16} /> {submitLabel}
        </button>
      </div>
    </div>
  );
}

export function ExactMatchGame({ activitySlug = "exact-match" }: { activitySlug?: string }) {
  const [mode, setMode] = useState<Mode>("SOLO");
  const [onlineInitialMode, setOnlineInitialMode] = useState<"friends" | "random">("friends");

  const [phase, setPhase] = useState<LocalPhase>("p1_setup");
  const [p1Secret, setP1Secret] = useState<number[]>([]);
  const [p2Secret, setP2Secret] = useState<number[]>(() => generateRandomExactCode());
  const [draft, setDraft] = useState<number[]>([]);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [history, setHistory] = useState<ExactGuessRecord[]>([]);
  const [winner, setWinner] = useState<1 | 2 | null>(null);
  const [notice, setNotice] = useState("Pick your secret 1–5 positions so your rival tries to guess them!");
  const [runId, setRunId] = useState(() => createRunResultId(activitySlug));

  function resetMatch(targetMode: Mode = mode) {
    sound.playClick();
    setPhase("p1_setup");
    setP1Secret([]);
    setP2Secret(targetMode === "SOLO" ? generateRandomExactCode() : []);
    setDraft([]);
    setTurn(1);
    setHistory([]);
    setWinner(null);
    setRunId(createRunResultId(activitySlug));
    setNotice("Player 1: arrange your secret numbers 1–5!");
  }

  function handleLockDraft() {
    if (!isValidExactCode(draft)) return;
    sound.playSuccess();
    if (phase === "p1_setup") {
      setP1Secret(draft);
      setDraft([]);
      if (mode === "SOLO") {
        setPhase("playing");
        setTurn(1);
        setNotice("Your turn! Arrange 1–5 to guess the Bot's secret order.");
      } else {
        setPhase("p2_curtain");
        setNotice("Pass the screen to Player 2 to set their secret 1–5 order.");
      }
    } else if (phase === "p2_setup") {
      setP2Secret(draft);
      setDraft([]);
      setPhase("playing");
      setTurn(1);
      setNotice("Both secrets locked! Player 1 guesses first.");
    }
  }

  function handleSubmitGuess() {
    if (phase !== "playing" || !isValidExactCode(draft)) return;
    const target = turn === 1 ? p2Secret : p1Secret;
    const exactMatches = countExactPlaceMatches(draft, target);
    const entry: ExactGuessRecord = {
      player: turn,
      guess: draft,
      exactMatches,
      turn: history.length + 1,
      at: 0,
    };
    const nextHistory = [...history, entry];
    setHistory(nextHistory);
    setDraft([]);

    if (exactMatches === EXACT_CODE_LENGTH) {
      sound.playWin();
      setWinner(turn);
      setPhase("done");
      setNotice(
        mode === "SOLO"
          ? "You cracked all 5 exact positions!"
          : `Player ${turn} matched all 5 exact positions!`
      );
      if (mode === "SOLO") {
        const p1Turns = nextHistory.filter((h) => h.player === 1).length;
        const score = Math.max(100, 600 - p1Turns * 40);
        void submitGameResultOnce({ activitySlug, resultId: runId, score, moves: p1Turns });
      }
      return;
    }

    sound.playClick();

    if (mode === "SOLO") {
      // Bot takes immediate smart deduction turn
      const botPrev = nextHistory.filter((h) => h.player === 2);
      const botGuess = pickBotExactGuess(botPrev);
      const botExact = countExactPlaceMatches(botGuess, p1Secret);
      const botEntry: ExactGuessRecord = {
        player: 2,
        guess: botGuess,
        exactMatches: botExact,
        turn: nextHistory.length + 1,
        at: 0,
      };
      const withBot = [...nextHistory, botEntry];
      setHistory(withBot);

      if (botExact === EXACT_CODE_LENGTH) {
        sound.playError();
        setWinner(2);
        setPhase("done");
        setNotice("Bot matched all 5 exact positions first!");
        void submitGameResultOnce({
          activitySlug,
          resultId: runId,
          score: Math.max(40, exactMatches * 25),
          moves: botPrev.length + 1,
        });
      } else {
        setNotice(`You matched ${exactMatches}/5 exact · Bot matched ${botExact}/5 exact.`);
      }
      return;
    }

    const nextTurn: 1 | 2 = turn === 1 ? 2 : 1;
    setTurn(nextTurn);
    setNotice(`Player ${turn} matched ${exactMatches}/5 exact! Now Player ${nextTurn} guesses.`);
  }

  // Keyboard 1-5 + Backspace + Enter
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (mode === "ONLINE" || phase === "done" || phase === "p2_curtain") return;
      if ((e.target as HTMLElement)?.closest("input,textarea")) return;
      if (/^[1-5]$/.test(e.key)) {
        const d = Number(e.key);
        setDraft((prev) => (prev.includes(d) || prev.length >= 5 ? prev : [...prev, d]));
      } else if (e.code === "Backspace") {
        setDraft((prev) => prev.slice(0, -1));
      } else if (e.code === "Enter" && isValidExactCode(draft)) {
        if (phase === "p1_setup" || phase === "p2_setup") handleLockDraft();
        else if (phase === "playing") handleSubmitGuess();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (mode === "ONLINE") {
    return (
      <div className="w-full max-w-4xl mx-auto space-y-3">
        <div className="flex items-center justify-between p-3 bg-[#151824] rounded-2xl border border-white/10">
          <button
            onClick={() => resetMatch("SOLO")}
            className="text-xs font-bold text-slate-300 hover:text-white inline-flex items-center gap-1.5"
          >
            <RotateCcw size={14} /> Back to Solo / Local
          </button>
          <span className="text-[11px] uppercase font-bold tracking-wider text-lime-300">
            Online 1v1 Duel
          </span>
        </div>
        <MultiplayerLobby defaultGameType="exact-match" initialMode={onlineInitialMode} />
      </div>
    );
  }

  const p1Guesses = history.filter((h) => h.player === 1);
  const p2Guesses = history.filter((h) => h.player === 2);

  return (
    <div className="max-w-4xl mx-auto rounded-3xl border border-white/10 bg-[#141824] p-4 sm:p-6 space-y-4">
      {/* Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMode("SOLO");
              resetMatch("SOLO");
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
              mode === "SOLO" ? "bg-[#BEF43E] text-[#090B10]" : "bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            <Award size={14} /> Solo vs Bot
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("LOCAL_2P");
              resetMatch("LOCAL_2P");
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
              mode === "LOCAL_2P" ? "bg-[#38BDF8] text-[#090B10]" : "bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            <Swords size={14} /> Local 2 Players
          </button>
          <button
            type="button"
            onClick={() => {
              setOnlineInitialMode("friends");
              setMode("ONLINE");
            }}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-400/30 inline-flex items-center gap-1.5 hover:bg-amber-500/25"
          >
            <Users size={14} /> Friends Online
          </button>
          <button
            type="button"
            onClick={() => {
              setOnlineInitialMode("random");
              setMode("ONLINE");
            }}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 inline-flex items-center gap-1.5 hover:bg-emerald-500/25"
          >
            <Zap size={14} /> Random Live
          </button>
        </div>
        <button
          type="button"
          onClick={() => resetMatch(mode)}
          className="px-3 py-2 rounded-xl bg-white/5 text-xs font-bold text-slate-300 hover:text-white inline-flex items-center gap-1"
        >
          <RotateCcw size={14} /> Restart
        </button>
      </div>

      {/* Rule Banner */}
      <p role="status" className="text-center text-sm font-semibold text-lime-300 bg-black/30 rounded-xl py-2 px-3 border border-white/5">
        {notice}
      </p>

      {/* Setup / Curtain / Play Area */}
      {(phase === "p1_setup" || phase === "p2_setup") && (
        <div className="rounded-2xl bg-black/30 border border-white/10 p-5 space-y-4 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-300">
            <Lock size={14} /> {phase === "p1_setup" ? "Player 1 Secret Order" : "Player 2 Secret Order"}
          </div>
          <CodeSlotBuilder
            slots={draft}
            onChange={setDraft}
            submitLabel="Lock Secret Order"
            onSubmit={handleLockDraft}
          />
        </div>
      )}

      {phase === "p2_curtain" && (
        <div className="rounded-2xl bg-black/40 border border-white/10 p-8 text-center space-y-4">
          <EyeOff className="mx-auto text-sky-400" size={40} />
          <h3 className="text-lg font-black text-white">Player 1 Secret Hidden!</h3>
          <p className="text-xs text-slate-300">
            Hand the device to Player 2 so they can secretly arrange their numbers 1–5.
          </p>
          <button
            type="button"
            onClick={() => {
              setPhase("p2_setup");
              setNotice("Player 2: arrange your secret numbers 1–5!");
            }}
            className="rounded-xl bg-[#38BDF8] text-[#090B10] font-black px-6 py-3 text-sm"
          >
            Player 2 Ready — Pick Order
          </button>
        </div>
      )}

      {phase === "playing" && (
        <GamePop className="rounded-2xl bg-black/30 border border-white/10 p-5 space-y-4 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-sky-300">
            <TurnBeacon active colorClass="bg-sky-400" />
            <span>
              {mode === "SOLO"
                ? "Guess Bot's Secret 1–5 Positions"
                : `Player ${turn}: Guess Player ${turn === 1 ? 2 : 1}'s Order`}
            </span>
          </div>
          <CodeSlotBuilder
            slots={draft}
            onChange={setDraft}
            submitLabel="Submit Guess"
            onSubmit={handleSubmitGuess}
          />
          <p className="text-[11px] text-slate-400">
            Only exact position matches count (1 number in the right spot = 1 match). Keys 1–5, Backspace & Enter supported.
          </p>
        </GamePop>
      )}

      {phase === "done" && (
        <VictoryCallout className="rounded-2xl bg-[radial-gradient(ellipse_at_top,#293b1a,#141824)] border border-lime-300/30 p-6 text-center space-y-4">
          <Trophy className="mx-auto text-lime-300 animate-game-pop" size={44} />
          <h3 className="text-2xl font-black text-white">
            {winner === 1
              ? "Player 1 Wins!"
              : mode === "SOLO"
                ? "Bot Wins!"
                : "Player 2 Wins!"}
          </h3>
          <div className="flex flex-wrap justify-center gap-4 text-xs font-mono">
            <div className="rounded-xl bg-black/40 border border-white/10 px-4 py-2">
              <span className="text-slate-400 block">Player 1 Secret</span>
              <strong className="text-lime-300 text-base tracking-widest">{p1Secret.join(" · ")}</strong>
            </div>
            <div className="rounded-xl bg-black/40 border border-white/10 px-4 py-2">
              <span className="text-slate-400 block">{mode === "SOLO" ? "Bot Secret" : "Player 2 Secret"}</span>
              <strong className="text-sky-300 text-base tracking-widest">{p2Secret.join(" · ")}</strong>
            </div>
          </div>
          <button
            type="button"
            onClick={() => resetMatch(mode)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#BEF43E] text-[#090B10] font-black px-6 py-3 text-sm cursor-pointer"
          >
            <RotateCcw size={16} /> Play Again
          </button>
        </VictoryCallout>
      )}

      {/* Dual Guess Logs */}
      {(p1Guesses.length > 0 || p2Guesses.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            { label: "Player 1 Guesses", rows: p1Guesses, accent: "text-lime-300" },
            { label: mode === "SOLO" ? "Bot Guesses" : "Player 2 Guesses", rows: p2Guesses, accent: "text-sky-300" },
          ].map((col) => (
            <div key={col.label} className="rounded-2xl bg-black/30 border border-white/10 p-3 space-y-2">
              <div className={`text-xs font-bold uppercase tracking-wider ${col.accent}`}>
                {col.label}
              </div>
              {col.rows.length === 0 ? (
                <div className="text-xs text-slate-500">No guesses yet.</div>
              ) : (
                <div className="space-y-1.5 max-h-56 overflow-auto">
                  {[...col.rows].reverse().map((rec) => (
                    <div
                      key={rec.turn}
                      className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-1.5 text-xs font-mono animate-game-pop"
                    >
                      <span className="font-bold text-white tracking-wider">
                        {rec.guess.join("  ")}
                      </span>
                      <ScorePulse
                        value={rec.exactMatches}
                        className="px-2 py-0.5 rounded-lg bg-lime-300/15 text-lime-300 font-black"
                      >
                        {rec.exactMatches} / 5 exact
                      </ScorePulse>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
