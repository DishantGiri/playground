import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateLevel } from "@/lib/gamification";
import {
  getPeriodBounds,
  LeaderboardPeriod,
  rankPlayersWithTies,
  RawPlayerStat,
  UnrankedPlayerInfo,
} from "@/lib/leaderboard";

export const dynamic = "force-dynamic";

function normalizePeriod(raw: string | null): LeaderboardPeriod {
  if (raw === "weekly" || raw === "monthly") return raw;
  return "global";
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    const currentUserId = session?.user?.id || null;

    const { searchParams } = new URL(req.url);
    const period = normalizePeriod(searchParams.get("period"));
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const gameSlug = (searchParams.get("game") || "").trim();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(5, parseInt(searchParams.get("limit") || "25", 10) || 25));

    const { start, resetsAt } = getPeriodBounds(period);

    // Fetch active games list for game-filter selector
    const activeGames = await prisma.activity.findMany({
      where: { active: true, category: { in: ["GAME", "QUIZ"] } },
      orderBy: { playCount: "desc" },
      select: { slug: true, title: true },
      take: 25,
    });

    let rawStats: RawPlayerStat[] = [];

    if (period === "global" && !gameSlug) {
      const allUsers = await prisma.user.findMany({
        select: {
          id: true,
          name: true,
          image: true,
          points: true,
          level: true,
          streak: true,
          createdAt: true,
        },
      });
      rawStats = allUsers.map((u) => ({
        id: u.id,
        name: u.name || "Player",
        image: u.image,
        points: u.points,
        totalPoints: u.points,
        level: u.level,
        streak: u.streak,
        createdAt: u.createdAt,
      }));
    } else {
      // Period (weekly/monthly) or specific game filter: aggregate real XP from recorded results
      const xpByUser = new Map<string, number>();

      const gameResults = await prisma.gameResult.findMany({
        where: {
          userId: { not: null },
          ...(start ? { createdAt: { gte: start } } : {}),
          ...(gameSlug ? { activity: { slug: gameSlug } } : {}),
        },
        select: {
          userId: true,
          activity: { select: { points: true } },
        },
      });

      for (const gr of gameResults) {
        if (!gr.userId) continue;
        xpByUser.set(gr.userId, (xpByUser.get(gr.userId) || 0) + (gr.activity?.points || 20));
      }

      const quizResults = await prisma.quizResult.findMany({
        where: {
          userId: { not: null },
          ...(start ? { createdAt: { gte: start } } : {}),
          ...(gameSlug ? { quiz: { slug: gameSlug } } : {}),
        },
        select: {
          userId: true,
          pointsEarned: true,
        },
      });

      for (const qr of quizResults) {
        if (!qr.userId) continue;
        xpByUser.set(qr.userId, (xpByUser.get(qr.userId) || 0) + (qr.pointsEarned || 0));
      }

      // Include challenge & achievement XP when viewing overall period (not filtered to one game)
      if (!gameSlug && start) {
        const challenges = await prisma.userChallenge.findMany({
          where: { completed: true, completedAt: { gte: start } },
          select: { userId: true, challenge: { select: { xpReward: true } } },
        });
        for (const uc of challenges) {
          xpByUser.set(uc.userId, (xpByUser.get(uc.userId) || 0) + (uc.challenge?.xpReward || 0));
        }

        const achievements = await prisma.userAchievement.findMany({
          where: { unlockedAt: { gte: start } },
          select: { userId: true, achievement: { select: { xpReward: true } } },
        });
        for (const ua of achievements) {
          xpByUser.set(ua.userId, (xpByUser.get(ua.userId) || 0) + (ua.achievement?.xpReward || 0));
        }
      }

      const activeUserIds = Array.from(xpByUser.keys());
      if (activeUserIds.length > 0) {
        const periodUsers = await prisma.user.findMany({
          where: { id: { in: activeUserIds } },
          select: {
            id: true,
            name: true,
            image: true,
            points: true,
            level: true,
            streak: true,
            createdAt: true,
          },
        });
        rawStats = periodUsers.map((u) => ({
          id: u.id,
          name: u.name || "Player",
          image: u.image,
          points: xpByUser.get(u.id) || 0,
          totalPoints: u.points,
          level: u.level,
          streak: u.streak,
          createdAt: u.createdAt,
        }));
      }
    }

    // Compute true global rankings before search or pagination
    const rankedAll = rankPlayersWithTies(rawStats, currentUserId);
    const topThree = rankedAll.slice(0, 3);
    const topThreeIds = new Set(topThree.map((p) => p.id));

    const currentUserRank = currentUserId
      ? rankedAll.find((p) => p.id === currentUserId) || null
      : null;

    let unrankedUser: UnrankedPlayerInfo | null = null;
    if (currentUserId && !currentUserRank) {
      const me = await prisma.user.findUnique({
        where: { id: currentUserId },
        select: { id: true, name: true, image: true, points: true, level: true, streak: true },
      });
      if (me) {
        const lvl = calculateLevel(me.points);
        unrankedUser = {
          id: me.id,
          name: me.name || "You",
          image: me.image,
          totalPoints: me.points,
          level: me.level || lvl.level,
          currentLevelXp: lvl.currentLevelXp,
          xpUntilNextLevel: lvl.xpUntilNextLevel,
          progressPercent: lvl.progressPercent,
          streak: me.streak,
        };
      }
    }

    // Search preserves true global ranks; non-search excludes top 3 already showcased on podium
    const pool = search
      ? rankedAll.filter((p) => p.name.toLowerCase().includes(search))
      : rankedAll.filter((p) => !topThreeIds.has(p.id));

    const totalTableCount = pool.length;
    const offset = (page - 1) * limit;
    const tableEntries = pool.slice(offset, offset + limit);
    const hasMore = offset + tableEntries.length < totalTableCount;

    return NextResponse.json({
      period,
      resetsAt,
      totalPlayers: rankedAll.length,
      topThree,
      leaderboard: rankedAll.slice(0, 20), // Preserved backward-compatible field
      tableEntries,
      totalTableCount,
      page,
      limit,
      hasMore,
      currentUserRank,
      unrankedUser,
      games: activeGames,
    });
  } catch (error) {
    console.error("Leaderboard fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch leaderboard" },
      { status: 500 }
    );
  }
}
