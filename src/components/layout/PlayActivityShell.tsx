"use client";

import { useEffect } from "react";
import { GameShell } from "../game/GameShell";
import { getCategoryMeta, getPrimaryCategorySlugForItem } from "@/lib/categoryCatalog";
import { recordGameSession, updateLatestSessionDuration } from "@/lib/playHistory";

interface Props {
  activity: {
    slug: string;
    title: string;
    description?: string;
    category: string;
    difficulty: string;
    rating: number;
    estimatedTime: string;
    points: number;
  };
  children: React.ReactNode;
  guide?: React.ReactNode;
}

export function PlayActivityShell({ activity, children, guide }: Props) {


  useEffect(() => {
    const startedAt = Date.now();
    const catSlug = getPrimaryCategorySlugForItem(activity.slug, activity.category);
    const catLabel = getCategoryMeta(catSlug)?.name.replace(/ & .*| Games/g, "") ?? "Arcade";
    recordGameSession({
      slug: activity.slug,
      title: activity.title,
      category: catLabel,
      playedAt: startedAt,
      durationSec: 30,
    });
    return () => {
      const elapsedSec = Math.round((Date.now() - startedAt) / 1000);
      updateLatestSessionDuration(activity.slug, startedAt, elapsedSec);
    };
  }, [activity.slug, activity.title, activity.category]);

  return (
    <GameShell
      key={activity.slug}
      slug={activity.slug}
      title={activity.title}
      objective={activity.description}
      guide={guide}
    >
      {children}
    </GameShell>
  );
}
