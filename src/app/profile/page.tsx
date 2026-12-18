"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  Flame,
  Gamepad2,
  HelpCircle,
  CheckCircle2,
  Lock,
  Loader2,
  Award,
} from "lucide-react";
import { formatNumber } from "@/lib/utils";
import { getActivityIcon } from "@/lib/icons";
import { GameButton } from "@/components/ui/GameButton";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";
import {
  AVATAR_OPTIONS,
  getAvatarOption,
  getSavedAvatar,
  normalizeAvatarId,
  saveAvatar,
} from "@/lib/playerIdentity";
import { sound } from "@/lib/audio";

interface ProfileUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  points: number;
  streak: number;
  createdAt: string;
}

interface ProfileAchievement {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  unlocked: boolean;
}

interface ProfileRecentGame {
  id: string;
  score: number;
  createdAt: string;
  activity: {
    slug: string;
    title: string;
  };
}

interface ProfileResponse {
  user: ProfileUser;
  levelDetails: {
    level: number;
    progressPercent: number;
    xpUntilNextLevel: number;
  };
  stats: {
    gamesPlayed: number;
    quizzesTaken: number;
    totalCompleted: number;
  };
  achievements: ProfileAchievement[];
  recentGames: ProfileRecentGame[];
}

export default function ProfilePage() {
  const { status } = useSession();
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedAvatar, setSelectedAvatar] = useState<string>(() => getSavedAvatar());
  const [savingAvatar, setSavingAvatar] = useState(false);

  const handleSelectAvatar = async (id: string) => {
    sound.playClick();
    setSelectedAvatar(id);
    saveAvatar(id);
    const chosen = getAvatarOption(id);

    if (status === "authenticated") {
      setSavingAvatar(true);
      try {
        const res = await fetch("/api/user/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: chosen.src }),
        });
        if (res.ok) {
          setProfile((prev) =>
            prev ? { ...prev, user: { ...prev.user, image: chosen.src } } : prev
          );
        }
      } catch {} finally {
        setSavingAvatar(false);
      }
    }
  };

  useEffect(() => {
    if (status === "unauthenticated") {
      queueMicrotask(() => setLoading(false));
      return;
    }
    if (status !== "authenticated") return;
    let cancelled = false;

    const load = async () => {
      try {
        queueMicrotask(() => {
          if (!cancelled) setLoading(true);
        });
        const res = await fetch("/api/user/profile");
        if (res.ok && !cancelled) {
          const json = (await res.json()) as ProfileResponse;
          setProfile(json);
          if (json?.user?.image) {
            const norm = normalizeAvatarId(json.user.image);
            setSelectedAvatar(norm);
            saveAvatar(norm);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [status]);

  if (status === "loading" || loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 text-[#A3E635] animate-spin" />
        <p className="text-xs text-[#94A3B8]">Loading profile…</p>
      </div>
    );
  }

  if (status === "unauthenticated" || !profile) {
    return (
      <div className="max-w-lg mx-auto my-12 p-6 sm:p-7 rounded-[20px] bg-[#171B24] border border-[#2A3140] text-center space-y-5">
        <div className="flex flex-col items-center gap-2">
          <PlayerAvatar avatarId={selectedAvatar} size="xl" activeTurn />
          <span className="text-[11px] font-semibold text-[#A3E635]">
            {getAvatarOption(selectedAvatar).label} Avatar Selected
          </span>
        </div>

        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">Player Profile</h1>
          <p className="text-xs text-[#94A3B8]">
            Pick your animated SVG gamer avatar below, or sign in to save XP and leaderboard rank.
          </p>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 text-left">
          {AVATAR_OPTIONS.map((opt) => {
            const active = selectedAvatar === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => void handleSelectAvatar(opt.id)}
                className={`p-1.5 rounded-xl border flex flex-col items-center gap-1 cursor-pointer transition-all ${
                  active
                    ? "bg-[#202632] border-[#A3E635]"
                    : "bg-[#10131A] border-[#2A3140] hover:border-[#3B4459]"
                }`}
              >
                <PlayerAvatar avatarId={opt.id} size="sm" />
                <span className="text-[10px] font-medium text-[#94A3B8]">{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="pt-2 flex gap-3">
          <Link href="/login" className="flex-1">
            <GameButton variant="surface" fullWidth>
              Sign In
            </GameButton>
          </Link>
          <Link href="/register" className="flex-1">
            <GameButton variant="primary" fullWidth>
              Create Account
            </GameButton>
          </Link>
        </div>
      </div>
    );
  }

  const { user, levelDetails, stats, achievements, recentGames } = profile;
  const activeAvatarSrc = user.image || getAvatarOption(selectedAvatar).src;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
      {/* Header Card */}
      <div className="p-6 rounded-2xl bg-[#171B24] border border-[#2A3140] space-y-5">
        <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
            <PlayerAvatar
              avatarId={selectedAvatar}
              image={activeAvatarSrc}
              name={user.name}
              size="xl"
              activeTurn
            />
            <div>
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">{user.name}</h1>
                <span className="text-[10px] font-mono font-bold text-[#818CF8] bg-[#818CF8]/15 px-2 py-0.5 rounded border border-[#818CF8]/30">
                  {user.role}
                </span>
              </div>
              <p className="text-xs text-[#94A3B8] mt-0.5">{user.email}</p>
              <div className="flex items-center justify-center sm:justify-start gap-3 mt-2.5 text-xs">
                <span className="flex items-center gap-1 font-mono font-bold text-[#A3E635] bg-[#A3E635]/12 px-2.5 py-1 rounded-lg border border-[#A3E635]/30">
                  <Flame className="w-3.5 h-3.5" />
                  {user.streak}d Streak
                </span>
                <span className="text-[#94A3B8]">
                  Joined {new Date(user.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          {/* XP Gauge */}
          <div className="w-full md:w-72 p-4 rounded-xl bg-[#10131A] border border-[#2A3140] space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono font-bold">
              <span className="text-[#818CF8]">Level {levelDetails.level}</span>
              <span className="text-[#A3E635]">{formatNumber(user.points)} XP</span>
            </div>
            <div className="w-full bg-[#202632] rounded-full h-2.5 overflow-hidden">
              <div
              className="bg-[#A3E635] h-full rounded-full transition-all duration-500"
              style={{ width: `${levelDetails.progressPercent}%` }}
            />
          </div>
          <div className="text-[11px] text-[#94A3B8] text-right font-mono">
            {levelDetails.xpUntilNextLevel} XP to Level {levelDetails.level + 1}
          </div>
        </div>
        </div>

        {/* Profile Avatar Picker */}
        <div className="pt-4 border-t border-[#2A3140] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Profile Avatar
            </span>
            <span className="text-[11px] font-mono text-[#A3E635]">
              {savingAvatar ? "Saving..." : getAvatarOption(selectedAvatar).label}
            </span>
          </div>
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-2">
            {AVATAR_OPTIONS.map((opt) => {
              const active = selectedAvatar === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => void handleSelectAvatar(opt.id)}
                  title={opt.label}
                  className={`p-1.5 rounded-xl border flex flex-col items-center gap-1 cursor-pointer transition-all ${
                    active
                      ? "bg-[#202632] border-[#A3E635]"
                      : "bg-[#10131A] border-[#2A3140] hover:border-[#3B4459]"
                  }`}
                >
                  <PlayerAvatar avatarId={opt.id} size="xs" />
                  <span className="text-[10px] font-medium text-[#94A3B8]">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-[#171B24] border border-[#2A3140] text-center">
          <Gamepad2 className="w-5 h-5 text-[#A3E635] mx-auto mb-1.5" />
          <div className="font-mono text-2xl font-bold text-[#F8FAFC]">{stats.gamesPlayed}</div>
          <span className="text-xs text-[#94A3B8]">Games Played</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#171B24] border border-[#2A3140] text-center">
          <HelpCircle className="w-5 h-5 text-[#818CF8] mx-auto mb-1.5" />
          <div className="font-mono text-2xl font-bold text-[#F8FAFC]">{stats.quizzesTaken}</div>
          <span className="text-xs text-[#94A3B8]">Quizzes</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#171B24] border border-[#2A3140] text-center">
          <CheckCircle2 className="w-5 h-5 text-[#22C55E] mx-auto mb-1.5" />
          <div className="font-mono text-2xl font-bold text-[#F8FAFC]">{stats.totalCompleted}</div>
          <span className="text-xs text-[#94A3B8]">Completed</span>
        </div>
      </div>

      {/* Achievements */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#171B24] border border-[#2A3140] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Achievements</h2>
          <span className="text-xs font-mono font-bold text-[#A3E635] bg-[#A3E635]/12 px-2.5 py-1 rounded-lg border border-[#A3E635]/30">
            {achievements.filter((a) => a.unlocked).length}/{achievements.length}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className={`p-3.5 rounded-xl border flex flex-col items-center text-center ${
                ach.unlocked
                  ? "bg-[#202632] border-[#A3E635]/40"
                  : "bg-[#10131A] border-[#2A3140] opacity-55"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-[#171B24] border border-[#2A3140] flex items-center justify-center mb-2">
                {ach.unlocked ? (
                  <Award className="w-5 h-5 text-[#A3E635]" />
                ) : (
                  <Lock className="w-4 h-4 text-[#94A3B8]" />
                )}
              </div>
              <h3 className="text-xs font-display font-bold text-[#F8FAFC] line-clamp-1">
                {ach.title}
              </h3>
              <p className="text-[10px] text-[#94A3B8] mt-1 line-clamp-2">{ach.description}</p>
              <span className="text-[10px] font-mono font-bold text-[#FBBF24] mt-2">
                +{ach.xpReward} XP
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent History */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#171B24] border border-[#2A3140] space-y-3">
        <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Recent History</h2>
        {recentGames.length === 0 ? (
          <p className="text-xs text-[#94A3B8] py-2">No recent games recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {recentGames.map((rg) => (
              <div
                key={rg.id}
                className="p-3 rounded-xl bg-[#10131A] border border-[#2A3140] flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#171B24] border border-[#2A3140] flex items-center justify-center">
                    {getActivityIcon(rg.activity.slug, "w-4 h-4 text-[#A3E635]")}
                  </div>
                  <div>
                    <div className="font-display font-bold text-[#F8FAFC]">{rg.activity.title}</div>
                    <span className="text-[10px] text-[#94A3B8]">
                      {new Date(rg.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
                <span className="font-mono font-bold text-[#A3E635]">Score: {rg.score}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
