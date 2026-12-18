"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Plus, Users, Zap } from "lucide-react";
import { sound } from "@/lib/audio";
import {
  getClientId,
  getSavedAvatar,
  getSavedPlayerName,
  saveRoomSession,
} from "@/lib/playerIdentity";

interface MultiplayerBannerProps {
  onOpenJoin: () => void;
}

export function MultiplayerBanner({ onOpenJoin }: MultiplayerBannerProps) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);

  const handleQuickCreateRoom = async () => {
    if (creating) return;
    setCreating(true);
    sound.playClick();
    try {
      const playerName = getSavedPlayerName() || "Player 1";
      const res = await fetch("/api/multiplayer/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameType: "dots-and-boxes",
          playerName,
          clientId: getClientId(),
          avatar: getSavedAvatar(),
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          room?: { code?: string };
          playerToken?: string;
          playerNumber?: number;
        };
        if (data?.room?.code && data?.playerToken) {
          saveRoomSession({
            roomCode: data.room.code,
            playerToken: data.playerToken,
            playerNumber: data.playerNumber ?? 1,
          });
          router.push(`/room/${data.room.code}`);
          return;
        }
      }
      router.push("/multiplayer");
    } catch {
      router.push("/multiplayer");
    } finally {
      setCreating(false);
    }
  };

  return (
    <section
      aria-labelledby="multiplayer-banner-heading"
      className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8"
    >
      <div className="relative overflow-hidden rounded-[24px] border border-[#272D39] bg-gradient-to-br from-[#141821] via-[#12162A] to-[#0E1118] p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Ambient Accent Halos */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 w-72 h-72 rounded-full bg-[#B8F13B]/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -bottom-24 w-72 h-72 rounded-full bg-[#8B5CF6]/15 blur-3xl"
        />

        {/* Left Copy & Multiplayer Controls */}
        <div className="relative z-10 lg:col-span-7 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B8F13B]/35 bg-[#B8F13B]/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#B8F13B]">
            <Zap className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Live 4-Digit Room Codes</span>
          </div>

          <h2
            id="multiplayer-banner-heading"
            className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F5F7FA]"
          >
            Better Together.
          </h2>

          <p className="text-sm sm:text-base text-[#A5ADBD] max-w-xl leading-relaxed">
            Challenge your friends, create private rooms, and compete in real-time multiplayer games
            across strategy boards, memory duels, reaction showdowns, and trivia battles.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={creating}
              onClick={handleQuickCreateRoom}
              className="h-12 px-5 rounded-[14px] bg-[#B8F13B] hover:bg-[#CCFF55] text-[#090B10] font-heading text-sm font-extrabold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {creating ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{creating ? "Creating Room…" : "Create Room"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenJoin();
              }}
              className="h-12 px-5 rounded-[14px] bg-[#1B202C] hover:bg-[#272D39] border border-[#272D39] text-[#F5F7FA] font-heading text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
              <span>Join Room</span>
            </button>

            <Link
              href="/multiplayer"
              className="h-12 px-5 rounded-[14px] border border-[#272D39] hover:border-[#8B5CF6]/60 bg-[#0E1118]/80 text-[#F5F7FA] font-heading text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Users className="w-4 h-4 text-[#8B5CF6]" aria-hidden="true" />
              <span>Browse Multiplayer Games</span>
            </Link>
          </div>
        </div>

        {/* Right Illustrated VS Arena Graphic */}
        <div className="relative z-10 lg:col-span-5 flex items-center justify-center">
          <svg
            viewBox="0 0 420 220"
            className="w-full max-w-[400px] h-auto"
            fill="none"
            role="img"
            aria-label="Two gaming players facing off in a live multiplayer duel"
          >
            {/* Electric arc & ring behind VS */}
            <path
              d="M110 112L170 96L195 122L225 94L250 118L310 104"
              stroke="#22D3EE"
              strokeOpacity="0.45"
              strokeWidth="2.5"
              strokeDasharray="6 6"
            />
            <circle cx="210" cy="110" r="36" fill="#090B10" stroke="#B8F13B" strokeWidth="3" />
            <text x="190" y="119" fill="#B8F13B" fontSize="24" fontWeight="900">
              VS
            </text>

            {/* Left Player Mascot + Controller */}
            <circle cx="96" cy="90" r="40" fill="#1B202C" stroke="#B8F13B" strokeWidth="3" />
            <circle cx="96" cy="86" r="24" fill="#B8F13B" />
            <circle cx="88" cy="83" r="4.5" fill="#090B10" />
            <circle cx="104" cy="83" r="4.5" fill="#090B10" />
            <path d="M88 94Q96 101 104 94" stroke="#090B10" strokeWidth="3" strokeLinecap="round" />
            <rect x="64" y="142" width="64" height="36" rx="16" fill="#141821" stroke="#22D3EE" strokeWidth="2.5" />
            <circle cx="82" cy="160" r="5" fill="#22D3EE" />
            <circle cx="110" cy="157" r="4" fill="#B8F13B" />
            <circle cx="116" cy="165" r="4" fill="#FBBF24" />

            {/* Right Opponent + Controller */}
            <circle cx="324" cy="90" r="40" fill="#1B202C" stroke="#8B5CF6" strokeWidth="3" />
            <circle cx="324" cy="86" r="24" fill="#8B5CF6" />
            <circle cx="316" cy="83" r="4.5" fill="#090B10" />
            <circle cx="332" cy="83" r="4.5" fill="#090B10" />
            <path d="M316 94Q324 101 332 94" stroke="#090B10" strokeWidth="3" strokeLinecap="round" />
            <rect x="292" y="142" width="64" height="36" rx="16" fill="#141821" stroke="#8B5CF6" strokeWidth="2.5" />
            <circle cx="310" cy="160" r="5" fill="#8B5CF6" />
            <circle cx="338" cy="157" r="4" fill="#FB7185" />
            <circle cx="344" cy="165" r="4" fill="#22D3EE" />

            {/* Spark stars */}
            <path d="M210 38L214 48L224 52L214 56L210 66L206 56L196 52L206 48L210 38Z" fill="#FBBF24" />
          </svg>
        </div>
      </div>
    </section>
  );
}
