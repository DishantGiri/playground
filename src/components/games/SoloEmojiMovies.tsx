"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Lightbulb, RotateCcw, Send, Sparkles, Trophy } from "lucide-react";
import { EMOJI_MOVIE_PUZZLES, matchesMovieGuess } from "@/lib/games/party/banks";
import {
  GamePop,
  GameShake,
  ScorePulse,
  VictoryCallout,
} from "@/components/game/GameMotion";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import { sound } from "@/lib/audio";

const TOTAL_ROUNDS = 10;

export function SoloEmojiMovies({ activitySlug = "emoji-movie-challenge" }: { activitySlug?: string }) {
  const [seed, setSeed] = useState(1);
  const [runId, setRunId] = useState(() => createRunResultId(activitySlug));
  const deck = useMemo(() => {
    const copy = [...EMOJI_MOVIE_PUZZLES];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = (seed * 31 + i * 17) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, TOTAL_ROUNDS);
  }, [seed]);

  const [round, setRound] = useState(0);
  const [guess, setGuess] = useState("");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<string>("");
  const [wrongShake, setWrongShake] = useState(0);
  const [finished, setFinished] = useState(false);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const current = deck[round];

  function advance(nextScore: number) {
    if (round + 1 >= deck.length) {
      setFinished(true);
      void submitGameResultOnce({
        activitySlug,
        resultId: runId,
        score: nextScore,
      });
    } else {
      setRound((r) => r + 1);
      setGuess("");
      setShowHint(false);
      setFeedback("");
    }
  }

  function handleGuess(e: React.FormEvent) {
    e.preventDefault();
    if (!current || finished || !guess.trim()) return;
    if (matchesMovieGuess(guess, current)) {
      sound.playWin();
      const gained = (showHint ? 8 : 12) + streak * 2;
      const nextScore = score + gained;
      setScore(nextScore);
      setStreak((s) => s + 1);
      setFeedback(`Correct! ${current.title} (+${gained})`);
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = setTimeout(() => advance(nextScore), 750);
    } else {
      sound.playError();
      setStreak(0);
      setWrongShake((c) => c + 1);
      setFeedback("Not that title — try again or use a hint!");
    }
  }

  function handleSkip() {
    if (!current || finished) return;
    setStreak(0);
    setFeedback(`Skipped: ${current.title}`);
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    advanceTimerRef.current = setTimeout(() => advance(score), 750);
  }

  function restart() {
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    setSeed((s) => s + 1);
    setRunId(createRunResultId(activitySlug));
    setRound(0);
    setGuess("");
    setScore(0);
    setStreak(0);
    setShowHint(false);
    setFeedback("");
    setFinished(false);
  }

  if (finished) {
    return (
      <VictoryCallout className="max-w-xl mx-auto rounded-3xl border border-white/10 bg-[#151824] p-8 text-center space-y-4">
        <Trophy className="mx-auto text-lime-300" size={48} />
        <h2 className="text-2xl font-black text-white">Reel Complete!</h2>
        <p className="text-slate-300">
          Final Score: <strong className="text-lime-300">{score} pts</strong> across {TOTAL_ROUNDS} movies
        </p>
        <button
          onClick={restart}
          className="inline-flex items-center gap-2 rounded-xl bg-lime-300 text-black font-bold px-6 py-3 hover:bg-lime-200 cursor-pointer"
        >
          <RotateCcw size={18} /> Play Again
        </button>
      </VictoryCallout>
    );
  }

  return (
    <div className="max-w-xl mx-auto rounded-3xl border border-white/10 bg-[#151824] p-6 space-y-5">
      <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
        <span>
          Movie {round + 1} / {deck.length}
        </span>
        <span className="flex items-center gap-1 text-amber-300">
          <Sparkles size={14} /> Streak: <ScorePulse value={streak}>{streak}</ScorePulse>
        </span>
        <span className="text-lime-300">
          Score: <ScorePulse value={score}>{score}</ScorePulse>
        </span>
      </div>

      <GamePop key={round}>
        <div className="rounded-2xl bg-black/35 border border-white/10 p-6 text-center space-y-2">
          <div className="text-5xl sm:text-6xl tracking-widest py-2">{current.emojis}</div>
          <div className="text-xs font-mono tracking-widest text-slate-400">
            {current.title.replace(/[A-Za-z0-9]/g, "_")} ({current.year})
          </div>
          {showHint && (
            <p className="text-sm text-amber-200 pt-1 animate-game-pop">{current.hint}</p>
          )}
        </div>
      </GamePop>

      <GameShake shakeKey={wrongShake}>
        <form onSubmit={handleGuess} className="flex gap-2">
          <input
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            placeholder="Guess the movie title..."
            autoFocus
            className="flex-1 rounded-xl bg-black/40 border border-white/15 px-4 py-3 text-white focus:outline-none focus:border-lime-300"
          />
          <button
            type="submit"
            disabled={!guess.trim()}
            className="rounded-xl bg-lime-300 text-black font-bold px-5 flex items-center gap-1.5 disabled:opacity-40 cursor-pointer transition-transform active:scale-95"
          >
            <Send size={16} /> Guess
          </button>
        </form>
      </GameShake>

      <div className="flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={() => setShowHint(true)}
          disabled={showHint}
          className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 font-semibold text-amber-200 disabled:opacity-40"
        >
          <Lightbulb size={14} /> {showHint ? "Hint shown" : "Show Hint (-4 pts)"}
        </button>
        <button
          type="button"
          onClick={handleSkip}
          className="rounded-lg bg-white/5 px-3 py-2 font-semibold text-slate-300 hover:bg-white/10"
        >
          Skip Movie
        </button>
      </div>

      {feedback && (
        <p role="status" className="text-center text-sm font-semibold text-lime-300">
          {feedback}
        </p>
      )}
    </div>
  );
}
