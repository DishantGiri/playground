"use client";

import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Heart,
  HelpCircle,
  Loader2,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  XCircle,
  Zap,
} from "lucide-react";
import { Paused, useGameClock } from "@/components/game/Session";
import { sound } from "@/lib/audio";
import {
  GK_CATEGORIES,
  getCuratedGkQuestions,
  type GkCategoryKey,
  type GkDifficulty,
  type GkQuestionItem,
} from "@/lib/gkTrivia";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

interface Props {
  activitySlug?: string;
}

type QuestionCount = 10 | 15;
type GkPlayStyle = "classic" | "rapid" | "survival";

const DIFFICULTIES: Array<{
  key: GkDifficulty;
  label: string;
  xpPerCorrect: number;
  badgeStyle: string;
}> = [
  {
    key: "easy",
    label: "Easy",
    xpPerCorrect: 10,
    badgeStyle: "border-emerald-400/50 bg-emerald-500/15 text-emerald-300",
  },
  {
    key: "medium",
    label: "Medium",
    xpPerCorrect: 15,
    badgeStyle: "border-amber-400/50 bg-amber-500/15 text-amber-300",
  },
  {
    key: "hard",
    label: "Hard",
    xpPerCorrect: 20,
    badgeStyle: "border-rose-400/50 bg-rose-500/15 text-rose-300",
  },
  {
    key: "mixed",
    label: "Mixed",
    xpPerCorrect: 15,
    badgeStyle: "border-[#BEF43E]/55 bg-[#BEF43E]/15 text-[#BEF43E]",
  },
];

const PLAY_STYLES: Array<{
  key: GkPlayStyle;
  label: string;
  seconds: number;
}> = [
  { key: "classic", label: "Classic 20s", seconds: 20 },
  { key: "rapid", label: "Rapid Fire 10s", seconds: 10 },
  { key: "survival", label: "Survival (3 Lives)", seconds: 15 },
];

