import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { arcadeActivity } from "@/lib/arcadeCatalog";
import { CLASSIC_ACTIVITIES, getClassicActivityMeta } from "@/lib/classicCatalog";
import { PlayActivityShell } from "@/components/layout/PlayActivityShell";
import { ArcadeGameRenderer } from "@/components/games/ArcadeGameRenderer";
import { GameSeoSection } from "@/components/game/GameSeoSection";
import { getActivityImage } from "@/lib/activityImages";
import { getArcadeGameSpec, getImplementedArcadeGames } from "@/lib/gameRegistry";
import { getGameSeoGuide } from "@/lib/gameSeoContent";
import { buildPageMetadata } from "@/lib/seo";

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

async function resolvePlayActivity(slug: string) {
  const spec = getArcadeGameSpec(slug);
  if (spec) {
    if (!spec.implemented) return { status: "not_found" as const };
    if (!spec.supportedModes.includes("solo") && spec.supportedModes.includes("online")) {
      return { status: "redirect" as const, target: `/multiplayer?game=${spec.id}` };
    }
  }

  const classic = getClassicActivityMeta(slug);
  let activity =
    spec && spec.implemented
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

  if (!activity) {
    try {
      activity = await prisma.activity.findUnique({
        where: { slug },
      });
    } catch {
      activity = null;
    }
  }

  if (!activity) return { status: "not_found" as const };
  return { status: "ok" as const, activity };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolvePlayActivity(slug);

  if (resolved.status === "not_found") {
    return buildPageMetadata({
      title: "Game Not Found | Bored?",
      description: "Explore free online browser games on Bored?.",
      path: `/play/${slug}`,
      noindex: true,
    });
  }

  if (resolved.status === "redirect") {
    return buildPageMetadata({
      title: "Multiplayer Game | Bored?",
      description: "Launch multiplayer browser games on Bored?.",
      path: resolved.target,
    });
  }

  const guide = getGameSeoGuide(slug);
  const image = getActivityImage({
    slug: resolved.activity.slug,
    thumbnail: resolved.activity.thumbnail,
  });

  return buildPageMetadata({
    title: guide?.seoTitle || `${resolved.activity.title} — Play Online Free | Bored?`,
    description:
      guide?.metaDescription ||
      `Play ${resolved.activity.title} free in your browser on Bored?. ${resolved.activity.description}`,
    path: `/play/${resolved.activity.slug}`,
    image,
  });
}

export default async function PlayPage({ params }: PageProps) {
  const { slug } = await params;
  const resolved = await resolvePlayActivity(slug);

  if (resolved.status === "redirect") {
    redirect(resolved.target);
  }
  if (resolved.status === "not_found") {
    notFound();
  }

  const { activity } = resolved;
  const image = getActivityImage({
    slug: activity.slug,
    thumbnail: activity.thumbnail,
  });

  return (
    <PlayActivityShell
      activity={activity}
      guide={
        <GameSeoSection
          slug={activity.slug}
          title={activity.title}
          canonicalPath={`/play/${activity.slug}`}
          thumbnail={image}
          difficulty={activity.difficulty}
          estimatedTime={activity.estimatedTime}
        />
      }
    >
      <ArcadeGameRenderer slug={activity.slug} />
    </PlayActivityShell>
  );
}
