import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Create Account | Bored?",
  description: "Create a Bored? account to save scores, daily streaks, and leaderboard rankings.",
  path: "/register",
  noindex: true,
});

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
