import { Suspense } from "react";
import type { Metadata } from "next";
import { MultiplayerArena } from "@/components/multiplayer/MultiplayerArena";
import { MultiplayerSkeleton } from "@/components/multiplayer/MultiplayerGameGrid";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Online Multiplayer Games — Play 2 Player Browser Games | Bored?",
  description:
    "Play online multiplayer games and 2-player browser games with friends using 4-digit room codes or quick matchmaking—Connect 4, Dots & Boxes, Nine Men's Morris, Quiz Battle, and more.",
  path: "/multiplayer",
  image: "/images/thumbs/connect-4.webp",
});

export default function MultiplayerPage() {
  return (
    <div className="min-h-[calc(100dvh-4rem)] w-full bg-[#0B0D12]">
      <Suspense
        fallback={
          <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <MultiplayerSkeleton />
          </div>
        }
      >
        <MultiplayerArena />
      </Suspense>
    </div>
  );
}