export function GeneralKnowledgeQuiz({
  activitySlug = "general-knowledge-quiz",
}: Props) {
  const clock = useGameClock();
  const paused = useContext(Paused);

  const [difficulty, setDifficulty] = useState<GkDifficulty>("medium");
  const [category, setCategory] = useState<GkCategoryKey>("all");
  const [playStyle, setPlayStyle] = useState<GkPlayStyle>("classic");
  const [questionCount, setQuestionCount] = useState<QuestionCount>(10);

  const [questions, setQuestions] = useState<GkQuestionItem[]>(() =>
    getCuratedGkQuestions({ difficulty: "medium", category: "all", amount: 10 })
  );
  const [sourceLabel, setSourceLabel] = useState<"opentdb" | "curated" | "mixed">("curated");
  const [isLoadingQuestions, setIsLoadingQuestions] = useState<boolean>(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lives, setLives] = useState(3);
  const [timer, setTimer] = useState(20);
  const [isQuizCompleted, setIsQuizCompleted] = useState(false);

  const fetchSeqRef = useRef(0);
  const runIdRef = useRef<string>(createRunResultId(activitySlug));
  const submittedRef = useRef<boolean>(false);

  const secondsForStyle = (style: GkPlayStyle) =>
    PLAY_STYLES.find((s) => s.key === style)?.seconds ?? 20;

  const resetRoundState = useCallback(
    (style: GkPlayStyle, nextQuestions: GkQuestionItem[], source: "opentdb" | "curated" | "mixed") => {
      setQuestions(nextQuestions);
      setSourceLabel(source);
      setCurrentIndex(0);
      setSelectedAnswer(null);
      setIsAnswerSubmitted(false);
      setScore(0);
      setStreak(0);
      setLives(3);
      setTimer(secondsForStyle(style));
      setIsQuizCompleted(false);
      runIdRef.current = createRunResultId(activitySlug);
      submittedRef.current = false;
    },
    [activitySlug]
  );

  const loadQuizSet = useCallback(
    async (
      nextDiff: GkDifficulty,
      nextCat: GkCategoryKey,
      nextCount: QuestionCount,
      nextStyle: GkPlayStyle
    ) => {
      const seq = ++fetchSeqRef.current;
      setIsLoadingQuestions(true);

      try {
        const params = new URLSearchParams({
          difficulty: nextDiff,
          category: nextCat,
          amount: String(nextCount),
        });
        const res = await fetch(`/api/gk/questions?${params.toString()}`);
        if (seq !== fetchSeqRef.current) return;

        if (res.ok) {
          const data = (await res.json()) as {
            questions?: GkQuestionItem[];
            source?: "opentdb" | "curated" | "mixed";
          };
          if (data.questions && data.questions.length > 0) {
            resetRoundState(nextStyle, data.questions, data.source ?? "opentdb");
            return;
          }
        }
      } catch {
        // Fall through to offline difficulty-filtered deck cleanly
      } finally {
        if (seq === fetchSeqRef.current) {
          setIsLoadingQuestions(false);
        }
      }

      if (seq === fetchSeqRef.current) {
        const fallback = getCuratedGkQuestions({
          difficulty: nextDiff,
          category: nextCat,
          amount: nextCount,
        });
        resetRoundState(nextStyle, fallback, "curated");
      }
    },
    [resetRoundState]
  );

  // Hydrate initial session cleanly with Open Trivia DB questions on mount
  useEffect(() => {
    const seq = ++fetchSeqRef.current;
    const controller = new AbortController();

    fetch("/api/gk/questions?difficulty=medium&category=all&amount=10", {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            questions?: GkQuestionItem[];
            source?: "opentdb" | "curated" | "mixed";
          } | null
        ) => {
          if (seq !== fetchSeqRef.current || !data?.questions?.length) return;
          resetRoundState("classic", data.questions, data.source ?? "opentdb");
        }
      )
      .catch(() => {});

    return () => controller.abort();
  }, [resetRoundState]);

  const finishQuiz = useCallback(
    (finalScore: number, totalAnswered: number) => {
      setIsQuizCompleted(true);
      sound.playWin();
      confetti({ particleCount: 70, spread: 60 });

      if (submittedRef.current) return;
      submittedRef.current = true;
      const mult =
        DIFFICULTIES.find((d) => d.key === difficulty)?.xpPerCorrect ?? 15;
      const totalPoints = finalScore * mult;
      const acc = totalAnswered > 0 ? Math.round((finalScore / totalAnswered) * 100) : 0;

      void submitGameResultOnce({
        resultId: runIdRef.current,
        activitySlug,
        score: totalPoints,
        accuracy: acc,
        moves: totalAnswered,
      });
    },
    [activitySlug, difficulty]
  );

  const currentItem = questions[currentIndex];

  const handleSubmitAnswer = useCallback(
    (chosenIdx: number) => {
      if (isAnswerSubmitted || !currentItem || isQuizCompleted) return;

      sound.playClick();
      setSelectedAnswer(chosenIdx);
      setIsAnswerSubmitted(true);

      const isCorrect = chosenIdx === currentItem.correctAnswer;
      if (isCorrect) {
        sound.playSuccess();
        setScore((s) => s + 1);
        setStreak((st) => st + 1);
      } else {
        sound.playError();
        setStreak(0);
        if (playStyle === "survival") {
          setLives((prev) => Math.max(0, prev - 1));
        }
      }
    },
    [isAnswerSubmitted, currentItem, isQuizCompleted, playStyle]
  );

  // Countdown timer per question (paused cleanly by GameShell)
  useEffect(() => {
    if (paused || isLoadingQuestions || isQuizCompleted || isAnswerSubmitted || !currentItem) {
      return;
    }

    if (timer <= 0) {
      const expireTimer = setTimeout(() => {
        handleSubmitAnswer(-1);
      }, 0);
      return () => clearTimeout(expireTimer);
    }

    const task = clock.repeat(() => {
      setTimer((t) => t - 1);
    }, 1000);

    return () => clock.cancel(task);
  }, [
    paused,
    isLoadingQuestions,
    isQuizCompleted,
    isAnswerSubmitted,
    currentItem,
    timer,
    clock,
    handleSubmitAnswer,
  ]);

  const handleNextQuestion = () => {
    sound.playClick();
    if (playStyle === "survival" && lives <= 0) {
      finishQuiz(score, currentIndex + 1);
      return;
    }
    if (currentIndex + 1 >= questions.length) {
      finishQuiz(score, questions.length);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setSelectedAnswer(null);
    setIsAnswerSubmitted(false);
    setTimer(secondsForStyle(playStyle));
  };

  const handleDifficultyChange = (nextDiff: GkDifficulty) => {
    if (isLoadingQuestions) return;
    sound.playClick();
    setDifficulty(nextDiff);
    void loadQuizSet(nextDiff, category, questionCount, playStyle);
  };

  const handleCategoryChange = (nextCat: GkCategoryKey) => {
    if (isLoadingQuestions) return;
    sound.playClick();
    setCategory(nextCat);
    void loadQuizSet(difficulty, nextCat, questionCount, playStyle);
  };

  const handleStyleChange = (nextStyle: GkPlayStyle) => {
    sound.playClick();
    setPlayStyle(nextStyle);
    void loadQuizSet(difficulty, category, questionCount, nextStyle);
  };

  const handleCountChange = (nextCount: QuestionCount) => {
    if (isLoadingQuestions) return;
    sound.playClick();
    setQuestionCount(nextCount);
    void loadQuizSet(difficulty, category, nextCount, playStyle);
  };

  const xpMult =
    DIFFICULTIES.find((d) => d.key === difficulty)?.xpPerCorrect ?? 15;
  const totalShown = isQuizCompleted ? Math.max(1, currentIndex + 1) : Math.max(1, questions.length);
  const accuracy = Math.round((score / totalShown) * 100);

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col items-center gap-4 select-none">
      {/* Control Panel: Difficulty (Easy/Medium/Hard/Mixed), Modes, Category & Length */}
      <div className="w-full rounded-2xl border border-[#2C334B] bg-[#131726] p-3.5 sm:p-4 space-y-3">
        {/* Row 1: Difficulty Mode Selector + Play Style + Refresh */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Difficulty Mode">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#94A3B8] mr-1">
              Difficulty:
            </span>
            {DIFFICULTIES.map((diff) => {
              const active = difficulty === diff.key;
              return (
                <button
                  key={diff.key}
                  type="button"
                  disabled={isLoadingQuestions}
                  onClick={() => handleDifficultyChange(diff.key)}
                  aria-pressed={active}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold transition-all cursor-pointer disabled:opacity-60 ${
                    active
                      ? diff.badgeStyle
                      : "border-[#2A3147] bg-[#1A2033] text-[#CBD5E1] hover:border-white/30 hover:text-white"
                  }`}
                >
                  {diff.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            {([10, 15] as QuestionCount[]).map((count) => (
              <button
                key={count}
                type="button"
                disabled={isLoadingQuestions}
                onClick={() => handleCountChange(count)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  questionCount === count
                    ? "bg-[#BEF43E] text-[#090B10] font-black"
                    : "bg-[#1A2033] text-[#94A3B8] hover:text-white border border-[#2A3147]"
                }`}
              >
                {count} Qs
              </button>
            ))}

            <button
              type="button"
              disabled={isLoadingQuestions}
              onClick={() => void loadQuizSet(difficulty, category, questionCount, playStyle)}
              aria-label="Fetch fresh Open Trivia DB questions"
              title="New Questions"
              className="p-2 rounded-xl bg-[#1A2033] border border-[#2A3147] text-[#CBD5E1] hover:text-[#BEF43E] hover:border-[#BEF43E]/50 transition-colors cursor-pointer disabled:opacity-50"
            >
              {isLoadingQuestions ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RotateCcw className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Row 2: Mode Selector (Classic / Rapid Fire / Survival) + Category Picker */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Game Mode">
            {PLAY_STYLES.map((style) => {
              const active = playStyle === style.key;
              return (
                <button
                  key={style.key}
                  type="button"
                  disabled={isLoadingQuestions}
                  onClick={() => handleStyleChange(style.key)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#818CF8]/25 text-[#C7D2FE] border border-[#818CF8]/55"
                      : "bg-[#0F1320] text-[#94A3B8] border border-white/10 hover:text-white"
                  }`}
                >
                  {style.key === "rapid" && <Zap className="w-3 h-3" aria-hidden="true" />}
                  {style.key === "survival" && <Shield className="w-3 h-3" aria-hidden="true" />}
                  {style.key === "classic" && <Sparkles className="w-3 h-3" aria-hidden="true" />}
                  <span>{style.label}</span>
                </button>
              );
            })}
          </div>

          <label className="flex items-center gap-2 text-xs">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
              Topic:
            </span>
            <select
              value={category}
              disabled={isLoadingQuestions}
              onChange={(e) => handleCategoryChange(e.target.value as GkCategoryKey)}
              className="rounded-xl border border-[#2C334B] bg-[#0E121E] px-2.5 py-1.5 text-xs font-semibold text-white focus:border-[#BEF43E] focus:outline-none cursor-pointer"
            >
              {GK_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Loading State */}
      {isLoadingQuestions && (
        <div className="w-full rounded-3xl border border-[#2C334B] bg-[#131726] p-10 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-7 h-7 text-[#BEF43E] animate-spin" />
          <p className="text-xs font-mono text-[#CBD5E1]">
            Loading {difficulty.toUpperCase()} Open Trivia DB questions...
          </p>
        </div>
      )}

      {/* Main Question Card */}
      {!isLoadingQuestions && !isQuizCompleted && currentItem && (
        <div className="w-full rounded-3xl border border-[#2C334B] bg-[#131726] p-5 sm:p-7 shadow-xl flex flex-col gap-5">
          {/* HUD Bar: Index, Difficulty Tag, Streak, Survival Lives, Timer */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-black text-[#BEF43E]">
                Q{currentIndex + 1}/{questions.length}
              </span>
              <span className="rounded-md bg-[#1D243A] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#CBD5E1] border border-white/10">
                {currentItem.category}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider border ${
                  currentItem.difficulty === "hard"
                    ? "border-rose-400/40 bg-rose-500/15 text-rose-300"
                    : currentItem.difficulty === "medium"
                      ? "border-amber-400/40 bg-amber-500/15 text-amber-300"
                      : "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                }`}
              >
                {currentItem.difficulty}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {streak > 1 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-400/40 px-2.5 py-0.5 font-mono text-[11px] text-amber-300">
                  <Flame className="w-3 h-3" aria-hidden="true" />
                  {streak} streak
                </span>
              )}

              {playStyle === "survival" && (
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-400/30" aria-label={`${lives} lives remaining`}>
                  {[0, 1, 2].map((i) => (
                    <Heart
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < lives
                          ? "text-rose-400 fill-rose-400"
                          : "text-white/20"
                      }`}
                    />
                  ))}
                </div>
              )}

              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-xs border ${
                  timer <= 5
                    ? "bg-rose-500/20 text-rose-300 border-rose-400/50 animate-pulse"
                    : "bg-[#0D111C] text-[#BEF43E] border-[#2C334B]"
                }`}
              >
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{timer}s</span>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-1.5 bg-[#0A0D16] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#818CF8] to-[#BEF43E] transition-[width] duration-300"
              style={{
                width: `${((currentIndex + 1) / questions.length) * 100}%`,
              }}
            />
          </div>

          {/* Question Text */}
          <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight leading-snug">
            {currentItem.question}
          </h2>

          {/* Answer Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
            {currentItem.options.map((opt, optIdx) => {
              const isSelected = selectedAnswer === optIdx;
              const isCorrect = optIdx === currentItem.correctAnswer;

              let btnStyle =
                "bg-[#1A2033] border-[#2C344E] text-[#F1F5F9] hover:border-[#BEF43E]/70 hover:bg-[#222940]";

              if (isAnswerSubmitted) {
                if (isCorrect) {
                  btnStyle =
                    "bg-emerald-500/25 border-emerald-400 text-white shadow-[0_0_16px_rgba(34,197,94,0.22)]";
                } else if (isSelected) {
                  btnStyle = "bg-rose-500/25 border-rose-400 text-rose-100";
                } else {
                  btnStyle = "bg-[#111524] border-[#242A3E] text-[#64748B] opacity-55";
                }
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  disabled={isAnswerSubmitted}
                  data-answer=""
                  onClick={() => handleSubmitAnswer(optIdx)}
                  className={`p-4 rounded-2xl border-2 text-sm font-bold text-left transition-all flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${btnStyle}`}
                >
                  <span className="leading-snug">{opt}</span>
                  {isAnswerSubmitted && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  {isAnswerSubmitted && isSelected && !isCorrect && (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Feedback / Explanation */}
          {isAnswerSubmitted && (
            <div className="rounded-2xl border border-[#3B4463] bg-[#1A2136] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-[#E2E8F0] space-y-1">
                <div className="flex items-center gap-1.5 font-extrabold text-sm">
                  {selectedAnswer === currentItem.correctAnswer ? (
                    <span className="text-emerald-400">Correct (+{xpMult} XP)</span>
                  ) : selectedAnswer === -1 ? (
                    <span className="text-rose-400">Time Expired</span>
                  ) : (
                    <span className="text-rose-400">Incorrect</span>
                  )}
                </div>
                <p className="text-[#CBD5E1]">{currentItem.explanation}</p>
              </div>

              <button
                type="button"
                onClick={handleNextQuestion}
                className="px-5 py-2.5 rounded-xl bg-[#BEF43E] hover:bg-[#D0FC65] text-[#090B10] font-extrabold text-xs inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer self-end sm:self-auto"
              >
                <span>
                  {playStyle === "survival" && lives <= 0
                    ? "View Results"
                    : currentIndex + 1 === questions.length
                      ? "Finish Quiz"
                      : "Next"}
                </span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Results Summary */}
      {!isLoadingQuestions && isQuizCompleted && (
        <div className="w-full rounded-3xl border border-[#2C334B] bg-[#131726] p-6 sm:p-8 shadow-xl flex flex-col items-center text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#BEF43E]/15 border border-[#BEF43E]/40 flex items-center justify-center text-[#BEF43E]">
            <Trophy className="w-8 h-8" />
          </div>

          <h3 className="text-2xl font-black text-white">
            {playStyle === "survival" && lives <= 0
              ? "Survival Run Ended"
              : "Quiz Completed!"}
          </h3>
          <p className="text-xs text-[#94A3B8]">
            You answered <strong className="text-white">{score}</strong> out of{" "}
            <strong className="text-white">{totalShown}</strong> questions correctly on{" "}
            <span className="uppercase font-bold text-[#BEF43E]">{difficulty}</span> difficulty.
          </p>

          <div className="grid grid-cols-2 gap-3 w-full max-w-xs pt-1">
            <div className="p-3 rounded-2xl bg-[#0E121E] border border-white/10">
              <span className="text-[10px] font-mono font-bold uppercase text-[#94A3B8]">
                Accuracy
              </span>
              <div className="text-xl font-black text-white font-mono">{accuracy}%</div>
            </div>
            <div className="p-3 rounded-2xl bg-[#0E121E] border border-white/10">
              <span className="text-[10px] font-mono font-bold uppercase text-[#BEF43E]">
                XP Earned
              </span>
              <div className="text-xl font-black text-[#BEF43E] font-mono">
                +{score * xpMult} XP
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadQuizSet(difficulty, category, questionCount, playStyle)}
            className="px-6 py-3 rounded-xl bg-[#BEF43E] hover:bg-[#D0FC65] text-[#090B10] font-extrabold text-xs inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Play New Set</span>
          </button>
        </div>
      )}

      {/* Open Trivia DB Source & License Footer Note */}
      <div className="flex items-center justify-center gap-2 text-[11px] font-mono text-[#64748B]">
        <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>
          {sourceLabel === "opentdb"
            ? "Live questions powered by Open Trivia DB (CC BY-SA 4.0)"
            : "Offline GK pool active · Powered by Open Trivia DB (CC BY-SA 4.0)"}
        </span>
      </div>
    </div>
  );
}
