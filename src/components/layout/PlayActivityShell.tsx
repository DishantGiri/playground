"use client";

import {useEffect} from "react";
import {GameShell} from "../game/GameShell";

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
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(
          "bored_last_game",
          JSON.stringify({ slug: activity.slug, title: activity.title })
        );
      } catch {}
    }
  }, [activity.slug, activity.title]);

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
