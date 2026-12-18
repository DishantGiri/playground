import type { Metadata } from "next";

export const SITE_NAME = "Bored?";
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.AUTH_URL ||
  "https://boardgames.work.gd"
).replace(/\/+$/, "");

export const DEFAULT_OG_IMAGE = "/images/thumbs/dots-and-boxes.webp";

export function canonicalUrl(path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return clean === "/" ? SITE_URL : `${SITE_URL}${clean}`;
}

export interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  image?: string;
  noindex?: boolean;
  type?: "website" | "article";
}

export function buildPageMetadata({
  title,
  description,
  path,
  image = DEFAULT_OG_IMAGE,
  noindex = false,
  type = "website",
}: PageMetadataInput): Metadata {
  const url = canonicalUrl(path);
  const fullImage = image.startsWith("http") ? image : `${SITE_URL}${image}`;

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    robots: noindex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type,
      images: [
        {
          url: fullImage,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [fullImage],
    },
  };
}

export const HOME_FAQS = [
  {
    question: "Are all games free to play?",
    answer:
      "Yes. Every solo game, quiz, word puzzle, creative toy, and multiplayer room on Bored? is completely free to play right in your browser.",
  },
  {
    question: "Do I need to download anything?",
    answer:
      "No downloads, apps, or installers are needed. Click any game card to launch immediately inside your desktop or mobile web browser.",
  },
  {
    question: "Can I play games with friends?",
    answer:
      "Yes. Open any multiplayer-enabled game or visit Multiplayer Arena to create a private room with a 4-digit invite code or jump into quick matchmaking.",
  },
  {
    question: "Can I play without creating an account?",
    answer:
      "Yes. You can play solo games, quizzes, and multiplayer friend rooms immediately as a guest, with local browser storage keeping your nickname and recent history.",
  },
  {
    question: "Can I play on mobile?",
    answer:
      "Yes. Games, controls, lobbies, and discovery pages are designed for touchscreens across phones and tablets as well as desktop keyboards and mice.",
  },
  {
    question: "How do multiplayer rooms work?",
    answer:
      "Creating a room assigns you as host and generates a 4-digit room code plus a shareable invite link so friends can join your lobby directly.",
  },
  {
    question: "How are my game scores saved?",
    answer:
      "Your recent game sessions and personal preferences are saved locally in your browser automatically, and signed-in players also sync XP and streaks to the leaderboard.",
  },
  {
    question: "How do daily challenges work?",
    answer:
      "Daily Challenges give you fresh daily missions—complete qualifying games or quizzes before the daily reset to build your streak and earn XP boosts.",
  },
  {
    question: "How can I discover new games?",
    answer:
      "Use the homepage search bar (or press Ctrl+K), filter all games on the Experiences page by category or play time, or hit Surprise Me to launch a random pick.",
  },
  {
    question: "What types of games are available?",
    answer:
      "Bored? spans quick arcade reflex games, 9x9 Sudoku and logic puzzles, 5-letter word challenges and Hangman, trivia and geography quizzes, tabletop strategy boards, creative toys, and real-time 1v1 or group duels.",
  },
] as const;
