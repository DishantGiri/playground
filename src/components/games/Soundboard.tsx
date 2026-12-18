"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { celebrateConfetti } from "@/lib/clientGameUtils";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CloudRain,
  Coins,
  Disc,
  Drum,
  Gift,
  Keyboard,
  Loader2,
  Megaphone,
  Music,
  RefreshCw,
  Repeat,
  Rocket,
  Search,
  Smile,
  Sparkles,
  Square,
  Trophy,
  Volume2,
  VolumeX,
  Waves,
  X,
  Zap,
  Radio,
} from "lucide-react";
import { RewardedAdModal } from "@/components/ads/RewardedAdModal";
import {
  MAX_CONCURRENT_VOICES,
  SOUNDBOARD_CATEGORIES,
  SOUNDBOARD_SOUNDS,
  type SoundAccent,
  type SoundCategory,
  type SoundIconName,
  type SoundPadConfig,
  filterSoundsByCategory,
  findSoundByShortcut,
} from "@/lib/games/soundboard";
import {
  SoundboardAudioEngine,
  type SoundboardSnapshot,
} from "@/lib/games/soundboardEngine";
import { createRunResultId, submitGameResultOnce } from "@/lib/submitGameResult";

const ACCENT_STYLES: Record<
  SoundAccent,
  {
    iconBg: string;
    activeBorder: string;
    activeBg: string;
    badge: string;
    barColor: string;
  }
> = {
  rose: {
    iconBg: "bg-rose-500/15 text-rose-500 border-rose-500/30",
    activeBorder: "border-rose-500 ring-2 ring-rose-500/35",
    activeBg: "bg-rose-500/10",
    badge: "text-rose-500",
    barColor: "bg-rose-500",
  },
  orange: {
    iconBg: "bg-orange-500/15 text-orange-500 border-orange-500/30",
    activeBorder: "border-orange-500 ring-2 ring-orange-500/35",
    activeBg: "bg-orange-500/10",
    badge: "text-orange-500",
    barColor: "bg-orange-500",
  },
  amber: {
    iconBg: "bg-amber-500/15 text-amber-500 border-amber-500/30",
    activeBorder: "border-amber-500 ring-2 ring-amber-500/35",
    activeBg: "bg-amber-500/10",
    badge: "text-amber-500",
    barColor: "bg-amber-500",
  },
  emerald: {
    iconBg: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
    activeBorder: "border-emerald-500 ring-2 ring-emerald-500/35",
    activeBg: "bg-emerald-500/10",
    badge: "text-emerald-500",
    barColor: "bg-emerald-500",
  },
  cyan: {
    iconBg: "bg-cyan-500/15 text-cyan-500 border-cyan-500/30",
    activeBorder: "border-cyan-500 ring-2 ring-cyan-500/35",
    activeBg: "bg-cyan-500/10",
    badge: "text-cyan-500",
    barColor: "bg-cyan-500",
  },
  violet: {
    iconBg: "bg-violet-500/15 text-violet-500 border-violet-500/30",
    activeBorder: "border-violet-500 ring-2 ring-violet-500/35",
    activeBg: "bg-violet-500/10",
    badge: "text-violet-500",
    barColor: "bg-violet-500",
  },
  fuchsia: {
    iconBg: "bg-fuchsia-500/15 text-fuchsia-500 border-fuchsia-500/30",
    activeBorder: "border-fuchsia-500 ring-2 ring-fuchsia-500/35",
    activeBg: "bg-fuchsia-500/10",
    badge: "text-fuchsia-500",
    barColor: "bg-fuchsia-500",
  },
  sky: {
    iconBg: "bg-sky-500/15 text-sky-500 border-sky-500/30",
    activeBorder: "border-sky-500 ring-2 ring-sky-500/35",
    activeBg: "bg-sky-500/10",
    badge: "text-sky-500",
    barColor: "bg-sky-500",
  },
};

