"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import confetti from "canvas-confetti";
import {
  RotateCcw,
  Flag,
  Globe,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Flame,
  Sparkles,
} from "lucide-react";
import { sound } from "@/lib/audio";
import {
  GamePop,
  GameShake,
  ScorePulse,
  VictoryCallout,
} from "@/components/game/GameMotion";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

interface Props {
  activitySlug?: string;
}

interface CountryData {
  name: string;
  code: string;
  capital: string;
  continent: string;
  flagUrl: string;
}

function toFlagEmoji(code: string): string {
  const upper = code.toUpperCase();
  if (upper.length !== 2) return "🏳️";
  return String.fromCodePoint(
    127397 + upper.charCodeAt(0),
    127397 + upper.charCodeAt(1)
  );
}

/**
 * Dynamically builds initial fallback list using the standard browser/Node
 * `Intl.DisplayNames` ISO-3166 region library while live `/api/countries` loads.
 */
function buildInitialIsoCountries(): CountryData[] {
  const regionNames =
    typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function"
      ? new Intl.DisplayNames(["en"], { type: "region" })
      : null;
  const codes = [
    "JP", "FR", "BR", "CA", "AU", "DE", "IT", "GB", "US", "IN",
    "KR", "ES", "MX", "EG", "AR", "NP", "NO", "SE", "PT", "CL",
  ];
  return codes.map((code) => ({
    name: regionNames?.of(code) ?? code,
    code,
    capital: "Capital City",
    continent: "World",
    flagUrl: `https://flagcdn.com/${code.toLowerCase()}.svg`,
  }));
}

const INITIAL_ISO_POOL: CountryData[] = buildInitialIsoCountries();

type GameMode = "flag-to-country" | "country-to-flag";

