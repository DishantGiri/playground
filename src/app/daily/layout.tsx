import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Daily Challenges & Streak Rewards | Bored?",
  description:
    "Complete daily browser game missions on Bored? to build your play streak and earn bonus XP multipliers.",
  path: "/daily",
  image: "/images/thumbs/daily-word-guess.webp",
});

export default function DailyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
