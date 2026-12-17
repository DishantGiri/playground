import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateLevel } from "@/lib/gamification";
import { getActivityImage } from "@/lib/activityImages";
import {
  buildWeeklyCalendar,
  computeLongestStreak,
  getDailyResetIso,
  getUtcDateStr,
} from "@/lib/daily";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const userId = session?.user?.id || null;

    const now = new Date();
    const todayStr = getUtcDateStr(now);
    const resetsAt = getDailyResetIso(now);

    // Find or auto-create today's challenge
    let challenge = await prisma.dailyChallenge.findFirst({
      where: { dateStr: todayStr },
    });

    if (!challenge) {
      try {
        challenge = await prisma.dailyChallenge.create({
          data: {
            title: "Boredom Destroyer",
            description: "Complete 3 games or quizzes today to earn your daily reward.",
            dateStr: todayStr,
            targetType: "ACTIVITIES_PLAYED",
            targetCount: 3,
            xpReward: 150,
          },
        });
      } catch {
        challenge = await prisma.dailyChallenge.findFirst({
          where: { dateStr: todayStr },
        });
      }
    }

    let userProgress = 0;
    let completed = false;
    let completedAt: string | null = null;
    let userStreak = 0;
    let longestStreak = 0;
    let userPoints = 0;
    let userLevel = 1;
    let streak7Unlocked = false;
    const activeDateStrs = new Set<string>();
    const playedTodayActivityIds = new Set<string>();

    if (userId && challenge) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          streak: true,
          lastActiveDate: true,
          points: true,
          level: true,
          achievements: {
            where: { achievement: { key: "STREAK_7_DAYS" } },
            select: { id: true },
          },
        },
      });

      userStreak = user?.streak || 0;
      userPoints = user?.points || 0;
      userLevel = user?.level || calculateLevel(userPoints).level;
      streak7Unlocked = (user?.achievements?.length || 0) > 0;

      // Seed active dates from user's continuous current streak anchored at lastActiveDate
      if (user?.lastActiveDate && userStreak > 0) {
        const anchorMs = Date.parse(`${user.lastActiveDate}T00:00:00.000Z`);
        if (!Number.isNaN(anchorMs)) {
          for (let i = 0; i < Math.min(userStreak, 14); i++) {
            const d = new Date(anchorMs - i * 86400000);
            activeDateStrs.add(getUtcDateStr(d));
          }
        }
      }

      const userChallenge = await prisma.userChallenge.findUnique({
        where: {
          userId_challengeId: {
            userId,
            challengeId: challenge.id,
          },
        },
      });

      if (userChallenge) {
        userProgress = userChallenge.progress;
        completed = userChallenge.completed;
        completedAt = userChallenge.completedAt ? userChallenge.completedAt.toISOString() : null;
      }

      // Inspect last 30 days of GameResult + QuizResult for accurate calendar + longest streak
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);
      const [recentGames, recentQuizzes] = await Promise.all([
        prisma.gameResult.findMany({
          where: { userId, createdAt: { gte: thirtyDaysAgo } },
          select: { activityId: true, createdAt: true },
        }),
        prisma.quizResult.findMany({
          where: { userId, createdAt: { gte: thirtyDaysAgo } },
          select: { createdAt: true },
        }),
      ]);

      for (const g of recentGames) {
        const ds = getUtcDateStr(g.createdAt);
        activeDateStrs.add(ds);
        if (ds === todayStr) playedTodayActivityIds.add(g.activityId);
      }
      for (const q of recentQuizzes) {
        activeDateStrs.add(getUtcDateStr(q.createdAt));
      }

      longestStreak = computeLongestStreak(activeDateStrs, userStreak);
    }

    const weekProgress = buildWeeklyCalendar(now, activeDateStrs, userProgress > 0 || completed);

    // Fetch eligible games & quizzes that contribute directly toward Today's Mission
    const eligiblePool = await prisma.activity.findMany({
      where: {
        active: true,
        category: { in: ["GAME", "QUIZ"] },
      },
      orderBy: [{ rating: "desc" }, { playCount: "desc" }],
      take: 12,
      select: {
        id: true,
        slug: true,
        title: true,
        category: true,
        type: true,
        thumbnail: true,
        difficulty: true,
        estimatedTime: true,
        points: true,
        playCount: true,
        rating: true,
      },
    });

    // Prioritize unplayed-today activities first so recommendations stay fresh
    const sortedRecommended = [
      ...eligiblePool.filter((a) => !playedTodayActivityIds.has(a.id)),
      ...eligiblePool.filter((a) => playedTodayActivityIds.has(a.id)),
    ]
      .slice(0, 4)
      .map((a) => ({
        ...a,
        thumbnail: getActivityImage({ slug: a.slug, thumbnail: a.thumbnail }),
      }));

    return NextResponse.json({
      challenge,
      userProgress,
      completed,
      completedAt,
      userStreak,
      longestStreak,
      userPoints,
      userLevel,
      levelDetails: calculateLevel(userPoints),
      xpMultiplier: 1.0, // Real configured server multiplier
      streak7Unlocked,
      weekProgress,
      resetsAt,
      recommendedGames: sortedRecommended,
      isGuest: !userId,
    });
  } catch (error) {
    console.error("Daily challenge fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch daily challenge" },
      { status: 500 }
    );
  }
}