function SoundPadIcon({ name, className }: { name: SoundIconName; className?: string }) {
  switch (name) {
    case "drum":
      return <Drum className={className} aria-hidden="true" />;
    case "disc":
      return <Disc className={className} aria-hidden="true" />;
    case "sparkles":
      return <Sparkles className={className} aria-hidden="true" />;
    case "zap":
      return <Zap className={className} aria-hidden="true" />;
    case "music":
      return <Music className={className} aria-hidden="true" />;
    case "waves":
      return <Waves className={className} aria-hidden="true" />;
    case "radio":
      return <Radio className={className} aria-hidden="true" />;
    case "coins":
      return <Coins className={className} aria-hidden="true" />;
    case "rocket":
      return <Rocket className={className} aria-hidden="true" />;
    case "megaphone":
      return <Megaphone className={className} aria-hidden="true" />;
    case "bell":
      return <Bell className={className} aria-hidden="true" />;
    case "smile":
      return <Smile className={className} aria-hidden="true" />;
    case "trophy":
      return <Trophy className={className} aria-hidden="true" />;
    case "cloud-rain":
      return <CloudRain className={className} aria-hidden="true" />;
  }
}

function createInitialSnapshot(sounds: SoundPadConfig[]): SoundboardSnapshot {
  const loadStatuses: Record<string, "loading" | "ready" | "error"> = {};
  const playingCounts: Record<string, number> = {};
  const loopingIds: Record<string, boolean> = {};
  const volumes: Record<string, number> = {};

  for (const s of sounds) {
    loadStatuses[s.id] = "loading";
    playingCounts[s.id] = 0;
    loopingIds[s.id] = false;
    volumes[s.id] = s.defaultVolume;
  }

  return {
    loadStatuses,
    errorMessages: {},
    playingCounts,
    loopingIds,
    volumes,
    masterVolume: 0.85,
    muted: false,
    totalActiveVoices: 0,
    readyCount: 0,
    errorCount: 0,
    totalCount: sounds.length,
    lastPlayedId: null,
    lastNotice: null,
  };
}

