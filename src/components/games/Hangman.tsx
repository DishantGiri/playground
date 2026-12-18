"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  RotateCcw,
  Lightbulb,
  Eye,
  EyeOff,
  ListChecks,
} from "lucide-react";
import { sound } from "@/lib/audio";
import { celebrateConfetti } from "@/lib/clientGameUtils";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import {
  CURATED_HANGMAN_POOL,
  buildWordChoiceOptions,
  drawNextWordFromPool,
  type CuratedWordEntry,
} from "@/lib/wordGameDictionary";

interface Props {
  activitySlug?: string;
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const MAX_MISTAKES = 6;

export function Hangman({ activitySlug = "hangman" }: Props) {
  const [initialRound] = useState(() =>
    drawNextWordFromPool("hangman", CURATED_HANGMAN_POOL, (e) => e.word)
  );
  const [currentEntry, setCurrentEntry] = useState<CuratedWordEntry>(
    () => initialRound.item
  );
  const [guessedLetters, setGuessedLetters] = useState<Set<string>>(new Set());
  const [mistakes, setMistakes] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isWin, setIsWin] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showChoices, setShowChoices] = useState(false);
  const [choices, setChoices] = useState<string[]>(() =>
    buildWordChoiceOptions(initialRound.item.word, CURATED_HANGMAN_POOL, 3)
  );
  const [wrongChoices, setWrongChoices] = useState<string[]>([]);
  const [choiceFeedback, setChoiceFeedback] = useState<string | null>(null);
  const [poolInfo, setPoolInfo] = useState<{
    remaining: number;
    total: number;
    cycleCompleted: boolean;
  } | null>(() => ({
    remaining: initialRound.remainingInPool,
    total: initialRound.totalInPool,
    cycleCompleted: initialRound.cycleCompleted,
  }));
  const [streak, setStreak] = useState(0);

  const runIdRef = useRef(createRunResultId(activitySlug));
  const submittedRef = useRef(false);

  const startNewRound = useCallback(
    (avoidWord?: string, withSound = true) => {
      if (withSound) sound.playClick();
      const drawn = drawNextWordFromPool(
        "hangman",
        CURATED_HANGMAN_POOL,
        (e) => e.word,
        avoidWord
      );
      setCurrentEntry(drawn.item);
      setChoices(buildWordChoiceOptions(drawn.item.word, CURATED_HANGMAN_POOL, 3));
      setPoolInfo({
        remaining: drawn.remainingInPool,
        total: drawn.totalInPool,
        cycleCompleted: drawn.cycleCompleted,
      });
      setGuessedLetters(new Set());
      setMistakes(0);
      setGameOver(false);
      setIsWin(false);
      setShowHint(false);
      setShowAnswer(false);
      setWrongChoices([]);
      setChoiceFeedback(null);
      runIdRef.current = createRunResultId(activitySlug);
      submittedRef.current = false;
    },
    [activitySlug]
  );

  const submitOutcome = useCallback(
    (won: boolean, mistakesMade: number) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      const points = won ? Math.max(20, (MAX_MISTAKES - mistakesMade) * 10 + 20) : 5;
      void submitGameResultOnce({
        activitySlug,
        resultId: runIdRef.current,
        score: points,
        moves: guessedLetters.size,
      });
    },
    [activitySlug, guessedLetters.size]
  );

  const guessLetter = useCallback(
    (letter: string) => {
      if (gameOver || guessedLetters.has(letter)) return;

      sound.playClick();
      const updated = new Set(guessedLetters);
      updated.add(letter);
      setGuessedLetters(updated);

      const isCorrect = currentEntry.word.includes(letter);

      if (!isCorrect) {
        const nextMistakes = mistakes + 1;
        setMistakes(nextMistakes);
        sound.playError();

        if (nextMistakes >= MAX_MISTAKES) {
          setGameOver(true);
          setIsWin(false);
          setStreak(0);
          submitOutcome(false, nextMistakes);
        }
      } else {
        const allGuessed = currentEntry.word
          .split("")
          .every((char) => updated.has(char));

        if (allGuessed) {
          setIsWin(true);
          setGameOver(true);
          setStreak((st) => st + 1);
          sound.playWin();
          void celebrateConfetti({ particleCount: 70, spread: 60 });
          submitOutcome(true, mistakes);
        }
      }
    },
    [currentEntry.word, gameOver, guessedLetters, mistakes, submitOutcome]
  );

  const handleSelectWordChoice = (choice: string) => {
    if (gameOver || wrongChoices.includes(choice)) return;

    if (choice === currentEntry.word) {
      sound.playWin();
      setGuessedLetters(new Set(currentEntry.word.split("")));
      setIsWin(true);
      setGameOver(true);
      setStreak((st) => st + 1);
      setChoiceFeedback(`Correct! "${choice}" is the secret word.`);
      void celebrateConfetti({ particleCount: 70, spread: 60 });
      submitOutcome(true, mistakes);
    } else {
      sound.playError();
      const nextWrong = [...wrongChoices, choice];
      const nextMistakes = mistakes + 1;
      setWrongChoices(nextWrong);
      setMistakes(nextMistakes);
      if (nextMistakes >= MAX_MISTAKES) {
        setGameOver(true);
        setIsWin(false);
        setStreak(0);
        setChoiceFeedback(`Out of attempts after guessing "${choice}".`);
        submitOutcome(false, nextMistakes);
      } else {
        setChoiceFeedback(`"${choice}" is not the word — try another letter or choice.`);
      }
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        (e.target as HTMLElement)?.closest("input,textarea,select,[contenteditable]")
      ) {
        return;
      }
      const char = e.key.toUpperCase();
      if (/^[A-Z]$/.test(char)) {
        guessLetter(char);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [guessLetter]);

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-2.5 sm:gap-3 select-none">
      {/* Compact Top Status & Controls */}
      <div className="w-full bg-[#171B24] border border-[#2A3140] rounded-2xl p-2.5 sm:p-3 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2.5 py-1 rounded-lg bg-[#202632] text-[#BEF43E] font-bold text-xs border border-[#2A3140]">
            {currentEntry.category}
          </span>
          <div className="text-xs font-semibold text-[#94A3B8]">
            Mistakes:{" "}
            <span
              className={`font-mono font-black ${
                mistakes >= 4 ? "text-[#F87171]" : "text-white"
              }`}
            >
              {mistakes}/{MAX_MISTAKES}
            </span>
          </div>
          {poolInfo && (
            <span className="text-[11px] font-mono text-[#94A3B8]">
              {poolInfo.total - poolInfo.remaining}/{poolInfo.total}
              {poolInfo.cycleCompleted ? " · Fresh cycle" : ""}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="text-xs font-bold text-[#94A3B8] mr-1">
            Streak: <span className="text-[#FBBF24] font-mono font-black">{streak}</span>
          </div>

          <button
            type="button"
            aria-pressed={showChoices}
            onClick={() => {
              sound.playClick();
              setShowChoices((v) => !v);
            }}
            className={`min-h-[36px] px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
              showChoices
                ? "bg-[#BEF43E] text-[#090B10]"
                : "bg-[#202632] border border-[#2A3140] text-white hover:border-[#BEF43E]/50"
            }`}
          >
            <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
            <span>3 Choices</span>
          </button>

          <button
            type="button"
            aria-pressed={showAnswer}
            onClick={() => {
              sound.playClick();
              setShowAnswer((v) => !v);
            }}
            className="min-h-[36px] px-2.5 rounded-xl bg-[#202632] border border-[#2A3140] text-white hover:border-[#BEF43E]/50 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            {showAnswer ? (
              <>
                <EyeOff className="w-3.5 h-3.5 text-[#BEF43E]" aria-hidden="true" />
                <span>Hide</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 text-[#BEF43E]" aria-hidden="true" />
                <span>Reveal</span>
              </>
            )}
          </button>

          <button
            type="button"
            aria-pressed={showHint}
            onClick={() => {
              sound.playClick();
              setShowHint((h) => !h);
            }}
            className="min-h-[36px] px-2.5 rounded-xl bg-[#202632] border border-[#2A3140] text-[#FBBF24] hover:border-[#FBBF24]/50 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            title="Clue"
          >
            <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clue</span>
          </button>

          <button
            type="button"
            onClick={() => startNewRound(currentEntry.word)}
            className="min-h-[36px] w-9 rounded-xl bg-[#202632] border border-[#2A3140] text-white hover:border-[#BEF43E]/50 inline-flex items-center justify-center cursor-pointer"
            title="New Word"
            aria-label="New Word"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {showHint && (
        <div className="w-full bg-[#202632] border border-[#FBBF24]/30 rounded-xl px-3 py-2 text-xs text-[#FDE68A] font-medium flex items-center gap-2">
          <Lightbulb className="w-3.5 h-3.5 shrink-0 text-[#FBBF24]" aria-hidden="true" />
          <span>Hint: {currentEntry.hint}</span>
        </div>
      )}

      {/* Gallows + Blank Word Display */}
      <div className="w-full bg-[#171B24] border border-[#2A3140] rounded-2xl p-4 sm:p-5 flex flex-col items-center gap-3.5">
        <div className="w-32 h-32 sm:w-36 sm:h-36 relative">
          <svg viewBox="0 0 200 200" className="w-full h-full">
            <line x1="20" y1="180" x2="100" y2="180" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
            <line x1="60" y1="180" x2="60" y2="20" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
            <line x1="60" y1="20" x2="140" y2="20" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
            <line x1="60" y1="50" x2="90" y2="20" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
            <line x1="140" y1="20" x2="140" y2="50" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />

            {mistakes >= 1 && (
              <circle cx="140" cy="65" r="15" fill="none" stroke="#F87171" strokeWidth="3.5" />
            )}
            {mistakes >= 2 && (
              <line x1="140" y1="80" x2="140" y2="125" stroke="#F87171" strokeWidth="3.5" strokeLinecap="round" />
            )}
            {mistakes >= 3 && (
              <line x1="140" y1="92" x2="115" y2="110" stroke="#F87171" strokeWidth="3.5" strokeLinecap="round" />
            )}
            {mistakes >= 4 && (
              <line x1="140" y1="92" x2="165" y2="110" stroke="#F87171" strokeWidth="3.5" strokeLinecap="round" />
            )}
            {mistakes >= 5 && (
              <line x1="140" y1="125" x2="118" y2="160" stroke="#F87171" strokeWidth="3.5" strokeLinecap="round" />
            )}
            {mistakes >= 6 && (
              <line x1="140" y1="125" x2="162" y2="160" stroke="#F87171" strokeWidth="3.5" strokeLinecap="round" />
            )}
          </svg>
        </div>

        {/* Word Slots */}
        <div className="flex items-center gap-1.5 flex-wrap justify-center min-h-[42px]">
          {currentEntry.word.split("").map((letter, i) => {
            const isRevealed = guessedLetters.has(letter) || showAnswer || (gameOver && isWin);
            const isMissed = gameOver && !isWin && !guessedLetters.has(letter) && showAnswer;

            return (
              <div
                key={i}
                className={`w-7 sm:w-9 h-10 rounded-lg border-b-2 flex items-center justify-center font-mono font-black text-base sm:text-lg ${
                  isRevealed
                    ? isMissed
                      ? "text-[#F87171] border-[#F87171] bg-[#F87171]/10"
                      : "text-white border-[#BEF43E] bg-[#202632]"
                    : "border-[#3B4254] bg-[#10131A] text-transparent"
                }`}
              >
                {isRevealed ? letter : "_"}
              </div>
            );
          })}
        </div>

        {/* Optional 3-Choice Assist */}
        {showChoices && !gameOver && (
          <div className="w-full pt-1 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {choices.map((option) => {
                const isWrong = wrongChoices.includes(option);
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={isWrong}
                    onClick={() => handleSelectWordChoice(option)}
                    className={`min-h-[40px] px-3 rounded-xl border text-xs font-mono font-bold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                      isWrong
                        ? "bg-rose-500/15 border-rose-500/40 text-rose-300 line-through opacity-70"
                        : "bg-[#10131A] border-[#2A3140] text-white hover:border-[#BEF43E]"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
            {choiceFeedback && (
              <p role="status" className="text-xs text-center font-semibold text-[#FBBF24]">
                {choiceFeedback}
              </p>
            )}
          </div>
        )}

        {gameOver && (
          <div className="flex flex-col items-center gap-2 pt-1">
            <h3 className="text-lg font-black text-white">
              {isWin ? "You Saved the Hangman!" : "Out of Attempts!"}
            </h3>
            <p className="text-xs text-[#94A3B8]">
              Word:{" "}
              <strong className="font-mono text-[#BEF43E]">
                {showAnswer || isWin ? currentEntry.word : "Click Reveal above to show"}
              </strong>
            </p>
            <button
              type="button"
              onClick={() => startNewRound(currentEntry.word)}
              className="min-h-[40px] px-5 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#090B10] font-bold text-xs flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Next Word</span>
            </button>
          </div>
        )}
      </div>

      {/* Compact On-screen A-Z Letter Keyboard */}
      {!gameOver && (
        <div className="w-full flex flex-wrap gap-1 justify-center max-w-[460px]">
          {ALPHABET.map((char) => {
            const isGuessed = guessedLetters.has(char);
            const isCorrect = isGuessed && currentEntry.word.includes(char);

            return (
              <button
                key={char}
                type="button"
                disabled={isGuessed || gameOver}
                onClick={() => guessLetter(char)}
                className={`w-8 sm:w-9 h-10 rounded-lg font-black text-xs sm:text-sm transition-transform active:scale-90 cursor-pointer disabled:cursor-not-allowed ${
                  isCorrect
                    ? "bg-emerald-500 text-[#090B10]"
                    : isGuessed
                    ? "bg-white/5 border border-white/10 text-[#64748B] line-through opacity-55"
                    : "bg-[#171B24] border border-[#2A3140] text-white hover:border-[#BEF43E] hover:text-[#BEF43E]"
                }`}
              >
                {char}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
