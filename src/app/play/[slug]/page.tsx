import { arcadeActivity } from "@/lib/arcadeCatalog";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PlayActivityShell } from "@/components/layout/PlayActivityShell";
import { ArcadeGameRenderer } from "@/components/games/ArcadeGameRenderer";
import { getArcadeGameSpec } from "@/lib/gameRegistry";

interface PageProps {
  params: Promise<{ slug: string }>;
}

const FALLBACK_ACTIVITIES: Record<
  string,
  {
    title: string;
    description: string;
    category: string;
    difficulty: string;
    points: number;
    estimatedTime: string;
    rating: number;
  }
> = {
  "dots-and-boxes": {
    title: "Dots and Boxes",
    description: "Tactical territory conquest! Connect dots, claim squares, gain bonus turns, and conquer against AI or friends.",
    category: "GAME",
    difficulty: "MEDIUM",
    points: 40,
    estimatedTime: "3 min",
    rating: 4.9,
  },
  "nine-mens-morris": {
    title: "Nine Men's Morris",
    description: "Ancient strategic Roman mill game! Place pieces, align 3 in a row, capture enemy men, and achieve flying supremacy.",
    category: "GAME",
    difficulty: "HARD",
    points: 50,
    estimatedTime: "5 min",
    rating: 4.9,
  },
  "whack-a-mole": {
    title: "Whack-a-Mole Arcade",
    description: "Fast-paced reflex frenzy! Whack emerging moles, hit golden moles for bonus points, and avoid bomb traps.",
    category: "GAME",
    difficulty: "EASY",
    points: 30,
    estimatedTime: "1 min",
    rating: 4.8,
  },
  "sudoku": {
    title: "Sudoku Master",
    description: "Authentic 9x9 logic puzzle generator with unique solutions, candidate notes, conflict checking, and 4 difficulty tiers.",
    category: "GAME",
    difficulty: "HARD",
    points: 45,
    estimatedTime: "5 min",
    rating: 4.9,
  },
  "daily-word-guess": {
    title: "Daily Word Guess",
    description: "Wordle-style deduction! Guess the secret 5-letter word in 6 tries with color hints and shareable streak tracking.",
    category: "GAME",
    difficulty: "MEDIUM",
    points: 35,
    estimatedTime: "3 min",
    rating: 4.9,
  },
  "hangman": {
    title: "Hangman Word Mystery",
    description: "Classic vocabulary showdown! Guess categorized words before the 6-stage gallows is fully constructed.",
    category: "GAME",
    difficulty: "MEDIUM",
    points: 30,
    estimatedTime: "2 min",
    rating: 4.7,
  },
  "general-knowledge-quiz": {
    title: "General Knowledge Quiz",
    description: "High-priority trivia arena! Test your mastery across science, geography, history, and pop culture with timed questions.",
    category: "QUIZ",
    difficulty: "MEDIUM",
    points: 40,
    estimatedTime: "3 min",
    rating: 4.9,
  },
  "flag-country-quiz": {
    title: "Flag & Country Quiz",
    description: "Global flag identification challenge! Match sovereign nations with their banners and capitals across dual game modes.",
    category: "QUIZ",
    difficulty: "MEDIUM",
    points: 35,
    estimatedTime: "2 min",
    rating: 4.8,
  },
  "science-quiz": {
    title: "Science & Nature Quiz",
    description: "Deep dive into physics, astronomy, chemistry, and biology with verified scientific explanations and score breakdowns.",
    category: "QUIZ",
    difficulty: "HARD",
    points: 40,
    estimatedTime: "3 min",
    rating: 4.9,
  },
  "guess-the-country": {
    title: "Guess the Country",
    description: "Cartographic detective game! Recognize nations through territory SVG silhouettes, capital cities, and border clues.",
    category: "QUIZ",
    difficulty: "HARD",
    points: 45,
    estimatedTime: "3 min",
    rating: 4.9,
  },
  "true-or-false": {
    title: "True or False Fact Blitz",
    description: "Rapid-fire fact verification! Discriminate genuine scientific and historical truths from popular urban legends.",
    category: "QUIZ",
    difficulty: "EASY",
    points: 30,
    estimatedTime: "2 min",
    rating: 4.8,
  },
  "random-wheel": {
    title: "Bizarre Dilemmas & Random Wheel",
    description: "Spin the interactive challenge wheel with preset party decks or custom slices.",
    category: "FUN",
    difficulty: "EASY",
    points: 25,
    estimatedTime: "2 min",
    rating: 4.8,
  },
};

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

  let activity = null;
  try {
    activity = await prisma.activity.findUnique({
      where: { slug },
    });
  } catch {
    activity = null;
  }

  // Graceful fallback to static definition if not seeded in DB
  if (!activity) {
    const fallback = FALLBACK_ACTIVITIES[slug];
    if (fallback) {
      activity = {
        id: `fb-${slug}`,
        slug,
        title: fallback.title,
        description: fallback.description,
        category: fallback.category,
        type: "MINI_GAME",
        thumbnail: `/images/activities/${slug}.jpg`,
        difficulty: fallback.difficulty,
        estimatedTime: fallback.estimatedTime,
        points: fallback.points,
        playCount: 1200,
        rating: fallback.rating,
        active: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    } else if (spec && spec.implemented) {
      activity = arcadeActivity(spec);
    } else {
      notFound();
    }
  }

  return (
    <PlayActivityShell activity={activity}>
      <ArcadeGameRenderer slug={activity.slug} />
    </PlayActivityShell>
  );
}