export function Soundboard({ activitySlug = "soundboard" }: { activitySlug?: string }) {
  const engineRef = useRef<SoundboardAudioEngine | null>(null);
  const [snapshot, setSnapshot] = useState<SoundboardSnapshot>(() =>
    createInitialSnapshot(SOUNDBOARD_SOUNDS)
  );
  const [selectedCategory, setSelectedCategory] = useState<"all" | SoundCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [triggeredIds, setTriggeredIds] = useState<string[]>([]);
  const [earnedXp, setEarnedXp] = useState(0);
  const [showRewardedAd, setShowRewardedAd] = useState(false);

  const xpAwardedRef = useRef(false);

  // Initialize and dispose Howler engine cleanly across mounts
  useEffect(() => {
    const engine = new SoundboardAudioEngine(SOUNDBOARD_SOUNDS, {
      maxVoices: MAX_CONCURRENT_VOICES,
      initialMasterVolume: 0.85,
      initialMuted: false,
    });
    engineRef.current = engine;

    const unsubscribe = engine.subscribe((next) => {
      setSnapshot(next);
    });
    engine.init();

    return () => {
      unsubscribe();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const recordInteractionXp = useCallback(
    (soundId: string) => {
      setTriggeredIds((prev) => {
        if (prev.includes(soundId)) return prev;
        const next = [...prev, soundId];
        if (next.length === 6 && !xpAwardedRef.current) {
          xpAwardedRef.current = true;
          void celebrateConfetti({ particleCount: 40, spread: 55, origin: { y: 0.7 } });
          void submitGameResultOnce({
            activitySlug,
            score: 80,
            moves: next.length,
            resultId: createRunResultId(activitySlug),
          }).then((res) => {
            if (res?.pointsEarned) {
              setEarnedXp((xp) => xp + res.pointsEarned);
            }
          });
        }
        return next;
      });
    },
    [activitySlug]
  );

  const handlePlayPad = useCallback(
    (soundId: string) => {
      const engine = engineRef.current;
      if (!engine) return;
      const started = engine.playSound(soundId);
      if (started) {
        recordInteractionXp(soundId);
      }
    },
    [recordInteractionXp]
  );

  const handleStopPad = useCallback((soundId: string) => {
    engineRef.current?.stopSound(soundId);
  }, []);

  const handleStopAll = useCallback(() => {
    engineRef.current?.stopAll();
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  const handleMasterVolume = useCallback((nextVal: number) => {
    engineRef.current?.setMasterVolume(nextVal);
  }, []);

  const handlePadVolume = useCallback((soundId: string, nextVal: number) => {
    engineRef.current?.setSoundVolume(soundId, nextVal);
  }, []);

  const handleToggleLoop = useCallback((soundId: string) => {
    engineRef.current?.toggleLoop(soundId);
  }, []);

  const handleRetrySound = useCallback((soundId: string) => {
    engineRef.current?.retrySound(soundId);
  }, []);

  const handleRetryAllFailed = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    for (const [id, status] of Object.entries(snapshot.loadStatuses)) {
      if (status === "error") {
        engine.retrySound(id);
      }
    }
  }, [snapshot.loadStatuses]);

  // Global keyboard shortcuts (1-4, Q-R, A-F, Z-V, M = Mute, Escape = Stop All)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        handleStopAll();
        return;
      }

      if (event.key.toLowerCase() === "m") {
        event.preventDefault();
        handleToggleMute();
        return;
      }

      const matched = findSoundByShortcut(SOUNDBOARD_SOUNDS, event.key);
      if (matched) {
        event.preventDefault();
        handlePlayPad(matched.id);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handlePlayPad, handleStopAll, handleToggleMute]);

  const visibleSounds = useMemo(
    () => filterSoundsByCategory(SOUNDBOARD_SOUNDS, selectedCategory, searchQuery),
    [searchQuery, selectedCategory]
  );

  const isInitialLoading = snapshot.readyCount === 0 && snapshot.errorCount === 0;
  const masterPercent = Math.round(snapshot.masterVolume * 100);
  const playingSoundNames = useMemo(
    () =>
      SOUNDBOARD_SOUNDS.filter((s) => (snapshot.playingCounts[s.id] ?? 0) > 0).map(
        (s) => s.name
      ),
    [snapshot.playingCounts]
  );

  return (
    <div className="w-full max-w-5xl mx-auto space-y-5">
      {/* Master Control Console */}
      <section
        aria-label="Master soundboard controls"
        className="rounded-3xl bg-card border border-border p-4 sm:p-5 shadow-sm space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Status & Active Voices */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-primary/15 text-primary border border-primary/30">
              <Music className="w-3.5 h-3.5" aria-hidden="true" />
              Howler Studio
            </span>

            <span
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${
                snapshot.totalActiveVoices > 0
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30"
                  : "bg-muted/60 text-muted-foreground border-border"
              }`}
            >
              {isInitialLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>
                    Loading sounds ({snapshot.readyCount}/{snapshot.totalCount})
                  </span>
                </>
              ) : snapshot.totalActiveVoices > 0 ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>
                    Playing ({snapshot.totalActiveVoices}/{MAX_CONCURRENT_VOICES} voices)
                  </span>
                </>
              ) : (
                <span>
                  {snapshot.readyCount}/{snapshot.totalCount} sounds ready
                </span>
              )}
            </span>

            {earnedXp > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30">
                <Sparkles className="w-3 h-3" aria-hidden="true" />+{earnedXp} XP
              </span>
            )}
          </div>

          {/* Master Volume, Mute, Stop All */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-muted/50 border border-border">
              <label
                htmlFor="master-volume-slider"
                className="text-xs font-bold text-muted-foreground flex items-center gap-1.5 cursor-pointer"
              >
                {snapshot.muted ? (
                  <VolumeX className="w-4 h-4 text-rose-500" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4 text-primary" aria-hidden="true" />
                )}
                <span>Master</span>
              </label>
              <input
                id="master-volume-slider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={masterPercent}
                onChange={(e) => handleMasterVolume(Number(e.target.value) / 100)}
                aria-label={`Master volume ${masterPercent}%`}
                className="w-24 sm:w-28 accent-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
              />
              <span className="text-xs font-mono font-bold text-foreground w-9 text-right">
                {snapshot.muted ? "MUTE" : `${masterPercent}%`}
              </span>
            </div>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-pressed={snapshot.muted}
              aria-label={snapshot.muted ? "Unmute all sounds (M)" : "Mute all sounds (M)"}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                snapshot.muted
                  ? "bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/40"
                  : "bg-muted/60 text-foreground border-border hover:bg-muted"
              }`}
            >
              {snapshot.muted ? (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{snapshot.muted ? "Unmute" : "Mute"}</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded bg-background/70 border border-border">
                M
              </kbd>
            </button>

            <button
              type="button"
              onClick={handleStopAll}
              disabled={snapshot.totalActiveVoices === 0}
              aria-label="Stop all playing sounds (Escape)"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-black bg-rose-600 hover:bg-rose-700 disabled:opacity-45 disabled:cursor-not-allowed text-white transition-all shadow-sm active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
            >
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Stop All</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded bg-rose-800/70 text-rose-100">
                ESC
              </kbd>
            </button>
          </div>
        </div>

        {/* Currently Playing Live Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold text-muted-foreground uppercase text-[10px] tracking-wider shrink-0">
              Now Playing:
            </span>
            {playingSoundNames.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {playingSoundNames.map((name) => (
                  <span
                    key={name}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                  >
                    {name}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-muted-foreground">
                Tap any pad or press its keyboard shortcut to jam (layer up to {MAX_CONCURRENT_VOICES} sounds)
              </span>
            )}
          </div>

          <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-muted-foreground font-medium shrink-0">
            <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
            Keys 1–4, Q–R, A–F, Z–V
          </span>
        </div>
      </section>

      {/* Non-crashing Audio Error / Polyphony Notice Banner */}
      {(snapshot.lastNotice || snapshot.errorCount > 0) && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/35 text-xs"
        >
          <div className="flex items-start sm:items-center gap-2.5 text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>
              {snapshot.lastNotice ??
                `${snapshot.errorCount} audio file(s) failed to load from public/sounds/. Check filenames or retry below.`}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {snapshot.errorCount > 0 && (
              <button
                type="button"
                onClick={handleRetryAllFailed}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-900 dark:text-amber-100 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                Retry Failed
              </button>
            )}
            {snapshot.lastNotice && (
              <button
                type="button"
                onClick={() => engineRef.current?.clearNotice()}
                aria-label="Dismiss audio notice"
                className="p-1.5 rounded-xl hover:bg-amber-500/20 text-amber-800 dark:text-amber-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Category Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Sound categories"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none"
        >
          {SOUNDBOARD_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-muted/60"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-56">
          <Search
            className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter sounds or key..."
            aria-label="Filter sounds by name, category, or shortcut"
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-card border border-border text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </div>
      </div>

      {/* Soundboard Grid or Empty State */}
      {visibleSounds.length === 0 ? (
        <div className="p-10 rounded-3xl bg-card border border-border text-center space-y-3">
          <Music className="w-9 h-9 text-muted-foreground mx-auto opacity-60" aria-hidden="true" />
          <h3 className="text-base font-black text-foreground">No matching sounds</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            No sound pads matched your current filter or search query. Clear your filters to show all {SOUNDBOARD_SOUNDS.length} sound pads.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setSearchQuery("");
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:opacity-90 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {visibleSounds.map((pad) => {
            const accent = ACCENT_STYLES[pad.accent];
            const loadStatus = snapshot.loadStatuses[pad.id] ?? "loading";
            const playingCount = snapshot.playingCounts[pad.id] ?? 0;
            const isPlaying = playingCount > 0;
            const isLooping = Boolean(snapshot.loopingIds[pad.id]);
            const padVol = snapshot.volumes[pad.id] ?? pad.defaultVolume;
            const padPercent = Math.round(padVol * 100);
            const padError = snapshot.errorMessages[pad.id];

            return (
              <div
                key={pad.id}
                className={`rounded-2xl border p-3.5 transition-all flex flex-col justify-between gap-3 ${
                  isPlaying
                    ? `${accent.activeBg} ${accent.activeBorder} shadow-md`
                    : loadStatus === "error"
                    ? "bg-card border-rose-500/40"
                    : "bg-card border-border hover:border-primary/40 shadow-xs"
                }`}
              >
                {/* Primary Clickable / Tappable Sound Pad Trigger */}
                <button
                  type="button"
                  onClick={() => handlePlayPad(pad.id)}
                  aria-label={`Play ${pad.name} (${pad.category}, shortcut ${pad.shortcut})${
                    isPlaying ? ", currently playing" : ""
                  }`}
                  className="text-left w-full rounded-xl p-1 -m-1 transition-transform active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${accent.iconBg}`}
                    >
                      <SoundPadIcon name={pad.iconName} className="w-5 h-5" />
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isPlaying && (
                        <span
                          aria-hidden="true"
                          className="inline-flex items-end gap-0.5 h-3.5 px-1.5 py-0.5 rounded-md bg-emerald-500/15"
                        >
                          <span className={`w-0.5 h-2 rounded-full animate-bounce ${accent.barColor}`} />
                          <span className={`w-0.5 h-3 rounded-full animate-pulse ${accent.barColor}`} />
                          <span className={`w-0.5 h-1.5 rounded-full animate-bounce ${accent.barColor}`} />
                        </span>
                      )}

                      <kbd
                        title={`Keyboard shortcut: ${pad.shortcut}`}
                        className="px-2 py-0.5 rounded-lg text-[11px] font-mono font-black bg-muted text-foreground border border-border"
                      >
                        {pad.shortcut}
                      </kbd>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-black text-sm text-foreground truncate">
                        {pad.name}
                      </h3>
                      <span
                        className={`text-[10px] uppercase font-bold tracking-wider ${accent.badge}`}
                      >
                        {pad.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground line-clamp-1">
                      {pad.description}
                    </p>
                  </div>
                </button>

                {/* Status / Error Pill if loading or errored */}
                {loadStatus === "error" && (
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-600 dark:text-rose-300">
                    <span className="truncate" title={padError}>
                      Missing or unsupported file
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRetrySound(pad.id)}
                      className="font-bold underline shrink-0 cursor-pointer hover:text-rose-500"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {/* Per-Sound Controls: Volume Slider, Loop Toggle, Stop */}
                <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <Volume2
                      className="w-3.5 h-3.5 text-muted-foreground shrink-0"
                      aria-hidden="true"
                    />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={padPercent}
                      onChange={(e) =>
                        handlePadVolume(pad.id, Number(e.target.value) / 100)
                      }
                      aria-label={`${pad.name} volume ${padPercent}%`}
                      className="w-full accent-primary cursor-pointer h-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                    />
                    <span className="text-[10px] font-mono font-bold text-muted-foreground w-7 text-right shrink-0">
                      {padPercent}%
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleLoop(pad.id)}
                      aria-pressed={isLooping}
                      aria-label={`Toggle loop for ${pad.name}`}
                      title={isLooping ? "Loop enabled" : "Enable loop"}
                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isLooping
                          ? "bg-primary/20 border-primary/50 text-primary"
                          : "bg-muted/50 border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Repeat className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    {isPlaying && (
                      <button
                        type="button"
                        onClick={() => handleStopPad(pad.id)}
                        aria-label={`Stop ${pad.name}`}
                        title="Stop sound"
                        className="p-1.5 rounded-lg border bg-rose-500/15 border-rose-500/40 text-rose-500 hover:bg-rose-500/25 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer XP & Explore */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-card border border-border shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowRewardedAd(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-amber-800 dark:text-amber-200 bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/25 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <Gift className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>Claim +50 Bonus XP</span>
          </button>

          <span className="text-[11px] font-semibold text-muted-foreground">
            {triggeredIds.length >= 6
              ? "Session XP unlocked!"
              : `Trigger ${Math.max(0, 6 - triggeredIds.length)} more pads to earn XP`}
          </span>
        </div>

        <Link
          href="/explore"
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-primary-foreground bg-primary hover:opacity-90 transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span>Explore More</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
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
