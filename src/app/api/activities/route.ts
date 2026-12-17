import { mergeArcadeCatalog } from "@/lib/arcadeCatalog";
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

    const online = new Set(getMultiplayerSlugs());
    const query = search?.trim().toLowerCase();
    const activities = mergeArcadeCatalog(await prisma.activity.findMany()).filter(row => {
      if (category === "MULTIPLAYER" ? !online.has(row.slug) :
          category && category !== "ALL" && category !== row.category) return false;
      if (difficulty && difficulty !== "ALL" && row.difficulty !== difficulty) return false;
      if (duration === "quick" && !/sec|\b[12] min/.test(row.estimatedTime)) return false;
      if (duration === "medium" && !/\b[345] min/.test(row.estimatedTime)) return false;
      return !query || [row.title, row.description, row.category].some(value => value.toLowerCase().includes(query));
    });
    const rank = (row: typeof activities[number]) => {
      if (sort === "most_played") return row.playCount;
      if (sort === "highest_rated") return row.rating;
      if (sort === "newest") return row.createdAt.getTime();
      return calculateTrendingScore(row);
    };
    activities.sort((a,b) => rank(b) - rank(a));
    const totalCount = activities.length;
    return NextResponse.json({
      activities: activities.slice((page - 1) * limit, page * limit),
      totalCount,
      page,
      totalPages: Math.ceil(totalCount / limit),
    });
  } catch (error) {
    console.error("Activities fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch activities" },
      { status: 500 }
    );
  }
}
