"use client";

import React, { useCallback, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { celebrateConfetti } from "@/lib/clientGameUtils";
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Globe,
  Landmark,
  Lightbulb,
  Loader2,
  MapPin,
  Mountain,
  RotateCcw,
  Search,
  Trophy,
  XCircle,
} from "lucide-react";
import { useGameClock } from "@/components/game/Session";
import {
  GamePop,
  GameShake,
  ScorePulse,
  VictoryCallout,
  useGameReducedMotion,
} from "@/components/game/GameMotion";
import { sound } from "@/lib/audio";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

const CountryGeoMap = dynamic(
  () => import("./CountryGeoMap").then((m) => m.CountryGeoMap),
  {
    ssr: false,
    loading: () => (
      <div className="relative aspect-[4/3] sm:aspect-video rounded-3xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center gap-3 p-6 text-slate-300">
        <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" aria-hidden="true" />
        <span className="text-xs font-semibold">Initializing interactive map...</span>
      </div>
    ),
  }
);

interface Props {
  activitySlug?: string;
}

interface CountryInfo {
  id: string;
  name: string;
  aliases: string[];
  continent: string;
  capital: string;
  borders: string;
  landmark: string;
  fact: string;
  flag: string;
  code: string;
}

const COUNTRIES_DB: CountryInfo[] = [
  {
    id: "jp",
    name: "Japan",
    aliases: ["nippon", "nihon"],
    continent: "Asia",
    capital: "Tokyo",
    borders: "None (Surrounded by Sea of Japan & Pacific Ocean)",
    landmark: "Mount Fuji & Fushimi Inari Shrine",
    fact: "An archipelago of over 6,800 islands renowned for high-speed Shinkansen trains.",
    flag: "🇯🇵",
    code: "JP",
  },
  {
    id: "it",
    name: "Italy",
    aliases: ["italia"],
    continent: "Europe",
    capital: "Rome",
    borders: "France, Switzerland, Austria, Slovenia, San Marino, Vatican City",
    landmark: "Colosseum & Leaning Tower of Pisa",
    fact: "Instantly recognizable boot-shaped peninsula jutting directly into the Mediterranean Sea.",
    flag: "🇮🇹",
    code: "IT",
  },
  {
    id: "fr",
    name: "France",
    aliases: ["french republic", "la france"],
    continent: "Europe",
    capital: "Paris",
    borders: "Spain, Belgium, Germany, Switzerland, Italy, Luxembourg, Monaco, Andorra",
    landmark: "Eiffel Tower & Louvre Museum",
    fact: "Often referred to as 'L'Hexagone' (The Hexagon) due to its geometric six-sided continental shape.",
    flag: "🇫🇷",
    code: "FR",
  },
  {
    id: "br",
    name: "Brazil",
    aliases: ["brasil"],
    continent: "South America",
    capital: "Brasília",
    borders: "Borders every South American nation except Chile and Ecuador",
    landmark: "Christ the Redeemer & Amazon Rainforest",
    fact: "The only Portuguese-speaking nation in the Americas, spanning three time zones.",
    flag: "🇧🇷",
    code: "BR",
  },
  {
    id: "eg",
    name: "Egypt",
    aliases: ["misr"],
    continent: "Africa",
    capital: "Cairo",
    borders: "Libya, Sudan, Israel, Gaza Strip",
    landmark: "Great Pyramids of Giza & The Sphinx",
    fact: "Transcontinental nation connecting northeast Africa with the Middle East via the Sinai Peninsula.",
    flag: "🇪🇬",
    code: "EG",
  },
  {
    id: "au",
    name: "Australia",
    aliases: ["oz", "aussie", "down under"],
    continent: "Oceania",
    capital: "Canberra",
    borders: "None (Entire continent surrounded by Indian & Pacific Oceans)",
    landmark: "Sydney Opera House & Great Barrier Reef",
    fact: "The world's largest island and smallest continent, home to unique marsupials like koalas and kangaroos.",
    flag: "🇦🇺",
    code: "AU",
  },
  {
    id: "ca",
    name: "Canada",
    aliases: ["dominion of canada"],
    continent: "North America",
    capital: "Ottawa",
    borders: "United States (longest land border in the world), Greenland (maritime/Hans Island)",
    landmark: "Niagara Falls & Banff National Park",
    fact: "Second-largest country by total area, possessing the longest coastline of any nation (over 202,000 km).",
    flag: "🇨🇦",
    code: "CA",
  },
  {
    id: "in",
    name: "India",
    aliases: ["bharat", "hindustan"],
    continent: "Asia",
    capital: "New Delhi",
    borders: "Pakistan, China, Nepal, Bhutan, Bangladesh, Myanmar",
    landmark: "Taj Mahal & Himalayas",
    fact: "The most populous nation on Earth, cradle of four major world religions (Hinduism, Buddhism, Jainism, Sikhism).",
    flag: "🇮🇳",
    code: "IN",
  },
  {
    id: "np",
    name: "Nepal",
    aliases: ["federal democratic republic of nepal"],
    continent: "Asia",
    capital: "Kathmandu",
    borders: "China (Tibet) to the north, India to the south, east, and west",
    landmark: "Mount Everest (Sagarmatha) & Pashupatinath",
    fact: "Home to 8 of the 14 highest peaks in the world, and possesses the world's only non-quadrilateral national flag.",
    flag: "🇳🇵",
    code: "NP",
  },
  {
    id: "cl",
    name: "Chile",
    aliases: ["republic of chile"],
    continent: "South America",
    capital: "Santiago",
    borders: "Peru, Bolivia, Argentina",
    landmark: "Easter Island (Moai) & Torres del Paine",
    fact: "An extremely long, ribbon-like nation spanning over 4,300 km from north to south with an average width of only 175 km.",
    flag: "🇨🇱",
    code: "CL",
  },
  {
    id: "no",
    name: "Norway",
    aliases: ["norge", "noreg"],
    continent: "Europe",
    capital: "Oslo",
    borders: "Sweden, Finland, Russia",
    landmark: "Geirangerfjord & Trolltunga",
    fact: "Famed for its dramatic jagged coastline with deep sea fjords carved by glaciers during the Ice Age.",
    flag: "🇳🇴",
    code: "NO",
  },
  {
    id: "mx",
    name: "Mexico",
    aliases: ["united mexican states", "mejico", "mexico"],
    continent: "North America",
    capital: "Mexico City",
    borders: "United States, Guatemala, Belize",
    landmark: "Chichen Itza & Teotihuacan Pyramids",
    fact: "Cradle of ancient Maya and Aztec civilizations, shaped like a horn of plenty terminating in the Yucatan peninsula.",
    flag: "🇲🇽",
    code: "MX",
  },
  {
    id: "za",
    name: "South Africa",
    aliases: ["rsa", "suid-afrika"],
    continent: "Africa",
    capital: "Pretoria / Cape Town / Bloemfontein",
    borders: "Namibia, Botswana, Zimbabwe, Mozambique, Eswatini, encloses Lesotho",
    landmark: "Table Mountain & Kruger National Park",
    fact: "The 'Rainbow Nation' features three distinct capital cities and completely encloses the kingdom of Lesotho within its borders.",
    flag: "🇿🇦",
    code: "ZA",
  },
  {
    id: "gr",
    name: "Greece",
    aliases: ["hellas", "hellenic republic"],
    continent: "Europe",
    capital: "Athens",
    borders: "Albania, North Macedonia, Bulgaria, Turkey",
    landmark: "Parthenon (Acropolis) & Santorini",
    fact: "Birthplace of Western democracy, philosophy, theatre, and the Olympic Games, with thousands of Aegean islands.",
    flag: "🇬🇷",
    code: "GR",
  },
  {
    id: "kr",
    name: "South Korea",
    aliases: ["republic of korea", "korea"],
    continent: "Asia",
    capital: "Seoul",
    borders: "North Korea (along the 38th parallel DMZ)",
    landmark: "Gyeongbokgung Palace & N Seoul Tower",
    fact: "Global hub of digital technology, robotics, K-pop, and semiconductor manufacturing occupying the southern half of the Korean Peninsula.",
    flag: "🇰🇷",
    code: "KR",
  },
  {
    id: "gb",
    name: "United Kingdom",
    aliases: ["uk", "britain", "great britain", "england"],
    continent: "Europe",
    capital: "London",
    borders: "Republic of Ireland (only land border)",
    landmark: "Big Ben, Stonehenge & Tower Bridge",
    fact: "Island sovereign nation comprising England, Scotland, Wales, and Northern Ireland.",
    flag: "🇬🇧",
    code: "GB",
  },
];

