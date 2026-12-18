"use client";

import { useGameClock } from "@/components/game/Session";
import type { GameTask } from "@/lib/game/clock";
import { useState, useEffect, useCallback } from "react";
import confetti from "canvas-confetti";
import {
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Trophy,
  Gift,
  HelpCircle,
  Sparkles,
  Shuffle,
} from "lucide-react";
import { RewardedAdModal } from "@/components/ads/RewardedAdModal";
import { GamePop, ScorePulse, VictoryCallout } from "@/components/game/GameMotion";
import { getQuizIcon } from "@/lib/icons";
import { sound } from "@/lib/audio";
import Link from "next/link";

interface QuizQuestionInput {
  id: string;
  question: string;
  options: string[];
  points: number;
  flagUrl?: string;
  countryCode?: string;
  category?: string;
}

interface PreparedQuestion {
  id: string;
  question: string;
  points: number;
  flagUrl?: string;
  countryCode?: string;
  category?: string;
  options: { text: string; originalIndex: number }[];
}

interface QuizResultState {
  score: number;
  totalQuestions: number;
  accuracy: number;
  pointsEarned: number;
  percentile: number;
  reviewDetails?: Array<{
    questionId: string;
    question: string;
    isCorrect: boolean;
    explanation: string | null;
  }>;
}

interface QuizPlayerProps {
  quiz: {
    id: string;
    title: string;
    slug: string;
    description: string;
    timeLimit: number;
    thumbnail: string;
    questions: QuizQuestionInput[];
    roundToken?: string;
    source?: string;
  };
}

function buildPreparedQuestions(questions: QuizQuestionInput[]): PreparedQuestion[] {
  return questions.map((q) => ({
    id: q.id,
    question: q.question,
    points: q.points,
    flagUrl: q.flagUrl,
    countryCode: q.countryCode,
    category: q.category,
    options: q.options.map((text, idx) => ({
      text,
      originalIndex: idx,
    })),
  }));
}

function formatSourceBadge(source?: string): string {
  if (source === "opentdb") return "Live Open Trivia DB";
  if (source === "restcountries") return "Live REST Countries";
  if (source === "hybrid") return "Live API + Procedural";
  if (source === "procedural") return "Dynamic Generator";
  return "Live Quiz";
}

