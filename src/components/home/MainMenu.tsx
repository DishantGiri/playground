"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Outfit } from "next/font/google";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Compass,
  Dices,
  Flame,
  Gamepad2,
  HelpCircle,
  KeyRound,
  Play,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import alienHeroImg from "../../../public/Lime alien gamer in synthwave twilight.png";
import { sound } from "@/lib/audio";
import { JoinRoomDialog } from "@/components/multiplayer/JoinRoomDialog";
import { DiscoveryGameCard } from "@/components/games/DiscoveryGameCard";
import { CATEGORY_LIST, getGamesByCategory } from "@/lib/categoryCatalog";
import { HOME_FAQS } from "@/lib/seo";
import type { HomeCatalogItem } from "@/app/page";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["800", "900"],
  display: "swap",
});

const POPULAR_SLUGS = [
  "sudoku",
  "connect-4",
  "dots-and-boxes",
  "daily-word-guess",
  "guess-the-country",
  "reaction-test",
  "memory-game",
  "typing-test",
];

const MULTIPLAYER_SHOWCASE_SLUGS = [
  "connect-4",
  "dots-and-boxes",
  "nine-mens-morris",
  "quiz-battle",
];

interface MainMenuProps {
  activities: HomeCatalogItem[];
  recentSlugs?: string[];
}

