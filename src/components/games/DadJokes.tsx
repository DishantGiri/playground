"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Gift,
  RefreshCw,
  Shuffle,
  Smile,
  Sparkles,
  Wifi,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { RewardedAdModal } from "@/components/ads/RewardedAdModal";
import { GamePop, ScorePulse } from "@/components/game/GameMotion";
import { sound } from "@/lib/audio";
import {
  CURATED_DAD_JOKES,
  type JokeBatchResponse,
  type JokeFeedSource,
  type JokeProvider,
  type NormalizedJoke,
} from "@/lib/dadJokes";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";
import { cachedFetchJson, celebrateConfetti } from "@/lib/clientGameUtils";

const INITIAL_DAD_SEED: NormalizedJoke[] = CURATED_DAD_JOKES.filter(
  (j) => j.category === "DAD"
).slice(0, 10);

const SOURCE_OPTIONS: Array<{
  value: JokeFeedSource;
  label: string;
  badge: string;
}> = [
  {
    value: "dadjoke",
    label: "Dad Jokes Only",
    badge: "icanhazdadjoke.com",
  },
  {
    value: "official",
    label: "Official Joke Batch (10)",
    badge: "Official Joke API",
  },
  {
    value: "curated",
    label: "Curated Classics",
    badge: "Bored? Archive",
  },
];

const CURATED_CATEGORIES = [
  { label: "All", value: "ALL" },
  { label: "Classic Dad", value: "DAD" },
  { label: "Tech & Code", value: "TECH" },
  { label: "Science", value: "SCIENCE" },
  { label: "Puns", value: "PUN" },
  { label: "Gaming", value: "GAMING" },
  { label: "Workplace", value: "WORK" },
] as const;

function formatProviderLabel(provider: JokeProvider, fallback: boolean): string {
  if (fallback) return "Offline Fallback";
  if (provider === "icanhazdadjoke") return "icanhazdadjoke API";
  if (provider === "official-joke-api") return "Official Joke API";
  return "Curated Archive";
}

