import { prisma } from "@/lib/prisma";
import { getImplementedArcadeGames } from "@/lib/gameRegistry";

export async function syncImplementedArcadeGamesToDb(): Promise<number> {
  const implemented = getImplementedArcadeGames();
  let count = 0;

  for (const spec of implemented) {
    await prisma.activity.upsert({
      where: { slug: spec.id },
      update: {
        title: spec.title,
        description: spec.objective,
        category: spec.category,
        thumbnail: spec.thumbnail,
        difficulty: spec.difficulty,
        estimatedTime: spec.estimatedTime,
        points: spec.points,
        active: true,
      },
      create: {
        id: `arc_${spec.number.toString().padStart(2, "0")}_${spec.id.replace(/-/g, "_")}`,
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
        rating: 4.9,
        active: true,
      },
    });
    count++;
  }

  return count;
}