export function MainMenu({ activities, recentSlugs = [] }: MainMenuProps) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [joinOpen, setJoinOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const bySlug = useMemo(() => {
    const map = new Map<string, HomeCatalogItem>();
    for (const act of activities) {
      map.set(act.slug, act);
    }
    return map;
  }, [activities]);

  const popularGames = useMemo(() => {
    const selected: HomeCatalogItem[] = [];
    for (const slug of POPULAR_SLUGS) {
      const hit = bySlug.get(slug);
      if (hit) selected.push(hit);
    }
    if (selected.length < 8) {
      for (const act of [...activities].sort((a, b) => b.playCount - a.playCount)) {
        if (selected.length >= 8) break;
        if (!selected.some((s) => s.slug === act.slug)) selected.push(act);
      }
    }
    return selected.slice(0, 8);
  }, [activities, bySlug]);

  const recentGames = useMemo(() => {
    return recentSlugs
      .map((slug) => bySlug.get(slug))
      .filter((item): item is HomeCatalogItem => Boolean(item))
      .slice(0, 4);
  }, [recentSlugs, bySlug]);

  const multiplayerGames = useMemo(() => {
    const selected: HomeCatalogItem[] = [];
    for (const slug of MULTIPLAYER_SHOWCASE_SLUGS) {
      const hit = bySlug.get(slug);
      if (hit) selected.push(hit);
    }
    if (selected.length < 4) {
      for (const act of activities) {
        if (selected.length >= 4) break;
        if (act.isMultiplayer && !selected.some((s) => s.slug === act.slug)) {
          selected.push(act);
        }
      }
    }
    return selected.slice(0, 4);
  }, [activities, bySlug]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of CATEGORY_LIST) {
      counts[cat.slug] = getGamesByCategory(cat.slug).length;
    }
    return counts;
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return activities
      .filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          a.categoryLabel.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q) ||
          a.slug.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [activities, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    sound.playClick();
    router.push(q ? `/experiences?search=${encodeURIComponent(q)}` : "/experiences");
  };

  return (
    <div className="w-full min-w-0 bg-[#090B10] text-[#F8FAFC]">
      {/* ===================================================================== */}
      {/* HERO BANNER                                                           */}
      {/* ===================================================================== */}
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <section className="relative w-full overflow-hidden rounded-[24px] bg-[#15042C] md:min-h-[340px] lg:aspect-[3/1] flex flex-col md:flex-row md:items-center border border-[#2A3140]/80">
          <div className="relative w-full h-[225px] sm:h-[270px] md:h-full md:absolute md:inset-0 shrink-0">
            <Image
              src={alienHeroImg}
              alt="Lime alien gamer wearing purple headphones and holding a controller"
              fill
              priority
              sizes="(max-width: 768px) 100vw, min(100vw, 1600px)"
              className="object-cover object-[74%_22%] md:object-[72%_center] lg:object-center"
            />
            <div
              aria-hidden="true"
              className="md:hidden absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#15042C] pointer-events-none"
            />
          </div>

          <div className="relative z-10 w-full md:w-[46%] pl-[5.5%] pr-[5.5%] md:pr-4 pb-7 pt-2 md:py-6 flex flex-col justify-center items-start text-left gap-3 sm:gap-4 -mt-4 md:mt-0">
            <motion.h1
              initial={reducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.35, ease: "easeOut" }}
              className={`${outfit.className} font-extrabold leading-[0.98] tracking-[-0.04em] text-[34px] sm:text-[40px] md:text-[42px] lg:text-[54px] xl:text-[64px]`}
            >
              <span className="block text-[#FFFFFF]">Bored?</span>
              <span className="block text-[#BEF43E]">Find Your Next Game.</span>
            </motion.h1>

            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.35,
                delay: reducedMotion ? 0 : 0.08,
                ease: "easeOut",
              }}
              className="text-sm sm:text-base lg:text-[17px] text-white/85 font-medium leading-snug max-w-lg"
            >
              Pick a quick challenge, solve a puzzle, test your reflexes, or play live with
              friends right in your browser.
            </motion.p>

            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.35,
                delay: reducedMotion ? 0 : 0.16,
                ease: "easeOut",
              }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <Link
                href="/experiences"
                onClick={() => sound.playClick()}
                className="h-[50px] px-6 rounded-[14px] bg-[#BEF43E] hover:bg-[#CCFF52] text-[#090B10] font-display text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5 active:scale-[0.97]"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Play Now</span>
              </Link>

              <Link
                href="/multiplayer"
                onClick={() => sound.playClick()}
                className="h-[50px] px-5 rounded-[14px] bg-[#220B45]/75 hover:bg-[#2F105C]/85 text-white border border-white/25 backdrop-blur-md font-display text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5 active:scale-[0.97]"
              >
                <Users className="w-4 h-4 text-[#BEF43E]" aria-hidden="true" />
                <span>Play with Friends</span>
              </Link>
            </motion.div>
          </div>
        </section>
      </div>

      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12">
        {/* =================================================================== */}
        {/* VISIBLE GAME SEARCH BAR                                             */}
        {/* =================================================================== */}
        <section aria-labelledby="quick-search-heading" className="space-y-4">
          <div className="rounded-2xl border border-[#2A3140] bg-[#10131A] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 id="quick-search-heading" className="font-heading text-lg sm:text-xl font-bold text-white">
                  Jump right into a game
                </h2>
                <p className="text-xs sm:text-sm text-[#94A3B8]">
                  Search across {activities.length} free browser games or browse the full directory.
                </p>
              </div>

              <form onSubmit={handleSearchSubmit} className="flex w-full lg:max-w-xl items-center gap-2">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Sudoku, Connect 4, word games, quizzes…"
                    aria-label="Search games on Bored?"
                    className="w-full h-12 rounded-xl border border-[#2A3140] bg-[#171B24] pl-10 pr-9 text-sm text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#BEF43E] transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#94A3B8] hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="h-12 px-4 sm:px-5 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#090B10] text-xs sm:text-sm font-extrabold shrink-0 cursor-pointer transition-colors"
                >
                  Search
                </button>
              </form>
            </div>

            {searchQuery.trim() && (
              <div className="pt-2 border-t border-[#2A3140] space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-[#94A3B8]">
                  <span>
                    Top matches for &ldquo;<strong className="text-white">{searchQuery.trim()}</strong>&rdquo;
                  </span>
                  <Link
                    href={`/experiences?search=${encodeURIComponent(searchQuery.trim())}`}
                    className="font-semibold text-[#BEF43E] hover:underline"
                  >
                    Open all results in /experiences →
                  </Link>
                </div>

                {searchResults.length > 0 ? (
                  <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-4">
                    {searchResults.map((game) => (
                      <DiscoveryGameCard
                        key={`srch-${game.slug}`}
                        game={game}
                        categoryLabel={game.categoryLabel}
                        ctaLabel="Play"
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[#94A3B8] py-3">
                    No direct matches for &ldquo;{searchQuery.trim()}&rdquo;.{" "}
                    <Link href="/experiences" className="text-[#BEF43E] font-semibold hover:underline">
                      Browse all {activities.length} games
                    </Link>
                    .
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* =================================================================== */}
        {/* POPULAR GAMES                                                       */}
        {/* =================================================================== */}
        <section aria-labelledby="popular-heading" className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#BEF43E] mb-1">
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                Player Favorites
              </div>
              <h2 id="popular-heading" className="font-heading text-2xl font-bold text-white">
                Popular Games
              </h2>
              <p className="text-sm text-[#94A3B8]">
                Top picks across puzzles, strategy classics, word games, and speed tests.
              </p>
            </div>
            <Link
              href="/experiences?sort=popular"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#BEF43E] hover:underline shrink-0"
            >
              <span>All popular games</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {popularGames.map((game, idx) => (
              <DiscoveryGameCard
                key={`pop-${game.slug}`}
                game={game}
                categoryLabel={game.categoryLabel}
                ctaLabel="Play"
                priority={idx < 4}
              />
            ))}
          </div>
        </section>

        {/* =================================================================== */}
        {/* BROWSE BY CATEGORY                                                  */}
        {/* =================================================================== */}
        <section aria-labelledby="categories-heading" className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#818CF8] mb-1">
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                Find Your Mood
              </div>
              <h2 id="categories-heading" className="font-heading text-2xl font-bold text-white">
                Browse by Category
              </h2>
              <p className="text-sm text-[#94A3B8]">
                Jump straight to arcade challenges, puzzles, word games, trivia, strategy boards, or
                2-player rooms.
              </p>
            </div>
            <Link
              href="/experiences"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#BEF43E] hover:underline shrink-0"
            >
              <span>Full catalog</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
            {CATEGORY_LIST.map((cat) => (
              <Link
                key={cat.slug}
                href={`/games/${cat.slug}`}
                className="group rounded-2xl border border-[#2A3140] bg-[#171B24] p-4 flex flex-col justify-between gap-2 hover:border-[#BEF43E]/60 hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white group-hover:text-[#BEF43E] transition-colors">
                    {cat.name.replace(" Games", "")}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-[#94A3B8] bg-[#10131A] border border-[#2A3140] rounded-md px-1.5 py-0.5">
                    {categoryCounts[cat.slug] ?? 0}
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8] line-clamp-2">{cat.shortLabel}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* =================================================================== */}
        {/* RECENTLY ADDED GAMES                                                */}
        {/* =================================================================== */}
        {recentGames.length > 0 && (
          <section aria-labelledby="recent-heading" className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FBBF24] mb-1">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Fresh Additions
                </div>
                <h2 id="recent-heading" className="font-heading text-2xl font-bold text-white">
                  Recently Added
                </h2>
                <p className="text-sm text-[#94A3B8]">
                  Newest puzzle rooms, reflex games, and geography challenges added to the arcade.
                </p>
              </div>
              <Link
                href="/experiences"
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#BEF43E] hover:underline shrink-0"
              >
                <span>See what&apos;s new</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {recentGames.map((game) => (
                <DiscoveryGameCard
                  key={`rec-${game.slug}`}
                  game={game}
                  categoryLabel={game.categoryLabel}
                  ctaLabel="Play"
                  badge="New"
                />
              ))}
            </div>
          </section>
        )}

        {/* =================================================================== */}
        {/* PLAY WITH FRIENDS                                                   */}
        {/* =================================================================== */}
        <section
          aria-labelledby="friends-heading"
          className="rounded-3xl border border-[#2A3140] bg-[#10131A] p-5 sm:p-7 space-y-5"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#BEF43E]">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                Private 4-Digit Room Codes
              </div>
              <h2 id="friends-heading" className="font-heading text-2xl font-bold text-white">
                Play with Friends Online
              </h2>
              <p className="text-sm text-[#94A3B8] max-w-2xl">
                Create a room in seconds, share the 4-digit code or invite link, and play live
                head-to-head matches together.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setJoinOpen(true);
                }}
                className="h-11 px-4 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#090B10] text-sm font-extrabold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                <span>Join with Code</span>
              </button>
              <Link
                href="/multiplayer"
                className="h-11 px-4 rounded-xl border border-[#2A3140] bg-[#171B24] hover:bg-[#202632] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>Open Multiplayer Arena</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {multiplayerGames.map((game) => (
              <DiscoveryGameCard
                key={`mp-${game.slug}`}
                game={game}
                categoryLabel={game.categoryLabel}
                ctaLabel="Play"
              />
            ))}
          </div>
        </section>

        {/* =================================================================== */}
        {/* EXPLORE ALL GAMES CTA                                               */}
        {/* =================================================================== */}
        <section
          aria-label="Explore full game library"
          className="rounded-3xl border border-[#BEF43E]/35 bg-[#141A12] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
        >
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#BEF43E]">
              <Gamepad2 className="w-4 h-4" aria-hidden="true" />
              Complete Arcade Collection
            </div>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-white">
              Ready to browse all {activities.length} games?
            </h2>
            <p className="text-sm text-[#CBD5E1]">
              Filter every puzzle, word game, trivia challenge, and multiplayer duel by category,
              difficulty, or session time.
            </p>
          </div>

          <Link
            href="/experiences"
            className="h-12 px-6 rounded-xl bg-[#BEF43E] hover:bg-[#CCFF52] text-[#090B10] font-extrabold text-sm inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
          >
            <span>Explore All Games</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </section>

        {/* =================================================================== */}
        {/* ORIGINAL SITE OVERVIEW & HELPFUL FAQ                                */}
        {/* =================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
          <section
            aria-labelledby="about-site-heading"
            className="lg:col-span-5 rounded-3xl border border-[#2A3140] bg-[#171B24] p-6 sm:p-8 space-y-5"
          >
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#BEF43E]">
              <Dices className="w-4 h-4" aria-hidden="true" />
              Instant Browser Play
            </div>
            <h2 id="about-site-heading" className="font-heading text-2xl font-bold text-white">
              About Bored?
            </h2>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              Bored? is built for fast, friction-free breaks directly in your browser. Open a game,
              check the controls, and start playing immediately without downloads or bloated menus.
            </p>
            <ol className="space-y-4 text-sm">
              <li className="flex gap-3">
                <span className="h-7 w-7 shrink-0 rounded-lg bg-[#BEF43E]/15 text-[#BEF43E] font-mono font-bold text-xs flex items-center justify-center border border-[#BEF43E]/30">
                  1
                </span>
                <div>
                  <h3 className="font-semibold text-white">Pick any game or quiz</h3>
                  <p className="text-[#94A3B8] text-xs mt-0.5">
                    Choose from classic logic puzzles, reflex arcade runs, word challenges, and
                    geography quizzes tuned for both desktop and mobile screens.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="h-7 w-7 shrink-0 rounded-lg bg-[#BEF43E]/15 text-[#BEF43E] font-mono font-bold text-xs flex items-center justify-center border border-[#BEF43E]/30">
                  2
                </span>
                <div>
                  <h3 className="font-semibold text-white">Invite a friend with a room code</h3>
                  <p className="text-[#94A3B8] text-xs mt-0.5">
                    Create a private lobby for two-player duels and send your 4-digit room code or
                    direct join link.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="h-7 w-7 shrink-0 rounded-lg bg-[#BEF43E]/15 text-[#BEF43E] font-mono font-bold text-xs flex items-center justify-center border border-[#BEF43E]/30">
                  3
                </span>
                <div>
                  <h3 className="font-semibold text-white">Build daily streaks</h3>
                  <p className="text-[#94A3B8] text-xs mt-0.5">
                    Complete Daily Challenges and optionally sign in to track XP across the site
                    leaderboard.
                  </p>
                </div>
              </li>
            </ol>
          </section>

          <section
            aria-labelledby="faq-heading"
            className="lg:col-span-7 rounded-3xl border border-[#2A3140] bg-[#171B24] p-6 sm:p-8 space-y-5"
          >
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#BEF43E]">
              <HelpCircle className="w-4 h-4" aria-hidden="true" />
              FAQ
            </div>
            <h2 id="faq-heading" className="font-heading text-2xl font-bold text-white">
              Frequently Asked Questions
            </h2>
            <dl className="divide-y divide-[#2A3140]">
              {HOME_FAQS.map((faq) => (
                <div key={faq.question} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                  <dt className="text-sm sm:text-base font-semibold text-white">{faq.question}</dt>
                  <dd className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
                    {faq.answer}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>

      {/* Existing 4-digit Room Dialog */}
      <JoinRoomDialog isOpen={joinOpen} onClose={() => setJoinOpen(false)} />
    </div>
  );
}
