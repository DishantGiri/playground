import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "XP Leaderboard & Player Rankings | Bored?",
  description:
    "See top Bored? players across all-time, weekly, and monthly XP leaderboards. Play games and quizzes to climb the rankings.",
  path: "/leaderboard",
  image: "/images/thumbs/general-knowledge-quiz.webp",
});

export default function LeaderboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
