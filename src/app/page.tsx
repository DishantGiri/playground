import { prisma } from "@/lib/prisma";
import { MainMenu } from "@/components/home/MainMenu";

export default async function HomePage() {
  const allActivities = await prisma.activity.findMany({
    where: { active: true },
    orderBy: { playCount: "desc" },
  });

  return <MainMenu activities={allActivities} />;
}
