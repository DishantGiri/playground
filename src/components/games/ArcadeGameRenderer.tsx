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

const SoloEmojiMovies = dynamic(
  () => import("@/components/games/SoloEmojiMovies").then((m) => m.SoloEmojiMovies),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const SoloGuessLocation = dynamic(
  () => import("@/components/games/SoloGuessLocation").then((m) => m.SoloGuessLocation),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const BasketballFlick = dynamic(
  () => import("@/components/games/BasketballFlick").then((m) => m.BasketballFlick),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const RhythmTap = dynamic(
  () => import("@/components/games/RhythmTap").then((m) => m.RhythmTap),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const PlanetJumper = dynamic(
  () => import("@/components/games/arcade/PlanetJumper").then((m) => m.PlanetJumper),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const BridgeBuilder = dynamic(
  () => import("@/components/games/BridgeBuilder").then((m) => m.BridgeBuilder),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const PhysicsBowling = dynamic(
  () => import("@/components/games/PhysicsBowling").then((m) => m.PhysicsBowling),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const MagneticMaze = dynamic(
  () => import("@/components/games/MagneticMaze").then((m) => m.MagneticMaze),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const GravitySandbox = dynamic(
  () => import("@/components/games/GravitySandbox").then((m) => m.GravitySandbox),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const AlienJetpack = dynamic(
  () => import("@/components/games/arcade/AlienJetpack").then((m) => m.AlienJetpack),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const UfoCatcher = dynamic(
  () => import("@/components/games/arcade/UfoCatcher").then((m) => m.UfoCatcher),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const AlienMoonJump = dynamic(
  () => import("@/components/games/arcade/AlienMoonJump").then((m) => m.AlienMoonJump),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const AlienLab = dynamic(
  () => import("@/components/games/AlienLab").then((m) => m.AlienLab),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const SoloAlienRacing = dynamic(
  () => import("@/components/games/SoloAlienRacing").then((m) => m.SoloAlienRacing),
  { ssr: false, loading: () => <GameLoadFallback /> }
);

const ExactMatchGame = dynamic(
  () => import("@/components/games/ExactMatchGame").then((m) => m.ExactMatchGame),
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

const DotsAndBoxes = dynamic(() => import("./DotsAndBoxes").then(m=>m.DotsAndBoxes), { ssr:false, loading:GameLoadFallback });
const NineMensMorris = dynamic(() => import("./NineMensMorris").then(m=>m.NineMensMorris), { ssr:false, loading:GameLoadFallback });
const WhackAMole = dynamic(() => import("./WhackAMole").then(m=>m.WhackAMole), { ssr:false, loading:GameLoadFallback });
const Sudoku = dynamic(() => import("./Sudoku").then(m=>m.Sudoku), { ssr:false, loading:GameLoadFallback });
const DailyWordGuess = dynamic(() => import("./DailyWordGuess").then(m=>m.DailyWordGuess), { ssr:false, loading:GameLoadFallback });
const Hangman = dynamic(() => import("./Hangman").then(m=>m.Hangman), { ssr:false, loading:GameLoadFallback });
const GeneralKnowledgeQuiz = dynamic(() => import("./GeneralKnowledgeQuiz").then(m=>m.GeneralKnowledgeQuiz), { ssr:false, loading:GameLoadFallback });
const FlagCountryQuiz = dynamic(() => import("./FlagCountryQuiz").then(m=>m.FlagCountryQuiz), { ssr:false, loading:GameLoadFallback });
const ScienceQuiz = dynamic(() => import("./ScienceQuiz").then(m=>m.ScienceQuiz), { ssr:false, loading:GameLoadFallback });
const GuessTheCountry = dynamic(() => import("./GuessTheCountry").then(m=>m.GuessTheCountry), { ssr:false, loading:GameLoadFallback });
const TrueOrFalse = dynamic(() => import("./TrueOrFalse").then(m=>m.TrueOrFalse), { ssr:false, loading:GameLoadFallback });
const ConnectFour = dynamic(() => import("./ConnectFour").then(m=>m.ConnectFour), { ssr:false, loading:GameLoadFallback });
const ReactionTest = dynamic(() => import("./ReactionTest").then(m=>m.ReactionTest), { ssr:false, loading:GameLoadFallback });
const MemoryGame = dynamic(() => import("./MemoryGame").then(m=>m.MemoryGame), { ssr:false, loading:GameLoadFallback });
const NumberGuess = dynamic(() => import("./NumberGuess").then(m=>m.NumberGuess), { ssr:false, loading:GameLoadFallback });
const TypingTest = dynamic(() => import("./TypingTest").then(m=>m.TypingTest), { ssr:false, loading:GameLoadFallback });
const WouldYouRather = dynamic(() => import("./WouldYouRather").then(m=>m.WouldYouRather), { ssr:false, loading:GameLoadFallback });
const PixelArtStudio = dynamic(() => import("./PixelArtStudio").then(m=>m.PixelArtStudio), { ssr:false, loading:GameLoadFallback });
const Soundboard = dynamic(() => import("./Soundboard").then(m=>m.Soundboard), { ssr:false, loading:GameLoadFallback });
const ClickFrenzy = dynamic(() => import("./ClickFrenzy").then(m=>m.ClickFrenzy), { ssr:false, loading:GameLoadFallback });
const ShowerThoughts = dynamic(() => import("./ShowerThoughts").then(m=>m.ShowerThoughts), { ssr:false, loading:GameLoadFallback });
const DadJokes = dynamic(() => import("./DadJokes").then(m=>m.DadJokes), { ssr:false, loading:GameLoadFallback });
const PersonalityArchetype = dynamic(() => import("./PersonalityArchetype").then(m=>m.PersonalityArchetype), { ssr:false, loading:GameLoadFallback });
const SoloRpsArena = dynamic(() => import("./SoloRpsArena").then(m=>m.SoloRpsArena), { ssr:false, loading:GameLoadFallback });
const RandomWheel = dynamic(() => import("./RandomWheel").then(m=>m.RandomWheel), { ssr:false, loading:GameLoadFallback });
const SpendBillion = dynamic(() => import("./SpendBillion").then(m=>m.SpendBillion), { ssr:false, loading:GameLoadFallback });
const DontPressButton = dynamic(() => import("./DontPressButton").then(m=>m.DontPressButton), { ssr:false, loading:GameLoadFallback });
const AlienDodge = dynamic(() => import("./AlienDodge"), { ssr:false, loading:GameLoadFallback });
const AlienPlanetBuilder = dynamic(() => import("./AlienPlanetBuilder").then(m=>m.AlienPlanetBuilder), { ssr:false, loading:GameLoadFallback });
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
      case "dots-and-boxes":
        return <DotsAndBoxes key={retryKey} activitySlug={slug} />;
      case "nine-mens-morris":
        return <NineMensMorris key={retryKey} activitySlug={slug} />;
      case "whack-a-mole":
        return <WhackAMole key={retryKey} activitySlug={slug} />;
      case "sudoku":
        return <Sudoku key={retryKey} activitySlug={slug} />;
      case "daily-word-guess":
        return <DailyWordGuess key={retryKey} activitySlug={slug} />;
      case "hangman":
        return <Hangman key={retryKey} activitySlug={slug} />;
      case "general-knowledge-quiz":
        return <GeneralKnowledgeQuiz key={retryKey} activitySlug={slug} />;
      case "flag-country-quiz":
        return <FlagCountryQuiz key={retryKey} activitySlug={slug} />;
      case "science-quiz":
        return <ScienceQuiz key={retryKey} activitySlug={slug} />;
      case "guess-the-country":
        return <GuessTheCountry key={retryKey} activitySlug={slug} />;
      case "true-or-false":
        return <TrueOrFalse key={retryKey} activitySlug={slug} />;
      case "connect-4":
        return <ConnectFour key={retryKey} activitySlug={slug} />;
      case "reaction-test":
        return <ReactionTest key={retryKey} activitySlug={slug} />;
      case "memory-game":
        return <MemoryGame key={retryKey} activitySlug={slug} />;
      case "number-guess":
        return <NumberGuess key={retryKey} activitySlug={slug} />;
      case "typing-test":
        return <TypingTest key={retryKey} activitySlug={slug} />;
      case "would-you-rather":
        return <WouldYouRather key={retryKey} activitySlug={slug} />;
      case "pixel-art":
        return <PixelArtStudio key={retryKey} activitySlug={slug} />;
      case "soundboard":
        return <Soundboard key={retryKey} activitySlug={slug} />;
      case "click-frenzy":
        return <ClickFrenzy key={retryKey} activitySlug={slug} />;
      case "shower-thoughts":
        return <ShowerThoughts key={retryKey} activitySlug={slug} />;
      case "dad-jokes":
        return <DadJokes key={retryKey} activitySlug={slug} />;
      case "personality-archetype":
        return <PersonalityArchetype key={retryKey} activitySlug={slug} />;
      case "rps-arena":
        return <SoloRpsArena key={retryKey} activitySlug={slug} />;
      case "random-wheel":
        return <RandomWheel key={retryKey} activitySlug={slug} />;
      case "spend-a-billion":
        return <SpendBillion key={retryKey} activitySlug={slug} />;
      case "dont-press-the-button":
        return <DontPressButton key={retryKey} activitySlug={slug} />;
      case "alien-dodge":
        return <AlienDodge key={retryKey} />;
      case "alien-planet-builder":
        return <AlienPlanetBuilder key={retryKey} activitySlug={slug} />;
      case "emoji-movie-challenge":
        return <SoloEmojiMovies key={retryKey} activitySlug={slug} />;
      case "guess-the-location":
        return <SoloGuessLocation key={retryKey} activitySlug={slug} />;
      case "basketball-flick":
        return <BasketballFlick key={retryKey} activitySlug={slug} />;
      case "rhythm-tap":
        return <RhythmTap key={retryKey} activitySlug={slug} />;
      case "planet-jumper":
        return <PlanetJumper key={retryKey} />;
      case "bridge-builder":
        return <BridgeBuilder key={retryKey} activitySlug={slug} />;
      case "physics-bowling":
        return <PhysicsBowling key={retryKey} activitySlug={slug} />;
      case "magnetic-maze":
        return <MagneticMaze key={retryKey} activitySlug={slug} />;
      case "gravity-sandbox":
        return <GravitySandbox key={retryKey} activitySlug={slug} />;
      case "alien-jetpack":
        return <AlienJetpack key={retryKey} />;
      case "ufo-catcher":
        return <UfoCatcher key={retryKey} />;
      case "alien-moon-jump":
        return <AlienMoonJump key={retryKey} />;
      case "alien-lab":
        return <AlienLab key={retryKey} activitySlug={slug} />;
      case "alien-racing":
        return <SoloAlienRacing key={retryKey} activitySlug={slug} />;
      case "exact-match":
        return <ExactMatchGame key={retryKey} activitySlug={slug} />;
      default:
        return <ReactionTest key={retryKey} activitySlug={slug} />;
    }
  };

  return (
    <GameErrorBoundary onRetry={() => setRetryKey((k) => k + 1)}>
      {renderInner()}
    </GameErrorBoundary>
  );
}
