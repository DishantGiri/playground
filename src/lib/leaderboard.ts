import { calculateLevel } from "./gamification";

export type LeaderboardPeriod = "global" | "weekly" | "monthly";

export interface RawPlayerStat {
  id: string;
  name: string;
  image: string | null;
  points: number; // Points for the active period/filter
  totalPoints: number; // User cumulative lifetime XP
  level: number;
  streak: number;
  createdAt?: Date;
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  name: string;
  image: string | null;
  points: number;
  totalPoints: number;
  level: number;
  currentLevelXp: number;
  xpUntilNextLevel: number;
  progressPercent: number;
  streak: number;
  isCurrentUser: boolean;
  rankChange: number | null;
  xpToNextRank: number | null;
  nextRankNumber: number | null;
}

export interface UnrankedPlayerInfo {
  id: string;
  name: string;
  image: string | null;
  totalPoints: number;
  level: number;
  currentLevelXp: number;
  xpUntilNextLevel: number;
  progressPercent: number;
  streak: number;
}

/**
 * Computes UTC boundaries for global, weekly (Monday 00:00 UTC), and monthly (1st 00:00 UTC) leaderboards.
 */
export function getPeriodBounds(
  period: LeaderboardPeriod,
  now: Date = new Date()
): { start: Date | null; resetsAt: string | null } {
  if (period === "weekly") {
    const day = now.getUTCDay(); // 0 = Sun, 1 = Mon, ...
    const diffToMonday = day === 0 ? 6 : day - 1;
    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diffToMonday, 0, 0, 0, 0)
    );
    const nextMonday = new Date(start);
    nextMonday.setUTCDate(start.getUTCDate() + 7);
    return { start, resetsAt: nextMonday.toISOString() };
  }

  if (period === "monthly") {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
    const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0, 0));
    return { start, resetsAt: nextMonth.toISOString() };
  }

  return { start: null, resetsAt: null };
}

/**
 * Ranks players globally with deterministic tie handling (1, 1, 3) and XP gap to the rank strictly ahead.
 */
export function rankPlayersWithTies(
  players: RawPlayerStat[],
  currentUserId?: string | null
): LeaderboardEntry[] {
  const sorted = [...players].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.streak !== a.streak) return b.streak - a.streak;
    const aTime = a.createdAt ? a.createdAt.getTime() : 0;
    const bTime = b.createdAt ? b.createdAt.getTime() : 0;
    if (aTime !== bTime) return aTime - bTime;
    return a.id.localeCompare(b.id);
  });

  const ranked: LeaderboardEntry[] = [];
  let currentRank = 1;

  for (let i = 0; i < sorted.length; i++) {
    const u = sorted[i];
    if (i > 0 && u.points < sorted[i - 1].points) {
      currentRank = i + 1;
    }

    // Closest competitor strictly ahead in points
    let xpToNextRank: number | null = null;
    let nextRankNumber: number | null = null;
    for (let j = i - 1; j >= 0; j--) {
      if (sorted[j].points > u.points) {
        xpToNextRank = sorted[j].points - u.points;
        nextRankNumber = ranked[j].rank;
        break;
      }
    }

    const levelDetails = calculateLevel(u.totalPoints);

    ranked.push({
      rank: currentRank,
      id: u.id,
      name: u.name || "Player",
      image: u.image,
      points: u.points,
      totalPoints: u.totalPoints,
      level: u.level || levelDetails.level,
      currentLevelXp: levelDetails.currentLevelXp,
      xpUntilNextLevel: levelDetails.xpUntilNextLevel,
      progressPercent: levelDetails.progressPercent,
      streak: u.streak,
      isCurrentUser: Boolean(currentUserId && currentUserId === u.id),
      rankChange: null, // Only populated when verified historical snapshots exist
      xpToNextRank,
      nextRankNumber,
    });
  }

  return ranked;
}
