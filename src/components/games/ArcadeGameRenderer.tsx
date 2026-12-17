"use client";

import React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { RotateCcw, ArrowLeft, Loader2 } from "lucide-react";

function GameLoadFallback() {
  return (
    <div className="w-full max-w-3xl min-h-[360px] rounded-2xl bg-[#171A22] border border-[#2B303B] flex flex-col items-center justify-center gap-3 p-6 text-center">
      <Loader2 className="w-7 h-7 text-[#BEF43E] animate-spin" />
      <p className="text-sm font-medium text-[#B4B6C5]">Loading game arena…</p>
    </div>
  );
}

class GameErrorBoundary extends React.Component<
  { children: React.ReactNode; onRetry: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onRetry: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full max-w-md rounded-2xl bg-[#171A22] border border-[#2B303B] p-6 text-center space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            Could not load this game
          </h2>
          <p className="text-xs text-[#B4B6C5]">
            A component failed to initialize. Retry loading or return to the game library.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                this.props.onRetry();
              }}
              className="min-h-[44px] px-4 rounded-xl bg-[#BEF43E] text-[#0B0D12] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry</span>
            </button>
            <Link
              href="/explore"
              className="min-h-[44px] px-4 rounded-xl bg-[#20232C] border border-[#2B303B] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Games</span>
            </Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const AimTrainer = dynamic(
  () => import("@/components/games/AimTrainer").then((m) => m.AimTrainer),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const AlienEscape = dynamic(
  () => import("@/components/games/AlienEscape").then((m) => m.AlienEscape),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const StackTower = dynamic(
  () => import("@/components/games/StackTower").then((m) => m.StackTower),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const GravitySwitch = dynamic(
  () => import("@/components/games/GravitySwitch").then((m) => m.GravitySwitch),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const BladeToss = dynamic(
  () => import("@/components/games/BladeToss").then((m) => m.BladeToss),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const TrafficEscape = dynamic(
  () => import("@/components/games/TrafficEscape").then((m) => m.TrafficEscape),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const SlidingPuzzle = dynamic(
  () => import("@/components/games/SlidingPuzzle").then((m) => m.SlidingPuzzle),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const MemorySequence = dynamic(
  () => import("@/components/games/MemorySequence").then((m) => m.MemorySequence),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const ColorSwitchChallenge = dynamic(
  () => import("@/components/games/ColorSwitchChallenge").then((m) => m.ColorSwitchChallenge),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const ShadowRunner = dynamic(() => import("./arcade/ShadowRunner"), { ssr: false, loading: GameLoadFallback });

const DualTracks = dynamic(() => import("./arcade/DualTracks"), { ssr: false, loading: GameLoadFallback });

const FeedAlien = dynamic(() => import("./arcade/FeedAlien"), { ssr: false, loading: GameLoadFallback });

export function ArcadeGameRenderer({ slug }: { slug: string }) {
  const [retryKey, setRetryKey] = React.useState(0);

  const renderInner = () => {
    switch (slug) {
      case "aim-trainer":
        return <AimTrainer key={retryKey} activitySlug={slug} />;
      case "alien-escape":
        return <AlienEscape key={retryKey} activitySlug={slug} />;
      case "stack-tower":
        return <StackTower key={retryKey} activitySlug={slug} />;
      case "gravity-switch":
        return <GravitySwitch key={retryKey} activitySlug={slug} />;
      case "blade-toss":
        return <BladeToss key={retryKey} activitySlug={slug} />;
      case "traffic-escape":
        return <TrafficEscape key={retryKey} activitySlug={slug} />;
      case "sliding-puzzle":
        return <SlidingPuzzle key={retryKey} activitySlug={slug} />;
      case "memory-sequence":
        return <MemorySequence key={retryKey} activitySlug={slug} />;
      case "color-switch-challenge":
        return <ColorSwitchChallenge key={retryKey} activitySlug={slug} />;
      case "shadow-runner":
        return <ShadowRunner key={retryKey} />;
      case "one-brain-two-hands":
        return <DualTracks key={retryKey} />;
      case "feed-the-alien":
        return <FeedAlien key={retryKey} />;
      default:
        return null;
    }
  };

  return (
    <GameErrorBoundary onRetry={() => setRetryKey((k) => k + 1)}>
      {renderInner()}
    </GameErrorBoundary>
  );
}
