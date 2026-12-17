"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import { Outfit } from "next/font/google";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Dices, Users, Search } from "lucide-react";
import alienHeroImg from "../../../public/Lime alien gamer in synthwave twilight.png";
import { sound } from "@/lib/audio";
import { JoinRoomDialog } from "@/components/multiplayer/JoinRoomDialog";
import { ActivityCard } from "@/components/activities/ActivityCard";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["800", "900"],
  display: "swap",
});

interface Activity {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  type: string;
  thumbnail: string;
  difficulty: string;
  estimatedTime: string;
  points: number;
  playCount: number;
  rating: number;
}

interface MainMenuProps {
  activities: Activity[];
}

export function MainMenu({ activities }: MainMenuProps) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [joinOpen, setJoinOpen] = useState(false);
  const [isSurprising, setIsSurprising] = useState(false);

  // Library Explorer state (below the fold)
  const [searchQuery, setSearchQuery] = useState("");
  const [favorites, setFavorites] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const savedFavs = localStorage.getItem("bored_fav_games");
      return savedFavs ? JSON.parse(savedFavs) : [];
    } catch {
      return [];
    }
  });

  const handleSurpriseMe = async () => {
    if (isSurprising) return;
    setIsSurprising(true);
    sound.playClick();

    try {
      const res = await fetch("/api/surprise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.targetUrl) {
          router.push(data.targetUrl);
          return;
        }
      }
    } catch {
      // fall through to local random playable activity
    } finally {
      setIsSurprising(false);
    }

    if (activities.length > 0) {
      const pick = activities[Math.floor(Math.random() * activities.length)];
      const isQuiz = pick.category === "QUIZ" || pick.type === "TRIVIA";
      router.push(isQuiz ? `/quiz/${pick.slug}` : `/play/${pick.slug}`);
    } else {
      router.push("/explore");
    }
  };

  const toggleFavorite = (slug: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    sound.playClick();
    const updated = favorites.includes(slug)
      ? favorites.filter((s) => s !== slug)
      : [...favorites, slug];
    setFavorites(updated);
    try {
      localStorage.setItem("bored_fav_games", JSON.stringify(updated));
    } catch {}
  };

  const filteredActivities = useMemo(() => {
    if (!searchQuery.trim()) return activities;
    const q = searchQuery.toLowerCase();
    return activities.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    );
  }, [activities, searchQuery]);

  return (
    <div className="w-full min-w-0 bg-[#0B0D12]">
      {/* ===================================================================== */}
      {/* HOMEPAGE HERO BANNER (max-w-1600px, 24px margin below navbar, 3:1)    */}
      {/* ===================================================================== */}
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <section className="relative w-full overflow-hidden rounded-[24px] bg-[#15042C] md:min-h-[340px] lg:aspect-[3/1] flex flex-col md:flex-row md:items-center border border-[#2B303B]/60">
          {/* Existing Alien Artwork: stacked above copy on mobile, full-bleed fill background on md+ */}
          <div className="relative w-full h-[230px] sm:h-[280px] md:h-full md:absolute md:inset-0 shrink-0">
            <Image
              src={alienHeroImg}
              alt="Lime alien gamer wearing purple headphones and holding a controller"
              fill
              priority
              sizes="(max-width: 768px) 100vw, min(100vw, 1600px)"
              className="object-cover object-[74%_22%] md:object-[72%_center] lg:object-center"
            />

            {/* Mobile-only bottom fade blending mascot into the deep purple copy container */}
            <div
              aria-hidden="true"
              className="md:hidden absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#15042C] pointer-events-none"
            />
          </div>

          {/* Left 45% Vertically Centered Content Block with 5-6% Left Padding */}
          <div className="relative z-10 w-full md:w-[46%] pl-[5.5%] pr-[5.5%] md:pr-4 pb-7 pt-2 md:py-6 flex flex-col justify-center items-start text-left gap-3.5 sm:gap-4 -mt-4 md:mt-0">
            <motion.h1
              initial={reducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.4, ease: "easeOut" }}
              className={`${outfit.className} font-extrabold leading-none tracking-[-0.04em] text-[38px] sm:text-[42px] md:text-[48px] lg:text-[64px] xl:text-[76px]`}
            >
              <span className="block text-[#FFFFFF]">Bored?</span>
              <span className="block text-[#BEF43E]">Let&apos;s play.</span>
            </motion.h1>

            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.4,
                delay: reducedMotion ? 0 : 0.1,
                ease: "easeOut",
              }}
              className="text-base sm:text-lg lg:text-[19px] text-white/85 font-medium leading-snug max-w-md"
            >
              Instant games, solo or with friends.
            </motion.p>

            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.4,
                delay: reducedMotion ? 0 : 0.2,
                ease: "easeOut",
              }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <motion.button
                type="button"
                disabled={isSurprising}
                onClick={handleSurpriseMe}
                whileHover={reducedMotion ? undefined : { y: -2 }}
                whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="group h-[52px] px-5 sm:px-6 rounded-[14px] bg-[#BEF43E] hover:bg-[#CCFF52] text-[#0B0D12] font-display text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Dices className="w-5 h-5 group-hover:rotate-12 transition-transform duration-200" />
                <span>{isSurprising ? "Picking…" : "Surprise Me"}</span>
              </motion.button>

              <motion.button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setJoinOpen(true);
                }}
                whileHover={reducedMotion ? undefined : { y: -2 }}
                whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="h-[52px] px-5 sm:px-6 rounded-[14px] bg-[#220B45]/65 hover:bg-[#2F105C]/75 text-white border border-white/25 backdrop-blur-md font-display text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
              >
                <Users className="w-4 h-4 text-[#BEF43E]" />
                <span>Join Room</span>
              </motion.button>
            </motion.div>
          </div>
        </section>
      </div>

      {/* ===================================================================== */}
      {/* FULL GAME LIBRARY (Preserved below the hero)                          */}
      {/* ===================================================================== */}
      <section
        id="arcade-library"
        className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC]">
              Arcade Library ({filteredActivities.length})
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Solo mini-games, logic puzzles, and trivia challenges
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search games or quizzes…"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#171A22] border border-[#2B303B] focus:border-[#BEF43E] focus:outline-none text-xs font-medium text-[#F8FAFC]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredActivities.map((act) => (
            <ActivityCard
              key={act.id}
              activity={act}
              isFavorite={favorites.includes(act.slug)}
              onFavoriteToggle={toggleFavorite}
            />
          ))}
        </div>
      </section>

      {/* Existing 4-digit Room Dialog */}
      <JoinRoomDialog isOpen={joinOpen} onClose={() => setJoinOpen(false)} />
    </div>
  );
}
