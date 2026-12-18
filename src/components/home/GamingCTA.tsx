"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Dices, Play } from "lucide-react";
import { sound } from "@/lib/audio";
import type { CatalogItem } from "@/lib/categoryCatalog";

interface GamingCTAProps {
  activities: CatalogItem[];
}

export function GamingCTA({ activities }: GamingCTAProps) {
  const router = useRouter();
  const [picking, setPicking] = useState(false);

  const handleSurprise = async () => {
    if (picking) return;
    setPicking(true);
    sound.playClick();
    try {
      const res = await fetch("/api/surprise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const data = (await res.json()) as { targetUrl?: string };
        if (data?.targetUrl) {
          router.push(data.targetUrl);
          return;
        }
      }
    } catch {
      // Fallback below
    } finally {
      setPicking(false);
    }

    if (activities.length > 0) {
      const pick = activities[Math.floor(Math.random() * activities.length)];
      router.push(pick.playUrl);
    } else {
      router.push("/experiences");
    }
  };

  return (
    <section
      aria-labelledby="final-cta-heading"
      className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pb-4"
    >
      <div className="relative overflow-hidden rounded-[24px] border border-[#272D39] bg-gradient-to-r from-[#141821] via-[#1B1233] to-[#111912] p-7 sm:p-10 lg:p-12 flex flex-col md:flex-row items-center justify-between gap-8">
        {/* Subtle Animated Perspective Grid Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(to right, #272D39 1px, transparent 1px), linear-gradient(to bottom, #272D39 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 w-64 h-64 rounded-full bg-[#B8F13B]/15 blur-3xl"
        />

        <div className="relative z-10 space-y-3 max-w-2xl text-center md:text-left">
          <h2
            id="final-cta-heading"
            className="font-heading text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#F5F7FA] leading-tight"
          >
            Still Bored?
            <span className="block text-[#B8F13B]">
              Your Next Favorite Game Is One Click Away.
            </span>
          </h2>
          <p className="text-sm sm:text-base text-[#A5ADBD]">
            Dive straight into {activities.length} instant-play browser games solo or open a live
            multiplayer room with friends.
          </p>

          <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-2">
            <Link
              href="/experiences"
              onClick={() => sound.playClick()}
              className="h-12 px-6 rounded-[14px] bg-[#B8F13B] hover:bg-[#CCFF55] text-[#090B10] font-heading text-sm sm:text-base font-extrabold inline-flex items-center gap-2 transition-colors"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Play Now</span>
            </Link>

            <button
              type="button"
              disabled={picking}
              onClick={handleSurprise}
              className="h-12 px-5 rounded-[14px] bg-[#1B202C] hover:bg-[#272D39] border border-[#272D39] text-[#F5F7FA] font-heading text-sm sm:text-base font-bold inline-flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
            >
              <Dices className="w-4 h-4 text-[#B8F13B]" aria-hidden="true" />
              <span>{picking ? "Picking…" : "Surprise Me"}</span>
            </button>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-center shrink-0">
          <div className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-3xl border border-[#B8F13B]/35 bg-[#090B10]/70 p-4 flex items-center justify-center shadow-2xl">
            <Image
              src="/images/bored-alien-mark.png"
              alt="Bored? lime alien mascot emblem"
              width={144}
              height={144}
              className="w-28 h-28 sm:w-32 sm:h-32 object-contain"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
