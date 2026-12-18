"use client";

export interface LocalPlaySession {
  slug: string;
  title: string;
  category: string;
  playedAt: number; // ms epoch
  durationSec: number;
}

export interface PlayJourneySummary {
  totalGamesPlayed: number;
  totalMinutes: number;
  favoriteGameTitle: string | null;
  favoriteCategory: string | null;
  weeklyActivity: Array<{
    dateKey: string;
    dayLabel: string;
    minutes: number;
    sessions: number;
  }>;
  categoryDistribution: Array<{
    category: string;
    count: number;
    color: string;
  }>;
  streakDays: number;
  heatmap: Array<{
    dateKey: string;
    dayLabel: string;
    sessions: number;
    completed: boolean;
  }>;
}

const HISTORY_KEY = "bored.play_history.v1";
const RECENT_SEARCHES_KEY = "bored.recent_searches.v1";
const LAST_GAME_KEY = "bored_last_game";
const MAX_HISTORY_ENTRIES = 120;

const CATEGORY_COLORS: Record<string, string> = {
  Arcade: "#22D3EE",
  Puzzle: "#8B5CF6",
  Word: "#38BDF8",
  Quiz: "#FBBF24",
  Strategy: "#818CF8",
  Multiplayer: "#B8F13B",
  Creative: "#FB7185",
};

function toDateKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function readPlayHistory(): LocalPlaySession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordGameSession(entry: LocalPlaySession): void {
  if (typeof window === "undefined") return;
  try {
    const list = readPlayHistory();
    const updated = [entry, ...list].slice(0, MAX_HISTORY_ENTRIES);
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    window.localStorage.setItem(
      LAST_GAME_KEY,
      JSON.stringify({
        slug: entry.slug,
        title: entry.title,
        category: entry.category,
        playedAt: entry.playedAt,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function updateLatestSessionDuration(slug: string, playedAt: number, durationSec: number): void {
  if (typeof window === "undefined" || durationSec < 3) return;
  try {
    const list = readPlayHistory();
    const idx = list.findIndex((item) => item.slug === slug && item.playedAt === playedAt);
    if (idx === -1) return;
    list[idx] = { ...list[idx], durationSec: Math.max(list[idx].durationSec, durationSec) };
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
  } catch {}
}

export function readRecentGameSlugs(): string[] {
  const list = readPlayHistory();
  const seen = new Set<string>();
  const slugs: string[] = [];
  for (const item of list) {
    if (!seen.has(item.slug)) {
      seen.add(item.slug);
      slugs.push(item.slug);
    }
    if (slugs.length >= 6) break;
  }
  return slugs;
}

export function readLastPlayedGame(): { slug: string; title: string; playedAt?: number } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LAST_GAME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.slug ? parsed : null;
  } catch {
    return null;
  }
}

export function readRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function saveRecentSearch(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed || typeof window === "undefined") return readRecentSearches();
  try {
    const prev = readRecentSearches().filter(
      (q) => q.toLowerCase() !== trimmed.toLowerCase()
    );
    const next = [trimmed, ...prev].slice(0, 6);
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function buildPlayJourneySummary(nowMs = Date.now()): PlayJourneySummary {
  const list = readPlayHistory();
  const byDate = new Map<string, { minutes: number; sessions: number }>();
  const gameCounts = new Map<string, { title: string; count: number }>();
  const catCounts = new Map<string, number>();

  let totalSec = 0;
  for (const s of list) {
    totalSec += Math.max(20, s.durationSec || 60);
    const dateKey = toDateKey(s.playedAt);
    const cur = byDate.get(dateKey) ?? { minutes: 0, sessions: 0 };
    cur.sessions += 1;
    cur.minutes += Math.max(1, Math.round((s.durationSec || 60) / 60));
    byDate.set(dateKey, cur);

    const gCur = gameCounts.get(s.slug) ?? { title: s.title, count: 0 };
    gCur.count += 1;
    gameCounts.set(s.slug, gCur);

    const catLabel = s.category || "Arcade";
    catCounts.set(catLabel, (catCounts.get(catLabel) ?? 0) + 1);
  }

  const weeklyActivity: PlayJourneySummary["weeklyActivity"] = [];
  const heatmap: PlayJourneySummary["heatmap"] = [];
  const dayFormatter = new Intl.DateTimeFormat("en-US", { weekday: "short" });

  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(nowMs - offset * 86400_000);
    const key = toDateKey(d.getTime());
    const dayLabel = dayFormatter.format(d);
    const stats = byDate.get(key) ?? { minutes: 0, sessions: 0 };
    weeklyActivity.push({
      dateKey: key,
      dayLabel,
      minutes: stats.minutes,
      sessions: stats.sessions,
    });
    heatmap.push({
      dateKey: key,
      dayLabel,
      sessions: stats.sessions,
      completed: stats.sessions > 0,
    });
  }

  // Consecutive days ending today or yesterday
  let streakDays = 0;
  for (let offset = 0; offset < 30; offset += 1) {
    const key = toDateKey(nowMs - offset * 86400_000);
    if ((byDate.get(key)?.sessions ?? 0) > 0) {
      streakDays += 1;
    } else if (offset === 0) {
      continue; // Today hasn't ended yet
    } else {
      break;
    }
  }

  let favoriteGameTitle: string | null = null;
  let maxGameCount = 0;
  for (const g of gameCounts.values()) {
    if (g.count > maxGameCount) {
      maxGameCount = g.count;
      favoriteGameTitle = g.title;
    }
  }

  const categoryDistribution = Array.from(catCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([category, count]) => ({
      category,
      count,
      color: CATEGORY_COLORS[category] ?? "#94A3B8",
    }));

  return {
    totalGamesPlayed: list.length,
    totalMinutes: Math.round(totalSec / 60),
    favoriteGameTitle,
    favoriteCategory: categoryDistribution[0]?.category ?? null,
    weeklyActivity,
    categoryDistribution,
    streakDays,
    heatmap,
  };
}
