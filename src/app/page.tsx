import type { Activity } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { MainMenu } from "@/components/home/MainMenu";
import { CLASSIC_ACTIVITIES } from "@/lib/classicCatalog";
import { mergeArcadeCatalog } from "@/lib/arcadeCatalog";

export const revalidate = 60;

export default async function HomePage() {
  let allActivities: Activity[];
  try {
    allActivities = await prisma.activity.findMany({
      where: { active: true },
      orderBy: { playCount: "desc" },
    });
  } catch {
    const fallbackRows: Activity[] = CLASSIC_ACTIVITIES.map((c) => ({
      ...c,
      createdAt: new Date(0),
      updatedAt: new Date(0),
    }));
    allActivities = mergeArcadeCatalog(fallbackRows);
  }

  return <MainMenu activities={allActivities} />;
}