export function FlagCountryQuiz({ activitySlug = "flag-country-quiz" }: Props) {
  const [countriesPool, setCountriesPool] = useState<CountryData[]>(INITIAL_ISO_POOL);
  const [apiSource, setApiSource] = useState<"restcountries" | "intl">("intl");
  const [mode, setMode] = useState<GameMode>("flag-to-country");
  const [currentCountry, setCurrentCountry] = useState<CountryData>(INITIAL_ISO_POOL[0]);
  const [options, setOptions] = useState<CountryData[]>(() => INITIAL_ISO_POOL.slice(0, 4));
  const [selectedOption, setSelectedOption] = useState<CountryData | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [wrongShake, setWrongShake] = useState(0);
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  const submittedRunRef = useRef(false);

  const TOTAL_QUESTIONS = 10;

  // Hydrate full live countries bank from REST Countries API
  useEffect(() => {
    let cancelled = false;
    void fetch("/api/countries", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            countries?: Array<{
              name: string;
              code: string;
              capital?: string;
              region?: string;
              flagUrl?: string;
            }>;
            source?: "restcountries" | "intl";
          } | null
        ) => {
          if (cancelled || !data?.countries || data.countries.length < 8) return;
          const mapped: CountryData[] = data.countries.map((c) => ({
            name: c.name,
            code: c.code,
            capital: c.capital || "N/A",
            continent: c.region || "World",
            flagUrl: c.flagUrl || `https://flagcdn.com/${c.code.toLowerCase()}.svg`,
          }));
          setCountriesPool(mapped);
          setApiSource(data.source ?? "restcountries");
        }
      )
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const pickQuestionFromPool = useCallback((pool: CountryData[]) => {
    const source = pool.length >= 4 ? pool : INITIAL_ISO_POOL;
    const target = source[Math.floor(Math.random() * source.length)];
    const distractors = source
      .filter((c) => c.code !== target.code)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const allOptions = [target, ...distractors].sort(() => Math.random() - 0.5);
    setCurrentCountry(target);
    setOptions(allOptions);
  }, []);

  const nextQuestion = useCallback(
    (poolOverride?: CountryData[]) => {
      sound.playClick();
      setSelectedOption(null);
      setIsAnswered(false);
      pickQuestionFromPool(poolOverride ?? countriesPool);
    },
    [countriesPool, pickQuestionFromPool]
  );

  const resetGame = useCallback(
    (customMode: GameMode = mode) => {
      setMode(customMode);
      setScore(0);
      setStreak(0);
      setQuestionNumber(1);
      setGameOver(false);
      setEarnedXp(null);
      submittedRunRef.current = false;
      setSelectedOption(null);
      setIsAnswered(false);
      pickQuestionFromPool(countriesPool);
    },
    [countriesPool, mode, pickQuestionFromPool]
  );

  const handleSelectOption = (choice: CountryData) => {
    if (isAnswered || gameOver) return;

    sound.playClick();
    setSelectedOption(choice);
    setIsAnswered(true);

    const isCorrect = choice.code === currentCountry.code;
    if (isCorrect) {
      setScore((s) => s + 10);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
      setWrongShake((c) => c + 1);
    }
  };

  const handleContinue = () => {
    if (questionNumber >= TOTAL_QUESTIONS) {
      setGameOver(true);
      confetti({ particleCount: 70, spread: 60 });
      if (!submittedRunRef.current) {
        submittedRunRef.current = true;
        void submitGameResultOnce({
          activitySlug,
          score,
          accuracy: Math.round((score / (TOTAL_QUESTIONS * 10)) * 100),
          resultId: createRunResultId(activitySlug),
        }).then((res) => {
          if (res?.pointsEarned) setEarnedXp(res.pointsEarned);
        });
      }
    } else {
      setQuestionNumber((n) => n + 1);
      nextQuestion();
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-4 select-none">
      {/* Top Header Mode Toggle */}
      <div className="w-full bg-card border border-border rounded-2xl p-3 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => resetGame("flag-to-country")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mode === "flag-to-country"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            <Flag className="w-3.5 h-3.5 inline mr-1" />
            <span>Guess Country</span>
          </button>
          <button
            type="button"
            onClick={() => resetGame("country-to-flag")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mode === "country-to-flag"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            <Globe className="w-3.5 h-3.5 inline mr-1" />
            <span>Guess Flag</span>
          </button>
        </div>

        {/* Streak and Score */}
        <div className="flex items-center gap-3 text-xs font-bold">
          <div className="text-orange-500 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5" />
            <ScorePulse value={streak}>{streak} Streak</ScorePulse>
          </div>
          <div className="text-foreground">
            Score: <ScorePulse value={score}>{score}</ScorePulse>
          </div>
          <button
            type="button"
            onClick={() => resetGame()}
            aria-label="Restart flag quiz"
            className="p-1.5 rounded-xl bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Challenge Card */}
      {!gameOver ? (
        <GameShake shakeKey={wrongShake} className="w-full">
          <GamePop
            key={questionNumber}
            className="w-full bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col items-center gap-6"
          >
          <div className="w-full flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span>
              Question {questionNumber} of {TOTAL_QUESTIONS}
            </span>
            <span className="text-primary">
              {currentCountry.continent} ·{" "}
              {apiSource === "restcountries" ? `${countriesPool.length} Nations Live` : "ISO Regions"}
            </span>
          </div>

          {mode === "flag-to-country" ? (
            <div className="flex flex-col items-center gap-3">
              <div className="w-44 h-28 rounded-2xl overflow-hidden border border-border shadow-md bg-muted/40 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentCountry.flagUrl}
                  alt="Mystery country flag"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-xs text-muted-foreground font-medium">
                Which nation does this flag represent?
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-center">
              <h2 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
                {currentCountry.name}
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                Capital: <strong className="text-foreground">{currentCountry.capital}</strong>
              </p>
            </div>
          )}

          {/* 4 Answer Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
            {options.map((opt, idx) => {
              const isSelected = selectedOption?.code === opt.code;
              const isCorrect = opt.code === currentCountry.code;

              let style =
                "bg-muted/40 border-border text-foreground hover:bg-primary/10 hover:border-primary/40";

              if (isAnswered) {
                if (isCorrect) {
                  style = "bg-emerald-500 text-white border-emerald-600 shadow-sm";
                } else if (isSelected) {
                  style = "bg-rose-500 text-white border-rose-600 shadow-sm";
                } else {
                  style = "bg-muted/30 text-muted-foreground border-border opacity-50";
                }
              }

              return (
                <button
                  key={`${opt.code}-${idx}`}
                  type="button"
                  disabled={isAnswered}
                  data-answer=""
                  onClick={() => handleSelectOption(opt)}
                  className={`p-4 rounded-2xl border-2 font-bold text-sm flex items-center justify-between transition-all cursor-pointer active:scale-98 ${style}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {mode === "country-to-flag" && (
                      <span className="text-2xl shrink-0" aria-hidden="true">
                        {toFlagEmoji(opt.code)}
                      </span>
                    )}
                    <span className="truncate">{opt.name}</span>
                  </div>

                  {isAnswered && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                  )}
                  {isAnswered && isSelected && !isCorrect && (
                    <XCircle className="w-4 h-4 text-white shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div className="w-full flex items-center justify-between pt-2 border-t border-border animate-in fade-in">
              <span className="text-xs font-semibold text-muted-foreground">
                Capital: <strong className="text-foreground">{currentCountry.capital}</strong>
              </span>

              <button
                type="button"
                onClick={handleContinue}
                className="px-6 py-2.5 rounded-xl bg-primary hover:opacity-90 text-primary-foreground font-bold text-xs flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
              >
                <span>{questionNumber >= TOTAL_QUESTIONS ? "View Results" : "Next Flag"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          </GamePop>
        </GameShake>
      ) : (
        <VictoryCallout className="w-full bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col items-center text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-3xl">
            🏆
          </div>
          <h3 className="text-2xl font-black text-foreground">Flag Quiz Completed!</h3>
          <p className="text-xs text-muted-foreground">
            You scored {score} points out of {TOTAL_QUESTIONS * 10} possible!
          </p>
          {earnedXp && earnedXp > 0 && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
              <Sparkles className="w-3 h-3" />+{earnedXp} XP Earned
            </span>
          )}

          <button
            type="button"
            onClick={() => resetGame()}
            className="px-6 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-md cursor-pointer"
          >
            Play Again
          </button>
        </VictoryCallout>
      )}
    </div>
  );
}