type InputMode = "multiple-choice" | "text-input";

function shuffleCountries(items: CountryInfo[]): CountryInfo[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildOptionsForTarget(target: CountryInfo): CountryInfo[] {
  const wrongOptions = shuffleCountries(
    COUNTRIES_DB.filter((c) => c.id !== target.id)
  ).slice(0, 3);
  return shuffleCountries([...wrongOptions, target]);
}

export function GuessTheCountry({ activitySlug = "guess-the-country" }: Props) {
  const clock = useGameClock();
  const reducedMotion = useGameReducedMotion();

  const [deck, setDeck] = useState<CountryInfo[]>(() => shuffleCountries(COUNTRIES_DB));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [inputMode, setInputMode] = useState<InputMode>("multiple-choice");
  const [revealedHints, setRevealedHints] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [isAnswered, setIsAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [wrongShake, setWrongShake] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [options, setOptions] = useState<CountryInfo[]>(() =>
    buildOptionsForTarget(deck[0] ?? COUNTRIES_DB[0])
  );
  const [isComplete, setIsComplete] = useState(false);
  const [runId, setRunId] = useState(() => createRunResultId(activitySlug));

  const inputRef = useRef<HTMLInputElement>(null);
  const currentCountry = deck[currentIndex];

  const loadQuestion = useCallback(
    (currentDeck: CountryInfo[], index: number) => {
      if (index >= currentDeck.length || !currentDeck[index]) {
        setIsComplete(true);
        return;
      }
      const target = currentDeck[index];
      setOptions(buildOptionsForTarget(target));
      setRevealedHints(0);
      setSelectedOption(null);
      setTypedAnswer("");
      setIsAnswered(false);
      setIsCorrect(false);

      if (inputMode === "text-input") {
        clock.delay(() => inputRef.current?.focus(), 100);
      }
    },
    [clock, inputMode]
  );

  const startNewGame = () => {
    sound.playClick();
    const shuffled = shuffleCountries(COUNTRIES_DB);
    setDeck(shuffled);
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setIsComplete(false);
    setRunId(createRunResultId(activitySlug));
    loadQuestion(shuffled, 0);
  };

  const normalizeString = (str: string) =>
    str
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "")
      .trim();

  const checkAnswerMatch = (input: string, country: CountryInfo): boolean => {
    const cleanInput = normalizeString(input);
    if (!cleanInput) return false;
    if (cleanInput === normalizeString(country.name)) return true;
    return country.aliases.some((alias) => normalizeString(alias) === cleanInput);
  };

  const validateAnswer = (correct: boolean) => {
    setIsAnswered(true);
    setIsCorrect(correct);

    if (correct) {
      sound.playSuccess();
      const roundScore = Math.max(25, 100 - revealedHints * 18);
      const bonusStreak = Math.floor(streak * 10);
      const totalEarned = roundScore + bonusStreak;

      setScore((prev) => prev + totalEarned);
      const newStreak = streak + 1;
      setStreak(newStreak);
      setBestStreak((b) => Math.max(b, newStreak));

      if (!reducedMotion && newStreak % 3 === 0) {
        void celebrateConfetti({ particleCount: 40, spread: 60, origin: { y: 0.7 } });
      }
    } else {
      sound.playError();
      setStreak(0);
      setWrongShake((c) => c + 1);
    }
  };

  const handleSelectOption = (chosen: CountryInfo) => {
    if (isAnswered || !currentCountry) return;
    sound.playClick();
    setSelectedOption(chosen.name);
    validateAnswer(chosen.code === currentCountry.code);
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAnswered || !typedAnswer.trim() || !currentCountry) return;
    sound.playClick();
    const correct = checkAnswerMatch(typedAnswer, currentCountry);
    validateAnswer(correct);
  };

  const handleNext = () => {
    sound.playClick();
    const nextIdx = currentIndex + 1;
    if (nextIdx >= 10 || nextIdx >= deck.length) {
      setIsComplete(true);
      if (!reducedMotion) {
        void celebrateConfetti({ particleCount: 75, spread: 80, origin: { y: 0.6 } });
      }
      void submitGameResultOnce({
        activitySlug,
        resultId: runId,
        score,
      });
    } else {
      setCurrentIndex(nextIdx);
      loadQuestion(deck, nextIdx);
    }
  };

  const revealNextHint = () => {
    if (isAnswered || revealedHints >= 3) return;
    sound.playClick();
    setRevealedHints((prev) => prev + 1);
  };

  if (!currentCountry) {
    return (
      <div className="w-full flex items-center justify-center p-12 text-slate-400">
        Loading Geography Challenge...
      </div>
    );
  }

  return (
    <div className="w-full max-w-none mx-auto flex flex-col gap-3 lg:h-[calc(var(--play-height,calc(100dvh-90px)))]">
      {/* Header telemetry & Gamified HUD */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-slate-900/80 border border-slate-800 backdrop-blur-md shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-tr from-emerald-600 to-teal-500 rounded-xl text-white shadow-lg shadow-emerald-500/20">
            <Globe className={`w-6 h-6 ${reducedMotion ? "" : "animate-pulse"}`} />
          </div>
          <div>
            <h2 className="text-xl font-black text-white tracking-wide flex items-center gap-2">
              Guess the Country
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                Round {currentIndex + 1}/10
              </span>
            </h2>
            <p className="text-xs text-slate-400 font-medium">
              Analyze geographic borders, coastlines &amp; monuments
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-slate-800/80 px-3.5 py-1.5 rounded-xl border border-slate-700/60">
            <Flame className={`w-4 h-4 ${streak > 0 ? "text-amber-400" : "text-slate-500"}`} />
            <div className="text-left">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Streak</div>
              <div className="text-sm font-black text-amber-400">
                <ScorePulse value={streak}>{streak}x</ScorePulse>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-800/80 px-3.5 py-1.5 rounded-xl border border-slate-700/60">
            <Trophy className="w-4 h-4 text-emerald-400" />
            <div className="text-left">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Score</div>
              <div className="text-sm font-black text-white">
                <ScorePulse value={score}>{score}</ScorePulse>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={startNewGame}
            title="Restart Quiz"
            aria-label="Restart Quiz"
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all border border-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {isComplete ? (
        <VictoryCallout className="bg-slate-900/90 border border-slate-800 rounded-3xl p-8 text-center flex flex-col items-center gap-6 shadow-2xl backdrop-blur-xl">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white shadow-xl shadow-emerald-500/30">
            <Trophy className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h3 className="text-3xl font-black text-white">Expedition Complete!</h3>
            <p className="text-slate-400 max-w-md text-sm">
              You navigated across real geographic borders and recognized world landmarks!
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 w-full max-w-lg">
            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50">
              <div className="text-xs text-slate-400 uppercase font-bold">Final Score</div>
              <div className="text-2xl font-black text-emerald-400 mt-1">{score}</div>
            </div>
            <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50">
              <div className="text-xs text-slate-400 uppercase font-bold">Best Streak</div>
              <div className="text-2xl font-black text-amber-400 mt-1">{bestStreak}</div>
            </div>
            <div className="col-span-2 md:col-span-1 bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50">
              <div className="text-xs text-slate-400 uppercase font-bold">Expedition Rank</div>
              <div className="text-base font-black text-teal-300 mt-1">
                {score > 800 ? "Master Cartographer" : score > 500 ? "World Explorer" : "Geo Scout"}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={startNewGame}
            className="flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-600/30 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            Play Again
          </button>
        </VictoryCallout>
      ) : (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-stretch">
          {/* Left: Real Interactive Geographic Map & Clues (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-2.5 min-h-0">
            <div className="flex-1 min-h-[220px]">
              <CountryGeoMap
                targetCode={currentCountry.code}
                targetName={currentCountry.name}
                targetFlag={currentCountry.flag}
                isAnswered={isAnswered}
                isCorrect={isCorrect}
              />
            </div>

            {/* Compact 2x2 Progressive Hint Cards */}
            <div className="shrink-0 flex flex-col gap-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800/80 text-xs">
                  <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 shrink-0">
                    <Globe className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase block">Continent</span>
                    <span className="text-white font-semibold truncate block">{currentCountry.continent}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800/80 text-xs">
                  <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                    <MapPin className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase block">Capital City</span>
                    {revealedHints >= 1 || isAnswered ? (
                      <span className="text-white font-semibold animate-game-pop truncate block">
                        {currentCountry.capital}
                      </span>
                    ) : (
                      <span className="text-slate-500 italic text-[11px] block">
                        Locked (-15 pts)
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800/80 text-xs">
                  <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20 shrink-0">
                    <Landmark className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase block">
                      Landmark
                    </span>
                    {revealedHints >= 2 || isAnswered ? (
                      <span className="text-white font-semibold animate-game-pop truncate block">
                        {currentCountry.landmark}
                      </span>
                    ) : (
                      <span className="text-slate-500 italic text-[11px] block">
                        Locked (-15 pts)
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800/80 text-xs">
                  <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20 shrink-0">
                    <Mountain className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase block">
                      Border &amp; Trivia
                    </span>
                    {revealedHints >= 3 || isAnswered ? (
                      <span className="text-white font-medium text-[11px] leading-snug animate-game-pop line-clamp-2">
                        {currentCountry.fact}
                      </span>
                    ) : (
                      <span className="text-slate-500 italic text-[11px] block">
                        Locked (-15 pts)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {!isAnswered && revealedHints < 3 && (
                <button
                  type="button"
                  onClick={revealNextHint}
                  className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-amber-400 hover:text-amber-300 border border-amber-500/20 transition-all text-xs font-semibold cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  Unlock Next Clue (-15 pts)
                </button>
              )}
            </div>
          </div>

          {/* Right: Answering Mode (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-3 min-h-0">
            <div className="shrink-0 flex p-1 bg-slate-900/90 rounded-2xl border border-slate-800">
              <button
                type="button"
                onClick={() => setInputMode("multiple-choice")}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  inputMode === "multiple-choice"
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Multiple Choice
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputMode("text-input");
                  clock.delay(() => inputRef.current?.focus(), 50);
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  inputMode === "text-input"
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Type Answer (Pro)
              </button>
            </div>

            <GameShake
              shakeKey={wrongShake}
              className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between flex-1 min-h-0 gap-3 shadow-xl"
            >
              <div className="space-y-3">
                <span className="text-xs uppercase tracking-wider text-slate-400 font-bold block">
                  Identify this Nation
                </span>

                {inputMode === "multiple-choice" ? (
                  <div className="grid grid-cols-1 gap-2">
                    {options.map((opt) => {
                      const isSelected = selectedOption === opt.name;
                      const isRealAnswer = opt.code === currentCountry.code;

                      let btnStyle =
                        "bg-slate-800/80 hover:bg-slate-750 text-white border-slate-700/80 hover:border-emerald-500/50";

                      if (isAnswered) {
                        if (isRealAnswer) {
                          btnStyle =
                            "bg-emerald-500/20 text-emerald-300 border-emerald-500 shadow-lg shadow-emerald-500/20";
                        } else if (isSelected) {
                          btnStyle = "bg-rose-500/20 text-rose-300 border-rose-500";
                        } else {
                          btnStyle = "bg-slate-800/40 text-slate-500 border-transparent opacity-60";
                        }
                      }

                      return (
                        <button
                          key={opt.code}
                          type="button"
                          data-answer=""
                          onClick={() => handleSelectOption(opt)}
                          disabled={isAnswered}
                          className={`w-full flex items-center justify-between px-3.5 py-2.5 sm:py-3 rounded-xl border text-left font-semibold text-sm transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] cursor-pointer ${btnStyle}`}
                        >
                          <span className="flex items-center gap-3">
                            <span className="w-7 h-7 rounded-lg bg-slate-700/50 flex items-center justify-center text-xs font-bold text-slate-300">
                              {opt.code}
                            </span>
                            {opt.name}
                          </span>
                          {isAnswered && isRealAnswer && (
                            <CheckCircle2 className="w-5 h-5 text-emerald-400 animate-game-pop" />
                          )}
                          {isAnswered && isSelected && !isRealAnswer && (
                            <XCircle className="w-5 h-5 text-rose-400 animate-game-pop" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <form onSubmit={handleTextSubmit} className="space-y-3">
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        ref={inputRef}
                        type="text"
                        value={typedAnswer}
                        onChange={(e) => setTypedAnswer(e.target.value)}
                        placeholder="Type country name..."
                        disabled={isAnswered}
                        className="w-full pl-11 pr-4 py-3 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-medium text-sm"
                      />
                    </div>
                    {!isAnswered && (
                      <button
                        type="submit"
                        disabled={!typedAnswer.trim()}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold rounded-xl transition-all shadow-md shadow-emerald-600/30 text-sm cursor-pointer"
                      >
                        Submit Guess
                      </button>
                    )}
                  </form>
                )}
              </div>

              {isAnswered && (
                <GamePop className="pt-3 border-t border-slate-800 space-y-2.5 shrink-0">
                  <div
                    className={`p-3 rounded-xl border flex items-center gap-3 ${
                      isCorrect
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        : "bg-rose-500/10 border-rose-500/30 text-rose-300"
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                    )}
                    <div className="text-xs">
                      <span className="font-bold block">
                        {isCorrect ? "Correct Identification!" : "Incorrect Guess!"}
                      </span>
                      <span>
                        The country was <strong className="text-white">{currentCountry.name}</strong>{" "}
                        {currentCountry.flag}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 text-sm cursor-pointer"
                  >
                    <span>{currentIndex + 1 >= 10 ? "Finish Challenge" : "Next Country"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </GamePop>
              )}
            </GameShake>
          </div>
        </div>
      )}
    </div>
  );
}
