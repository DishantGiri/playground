"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dices, Play, Sparkles, Users } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import alienHeroImg from "../../../public/Lime alien gamer in synthwave twilight.png";
import { sound } from "@/lib/audio";
import { usePerformanceMode } from "@/lib/performanceMode";
import type { CatalogItem } from "@/lib/categoryCatalog";

interface GamingHeroProps {
  activities: CatalogItem[];
}

export function GamingHero({ activities }: GamingHeroProps) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { tier: perfTier } = usePerformanceMode();
  const sectionRef = useRef<HTMLElement>(null);
  const bgLayerRef = useRef<HTMLDivElement>(null);
  const propsLayerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [isSurprising, setIsSurprising] = useState(false);

  const allowEffects = !reducedMotion && perfTier !== "low" && inView;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { threshold: 0.02 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!allowEffects || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    const px = nx * 10;
    const py = ny * 7;
    if (bgLayerRef.current) {
      bgLayerRef.current.style.transform = `translate3d(${px * -0.45}px, ${py * -0.45}px, 0) scale(1.03)`;
    }
    if (propsLayerRef.current) {
      propsLayerRef.current.style.transform = `translate3d(${px}px, ${py}px, 0)`;
    }
  };

  const resetParallax = () => {
    if (bgLayerRef.current) {
      bgLayerRef.current.style.transform = "translate3d(0px, 0px, 0) scale(1.03)";
    }
    if (propsLayerRef.current) {
      propsLayerRef.current.style.transform = "translate3d(0px, 0px, 0)";
    }
  };

  const handleSurpriseMe = () => {
    if (isSurprising) return;
    setIsSurprising(true);
    sound.playClick();
    if (activities.length > 0) {
      const pick = activities[Math.floor(Math.random() * activities.length)];
      router.push(pick.playUrl);
    } else {
      router.push("/experiences");
    }
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-5">
      <section
        ref={sectionRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetParallax}
        className={`relative w-full overflow-hidden rounded-[24px] bg-[#140529] border border-[#272D39] min-h-[380px] sm:min-h-[410px] md:min-h-[370px] lg:min-h-[410px] flex flex-col md:flex-row md:items-center ${
          inView ? "" : "perf-offscreen-pause"
        }`}
      >
        {/* Preserved Alien Mascot Background Layer */}
        <div
          ref={bgLayerRef}
          style={
            allowEffects
              ? {
                  transform: "translate3d(0px, 0px, 0) scale(1.03)",
                  transition: "transform 220ms ease-out",
                }
              : undefined
          }
          className="relative w-full h-[220px] sm:h-[260px] md:h-full md:absolute md:inset-0 shrink-0 pointer-events-none select-none"
        >
          <Image
            src={alienHeroImg}
            alt="Lime alien gamer mascot wearing headphones and holding a game controller"
            fill
            priority
            sizes="(max-width: 768px) 100vw, min(100vw, 1600px)"
            className="object-cover object-[74%_20%] md:object-[72%_center] lg:object-center"
          />
          <div
            aria-hidden="true"
            className="md:hidden absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#140529]"
          />
          <div
            aria-hidden="true"
            className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#090B10]/90 via-[#140529]/55 to-transparent"
          />
        </div>

        {/* Floating Original Gaming Props (SVG Parallax Layer on Desktop Right) */}
        <div
          ref={propsLayerRef}
          aria-hidden="true"
          style={
            allowEffects
              ? {
                  transform: "translate3d(0px, 0px, 0)",
                  transition: "transform 180ms ease-out",
                }
              : undefined
          }
          className="hidden md:block pointer-events-none absolute right-[4%] inset-y-0 w-[45%] z-[5] select-none"
        >
          {/* Floating Pixel Star */}
          <svg
            viewBox="0 0 36 36"
            className={`absolute top-[14%] left-[12%] w-8 h-8 text-[#FBBF24] drop-shadow ${
              allowEffects ? "animate-[bounce_6s_ease-in-out_infinite]" : ""
            }`}
            fill="currentColor"
          >
            <path d="M16 2h4v8h8v4h-8v8h-4v-8H8v-4h8V2z" />
          </svg>

          {/* Floating Isometric Puzzle Cube */}
          <svg
            viewBox="0 0 48 48"
            className={`absolute bottom-[16%] left-[6%] w-10 h-10 drop-shadow ${
              allowEffects ? "animate-[pulse_5s_ease-in-out_infinite]" : ""
            }`}
            fill="none"
          >
            <path d="M24 4L42 14V34L24 44L6 34V14L24 4Z" fill="#1B202C" stroke="#22D3EE" strokeWidth="2.5" />
            <path d="M24 4V24M24 24L42 14M24 24L6 14" stroke="#8B5CF6" strokeWidth="2.2" />
          </svg>

          {/* Floating Cyan Spark */}
          <svg
            viewBox="0 0 28 28"
            className="absolute top-[20%] right-[8%] w-6 h-6 text-[#B8F13B]"
            fill="currentColor"
          >
            <circle cx="14" cy="14" r="4" />
            <path d="M14 2V8M14 20V26M2 14H8M20 14H26" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>

        {/* Left Content Column */}
        <div className="relative z-10 w-full md:w-[50%] lg:w-[47%] px-5 sm:px-8 md:pl-[5%] md:pr-6 pb-7 pt-1 md:py-9 flex flex-col justify-center items-start text-left gap-3.5 -mt-4 md:mt-0">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B8F13B]/35 bg-[#090B10]/75 backdrop-blur-xs px-3 py-1 text-xs font-bold text-[#F5F7FA]">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              {!reducedMotion && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#B8F13B] opacity-75" />
              )}
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#B8F13B]" />
            </span>
            <Sparkles className="w-3.5 h-3.5 text-[#B8F13B]" aria-hidden="true" />
            <span>{activities.length} Instant Browser Games · Live 1v1 Rooms</span>
          </div>

          <motion.h1
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.35, ease: "easeOut" }}
            className="font-heading font-black uppercase leading-[0.95] tracking-[-0.04em] text-[38px] sm:text-[46px] lg:text-[58px] xl:text-[66px]"
          >
            <span className="block text-[#F5F7FA]">BORED?</span>
            <span className="block text-[#B8F13B]">LET&apos;S PLAY.</span>
          </motion.h1>

          <p className="text-sm sm:text-base lg:text-[17px] text-[#E2E8F0] font-medium leading-relaxed max-w-md">
            Discover free online games, challenge your friends, and turn your spare time into
            playtime.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
            <Link
              href="/experiences"
              onClick={() => sound.playClick()}
              className="h-12 px-6 rounded-[14px] bg-[#B8F13B] hover:bg-[#CCFF55] text-[#090B10] font-heading text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5 active:scale-[0.97]"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Play Now</span>
            </Link>

            <Link
              href="/multiplayer"
              onClick={() => sound.playClick()}
              className="h-12 px-5 rounded-[14px] bg-[#141821]/85 hover:bg-[#1B202C] text-[#F5F7FA] border border-[#272D39] hover:border-[#8B5CF6]/60 backdrop-blur-xs font-heading text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5 active:scale-[0.97]"
            >
              <Users className="w-4 h-4 text-[#B8F13B]" aria-hidden="true" />
              <span>Play with Friends</span>
            </Link>

            <button
              type="button"
              disabled={isSurprising}
              onClick={handleSurpriseMe}
              className="h-12 px-4 rounded-[14px] bg-[#1B202C]/90 hover:bg-[#272D39] text-[#22D3EE] border border-[#22D3EE]/35 font-heading text-sm font-bold inline-flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5 active:scale-[0.97] cursor-pointer disabled:opacity-60"
            >
              <Dices className="w-4 h-4" aria-hidden="true" />
              <span>{isSurprising ? "Picking…" : "Surprise Me"}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
