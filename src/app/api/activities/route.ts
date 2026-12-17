import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateTrendingScore } from "@/lib/algorithms/trending";
import { getImplementedOnlineGames } from "@/lib/gameRegistry";

export const dynamic = "force-dynamic";

const BASE_MULTIPLAYER_SLUGS = [
  "dots-and-boxes",
  "nine-mens-morris",
  "connect-4",
  "memory-game",
  "reaction-test",
  "number-guess",
];

function getMultiplayerSlugs(): string[] {
  const dynamicSlugs = getImplementedOnlineGames().map((g) => g.id);
  return Array.from(new Set([...BASE_MULTIPLAYER_SLUGS, ...dynamicSlugs]));
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const difficulty = searchParams.get("difficulty");
    const duration = searchParams.get("duration");
    const search = searchParams.get("search");
    const sort = searchParams.get("sort") || "trending";
    const limit = parseInt(searchParams.get("limit") || "120");
    const page = parseInt(searchParams.get("page") || "1");

    const andConditions: Record<string, unknown>[] = [{ active: true }];

    if (category && category !== "ALL") {
      if (category === "MULTIPLAYER") {
        andConditions.push({ slug: { in: getMultiplayerSlugs() } });
      } else {
        andConditions.push({ category });
      }
    }

    if (difficulty && difficulty !== "ALL") {
      andConditions.push({ difficulty });
    }

    if (duration === "quick") {
      andConditions.push({
        OR: [
          { estimatedTime: { contains: "sec" } },
          { estimatedTime: { contains: "1 min" } },
          { estimatedTime: { contains: "2 min" } },
        ],
      });
    } else if (duration === "medium") {
      andConditions.push({
        OR: [
          { estimatedTime: { contains: "3 min" } },
          { estimatedTime: { contains: "4 min" } },
          { estimatedTime: { contains: "5 min" } },
        ],
      });
    }

    if (search && search.trim()) {
      const q = search.trim();
      andConditions.push({
        OR: [
          { title: { contains: q } },
          { description: { contains: q } },
          { category: { contains: q } },
        ],
      });
    }

    const where = { AND: andConditions };

    let orderBy: any = undefined;
    if (sort === "most_played") {
      orderBy = { playCount: "desc" };
    } else if (sort === "highest_rated") {
      orderBy = { rating: "desc" };
    } else if (sort === "newest") {
      orderBy = { createdAt: "desc" };
    }

    let activities = await prisma.activity.findMany({
      where,
      orderBy,
      take: sort === "trending" ? 100 : limit,
      skip: sort === "trending" ? 0 : (page - 1) * limit,
    });

    if (sort === "trending") {
      activities = activities
        .map((act) => ({
          ...act,
          trendingScore: calculateTrendingScore({
            playCount: act.playCount,
            rating: act.rating,
            createdAt: act.createdAt,
          }),
        }))
        .sort((a, b) => b.trendingScore - a.trendingScore)
        .slice((page - 1) * limit, page * limit);
    }

    const totalCount = await prisma.activity.count({ where });

    return NextResponse.json({
      activities,
      totalCount,
      page,
      totalPages: Math.ceil(totalCount / limit),
    });
  } catch (error: any) {
    console.error("Activities fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch activities" },
      { status: 500 }
    );
  }
}
