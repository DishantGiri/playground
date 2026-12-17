import { Suspense } from "react";
import { Metadata } from "next";
import { MultiplayerArena } from "@/components/multiplayer/MultiplayerArena";
import { MultiplayerSkeleton } from "@/components/multiplayer/MultiplayerGameGrid";

export const metadata: Metadata = {
  title: "Multiplayer Arena | Bored?",
  description:
    "Challenge a friend or find an opponent across live 1v1 strategy, puzzle, memory, and speed duels.",
};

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
