import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Explore All Free Online Browser Games & Quizzes | Bored?",
  description:
    "Search and filter every free browser game, quiz, puzzle, word challenge, arcade duel, and creative toy on Bored? by category, difficulty, or play time.",
  path: "/explore",
  image: "/images/thumbs/sudoku.webp",
});

export default function ExploreLayout({ children }: { children: React.ReactNode }) {
  return children;
}
