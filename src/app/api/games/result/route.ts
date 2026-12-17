import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { awardUserPointsAndCheckAchievements, POINTS_CONFIG } from "@/lib/gamification";
import { getArcadeGameSpec } from "@/lib/gameRegistry";
import {
  cacheGameResult,
  getCachedGameResult,
  makeResultKey,
} from "@/lib/resultIdempotency";

const GameResultSchema = z.object({
  activitySlug: z.string().min(1).max(120),
  score: z.number().int().nonnegative().max(1000000),
  wpm: z.number().nonnegative().max(1000).optional(),
  accuracy: z.number().min(0).max(100).optional(),
  moves: z.number().int().nonnegative().optional(),
  timeMs: z.number().int().nonnegative().optional(),
  resultId: z.string().min(4).max(120).optional(),
  casual: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    const body = await req.json();
    const parsed = GameResultSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid game result payload", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { activitySlug, score, wpm, accuracy, moves, timeMs, resultId, casual } =
      parsed.data;

    const scopeKey = userId || "guest";
    const idempotencyKey = resultId ? makeResultKey(scopeKey, activitySlug, resultId) : null;

    if (idempotencyKey) {
      const cached = getCachedGameResult(idempotencyKey);
      if (cached) {
        return NextResponse.json({
          ...cached,
          pointsEarned: 0,
          duplicate: true,
        });
      }
    }

    // Casual / practice / sandbox runs do not grant ranked XP or write ranked scores
    if (casual) {
      const casualResponse = {
        success: true,
        pointsEarned: 0,
        casual: true,
        isGuest: !userId,
        message: "Practice run complete. Switch to Standard mode to earn ranked XP.",
        createdAt: Date.now(),
      };
      if (idempotencyKey) cacheGameResult(idempotencyKey, casualResponse);
      return NextResponse.json(casualResponse);
    }

    // Fetch or lazily register activity if it is an implemented Arcade 48 spec
    let activity = await prisma.activity.findUnique({
      where: { slug: activitySlug },
    });

    if (!activity) {
      const spec = getArcadeGameSpec(activitySlug);
      if (spec && spec.implemented) {
        activity = await prisma.activity.upsert({
          where: { slug: spec.id },
          update: {},
          create: {
            title: spec.title,
            slug: spec.id,
            description: spec.objective,
            category: spec.category,
            type: "MINI_GAME",
            thumbnail: spec.thumbnail,
            difficulty: spec.difficulty,
            estimatedTime: spec.estimatedTime,
            points: spec.points,
            playCount: 0,
            rating: 5.0,
            active: true,
          },
        });
      }
    }

    if (!activity) {
      return NextResponse.json({ error: "Activity not found" }, { status: 404 });
    }

    await prisma.activity.update({
      where: { id: activity.id },
      data: { playCount: { increment: 1 } },
    });

    await prisma.gameResult.create({
      data: {
        userId: userId || null,
        activityId: activity.id,
        score,
        wpm: wpm ?? null,
        accuracy: accuracy ?? null,
        moves: moves && moves > 0 ? moves : null,
        timeMs: timeMs && timeMs > 0 ? timeMs : null,
      },
    });

    const basePoints = activity.points || POINTS_CONFIG.COMPLETE_GAME;

    if (userId) {
      await prisma.userActivity.upsert({
        where: {
          userId_activityId: {
            userId,
            activityId: activity.id,
          },
        },
        create: {
          userId,
          activityId: activity.id,
          completed: true,
          playCount: 1,
          lastPlayedAt: new Date(),
        },
        update: {
          completed: true,
          playCount: { increment: 1 },
          lastPlayedAt: new Date(),
        },
      });

      const gamificationResult = await awardUserPointsAndCheckAchievements(
        userId,
        basePoints,
        {
          activityId: activity.id,
          reactionTimeMs: timeMs,
          memoryMoves: moves,
        }
      );

      const responsePayload = {
        success: true,
        pointsEarned: basePoints,
        user: gamificationResult?.user,
        newUnlockedAchievements: gamificationResult?.newUnlockedAchievements || [],
        dailyChallengeCompleted: gamificationResult?.dailyChallengeCompleted || false,
        isGuest: false,
        createdAt: Date.now(),
      };
      if (idempotencyKey) cacheGameResult(idempotencyKey, responsePayload);
      return NextResponse.json(responsePayload);
    }

    const guestResponse = {
      success: true,
      pointsEarned: basePoints,
      isGuest: true,
      message: `You earned ${basePoints} XP! Sign up now to save your progress, unlock achievements, and hit the leaderboard.`,
      createdAt: Date.now(),
    };
    if (idempotencyKey) cacheGameResult(idempotencyKey, guestResponse);
    return NextResponse.json(guestResponse);
  } catch (error) {
    console.error("Game result submission error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
