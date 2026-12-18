import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Player Profile | Bored?",
  description: "Manage your Bored? profile, XP progress, and streak history.",
  path: "/profile",
  noindex: true,
});

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return children;
}
