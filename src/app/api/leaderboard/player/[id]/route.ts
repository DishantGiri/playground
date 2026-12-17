import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateLevel } from "@/lib/gamification";
import { getActivityImage } from "@/lib/activityImages";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        image: true,
        points: true,
        level: true,
        streak: true,
        createdAt: true,
        achievements: {
          orderBy: { unlockedAt: "desc" },
          include: {
            achievement: {
              select: {
                id: true,
                key: true,
                title: true,
                description: true,
                icon: true,
                category: true,
                xpReward: true,
              },
            },
          },
        },
        userActivities: {
          orderBy: { playCount: "desc" },
          take: 4,
          include: {
            activity: {
              select: {
                slug: true,
                title: true,
                category: true,
                thumbnail: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Player not found" }, { status: 404 });
    }

    const [higherCount, gameCount, quizCount] = await Promise.all([
      prisma.user.count({ where: { points: { gt: user.points } } }),
      prisma.gameResult.count({ where: { userId: user.id } }),
      prisma.quizResult.count({ where: { userId: user.id } }),
    ]);

    const levelDetails = calculateLevel(user.points);

    return NextResponse.json({
      player: {
        id: user.id,
        name: user.name || "Player",
        image: user.image,
        rank: higherCount + 1,
        points: user.points,
        level: user.level || levelDetails.level,
        currentLevelXp: levelDetails.currentLevelXp,
        xpUntilNextLevel: levelDetails.xpUntilNextLevel,
        progressPercent: levelDetails.progressPercent,
        streak: user.streak,
        gamesPlayed: gameCount + quizCount,
        achievements: user.achievements.map((ua) => ({
          id: ua.achievement.id,
          title: ua.achievement.title,
          description: ua.achievement.description,
          icon: ua.achievement.icon,
          category: ua.achievement.category,
          xpReward: ua.achievement.xpReward,
          unlockedAt: ua.unlockedAt,
        })),
        favoriteGames: user.userActivities.map((ua) => ({
          slug: ua.activity.slug,
          title: ua.activity.title,
          category: ua.activity.category,
          playCount: ua.playCount,
          thumbnail: getActivityImage({
            slug: ua.activity.slug,
            thumbnail: ua.activity.thumbnail,
          }),
        })),
      },
    });
  } catch (error) {
    console.error("Leaderboard player profile error:", error);
    return NextResponse.json(
      { error: "Failed to load player profile" },
      { status: 500 }
    );
  }
}
