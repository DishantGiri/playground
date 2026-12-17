"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { X, Flame, Gamepad2, Trophy, Award, Star, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatNumber } from "@/lib/utils";
import { PlayerAvatar } from "./PlayerAvatar";
import { XPProgressBar } from "./XPProgressBar";

interface PlayerAchievementItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  xpReward: number;
  unlockedAt: string;
}

interface FavoriteGameItem {
  slug: string;
  title: string;
  category: string;
  playCount: number;
  thumbnail: string;
}

interface PublicPlayerProfile {
  id: string;
  name: string;
  image: string | null;
  rank: number;
  points: number;
  level: number;
  currentLevelXp: number;
  xpUntilNextLevel: number;
  progressPercent: number;
  streak: number;
  gamesPlayed: number;
  achievements: PlayerAchievementItem[];
  favoriteGames: FavoriteGameItem[];
}

interface PlayerProfileDialogProps {
  playerId: string | null;
  onClose: () => void;
}

export function PlayerProfileDialog({ playerId, onClose }: PlayerProfileDialogProps) {
  useEffect(() => {
    if (!playerId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playerId, onClose]);

  return (
    <AnimatePresence>
      {playerId && <PlayerProfileContent key={playerId} playerId={playerId} onClose={onClose} />}
    </AnimatePresence>
  );
}

function PlayerProfileContent({
  playerId,
  onClose,
}: {
  playerId: string;
  onClose: () => void;
}) {
  const [profile, setProfile] = useState<PublicPlayerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/leaderboard/player/${encodeURIComponent(playerId)}`);
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok || !json.player) {
          setError(json.error || "Unable to load player profile.");
        } else {
          setProfile(json.player);
        }
      } catch {
        if (!cancelled) setError("Network error loading profile.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [playerId]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-profile-title"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.97 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-[24px] sm:rounded-[24px] bg-[#171A22] border border-[#2B303B] p-5 sm:p-6 space-y-5 shadow-2xl relative max-h-[88dvh] overflow-y-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close player profile"
          className="absolute top-3.5 right-3.5 min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-[#242935] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-7 h-7 animate-spin text-[#BEF43E]" />
            <span className="text-xs text-[#A1A1AA]">Loading player stats…</span>
          </div>
        ) : error || !profile ? (
          <div className="py-8 text-center space-y-2">
            <p className="font-display font-bold text-white">Profile Unavailable</p>
            <p className="text-xs text-[#A1A1AA]">{error}</p>
          </div>
        ) : (
          <>
            {/* Player Header */}
            <div className="flex items-center gap-4 pr-8">
              <PlayerAvatar
                name={profile.name}
                image={profile.image}
                size="lg"
                ring={
                  profile.rank === 1
                    ? "gold"
                    : profile.rank === 2
                    ? "silver"
                    : profile.rank === 3
                    ? "bronze"
                    : "lime"
                }
              />
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-[#BEF43E] text-[#0B0D12] font-mono text-xs font-bold">
                    #{profile.rank}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#1D212B] border border-[#2B303B] font-mono text-xs font-semibold text-white">
                    Lv.{profile.level}
                  </span>
                </div>
                <h2
                  id="player-profile-title"
                  className="font-display text-xl font-bold text-white truncate"
                >
                  {profile.name}
                </h2>
              </div>
            </div>

            {/* Key Public Stats */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-3 text-center space-y-0.5">
                <Trophy className="w-4 h-4 text-[#FBBF24] mx-auto mb-1" />
                <div className="font-mono text-sm font-bold text-white">
                  {formatNumber(profile.points)}
                </div>
                <div className="text-[11px] text-[#A1A1AA]">Total XP</div>
              </div>

              <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-3 text-center space-y-0.5">
                <Flame className="w-4 h-4 text-[#BEF43E] mx-auto mb-1" />
                <div className="font-mono text-sm font-bold text-white">
                  {profile.streak}d
                </div>
                <div className="text-[11px] text-[#A1A1AA]">Streak</div>
              </div>

              <div className="rounded-xl bg-[#0B0D12] border border-[#2B303B] p-3 text-center space-y-0.5">
                <Gamepad2 className="w-4 h-4 text-[#CBD5E1] mx-auto mb-1" />
                <div className="font-mono text-sm font-bold text-white">
                  {formatNumber(profile.gamesPlayed)}
                </div>
                <div className="text-[11px] text-[#A1A1AA]">Games Played</div>
              </div>
            </div>

            <XPProgressBar
              percent={profile.progressPercent}
              labelLeft={`Level ${profile.level} Progress`}
              labelRight={`${profile.xpUntilNextLevel} XP to Lv.${profile.level + 1}`}
            />

            {/* Achievements */}
            <div className="space-y-2">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#A1A1AA] flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-[#BEF43E]" />
                <span>Achievements ({profile.achievements.length})</span>
              </h3>
              {profile.achievements.length === 0 ? (
                <p className="text-xs text-[#A1A1AA] bg-[#0B0D12] border border-[#2B303B] rounded-xl p-3">
                  No achievements unlocked yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2 max-h-36 overflow-y-auto pr-1">
                  {profile.achievements.map((ach) => (
                    <div
                      key={ach.id}
                      className="px-3 py-2 rounded-xl bg-[#0B0D12] border border-[#2B303B] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-display text-xs font-bold text-white truncate">
                          {ach.title}
                        </div>
                        <div className="text-[11px] text-[#A1A1AA] truncate">
                          {ach.description}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-[#BEF43E] shrink-0">
                        +{ach.xpReward} XP
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Favorite Games */}
            {profile.favoriteGames.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#A1A1AA] flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-[#FBBF24]" />
                  <span>Favorite Games</span>
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {profile.favoriteGames.map((g) => (
                    <Link
                      key={g.slug}
                      href={g.category === "QUIZ" ? `/quiz/${g.slug}` : `/play/${g.slug}`}
                      onClick={onClose}
                      className="rounded-xl bg-[#0B0D12] border border-[#2B303B] hover:border-[#BEF43E]/50 p-2 flex items-center gap-2.5 transition-colors"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={g.thumbnail}
                        alt={g.title}
                        className="w-11 aspect-video rounded-md object-cover shrink-0 bg-[#1D212B]"
                      />
                      <div className="min-w-0">
                        <div className="font-display text-xs font-semibold text-white truncate">
                          {g.title}
                        </div>
                        <div className="text-[10px] font-mono text-[#A1A1AA]">
                          {g.playCount} plays
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}