export function DadJokes({ activitySlug = "dad-jokes" }: { activitySlug?: string }) {
  const [feedSource, setFeedSource] = useState<JokeFeedSource>("dadjoke");
  const [curatedCategory, setCuratedCategory] = useState<string>("ALL");
  const [queue, setQueue] = useState<NormalizedJoke[]>(INITIAL_DAD_SEED);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [provider, setProvider] = useState<JokeProvider>("curated");
  const [isFallback, setIsFallback] = useState<boolean>(false);
  const [isLoadingBatch, setIsLoadingBatch] = useState<boolean>(false);
  const [batchCount, setBatchCount] = useState<number>(1);
  const [revealed, setRevealed] = useState<boolean>(false);
  const [seenIds, setSeenIds] = useState<string[]>(() =>
    INITIAL_DAD_SEED[0] ? [INITIAL_DAD_SEED[0].id] : []
  );
  const [earnedXp, setEarnedXp] = useState<number>(0);
  const [showRewardedAd, setShowRewardedAd] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [reactions, setReactions] = useState<{ laugh: number; groan: number; dead: number }>({
    laugh: 12,
    groan: 4,
    dead: 8,
  });
  const [activeReaction, setActiveReaction] = useState<string | null>(null);

  const prefetchedNextRef = useRef<JokeBatchResponse | null>(null);
  const isFetchingRef = useRef<boolean>(false);
  const activeFeedRef = useRef<JokeFeedSource>("dadjoke");
  const currentIndexRef = useRef<number>(0);
  const rewardedIdsRef = useRef<Set<string>>(new Set());
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  const filteredCurated =
    curatedCategory === "ALL"
      ? CURATED_DAD_JOKES
      : CURATED_DAD_JOKES.filter((j) => j.category === curatedCategory);

  const activePool = feedSource === "curated" ? filteredCurated : queue;
  const safeIndex = activePool.length > 0 ? currentIndex % activePool.length : 0;
  const joke = activePool[safeIndex] ?? CURATED_DAD_JOKES[0];

  const requestBatch = useCallback(
    async (source: JokeFeedSource, excludeIds: string[] = []): Promise<JokeBatchResponse | null> => {
      try {
        const params = new URLSearchParams({ source });
        if (excludeIds.length > 0) {
          params.set("exclude", excludeIds.slice(-60).join(","));
        }
        const res = await fetch(`/api/jokes?${params.toString()}`, { cache: "no-store" });
        if (!res.ok) return null;
        const data = (await res.json()) as JokeBatchResponse;
        if (!Array.isArray(data.jokes) || data.jokes.length === 0) return null;
        return data;
      } catch {
        return null;
      }
    },
    []
  );

  // Load an initial batch of 10 jokes on mount and whenever live feed source changes
  useEffect(() => {
    activeFeedRef.current = feedSource;
    prefetchedNextRef.current = null;

    if (feedSource === "curated") {
      return;
    }

    let cancelled = false;
    isFetchingRef.current = true;

    const loader =
      feedSource === "dadjoke"
        ? cachedFetchJson<JokeBatchResponse>(
            "jokes_dadjoke_v1",
            "/api/jokes?source=dadjoke",
            10 * 60 * 1000
          )
        : requestBatch(feedSource);

    void loader.then((data) => {
      if (cancelled || activeFeedRef.current !== feedSource) return;
      isFetchingRef.current = false;
      setIsLoadingBatch(false);
      if (data) {
        if (feedSource !== "dadjoke" || currentIndexRef.current === 0) {
          setQueue(data.jokes);
          setCurrentIndex(0);
          setProvider(data.provider);
          setIsFallback(data.fallback);
          setBatchCount(1);
          setRevealed(false);
          setActiveReaction(null);
          setSeenIds((prev) =>
            data.jokes[0] && !prev.includes(data.jokes[0].id) ? [...prev, data.jokes[0].id] : prev
          );
        } else {
          prefetchedNextRef.current = data;
        }
      }
    });

    return () => {
      cancelled = true;
      isFetchingRef.current = false;
    };
  }, [feedSource, requestBatch]);

  // Silently prefetch the next batch of 10 jokes when near the end of the buffered batch
  useEffect(() => {
    if (feedSource === "curated") return;
    if (queue.length === 0) return;
    if (currentIndex < Math.max(0, queue.length - 3)) return;
    if (prefetchedNextRef.current || isFetchingRef.current) return;

    let cancelled = false;
    isFetchingRef.current = true;
    const exclude = queue.map((j) => j.id);

    void requestBatch(feedSource, exclude).then((data) => {
      isFetchingRef.current = false;
      if (cancelled || activeFeedRef.current !== feedSource) return;
      if (data) {
        prefetchedNextRef.current = data;
      }
    });

    return () => {
      cancelled = true;
    };
  }, [currentIndex, feedSource, queue, requestBatch]);

  const awardJokeXp = useCallback(
    async (jokeId: string, baseScore: number) => {
      if (rewardedIdsRef.current.has(jokeId)) return;
      rewardedIdsRef.current.add(jokeId);

      const res = await submitGameResultOnce({
        activitySlug,
        score: baseScore,
        resultId: createRunResultId(`${activitySlug}-${jokeId}`),
      });

      if (res?.pointsEarned) {
        setEarnedXp((prev) => prev + res.pointsEarned!);
      }
    },
    [activitySlug]
  );

  const handleReveal = useCallback(() => {
    if (revealed) return;
    sound.playSuccess();
    setRevealed(true);
    void celebrateConfetti({ particleCount: 35, spread: 50, origin: { y: 0.7 } });
    void awardJokeXp(joke.id, 30);
  }, [awardJokeXp, joke.id, revealed]);

  const recordSeen = useCallback((id: string) => {
    setSeenIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const nextJoke = useCallback(async () => {
    sound.playClick();
    setRevealed(false);
    setActiveReaction(null);

    if (feedSource === "curated") {
      const nextIdx = (safeIndex + 1) % filteredCurated.length;
      setCurrentIndex(nextIdx);
      const nextItem = filteredCurated[nextIdx];
      if (nextItem) recordSeen(nextItem.id);
      return;
    }

    const nextIdx = currentIndex + 1;
    if (nextIdx < queue.length) {
      setCurrentIndex(nextIdx);
      const nextItem = queue[nextIdx];
      if (nextItem) {
        recordSeen(nextItem.id);
        if (!nextItem.punchline) {
          void awardJokeXp(nextItem.id, 20);
        }
      }
      return;
    }

    // End of current buffered batch: swap in prefetched batch or request a fresh batch of 10
    if (prefetchedNextRef.current) {
      const buffered = prefetchedNextRef.current;
      prefetchedNextRef.current = null;
      setQueue(buffered.jokes);
      setCurrentIndex(0);
      setProvider(buffered.provider);
      setIsFallback(buffered.fallback);
      setBatchCount((prev) => prev + 1);
      if (buffered.jokes[0]) recordSeen(buffered.jokes[0].id);
      return;
    }

    setIsLoadingBatch(true);
    const fresh = await requestBatch(
      feedSource,
      queue.map((j) => j.id)
    );
    setIsLoadingBatch(false);
    if (fresh && activeFeedRef.current === feedSource) {
      setQueue(fresh.jokes);
      setCurrentIndex(0);
      setProvider(fresh.provider);
      setIsFallback(fresh.fallback);
      setBatchCount((prev) => prev + 1);
      if (fresh.jokes[0]) recordSeen(fresh.jokes[0].id);
    } else {
      setCurrentIndex(0);
    }
  }, [
    awardJokeXp,
    currentIndex,
    feedSource,
    filteredCurated,
    queue,
    recordSeen,
    requestBatch,
    safeIndex,
  ]);

  const handleLoadNewBatch = async () => {
    if (feedSource === "curated") {
      handleShuffle();
      return;
    }
    sound.playClick();
    prefetchedNextRef.current = null;
    setIsLoadingBatch(true);
    setRevealed(false);
    setActiveReaction(null);
    const fresh = await requestBatch(
      feedSource,
      queue.map((j) => j.id)
    );
    setIsLoadingBatch(false);
    if (fresh) {
      setQueue(fresh.jokes);
      setCurrentIndex(0);
      setProvider(fresh.provider);
      setIsFallback(fresh.fallback);
      setBatchCount((prev) => prev + 1);
      if (fresh.jokes[0]) recordSeen(fresh.jokes[0].id);
    }
  };

  const handleShuffle = () => {
    sound.playClick();
    setRevealed(false);
    setActiveReaction(null);
    if (activePool.length <= 1) return;
    let randIdx = Math.floor(Math.random() * activePool.length);
    if (randIdx === safeIndex) {
      randIdx = (safeIndex + 1) % activePool.length;
    }
    setCurrentIndex(randIdx);
    const item = activePool[randIdx];
    if (item) recordSeen(item.id);
  };

  const handleReaction = (type: "laugh" | "groan" | "dead") => {
    sound.playSuccess();
    setActiveReaction(type);
    setReactions((prev) => ({
      ...prev,
      [type]: prev[type] + 1,
    }));
    void celebrateConfetti({
      particleCount: 20,
      spread: 40,
      origin: { y: 0.75 },
    });
    if (!joke.punchline) {
      void awardJokeXp(joke.id, 20);
    }
  };

  const copyToClipboard = () => {
    sound.playClick();
    const textToCopy = joke.punchline
      ? `"${joke.setup}" — ${joke.punchline}\n(via Bored? Arcade)`
      : `"${joke.setup}"\n(via Bored? Arcade)`;
    void navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  // Keyboard shortcuts: Right Arrow = Next Joke, Space = Reveal Punchline
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

      if (event.key === "ArrowRight") {
        event.preventDefault();
        void nextJoke();
      } else if (event.key === " " && joke.punchline && !revealed) {
        event.preventDefault();
        handleReveal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleReveal, joke.punchline, nextJoke, revealed]);

  const showPunchlineControls = Boolean(joke.punchline);
  const showReactionsAndShare = !showPunchlineControls || revealed;

  return (
    <div className="w-full max-w-xl mx-auto space-y-5">
      {/* Live Joke Source Selector */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {SOURCE_OPTIONS.map((opt) => {
          const isActive = feedSource === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                sound.playClick();
                if (opt.value === feedSource) return;
                if (opt.value === "curated") {
                  setIsLoadingBatch(false);
                  setProvider("curated");
                  setIsFallback(false);
                  setCurrentIndex(0);
                  setRevealed(false);
                  setActiveReaction(null);
                } else {
                  setIsLoadingBatch(true);
                }
                setFeedSource(opt.value);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border flex flex-col items-center sm:items-start ${
                isActive
                  ? "bg-violet-600 text-white border-violet-500 shadow-sm"
                  : "bg-card text-foreground border-border hover:bg-muted/60"
              }`}
            >
              <span>{opt.label}</span>
              <span
                className={`text-[10px] font-medium ${
                  isActive ? "text-violet-100" : "text-muted-foreground"
                }`}
              >
                {opt.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* Category Filter Tabs when browsing Curated Archive */}
      {feedSource === "curated" && (
        <div className="flex items-center justify-start sm:justify-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {CURATED_CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => {
                sound.playClick();
                setCuratedCategory(c.value);
                setCurrentIndex(0);
                setRevealed(false);
                setActiveReaction(null);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 border ${
                curatedCategory === c.value
                  ? "bg-amber-500 text-slate-950 border-amber-400 shadow-xs"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      {/* Main Joke Card */}
      <div className="p-6 sm:p-9 rounded-3xl bg-card border border-border shadow-sm text-center space-y-6 relative overflow-hidden">
        {/* Top Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-black tracking-wider text-amber-800 dark:text-amber-300 bg-amber-500/15 px-3 py-1 rounded-full border border-amber-500/30">
              {joke.category}
            </span>
            <span
              className={`text-[10px] font-bold px-2.5 py-1 rounded-full border inline-flex items-center gap-1 ${
                isFallback
                  ? "bg-orange-500/10 text-orange-600 dark:text-orange-300 border-orange-500/30"
                  : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
              }`}
            >
              {isFallback ? <WifiOff className="w-3 h-3" /> : <Wifi className="w-3 h-3" />}
              {formatProviderLabel(provider, isFallback)}
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
            {feedSource !== "curated" && (
              <span>
                Batch #{batchCount} · {safeIndex + 1}/{activePool.length}
              </span>
            )}
            <span>· Seen {seenIds.length}</span>
            {earnedXp > 0 && (
              <ScorePulse value={earnedXp} className="inline-flex items-center gap-1 font-black text-emerald-600 dark:text-emerald-400">
                <Sparkles className="w-3 h-3" />+{earnedXp} XP
              </ScorePulse>
            )}
          </div>
        </div>

        {/* Mascot Icon */}
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shadow-xs">
          <Smile className="w-7 h-7 text-amber-600 dark:text-amber-400" />
        </div>

        {/* Joke Setup / One-Liner */}
        <GamePop key={joke.id} className="space-y-3 min-h-[4rem] flex items-center justify-center">
          {isLoadingBatch ? (
            <p className="text-base font-bold text-muted-foreground animate-pulse">
              Loading fresh batch of 10 jokes...
            </p>
          ) : (
            <h3 className="text-xl sm:text-2xl font-black text-foreground leading-snug tracking-tight">
              &ldquo;{joke.setup}&rdquo;
            </h3>
          )}
        </GamePop>

        {/* Punchline Section (when joke has a two-part setup & punchline) */}
        {!isLoadingBatch && showPunchlineControls && !revealed && (
          <div className="pt-1">
            <button
              type="button"
              onClick={handleReveal}
              className="px-8 py-3.5 rounded-2xl font-black text-sm text-white bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 active:scale-95 transition-all shadow-md shadow-amber-500/25 cursor-pointer"
            >
              REVEAL PUNCHLINE
            </button>
          </div>
        )}

        {!isLoadingBatch && showPunchlineControls && revealed && (
          <div className="p-5 sm:p-6 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-lg sm:text-xl font-black text-amber-900 dark:text-amber-200 animate-in fade-in zoom-in-95">
            {joke.punchline}
          </div>
        )}

        {/* Reaction Bar */}
        {!isLoadingBatch && showReactionsAndShare && (
          <div className="space-y-2 pt-1 animate-in fade-in">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
              How bad was it? Rate this joke:
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => handleReaction("laugh")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeReaction === "laugh"
                    ? "bg-amber-500/20 border-amber-500/50 text-amber-800 dark:text-amber-200 scale-105"
                    : "bg-muted/60 border-border text-foreground hover:bg-muted"
                }`}
              >
                <span aria-hidden="true">😂</span>
                <span>Hilarious ({reactions.laugh})</span>
              </button>

              <button
                type="button"
                onClick={() => handleReaction("groan")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeReaction === "groan"
                    ? "bg-orange-500/20 border-orange-500/50 text-orange-800 dark:text-orange-200 scale-105"
                    : "bg-muted/60 border-border text-foreground hover:bg-muted"
                }`}
              >
                <span aria-hidden="true">🤦</span>
                <span>Groan ({reactions.groan})</span>
              </button>

              <button
                type="button"
                onClick={() => handleReaction("dead")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeReaction === "dead"
                    ? "bg-violet-500/20 border-violet-500/50 text-violet-800 dark:text-violet-200 scale-105"
                    : "bg-muted/60 border-border text-foreground hover:bg-muted"
                }`}
              >
                <span aria-hidden="true">💀</span>
                <span>Dead ({reactions.dead})</span>
              </button>
            </div>
          </div>
        )}

        {/* Always-Accessible Primary Actions: Next Joke, New Batch / Shuffle, Copy */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            disabled={isLoadingBatch}
            onClick={() => void nextJoke()}
            className="px-6 py-3 rounded-xl font-black text-xs sm:text-sm text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 active:scale-95 transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-violet-500/20"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingBatch ? "animate-spin" : ""}`} />
            <span>Next Joke</span>
          </button>

          <button
            type="button"
            onClick={copyToClipboard}
            className="px-4 py-3 rounded-xl font-bold text-xs bg-muted hover:bg-muted/80 text-foreground transition-colors flex items-center gap-1.5 cursor-pointer border border-border"
            title="Copy joke text"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-500" />
            ) : (
              <Copy className="w-4 h-4 text-muted-foreground" />
            )}
            <span>{copied ? "Copied!" : "Share"}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-xs font-bold text-muted-foreground">
          <button
            type="button"
            onClick={handleShuffle}
            className="hover:text-violet-500 flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Shuffle batch</span>
          </button>

          {feedSource !== "curated" && (
            <button
              type="button"
              disabled={isLoadingBatch}
              onClick={() => void handleLoadNewBatch()}
              className="hover:text-amber-500 flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Fetch 10 fresh jokes</span>
            </button>
          )}
        </div>
      </div>

      {/* Footer XP & Next Activity */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-card border border-border shadow-sm">
        <button
          type="button"
          onClick={() => setShowRewardedAd(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-amber-800 dark:text-amber-200 bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/25 transition-all cursor-pointer"
        >
          <Gift className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span>Claim +50 Bonus XP</span>
        </button>

        <Link
          href="/explore"
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 transition-all shadow-sm"
        >
          <span>DO ANOTHER ACTIVITY</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <RewardedAdModal
        isOpen={showRewardedAd}
        onClose={() => setShowRewardedAd(false)}
        onRewardClaimed={(bonus) => setEarnedXp((prev) => prev + bonus)}
      />
    </div>
  );
}
