import type { Activity } from "@prisma/client";
import { type ArcadeGameSpec, getArcadeGameSpec, getImplementedArcadeGames } from "./gameRegistry";

export function arcadeActivity(spec: ArcadeGameSpec): Activity {
  return {
    id: "arc-" + spec.id, slug: spec.id, title: spec.title, description: spec.objective,
    category: spec.category, type: "MINI_GAME", thumbnail: spec.thumbnail,
    difficulty: spec.difficulty, estimatedTime: spec.estimatedTime, points: spec.points,
    playCount: 0, rating: 0, active: true, createdAt: new Date(0), updatedAt: new Date(0)
  };
}

// New games must be discoverable before the first result creates their database row.
export function mergeArcadeCatalog(rows: Activity[]) {
  const known = new Set(rows.map(row => row.slug));
  return [
    ...rows.filter(row => row.active && getArcadeGameSpec(row.slug)?.implemented !== false),
    ...getImplementedArcadeGames().filter(spec => !known.has(spec.id)).map(arcadeActivity)
  ];
}