export function QuizPlayer({ quiz }: QuizPlayerProps) {
  const clock = useGameClock();

  const [preparedQuestions, setPreparedQuestions] = useState<PreparedQuestion[]>(() =>
    buildPreparedQuestions(quiz.questions)
  );
  const [roundToken, setRoundToken] = useState<string | undefined>(quiz.roundToken);
  const [sourceLabel, setSourceLabel] = useState<string | undefined>(quiz.source);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [timeLeft, setTimeLeft] = useState(quiz.timeLimit || 15);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReloading, setIsReloading] = useState(() => quiz.questions.length === 0);
  const [result, setResult] = useState<QuizResultState | null>(null);
  const [showRewardedAd, setShowRewardedAd] = useState(false);

  // When rendered statically with empty questions, fetch the live round directly in the browser
  useEffect(() => {
    if (quiz.questions.length > 0) return;
    let cancelled = false;

    void fetch(`/api/quizzes/questions?slug=${encodeURIComponent(quiz.slug)}&amount=8`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            questions?: QuizQuestionInput[];
            roundToken?: string;
            source?: string;
          } | null
        ) => {
          if (cancelled) return;
          if (data?.questions && data.questions.length > 0) {
            setPreparedQuestions(buildPreparedQuestions(data.questions));
            setRoundToken(data.roundToken);
            setSourceLabel(data.source);
          }
          setIsReloading(false);
        }
      )
      .catch(() => {
        if (!cancelled) setIsReloading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [quiz.questions.length, quiz.slug]);

  const currentQ = preparedQuestions[currentIdx];

  const submitQuiz = useCallback(
    async (answers: Record<string, number>) => {
      try {
        setIsSubmitting(true);
        const res = await fetch("/api/quizzes/result", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            quizSlug: quiz.slug,
            answers,
            ...(roundToken ? { roundToken } : {}),
          }),
        });

        const data = (await res.json()) as QuizResultState;
        setResult(data);

        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("bored:xp_updated"));
        }

        if (data.accuracy >= 70) {
          sound.playWin();
          confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
        } else {
          sound.playIncorrect();
        }
      } catch (err) {
        console.error("Quiz evaluation error:", err);
      } finally {
        setIsSubmitting(false);
      }
    },
    [quiz.slug, roundToken]
  );

  const handleTimeExpire = useCallback(() => {
    if (currentIdx + 1 < preparedQuestions.length) {
      sound.playIncorrect();
      setCurrentIdx((i) => i + 1);
      setTimeLeft(quiz.timeLimit || 15);
    } else {
      void submitQuiz(selectedAnswers);
    }
  }, [currentIdx, preparedQuestions.length, quiz.timeLimit, selectedAnswers, submitQuiz]);

  // Question Timer
  useEffect(() => {
    let timer: GameTask | undefined;
    if (!result && !isReloading && timeLeft > 0 && preparedQuestions.length > 0) {
      timer = clock.delay(() => setTimeLeft((t) => t - 1), 1000);
    } else if (!result && !isReloading && timeLeft === 0 && preparedQuestions.length > 0) {
      const expireTask = clock.delay(() => handleTimeExpire(), 0);
      return () => clock.cancel(expireTask);
    }
    return () => {
      if (timer) clock.cancel(timer);
    };
  }, [clock, handleTimeExpire, isReloading, preparedQuestions.length, result, timeLeft]);

  const handleSelectOption = (originalIndex: number) => {
    if (!currentQ || selectedAnswers[currentQ.id] !== undefined) return;

    sound.playClick();
    const nextAnswers = { ...selectedAnswers, [currentQ.id]: originalIndex };
    setSelectedAnswers(nextAnswers);

    clock.delay(() => {
      if (currentIdx + 1 < preparedQuestions.length) {
        setCurrentIdx((i) => i + 1);
        setTimeLeft(quiz.timeLimit || 15);
      } else {
        void submitQuiz(nextAnswers);
      }
    }, 380);
  };

  const restartQuiz = async () => {
    sound.playClick();
    setIsReloading(true);
    try {
      const res = await fetch(
        `/api/quizzes/questions?slug=${encodeURIComponent(quiz.slug)}&amount=8`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          questions: QuizQuestionInput[];
          roundToken?: string;
          source?: string;
        };
        if (Array.isArray(data.questions) && data.questions.length > 0) {
          setPreparedQuestions(buildPreparedQuestions(data.questions));
          setRoundToken(data.roundToken);
          setSourceLabel(data.source);
        }
      } else {
        setPreparedQuestions(buildPreparedQuestions(quiz.questions));
      }
    } catch {
      setPreparedQuestions(buildPreparedQuestions(quiz.questions));
    } finally {
      setCurrentIdx(0);
      setSelectedAnswers({});
      setTimeLeft(quiz.timeLimit || 15);
      setResult(null);
      setIsReloading(false);
    }
  };

  if (isSubmitting || isReloading) {
    return (
      <div className="w-full max-w-xl mx-auto p-12 text-center rounded-3xl bg-card border border-border shadow-xl space-y-4">
        <div className="w-12 h-12 mx-auto border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />
        <h3 className="text-xl font-bold text-foreground">
          {isReloading ? "Fetching fresh live questions..." : "Grading your answers..."}
        </h3>
        <p className="text-sm text-muted-foreground">
          {isReloading
            ? "Connecting to live trivia & geography APIs"
            : "Checking results against the leaderboard"}
        </p>
      </div>
    );
  }

  if (result) {
    return (
      <VictoryCallout className="w-full max-w-2xl mx-auto space-y-6">
        <div className="p-8 sm:p-10 rounded-3xl bg-card border border-border shadow-xl text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-violet-500/15 text-violet-600 dark:text-violet-300 border border-violet-500/30">
            <Trophy className="w-3.5 h-3.5" />
            <span>Quiz Complete</span>
          </div>

          <div className="space-y-1">
            <div className="text-6xl font-black text-foreground font-mono tracking-tight">
              {result.score}{" "}
              <span className="text-2xl text-muted-foreground font-medium">
                / {result.totalQuestions}
              </span>
            </div>
            <h3 className="text-2xl font-black text-emerald-500">
              {result.accuracy}% Accuracy
            </h3>
            <p className="text-sm text-muted-foreground pt-1">
              You scored higher than{" "}
              <span className="text-violet-500 font-bold">{result.percentile}%</span> of all
              challengers!
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 font-bold text-sm shadow-sm">
            <Sparkles className="w-4 h-4" />
            <ScorePulse value={result.pointsEarned}>+{result.pointsEarned} XP Earned</ScorePulse>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-3">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowRewardedAd(true);
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-amber-800 dark:text-amber-200 bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/25 transition-all cursor-pointer shadow-sm"
            >
              <Gift className="w-4 h-4" />
              <span>Watch Ad for +50 Bonus XP</span>
            </button>

            <button
              type="button"
              onClick={() => void restartQuiz()}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-muted hover:bg-muted/80 text-foreground border border-border transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again (New Questions)</span>
            </button>

            <Link
              href="/explore"
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 transition-all shadow-md shadow-violet-500/20"
            >
              <span>Explore More</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {result.reviewDetails && result.reviewDetails.length > 0 && (
          <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-foreground uppercase tracking-wider">
                Question Breakdown
              </h4>
              <span className="text-xs text-muted-foreground">
                {result.score} of {result.totalQuestions} correct
              </span>
            </div>

            <div className="space-y-3">
              {result.reviewDetails.map((rev, idx) => (
                <div
                  key={rev.questionId || idx}
                  className={`p-4 rounded-2xl border text-sm space-y-2 ${
                    rev.isCorrect
                      ? "bg-emerald-500/10 border-emerald-500/30 text-foreground"
                      : "bg-rose-500/10 border-rose-500/30 text-foreground"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 font-semibold">
                    <span>
                      {idx + 1}. {rev.question}
                    </span>
                    {rev.isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                    )}
                  </div>
                  {rev.explanation && (
                    <div className="flex items-start gap-2 text-xs text-muted-foreground bg-background/60 p-2.5 rounded-xl border border-border/60">
                      <HelpCircle className="w-3.5 h-3.5 text-violet-500 shrink-0 mt-0.5" />
                      <span>{rev.explanation}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <RewardedAdModal
          isOpen={showRewardedAd}
          onClose={() => setShowRewardedAd(false)}
          onRewardClaimed={(bonus) =>
            setResult((prev) =>
              prev
                ? {
                    ...prev,
                    pointsEarned: (prev.pointsEarned || 0) + bonus,
                  }
                : prev
            )
          }
        />
      </VictoryCallout>
    );
  }

  if (!currentQ) {
    return (
      <div className="w-full max-w-xl mx-auto p-8 text-center bg-card rounded-3xl border border-border">
        <p className="text-muted-foreground">Loading quiz questions...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-xl mx-auto space-y-5">
      <div className="flex items-center justify-between p-4 rounded-2xl bg-card border border-border shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center">
            {getQuizIcon(quiz.slug, "w-5 h-5")}
          </div>
          <div>
            <span className="text-xs font-bold text-foreground block">
              Question {currentIdx + 1} of {preparedQuestions.length}
            </span>
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Shuffle className="w-3 h-3 text-violet-500" />
              {formatSourceBadge(sourceLabel)}
            </span>
          </div>
        </div>

        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-mono text-xs font-bold ${
            timeLeft <= 5
              ? "bg-rose-500/15 border-rose-500/35 text-rose-500 animate-pulse"
              : "bg-violet-500/15 border-violet-500/35 text-violet-600 dark:text-violet-300"
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{timeLeft}s</span>
        </div>
      </div>

      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
        <div
          className="bg-violet-600 h-full transition-all duration-300"
          style={{
            width: `${((currentIdx + 1) / preparedQuestions.length) * 100}%`,
          }}
        />
      </div>

      <GamePop key={currentQ.id} className="p-6 sm:p-8 rounded-3xl bg-card border border-border shadow-sm space-y-6">
        {currentQ.flagUrl && (
          <div className="w-40 h-26 mx-auto rounded-xl overflow-hidden border border-border shadow-sm bg-muted/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentQ.flagUrl}
              alt="Country flag clue"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <h3 className="text-xl sm:text-2xl font-bold text-foreground leading-snug">
          {currentQ.question}
        </h3>

        <div className="space-y-3">
          {currentQ.options.map((opt, i) => {
            const isSelected = selectedAnswers[currentQ.id] === opt.originalIndex;
            return (
              <button
                key={i}
                type="button"
                data-answer=""
                onClick={() => handleSelectOption(opt.originalIndex)}
                className={`w-full p-4 rounded-2xl border text-left text-sm font-semibold transition-all flex items-center justify-between cursor-pointer active:scale-[0.99] ${
                  isSelected
                    ? "bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-500/20 scale-[1.01]"
                    : "bg-muted/40 border-border text-foreground hover:bg-violet-500/10 hover:border-violet-500/40"
                }`}
              >
                <span>{opt.text}</span>
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold transition-colors ${
                    isSelected
                      ? "bg-white/20 text-white"
                      : "bg-card border border-border text-muted-foreground"
                  }`}
                >
                  {String.fromCharCode(65 + i)}
                </span>
              </button>
            );
          })}
        </div>
      </GamePop>

      <div className="text-center">
        <button
          type="button"
          onClick={() => void restartQuiz()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Load New Live Questions</span>
        </button>
      </div>
    </div>
  );
}
