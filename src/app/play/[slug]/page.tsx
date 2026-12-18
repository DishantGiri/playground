import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { arcadeActivity } from "@/lib/arcadeCatalog";
import { CLASSIC_ACTIVITIES, getClassicActivityMeta } from "@/lib/classicCatalog";
import { PlayActivityShell } from "@/components/layout/PlayActivityShell";
import { ArcadeGameRenderer } from "@/components/games/ArcadeGameRenderer";
import { getArcadeGameSpec, getImplementedArcadeGames } from "@/lib/gameRegistry";

export const revalidate = 3600;
export const dynamicParams = true;

export function generateStaticParams() {
  const arcadeSlugs = getImplementedArcadeGames()
    .filter((spec) => spec.supportedModes.includes("solo"))
    .map((spec) => spec.id);
  const classicSlugs = CLASSIC_ACTIVITIES.map((item) => item.slug);
  const allSlugs = Array.from(new Set([...classicSlugs, ...arcadeSlugs]));
  return allSlugs.map((slug) => ({ slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function PlayPage({ params }: PageProps) {
  const { slug } = await params;

  const spec = getArcadeGameSpec(slug);
  if (spec) {
    if (!spec.implemented) {
      notFound();
    }
    if (!spec.supportedModes.includes("solo") && spec.supportedModes.includes("online")) {
      redirect(`/multiplayer?game=${spec.id}`);
    }
  }

  // Serve directly from in-memory catalog so game pages pre-render statically (zero server DB lag)
  const classic = getClassicActivityMeta(slug);
  let activity = spec && spec.implemented
    ? arcadeActivity(spec)
    : classic
    ? {
        id: classic.id,
        slug: classic.slug,
        title: classic.title,
        description: classic.description,
        category: classic.category,
        type: classic.type,
        thumbnail: classic.thumbnail,
        difficulty: classic.difficulty,
        estimatedTime: classic.estimatedTime,
        points: classic.points,
        playCount: classic.playCount,
        rating: classic.rating,
        active: classic.active,
        createdAt: new Date(0),
        updatedAt: new Date(0),
      }
    : null;

  // Fallback to DB only for custom/admin-added slugs not in static catalog
  if (!activity) {
    try {
      activity = await prisma.activity.findUnique({
        where: { slug },
      });
    } catch {
      activity = null;
    }
  }

  if (!activity) {
    notFound();
  }

  return (
    <PlayActivityShell activity={activity}>
      <ArcadeGameRenderer slug={activity.slug} />
    </PlayActivityShell>
  );
}
