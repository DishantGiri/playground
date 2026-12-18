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
    question: "Are Bored? games free to play?",
    answer:
      "Yes. Every solo game, trivia quiz, creative toy, and multiplayer room on Bored? is free to play directly in your web browser without paying to unlock games.",
  },
  {
    question: "Can I play with friends?",
    answer:
      "Yes. Head to Multiplayer Arena or click Play with Friends to create a private 4-digit room code or quick-match an opponent in games like Connect 4, Dots & Boxes, Nine Men's Morris, Memory Card Duel, Tic-Tac-Toe Blitz, and Quiz Battle.",
  },
  {
    question: "Do I need to download anything?",
    answer:
      "No downloads or installs are required. Pick any game card and start playing immediately in your desktop or mobile browser.",
  },
  {
    question: "Can I play on my phone?",
    answer:
      "Yes. Games, quizzes, leaderboards, and multiplayer lobbies are built to work on mobile touchscreens as well as desktop keyboards and mice.",
  },
  {
    question: "How do I invite someone to a multiplayer room?",
    answer:
      "Create a room for any supported multiplayer game to generate a 4-digit room code and shareable invitation link, then send either one to a friend so they can join directly from Join Room.",
  },
] as const;
