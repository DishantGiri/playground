"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  RotateCcw,
  Share2,
  Calendar,
  Zap,
  Check,
  Eye,
  EyeOff,
  ListChecks,
  Lightbulb,
} from "lucide-react";
import { useGameClock } from "@/components/game/Session";
import { sound } from "@/lib/audio";
import { celebrateConfetti } from "@/lib/clientGameUtils";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import {
  CURATED_5_LETTER_POOL,
  buildWordChoiceOptions,
  drawNextWordFromPool,
  getDailyTargetEntry,
  isValidWord,
  warmFullFiveLetterDictionary,
  type CuratedWordEntry,
} from "@/lib/wordGameDictionary";

interface Props {
  activitySlug?: string;
}

type LetterStatus = "correct" | "present" | "absent" | "empty";
type WordGameMode = "daily" | "practice" | "choices";

const MAX_ATTEMPTS = 6;
const WORD_LENGTH = 5;

const KEYBOARD_ROWS = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "DEL"],
];

export function DailyWordGuess({ activitySlug = "daily-word-guess" }: Props) {
  const clock = useGameClock();
  const [mode, setMode] = useState<WordGameMode>("daily");
  const [targetEntry, setTargetEntry] = useState<CuratedWordEntry>(() => getDailyTargetEntry());
  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentInput, setCurrentInput] = useState<string>("");
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [isWin, setIsWin] = useState<boolean>(false);
  const [shakeRow, setShakeRow] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Answer stays hidden by default until user clicks Reveal
  const [showAnswer, setShowAnswer] = useState(false);
  const [showHint, setShowHint] = useState(false);

  // Initialize choices lazily (ArcadeGameRenderer mounts client-only with ssr: false)
  const [choices, setChoices] = useState<string[]>(() =>
    buildWordChoiceOptions(getDailyTargetEntry().word, CURATED_5_LETTER_POOL, 3)
  );
  const [wrongChoices, setWrongChoices] = useState<string[]>([]);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [choiceFeedback, setChoiceFeedback] = useState<string | null>(null);

  // Pool tracking for non-repeating practice / 3-choice rounds
  const [poolStatus, setPoolStatus] = useState<{
    remaining: number;
    total: number;
    cycleCompleted: boolean;
  } | null>(null);

  const [stats, setStats] = useState<{ played: number; wins: number; streak: number }>(() => {
    if (typeof window === "undefined") return { played: 0, wins: 0, streak: 0 };
    try {
      const saved = localStorage.getItem("bored_wordle_stats");
      return saved ? JSON.parse(saved) : { played: 0, wins: 0, streak: 0 };
    } catch {
      return { played: 0, wins: 0, streak: 0 };
    }
  });
  const runIdRef = useRef(createRunResultId(activitySlug));
  const submittedRef = useRef(false);

  const targetWord = targetEntry.word;

  // Warm the broader 5-letter English validator asynchronously after mount
  useEffect(() => {
    void warmFullFiveLetterDictionary();
  }, []);

  const showToast = useCallback(
    (msg: string) => {
      setToastMessage(msg);
      clock.delay(() => setToastMessage(null), 1800);
    },
    [clock]
  );

  const startRound = useCallback(
    (nextMode: WordGameMode, playSound = true) => {
      if (playSound) sound.playClick();
      setMode(nextMode);
      setGuesses([]);
      setCurrentInput("");
      setGameOver(false);
      setIsWin(false);
      setCopied(false);
      setShowAnswer(false);
      setShowHint(nextMode === "choices");
      setWrongChoices([]);
      setSelectedChoice(null);
      setChoiceFeedback(null);
      runIdRef.current = createRunResultId(activitySlug);
      submittedRef.current = false;

      if (nextMode === "daily") {
        const entry = getDailyTargetEntry();
        setTargetEntry(entry);
        setChoices(buildWordChoiceOptions(entry.word, CURATED_5_LETTER_POOL, 3));
        setPoolStatus(null);
      } else {
        const drawn = drawNextWordFromPool(
          `wordle-${nextMode}`,
          CURATED_5_LETTER_POOL,
          (e) => e.word,
          targetWord
        );
        setTargetEntry(drawn.item);
        setChoices(buildWordChoiceOptions(drawn.item.word, CURATED_5_LETTER_POOL, 3));
        setPoolStatus({
          remaining: drawn.remainingInPool,
          total: drawn.totalInPool,
          cycleCompleted: drawn.cycleCompleted,
        });
      }
    },
    [activitySlug, targetWord]
  );

  const recordOutcome = useCallback(
    (won: boolean, attemptCount: number) => {
      setStats((prev) => {
        const updated = {
          played: prev.played + 1,
          wins: won ? prev.wins + 1 : prev.wins,
          streak: won ? prev.streak + 1 : 0,
        };
        try {
          localStorage.setItem("bored_wordle_stats", JSON.stringify(updated));
        } catch {}
        return updated;
      });

      if (!submittedRef.current) {
        submittedRef.current = true;
        const score = won ? Math.max(20, (MAX_ATTEMPTS - attemptCount + 1) * 20) : 10;
        void submitGameResultOnce({
          activitySlug,
          resultId: runIdRef.current,
          score,
          moves: attemptCount,
        });
      }
    },
    [activitySlug]
  );

  // Evaluate single row guesses with accurate duplicate letter handling
  const evaluateGuess = useCallback(
    (guess: string): LetterStatus[] => {
      const result: LetterStatus[] = Array(WORD_LENGTH).fill("absent");
      const targetLetters = targetWord.split("");
      const guessLetters = guess.split("");

      for (let i = 0; i < WORD_LENGTH; i++) {
        if (guessLetters[i] === targetLetters[i]) {
          result[i] = "correct";
          targetLetters[i] = "#";
        }
      }

      for (let i = 0; i < WORD_LENGTH; i++) {
        if (result[i] !== "correct") {
          const matchIdx = targetLetters.indexOf(guessLetters[i]);
          if (matchIdx !== -1) {
            result[i] = "present";
            targetLetters[matchIdx] = "#";
          }
        }
      }

      return result;
    },
    [targetWord]
  );

  const keyboardLetterStatus = useMemo(() => {
    const map: Record<string, LetterStatus> = {};
    guesses.forEach((guess) => {
      const evaluation = evaluateGuess(guess);
      guess.split("").forEach((letter, i) => {
        const current = map[letter];
        const status = evaluation[i];
        if (status === "correct") {
          map[letter] = "correct";
        } else if (status === "present" && current !== "correct") {
          map[letter] = "present";
        } else if (!current) {
          map[letter] = "absent";
        }
      });
    });
    return map;
  }, [evaluateGuess, guesses]);

  const submitGuess = useCallback(() => {
    if (gameOver) return;

    if (currentInput.length !== WORD_LENGTH) {
      setShakeRow(guesses.length);
      clock.delay(() => setShakeRow(null), 450);
      showToast("Word must be 5 letters");
      return;
    }

    if (!isValidWord(currentInput) && currentInput !== targetWord) {
      setShakeRow(guesses.length);
      clock.delay(() => setShakeRow(null), 450);
      showToast("Not in word dictionary");
      return;
    }

    sound.playClick();
    const nextGuesses = [...guesses, currentInput];
    setGuesses(nextGuesses);
    setCurrentInput("");

    if (currentInput === targetWord) {
      setIsWin(true);
      setGameOver(true);
      sound.playWin();
      void celebrateConfetti({ particleCount: 70, spread: 60 });
      recordOutcome(true, nextGuesses.length);
    } else if (nextGuesses.length >= MAX_ATTEMPTS) {
      setGameOver(true);
      setIsWin(false);
      sound.playIncorrect();
      recordOutcome(false, nextGuesses.length);
    }
  }, [clock, currentInput, gameOver, guesses, recordOutcome, showToast, targetWord]);

  const handleChoiceSelect = useCallback(
    (choice: string) => {
      if (gameOver || wrongChoices.includes(choice)) return;
      setSelectedChoice(choice);

      if (choice === targetWord) {
        sound.playWin();
        const nextGuesses = [...guesses, choice];
        setGuesses(nextGuesses);
        setIsWin(true);
        setGameOver(true);
        setChoiceFeedback(`Correct! "${choice}" matches the clue.`);
        void celebrateConfetti({ particleCount: 65, spread: 58 });
        recordOutcome(true, nextGuesses.length);
      } else {
        sound.playError();
        const nextWrong = [...wrongChoices, choice];
        setWrongChoices(nextWrong);
        setGuesses((prev) => [...prev, choice]);
        if (nextWrong.length >= 2) {
          setGameOver(true);
          setIsWin(false);
          setChoiceFeedback(`"${choice}" wasn't right. Check the remaining answer or start the next word.`);
          recordOutcome(false, nextWrong.length);
        } else {
          setChoiceFeedback(`"${choice}" is not the word — choose from the remaining options.`);
        }
      }
    },
    [gameOver, guesses, recordOutcome, targetWord, wrongChoices]
  );

  const handleKey = useCallback(
    (key: string) => {
      if (gameOver || mode === "choices") return;

      if (key === "ENTER") {
        submitGuess();
      } else if (key === "BACKSPACE" || key === "DEL") {
        setCurrentInput((prev) => prev.slice(0, -1));
      } else if (/^[A-Z]$/.test(key) && currentInput.length < WORD_LENGTH) {
        setCurrentInput((prev) => prev + key);
      }
    },
    [currentInput.length, gameOver, mode, submitGuess]
  );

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
      if (mode === "choices") {
        if (e.key === "1" && choices[0]) handleChoiceSelect(choices[0]);
        else if (e.key === "2" && choices[1]) handleChoiceSelect(choices[1]);
        else if (e.key === "3" && choices[2]) handleChoiceSelect(choices[2]);
        return;
      }
      if (e.key === "Enter") handleKey("ENTER");
      else if (e.key === "Backspace") handleKey("BACKSPACE");
      else if (/^[a-zA-Z]$/.test(e.key)) handleKey(e.key.toUpperCase());
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [choices, handleChoiceSelect, handleKey, mode]);

  const copyShareResult = () => {
    const emojiMap = {
      correct: "🟩",
      present: "🟨",
      absent: "⬛",
      empty: "⬜",
    };

    let text = `Daily Word Guess ${isWin ? guesses.length : "X"}/${MAX_ATTEMPTS}\n\n`;
    guesses.forEach((g) => {
      text += evaluateGuess(g).map((st) => emojiMap[st]).join("") + "\n";
    });

    void navigator.clipboard.writeText(text);
    setCopied(true);
    clock.delay(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-2.5 sm:gap-3 select-none">
      {toastMessage && (
        <div
          role="status"
          className="fixed top-16 z-50 px-4 py-2 rounded-xl bg-[#090B10] border border-[#BEF43E]/40 text-white font-bold text-xs shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      {/* Mode, Answer Reveal & Streak Bar */}
      <div className="w-full bg-[#171B24] border border-[#2A3140] rounded-2xl p-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1" role="tablist" aria-label="Word game modes">
          <button
            type="button"
            onClick={() => startRound("daily")}
            className={`min-h-[38px] px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
              mode === "daily"
                ? "bg-[#BEF43E] text-[#090B10]"
                : "bg-[#202632] text-[#CBD5E1] hover:text-white"
            }`}
          >
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Daily</span>
          </button>
          <button
            type="button"
            onClick={() => startRound("practice")}
            className={`min-h-[38px] px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
              mode === "practice"
                ? "bg-[#BEF43E] text-[#090B10]"
                : "bg-[#202632] text-[#CBD5E1] hover:text-white"
            }`}
          >
            <Zap className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Practice</span>
          </button>
          <button
            type="button"
            onClick={() => startRound("choices")}
            className={`min-h-[38px] px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
              mode === "choices"
                ? "bg-[#BEF43E] text-[#090B10]"
                : "bg-[#202632] text-[#CBD5E1] hover:text-white"
            }`}
          >
            <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
            <span>3-Choice</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-[#94A3B8]">
          <span className="font-mono">
            Streak <strong className="text-[#FBBF24]">{stats.streak}</strong>
          </span>
          <span className="font-mono">
            Win{" "}
            <strong className="text-white">
              {stats.played > 0 ? Math.round((stats.wins / stats.played) * 100) : 0}%
            </strong>
          </span>
        </div>
      </div>

      {/* Category Clue, Pool Status & Default-Hidden Reveal / Hide Control */}
      <div className="w-full bg-[#171B24] border border-[#2A3140] rounded-2xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded-md bg-[#202632] border border-[#2A3140] font-semibold text-[#BEF43E]">
            {targetEntry.category}
          </span>
          {poolStatus && (
            <span className="text-[11px] font-mono text-[#94A3B8]">
              {poolStatus.total - poolStatus.remaining}/{poolStatus.total}
              {poolStatus.cycleCompleted ? " (Fresh deck)" : ""}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowHint((h) => !h);
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-[#202632] px-2 py-1 text-[11px] font-semibold text-[#FBBF24] hover:bg-[#2A3140] cursor-pointer"
          >
            <Lightbulb className="w-3 h-3" aria-hidden="true" />
            <span>{showHint ? "Hide Clue" : "Clue"}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span
            aria-label={showAnswer ? `Answer: ${targetWord}` : "Answer hidden"}
            className="font-mono text-xs font-bold tracking-widest px-2 py-1 rounded-lg bg-[#10131A] border border-[#2A3140] text-white"
          >
            {showAnswer ? targetWord : "• • • • •"}
          </span>
          <button
            type="button"
            aria-pressed={showAnswer}
            onClick={() => {
              sound.playClick();
              setShowAnswer((prev) => !prev);
            }}
            className="min-h-[34px] px-2.5 rounded-lg bg-[#202632] border border-[#2A3140] hover:border-[#BEF43E]/50 text-xs font-bold text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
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
        </div>
      </div>

      {showHint && (
        <div className="w-full rounded-xl bg-[#202632] border border-[#FBBF24]/30 px-3 py-2 text-xs text-[#FDE68A] font-medium flex items-center gap-2">
          <Lightbulb className="w-3.5 h-3.5 shrink-0 text-[#FBBF24]" aria-hidden="true" />
          <span>{targetEntry.hint}</span>
        </div>
      )}

      {mode === "choices" ? (
        /* 3-Choice Multiple-Choice Mode */
        <div className="w-full bg-[#171B24] border border-[#2A3140] rounded-2xl p-4 space-y-4">
          <div className="grid grid-cols-5 gap-2 max-w-[260px] mx-auto">
            {targetWord.split("").map((char, idx) => {
              const revealed = gameOver || showAnswer;
              return (
                <div
                  key={idx}
                  className={`aspect-square rounded-xl border-2 flex items-center justify-center text-lg font-black ${
                    revealed
                      ? isWin
                        ? "bg-emerald-500 text-[#090B10] border-emerald-400"
                        : "bg-[#202632] text-[#BEF43E] border-[#BEF43E]/40"
                      : "bg-[#10131A] border-[#2A3140] text-transparent"
                  }`}
                >
                  {revealed ? char : "_"}
                </div>
              );
            })}
          </div>

          <div className="space-y-2">
            <p className="text-xs text-center text-[#94A3B8]">
              Pick the matching 5-letter word (keys 1–3):
            </p>
            <div className="grid grid-cols-1 gap-2">
              {choices.map((option, idx) => {
                const isWrong = wrongChoices.includes(option);
                const isCorrectSelected = gameOver && option === targetWord && (isWin || selectedChoice === option);
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={gameOver || isWrong}
                    onClick={() => handleChoiceSelect(option)}
                    className={`min-h-[46px] px-4 rounded-xl border text-sm font-mono font-bold tracking-widest flex items-center justify-between transition-all cursor-pointer disabled:cursor-not-allowed ${
                      isCorrectSelected
                        ? "bg-emerald-500 text-[#090B10] border-emerald-400"
                        : isWrong
                        ? "bg-rose-500/15 text-rose-300 border-rose-500/40 line-through opacity-70"
                        : "bg-[#10131A] border-[#2A3140] text-white hover:border-[#BEF43E] hover:bg-[#202632]"
                    }`}
                  >
                    <span className="text-xs text-[#94A3B8] font-sans">#{idx + 1}</span>
                    <span>{option}</span>
                    <span className="text-xs font-sans">
                      {isCorrectSelected ? "Correct" : isWrong ? "Wrong" : "Select"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {choiceFeedback && (
            <p
              role="status"
              className={`text-xs font-semibold text-center ${
                isWin ? "text-[#22C55E]" : "text-[#FBBF24]"
              }`}
            >
              {choiceFeedback}
            </p>
          )}
        </div>
      ) : (
        /* Classic 6x5 Word Grid + On-screen QWERTY Keyboard */
        <>
          <div className="grid grid-rows-6 gap-1.5 w-full max-w-[285px] sm:max-w-[300px]">
            {Array.from({ length: MAX_ATTEMPTS }).map((_, rowIdx) => {
              const guess = guesses[rowIdx];
              const isCurrentRow = rowIdx === guesses.length;
              const evaluation = guess ? evaluateGuess(guess) : null;
              const isShaking = shakeRow === rowIdx;

              return (
                <div
                  key={rowIdx}
                  className={`grid grid-cols-5 gap-1.5 ${isShaking ? "animate-shake" : ""}`}
                >
                  {Array.from({ length: WORD_LENGTH }).map((_, colIdx) => {
                    let letter = "";
                    let status: LetterStatus = "empty";

                    if (guess) {
                      letter = guess[colIdx];
                      status = evaluation ? evaluation[colIdx] : "empty";
                    } else if (isCurrentRow) {
                      letter = currentInput[colIdx] || "";
                    }

                    const bgColors = {
                      correct: "bg-emerald-500 text-[#090B10] border-emerald-400",
                      present: "bg-amber-400 text-[#090B10] border-amber-300",
                      absent: "bg-[#2A3140] text-[#CBD5E1] border-[#374151]",
                      empty: "bg-[#10131A] border-[#2A3140] text-white",
                    };

                    return (
                      <div
                        key={colIdx}
                        className={`aspect-square rounded-lg border-2 flex items-center justify-center text-lg sm:text-xl font-black transition-colors ${
                          bgColors[status]
                        } ${letter && status === "empty" ? "border-[#BEF43E]" : ""}`}
                      >
                        {letter}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {!gameOver && (
            <div className="w-full flex flex-col items-center gap-1">
              {KEYBOARD_ROWS.map((row, rIdx) => (
                <div key={rIdx} className="flex gap-1 w-full justify-center">
                  {row.map((k) => {
                    const status = keyboardLetterStatus[k];
                    const isSpecial = k === "ENTER" || k === "DEL";

                    const keyColor =
                      status === "correct"
                        ? "bg-emerald-500 text-[#090B10]"
                        : status === "present"
                        ? "bg-amber-400 text-[#090B10]"
                        : status === "absent"
                        ? "bg-[#2A3140] text-[#94A3B8]"
                        : "bg-[#171B24] text-white border border-[#2A3140] hover:bg-[#202632]";

                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => handleKey(k)}
                        className={`h-10 rounded-lg font-bold text-xs flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${keyColor} ${
                          isSpecial ? "px-2.5 text-[11px]" : "flex-1 max-w-[36px]"
                        }`}
                      >
                        {k}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Compact Game Over Banner */}
      {gameOver && (
        <div className="w-full bg-[#171B24] border border-[#2A3140] rounded-2xl p-3.5 flex flex-col items-center text-center gap-2">
          <h3 className="text-base sm:text-lg font-black text-white">
            {isWin ? "Splendid! Word Solved" : "Round Complete"}
          </h3>
          <p className="text-xs text-[#94A3B8]">
            Answer:{" "}
            <strong className="font-mono text-sm text-[#BEF43E] font-black">
              {showAnswer || isWin ? targetWord : "Click Reveal above to peek"}
            </strong>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
            {mode !== "choices" && (
              <button
                type="button"
                onClick={copyShareResult}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#202632] border border-[#2A3140] hover:border-[#BEF43E]/40 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#BEF43E]" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copied ? "Copied!" : "Share"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => startRound(mode === "daily" ? "practice" : mode)}
              className="min-h-[40px] px-4 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#090B10] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Next Word</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
